window.VideoWorkspace = (() => {
  const { Renderer, defaults, presets, demoDuration } = VideoEffects;
  const dimension = (w, h, longest) => {
    const ratio = Math.min(1, longest / Math.max(w, h));
    return [Math.max(2, Math.round(w * ratio / 2) * 2), Math.max(2, Math.round(h * ratio / 2) * 2)];
  };
  const stamp = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(2).padStart(5, '0')}`;

  // Chrome's streamed MediaRecorder WebM omits duration. Add it to the leading Info
  // element when the stream has an unknown-length segment and no seek table before it.
  async function finalizeDuration(blob, seconds) {
    const bytes = new Uint8Array(await blob.slice(0, 65536).arrayBuffer());
    function elementAt(offset) {
      if (offset >= bytes.length || !bytes[offset]) return null;
      let idWidth = 1, bit = 128;
      while (!(bytes[offset] & bit)) { idWidth++; bit >>= 1; }
      if (idWidth > 4 || offset + idWidth >= bytes.length) return null;
      let id = 0;
      for (let i = 0; i < idWidth; i++) id = id * 256 + bytes[offset + i];
      const sizeOffset = offset + idWidth;
      let sizeWidth = 1; bit = 128;
      if (!bytes[sizeOffset]) return null;
      while (!(bytes[sizeOffset] & bit)) { sizeWidth++; bit >>= 1; }
      const start = sizeOffset + sizeWidth;
      if (start > bytes.length) return null;
      let size = bytes[sizeOffset] & (bit - 1);
      let unknown = size === bit - 1;
      for (let i = sizeOffset + 1; i < start; i++) { size = size * 256 + bytes[i]; unknown = unknown && bytes[i] === 255; }
      return { id, offset, sizeOffset, sizeWidth, start, end: start + size, size, unknown };
    }
    const header = elementAt(0);
    const segment = header && elementAt(header.end);
    const info = segment && elementAt(segment.start);
    if (header?.id !== 0x1a45dfa3 || segment?.id !== 0x18538067 || !segment.unknown || info?.id !== 0x1549a966 || info.end > bytes.length) return blob;
    let scale = 1000000;
    for (let offset = info.start; offset < info.end;) {
      const child = elementAt(offset);
      if (!child || child.unknown || child.end > info.end) return blob;
      if (child.id === 0x4489) return blob;
      if (child.id === 0x2ad7b1) {
        scale = 0;
        for (let i = child.start; i < child.end; i++) scale = scale * 256 + bytes[i];
      }
      offset = child.end;
    }
    if (!scale) return blob;
    const duration = new Uint8Array([0x44, 0x89, 0x88, 0, 0, 0, 0, 0, 0, 0, 0]);
    new DataView(duration.buffer).setFloat64(3, seconds * 1e9 / scale);
    const newSize = info.size + duration.length;
    let width = info.sizeWidth;
    while (newSize >= 2 ** (7 * width) - 1) width++;
    const encoded = new Uint8Array(width);
    let rest = newSize;
    for (let i = width - 1; i >= 0; i--) { encoded[i] = rest % 256; rest = Math.floor(rest / 256); }
    encoded[0] |= 1 << (8 - width);
    return new Blob([blob.slice(0, info.sizeOffset), encoded, blob.slice(info.start, info.end), duration, blob.slice(info.end)], { type: blob.type });
  }

  function open(app, layered = false) {
    const { section, slider, select, button, toast, modal, download, canvasBlob } = Lab;
    const p = { ...defaults };
    let editor;
    if(layered) p.layers=LayerLab.recipe('mix');
    const range = (k, label, min, max, step = 1) => slider(k, label, p[k], min, max, step);
    const color = (k, label) => `<label class="fx-color">${label}<input type="color" name="${k}" value="${p[k]}"></label>`;
    const panel = section('01', '素材 / Source', `
      <label class="fx-upload" id="fx-upload"><input type="file" id="fx-file" accept="video/*"><strong>＋ 导入视频</strong><span>点击或拖入本地视频</span></label>
      <div class="fx-source-info"><span id="fx-filename">Eyesball · 动作示例</span>${button('使用示例', 'fx-demo')}</div>
      ${layered ? '<div class="ll-actions eye-sources"><button type="button" id="eye-sample">双瞳示例</button><button type="button" id="source-png">导出原图</button></div><div id="layer-lab"></div><div hidden>' : ''}
      ${button('开启 AI 人像', 'fx-person')}
      ${layered ? '</div>' : ''}
      <p class="fx-help">户外素材建议开启 AI 人像。首次使用需要联网加载模型，视频在本机处理。</p>`) +
      section('02', '效果库 / Presets', `<div class="fx-presets">${Object.entries(presets).map(([key, value]) =>
        `<button type="button" class="fx-preset" data-preset="${key}" aria-pressed="${p.preset === key}"><span class="fx-thumb fx-${key}"><canvas width="54" height="96"></canvas></span><span><strong>${value.title}</strong><small>${value.name}</small></span></button>`).join('')}</div><p class="fx-help" id="fx-description">${presets[p.preset].description}</p>`) +
      section('03', '人物轮廓 / Mask',
        select('key', '抠像方式', p.key, { person: 'AI 人像（实景 / 单人）', color: '背景色键（纯色 / 绿幕）', dark: '暗色人物（亮背景）', light: '亮色人物（暗背景）' }) +
        `<div class="fx-color-row">${color('background', '背景取色')}${button('画面取色 ⊕', 'fx-pick')}</div>` +
        range('tolerance', '抠像阈值', 5, 245) +
        `<p class="fx-help">取色后提高阈值可去除更多近似背景色；太高会吞掉主体。<span id="fx-mask-status" role="status"></span></p>`) +
      section('04', '特效定制', `
        <div data-for="mesh tags">
          ${select('overlay','点线与标签背景',p.overlay,{video:'保留原片',silhouette:'黑色剪影',plain:'纯色背景'})}
        </div>
        <div data-for="mesh">
          ${range('nodes','点线密度',12,180)}${range('rings','圆环数量',0,9)}
          <div class="fx-color-row">${color('meshColor','点线与坐标')}</div>
        </div>
        <div data-for="tags">
          <label class="field"><span>标签文字</span><input class="fx-text" name="tagText" maxlength="160" placeholder="留空生成数字，或输入 MOVE,跳跃,#"></label>
          <p class="fx-help">用逗号分隔多组文字，# 会变成跳动数字。</p>
          ${select('tagShape','标签形状',p.tagShape,{pill:'胶囊',round:'圆角矩形',rect:'矩形'})}
          <div class="fx-color-row">${color('tagColor','文字')}${color('tagBg','底色')}</div>
          ${range('tagSize','字号',8,36)}${range('tagDensity','标签密度',.3,2.5,.1)}${range('tagOpacity','底色不透明度',0,1,.01)}
        </div>
        <div data-for="emoji terminal">
          <label class="field"><span>填充图案 · 单个 Emoji</span><input class="fx-text" name="emoji" maxlength="48" placeholder="粘贴表情，留空恢复默认"></label>
          <div class="fx-choices">${['😹','💀','🔥','🫠','👁️','🌸'].map(icon => '<button type="button" data-icon="'+icon+'">'+icon+'</button>').join('')}</div>
          <label class="fx-upload"><input id="sticker" type="file" accept="image/png,image/jpeg,image/webp,image/gif"><strong id="sticker-name">＋ 上传表情包</strong><span>PNG / JPG / WebP / GIF 首帧</span></label>
          ${button('恢复默认图案','clear-sticker')}
          ${range('tiles','表情密度',12,55)}
        </div>
        <div data-for="ring">
          <label class="field"><span>环绕文字</span><input class="fx-text" name="ringText" maxlength="60" value="${p.ringText}"></label>
          ${color('ringColor','文字颜色')}${range('pixel','剪影细节',12,100)}${range('ringSize','文字大小',.5,1.7,.05)}
        </div>
        <div data-for="terminal">${range('glitch','数据故障密度',0,1.5,.05)}</div>
        ${color('backdrop','纯色背景')}${range('speed','效果速度',.25,2.5,.05)}
      `);
    Lab.workspaceLayout(app, panel);
    if(layered){
      const root=app.querySelector('#layer-lab');
      const source=root.closest('details');
      root.nextElementSibling.nextElementSibling.hidden=true;
      for(let el=source.nextElementSibling;el;el=el.nextElementSibling)if(el.matches('section,details,.panel-section,.control-section'))el.hidden=true;
    }
    const $ = selector => app.querySelector(selector);
    $('.workspace-shell').classList.add('video-workspace');
    $('.tool-number').textContent = '03';
    $('.workspace-toolbar h1').innerHTML = 'Video Effects <span>视频特效</span>';
    $('.saved-label').textContent = '本地视频处理';
    $('.panel-foot').textContent = 'EYESBALL ENGINE / 003';
    $('#scene-status').textContent = 'CANVAS / VIDEO COMPOSITING';
    $('#loading').remove();
    $('.preview-tools > span').textContent = '导入素材，选择特效并实时预览';
    $('#reset-camera').textContent = '原片对照';
    $('#reset-camera').setAttribute('aria-pressed', 'false');
    $('.timeline-track span:last-child').textContent = 'VIDEO EFFECTS';
    $('.timeline-unit').textContent = 'SOURCE TIME';
    if(layered){
      $('.tool-number').textContent='04';
      $('.workspace-toolbar h1').innerHTML='Layer Lab <span>图层合成</span>';
      $('.panel-foot').textContent='EYESBALL ENGINE / 004';
      $('.preview-tools > span').textContent='选择图层后，拖动画面调整位置';
      $('.timeline-track span:last-child').textContent='LAYER LAB';
    }
    const canvas = document.createElement('canvas');
    canvas.className = 'motion-art fx-art';
    $('#stage').append(canvas);
    const renderer = new Renderer(canvas);
    const form = $('#parameters'), timeline = $('#timeline'), play = $('#play');
    const video = document.createElement('video');
    video.playsInline = true;
    video.preload = 'auto';
    video.muted = true;
    let url = null, currentFile = null, ready = true, loading = false, disposed = false;
    let time = 0, last = performance.now(), playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let original = false, picking = false, busy = false, raf, exportCancel = null, loadVersion = 0;
    let duration = demoDuration, width = 720, height = 1280, lastStatus = 0;

    function setDimensions() {
      if(layered){
        if(!url&&!p.still){$('#fx-filename').textContent='Eyesball · 暮色大道';width=1672;height=940;duration=5.95145}
        p.duration=duration;
      }
      const [w, h] = dimension(width, height, 960);
      VideoEffects.resize(canvas, w, h);
      $('#frame-label').textContent = `${width} × ${height} / PREVIEW`;
      timeline.max = duration;
      $('.ruler').innerHTML = Array.from({ length: 6 }, (_, i) => `<span>${stamp(duration * i / 5).slice(0, 5)}</span>`).join('');
      $('#clip-label').textContent = layered?'LAYER LAB':presets[p.preset].title.toUpperCase();
      $('#export').disabled = loading || !ready;
      $('#snapshot').disabled = loading || !ready;
    }

    function sync() {
      editor?.update(100*time/duration);
      timeline.value = time;
      $('#time-label').textContent = `${stamp(time)} / ${stamp(duration)}`;
      play.textContent = playing ? 'Ⅱ' : '▶';
      play.setAttribute('aria-label', playing ? '暂停视频' : '播放视频');
      play.disabled = loading || !ready || busy;
    }

    function paint() {
      if (disposed || loading || !ready || (url && video.readyState < 2)) return;
      let bounds;
      try { bounds = renderer.render(url ? video : null, p, time, original); }
      catch (error) {
        if (p.key !== 'person') throw error;
        p.key = 'color';
        updateControls();
        toast('人像识别中断，已切换为背景取色。');
        return;
      }
      if (!layered && !original && !form.elements.key.disabled && performance.now() - lastStatus > 220) {
        const status = !bounds ? ' · 未检测到主体，降低阈值或重新取色。' : bounds.coverage > .8 ? ' · 轮廓覆盖过大，请调整阈值或背景取色。' : ` · 轮廓覆盖 ${Math.round(bounds.coverage * 100)}%`;
        $('#fx-mask-status').textContent = status;
        lastStatus = performance.now();
      }
      sync();
    }

    function setPlaying(on) {
      playing = on && ready && !loading && !busy;
      if (url) {
        if (playing) {
          if (video.ended) video.currentTime = 0;
          video.play().catch(() => { if (!disposed) { playing = false; sync(); } });
        } else video.pause();
      }
      last = performance.now();
      sync();
    }

    let imageVersion = 0;
    function setSticker(image, name, emoji = '') {
      imageVersion++;
      p.sticker = image;
      p.emoji = emoji;
      form.elements.emoji.value = emoji;
      $('#sticker-name').textContent = name || '＋ 上传表情包';
      paint();
    }
    $('#clear-sticker').onclick = () => setSticker(null);
    form.querySelectorAll('[data-icon]').forEach(el => {
      el.onclick = () => setSticker(null, '', el.dataset.icon);
    });
    $('#sticker').onchange = async event => {
      const file = event.target.files[0];
      event.target.value = '';
      if (!file) return;
      const version = ++imageVersion;
      try {
        const image = await createImageBitmap(file);
        if (disposed || version !== imageVersion) { image.close(); return; }
        const tile = document.createElement('canvas');
        tile.width = tile.height = 192;
        const scale = 192 / Math.max(image.width, image.height);
        const w = image.width * scale, h = image.height * scale;
        tile.getContext('2d').drawImage(image, (192-w)/2, (192-h)/2, w, h);
        image.close();
        setSticker(tile, file.name);
      } catch { toast('图片解码失败，请选择 PNG、JPG、WebP 或 GIF。'); }
    };

    let modelVersion = 0;
    async function selectPerson() {
      if (!url || !ready) {
        toast('请先导入人物视频，示例使用纯色抠像。');
        updateControls();
        return;
      }
      const version = ++modelVersion;
      const source = url;
      original = picking = false;
      canvas.classList.remove('picking');
      $('#fx-pick').setAttribute('aria-pressed', 'false');
      $('#reset-camera').setAttribute('aria-pressed', 'false');
      const active = playing;
      setPlaying(false);
      const field = form.elements.key;
      field.disabled = true;
      $('#fx-person').disabled = true;
      $('#fx-person').textContent = '加载人像模型…';
      $('#export').disabled = true;
      $('#fx-mask-status').textContent = '正在加载人像模型…';
      try {
        const detector = await BodyFX.prepare();
        if (disposed || version !== modelVersion || source !== url) return;
        p.detector = detector;
        p.key = 'person';
        lastStatus = 0;
        paint();
      } catch (error) {
        if (disposed || version !== modelVersion || source !== url) return;
        p.key = 'color';
        toast('人像识别加载失败，可重新选择 AI 人像或使用背景取色。');
        console.warn(error);
      } finally {
        if (!disposed && version === modelVersion) {
          field.disabled = false;
          $('#export').disabled = loading || !ready;
          updateControls();
          if (source === url) setPlaying(active);
        }
      }
    }

    $('#fx-person').onclick = selectPerson;
    function updateControls() {
      $('#fx-person').disabled = !url || !ready || p.key === 'person' || form.elements.key.disabled;
      $('#fx-person').textContent = p.key === 'person' ? 'AI 人像已开启' : '开启 AI 人像';
      form.querySelectorAll('[data-for]').forEach(group => {
        group.hidden = p.preset !== 'sequence' && !group.dataset.for.split(' ').includes(p.preset);
      });
      for (const el of form.elements) {
        if (!Object.hasOwn(p, el.name)) continue;
        el.value = p[el.name];
        if (el.type === 'range') el.previousElementSibling.querySelector('output').value = el.value;
      }
      form.querySelectorAll('.fx-preset').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.preset === p.preset)));
      $('#fx-description').textContent = presets[p.preset].description;
      $('#clip-label').textContent = layered?'LAYER LAB':presets[p.preset].title.toUpperCase();
    }

    function useDemo() {
      ++loadVersion;
      setPlaying(false);
      video.removeAttribute('src'); video.load();
      if (url) URL.revokeObjectURL(url);
      renderer.lastPose = null;
      p.still=null;url = null; currentFile = null; loading = false; ready = true;
      time = 0; duration = demoDuration; width = 720; height = 1280;
      p.background = '#ffffff'; p.key = 'color'; original = false; picking = false;
      $('#fx-filename').textContent = 'Eyesball · 动作示例';
      $('#reset-camera').setAttribute('aria-pressed', 'false');
      $('#fx-pick').setAttribute('aria-pressed', 'false'); canvas.classList.remove('picking');
      setDimensions(); updateControls(); paint(); setPlaying(true);
    }

    async function load(file) {
      if (!file || busy || disposed) return;
      renderer.lastPose = null;
      const version = ++loadVersion;
      setPlaying(false);
      video.removeAttribute('src'); video.load();
      if (url) URL.revokeObjectURL(url);
      p.still=null;
      currentFile = file; url = URL.createObjectURL(file);
      loading = true; ready = false; picking = false; original = false;
      $('#fx-pick').setAttribute('aria-pressed', 'false');
      canvas.classList.remove('picking');
      $('#reset-camera').setAttribute('aria-pressed', 'false');
      $('#fx-filename').textContent = '正在读取素材…';
      setDimensions(); sync();
      try {
        if(layered&&/^image\/(png|jpeg|webp)$/.test(file.type)){
          const im=new Image();im.src=url;await im.decode();
          if(disposed||version!==loadVersion)return;
          URL.revokeObjectURL(url);url=null;currentFile=null;p.still=im;
          width=im.naturalWidth;height=im.naturalHeight;duration=5.95145;
          const eye=p.layers.find(l=>l.type==='doubleEye');time=eye?duration*(eye.start+(eye.end-eye.start)*.67)/100:0;
          loading=false;ready=true;
          $('#fx-filename').textContent=file.name;
          setDimensions();updateControls();paint();return;
        }
        await new Promise((resolve, reject) => {
          const done = () => { clearTimeout(timer); video.removeEventListener('loadeddata', success); video.removeEventListener('error', fail); video.removeEventListener('abort', fail); };
          const success = () => { done(); resolve(); };
          const fail = () => { done(); reject(Error('无法读取此视频，试试 MP4（H.264）或 WebM。')); };
          const timer = setTimeout(fail, 20000);
          video.addEventListener('loadeddata', success, { once: true });
          video.addEventListener('error', fail, { once: true });
          video.addEventListener('abort', fail, { once: true });
          video.src = url;
          video.load();
        });
        if (disposed || version !== loadVersion) return;
        if (!Number.isFinite(video.duration) || video.duration <= 0 || !video.videoWidth) throw Error('视频缺少有效时长或画面。');
        width = video.videoWidth; height = video.videoHeight; duration = video.duration;
        p.background = renderer.backgroundColor(video); p.key = 'color';
        time = 0; loading = false; ready = true;
        $('#fx-filename').textContent = file.name;
        setDimensions(); updateControls(); paint(); setPlaying(true);
      } catch (err) {
        if (disposed || version !== loadVersion) return;
        toast(err.message); useDemo();
      }
    }

    form.onsubmit = e => e.preventDefault();
    form.oninput = ({ target: el }) => {
      if (!Object.hasOwn(p, el.name)) return;
      if (el.name === 'key' && el.value === 'person') { selectPerson(); return; }
      if (el.name === 'background') {
        p.key = 'color';
        form.elements.key.value = p.key;
      }
      if (el.name === 'emoji') {
        imageVersion++;
        p.sticker = null;
        $('#sticker-name').textContent = '＋ 上传表情包';
      }
      p[el.name] = typeof p[el.name] === 'number' ? Number(el.value) : el.value;
      if (el.type === 'range') el.previousElementSibling.querySelector('output').value = el.value;
      if (el.name === 'key' || el.name === 'background') updateControls();
      paint();
    };
    $('#fx-file').onchange = e => { load(e.target.files[0]); e.target.value = ''; };
    const drop = $('#fx-upload');
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('dragging'); };
    drop.ondragleave = () => drop.classList.remove('dragging');
    drop.ondrop = e => { e.preventDefault(); drop.classList.remove('dragging'); load(e.dataTransfer.files[0]); };
    $('#fx-demo').onclick = ()=>{
      const eye=layered&&p.layers.length===1&&p.layers[0].type==='doubleEye';
      useDemo();
      if(eye)editor.city();
    };
    form.querySelectorAll('.fx-preset').forEach(el => el.onclick = () => {
      p.preset = el.dataset.preset; original = false;
      $('#reset-camera').setAttribute('aria-pressed', 'false');
      picking = false;
      canvas.classList.remove('picking');
      $('#fx-pick').setAttribute('aria-pressed', 'false');
      updateControls(); paint();
    });

    $('#fx-pick').onclick = () => {
      if (!ready || loading) return;
      setPlaying(false);
      picking = !picking; original = picking;
      $('#fx-pick').setAttribute('aria-pressed', String(picking));
      $('#reset-camera').setAttribute('aria-pressed', String(original));
      canvas.classList.toggle('picking', picking); paint();
      if (picking) toast('在画面的背景区域单击取色');
    };
    canvas.onclick = e => {
      if (!picking) return;
      const rect = canvas.getBoundingClientRect();
      // The canvas uses contain sizing, so account for any letterboxing.
      const scale = Math.min(rect.width / canvas.width, rect.height / canvas.height);
      const w = canvas.width * scale, h = canvas.height * scale;
      const x = (e.clientX - rect.left - (rect.width - w) / 2) / w;
      const y = (e.clientY - rect.top - (rect.height - h) / 2) / h;
      if (x < 0 || x > 1 || y < 0 || y > 1) return;
      p.background = renderer.backgroundColor(renderer.source(url ? video : null, time), x, y);
      p.key = 'color'; picking = false; original = false;
      $('#fx-pick').setAttribute('aria-pressed', 'false');
      $('#reset-camera').setAttribute('aria-pressed', 'false');
      canvas.classList.remove('picking'); updateControls(); paint();
    };
    $('#reset-camera').onclick = () => {
      original = !original; picking = false; canvas.classList.remove('picking');
      $('#fx-pick').setAttribute('aria-pressed', 'false');
      $('#reset-camera').setAttribute('aria-pressed', String(original)); paint();
    };
    $('#reset-params').onclick = () => {
      imageVersion++;
      modelVersion++;
      form.elements.key.disabled = false;
      $('#export').disabled = loading || !ready;
      $('#sticker-name').textContent = '＋ 上传表情包';
      Object.assign(p, defaults);
      editor?.reset();
      if (url && ready) p.background = renderer.backgroundColor(video);
      updateControls(); paint();
    };
    play.onclick = () => {
      if (time >= duration - .01) { time = 0; if (url) video.currentTime = 0; }
      setPlaying(!playing); paint();
    };
    timeline.oninput = () => {
      const next=Number(timeline.value);
      setPlaying(false);
      time = next;
      if (url && ready) { video.currentTime = Math.min(time, Math.max(0, duration - .001)); sync(); }
      else paint();
    };
    video.onseeked = () => { if (url && ready) paint(); };
    video.onended = () => {
      if (!ready || disposed) return;
      if ($('#loop').checked) { video.currentTime = 0; setPlaying(true); }
      else { time = duration; setPlaying(false); paint(); }
    };

    function tick(now) {
      if (playing && !loading && !busy) {
        if (url) time = video.currentTime;
        else {
          time += Math.min(.1, (now - last) / 1000);
          if (time >= duration) {
            if ($('#loop').checked) time %= duration;
            else { time = duration; setPlaying(false); }
          }
        }
        paint();
      }
      last = now; raf = requestAnimationFrame(tick);
    }

    async function snapshot() {
      if (!ready || loading) return;
      const out = document.createElement('canvas');
      [out.width, out.height] = dimension(width, height, 1920);
      new Renderer(out).render(url ? video : null, p, time);
      try { download(await canvasBlob(out), `eyesball-${p.preset}-frame.png`); }
      catch (err) { toast(err.message); }
    }
    $('#snapshot').onclick = snapshot;
    $('#export').onclick = () => {
      if (busy || !ready || loading) return;
      const wasPlaying = playing;
      setPlaying(false);
      const [w, h] = dimension(width, height, 1920);
      const d = modal('导出视频特效', `<p>${w} × ${h} / 最高 30 FPS / ${stamp(duration)}</p><p class="fx-help">WebM 实时渲染整段视频，保留原片音频（如有）。导出时请保持此标签页可见。</p><progress max="${duration}" value="0"></progress><p role="status">准备就绪</p><div class="export-actions">${button('保存 PNG', 'fx-still')}${button('开始导出 WebM', 'fx-start', 'primary')}</div>`);
      const status = d.querySelector('[role=status]'), start = d.querySelector('#fx-start');
      d.querySelector('#fx-still').onclick = snapshot;
      d.addEventListener('close', () => { exportCancel?.(); if (!disposed && !busy) setPlaying(wasPlaying); });
      start.onclick = async () => {
        if (busy) return;
        busy = true; start.disabled = true; d.querySelector('#fx-still').disabled = true;
        const controller = new AbortController(); exportCancel = () => controller.abort();
        try {
          status.textContent = '准备视频渲染…';
          const blob = await record({ file: currentFile, p: { ...p }, width: w, height: h, duration, signal: controller.signal,
            onAnalyze: (i, count) => {
              status.textContent = `分析人物动作 ${i} / ${count}`;
              d.querySelector('progress').value = duration * i / count;
            },
            onProgress: t => { d.querySelector('progress').value = t; status.textContent = `正在渲染 ${stamp(t)} / ${stamp(duration)}`; } });
          if (!controller.signal.aborted && !disposed) { download(blob, `eyesball-${p.preset}.webm`); status.textContent = '导出完成'; }
        } catch (err) { if (d.open) status.textContent = err.message; }
        finally {
          busy = false; exportCancel = null; start.disabled = false; d.querySelector('#fx-still').disabled = false;
          if (!disposed && !d.open) setPlaying(wasPlaying);
        }
      };
    };

    // Every preset uses the same renderer in the library previews and the editor.
    form.querySelectorAll('.fx-preset').forEach((el, i) => {
      const thumb = el.querySelector('canvas');
      new Renderer(thumb).render(null, { ...defaults, preset: el.dataset.preset }, i === 0 ? 6 : i * .9 + .2);
    });
    if(layered){
      $('#fx-file').accept='video/*,image/png,image/jpeg,image/webp';
      $('#fx-upload strong').textContent='＋ 导入视频或图片';
      $('#fx-upload span').textContent='支持拖入视频、PNG、JPG、WebP';
      $('#fx-demo').textContent='城市示例';
      $('#eye-sample').onclick=()=>{
        if(url||p.still){
          if(!confirm('切换到内置眼部特写？当前素材需重新导入，图层组合可撤销。'))return;
          useDemo();
        }
        original=false;$('#reset-camera').setAttribute('aria-pressed','false');
        editor.eye();
      };
      $('#source-png').onclick=async()=>{
        if(loading||!ready)return;
        setPlaying(false);
        const src=url?video:LayerLab.demo(time,p);
        const out=document.createElement('canvas');
        out.width=src.videoWidth||src.naturalWidth||src.width;out.height=src.videoHeight||src.naturalHeight||src.height;
        try{out.getContext('2d').drawImage(src,0,0);download(await canvasBlob(out),'eyesball-source.png')}
        catch{toast('请等待画面加载后再试')}
      };
      time=.57;setDimensions();timeline.step=.001;
      editor=LayerLab.mount($('#layer-lab'),canvas,p,paint,()=>+(100*time/duration).toFixed(1),pct=>{
        timeline.value=pct*duration/100;timeline.oninput();
      },()=>setPlaying(false));
    }
    setDimensions(); updateControls(); paint(); raf = requestAnimationFrame(tick);
    return () => {
      editor?.dispose();
      disposed = true; ++loadVersion; cancelAnimationFrame(raf); exportCancel?.();
      video.pause(); video.removeAttribute('src'); video.load(); if (url) URL.revokeObjectURL(url);
    };
  }

  async function record({ file, p, width, height, duration, signal, onAnalyze, onProgress }) {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) throw Error('请使用新版 Chrome 或 Edge 来导出视频。');
    if (document.hidden) throw Error('导出时请保持标签页可见。');
    const mimeType = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    if (!mimeType) throw Error('浏览器不支持 WebM 录制。');
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const renderer = new Renderer(canvas);
    const clip = file ? document.createElement('video') : null;
    const stream = canvas.captureStream(30);
    let audioContext, audioStream, source, recorder, url, frame, abort, hidden;
    try {
      if (clip) {
        url = URL.createObjectURL(file); clip.playsInline = true; clip.preload = 'auto';
        // Route the source audio directly into the export stream, without playing it through speakers.
        audioContext = new AudioContext();
        source = audioContext.createMediaElementSource(clip);
        audioStream = audioContext.createMediaStreamDestination(); source.connect(audioStream);
        audioStream.stream.getAudioTracks().forEach(track => stream.addTrack(track));
        await audioContext.resume();
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => finish(Error('读取原视频超时。')), 20000);
          const finish = err => { clearTimeout(timeout); signal.removeEventListener('abort', cancel); clip.onloadeddata = clip.onerror = null; err ? reject(err) : resolve(); };
          const cancel = () => finish(Error('已取消导出'));
          if (signal.aborted) { cancel(); return; }
          signal.addEventListener('abort', cancel, { once: true });
          clip.onloadeddata = () => finish(); clip.onerror = () => finish(Error('无法读取原视频。'));
          clip.src = url; clip.load();
        });
        if (p.key === 'person') {
          await BodyFX.analyze(clip, renderer, p.detector, signal, onAnalyze);
          if (clip.seeking) await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(Error('无法返回首帧')), 10000);
            clip.onseeked = () => { clearTimeout(timer); resolve(); };
          });
        }
      }
      if (signal.aborted) throw Error('已取消导出');
      if (clip?.captureStream) {
        const probe = clip.captureStream();
        if (probe.getVideoTracks().length && !probe.getAudioTracks().length) {
          stream.getAudioTracks().forEach(track => { stream.removeTrack(track); track.stop(); });
        }
        probe.getTracks().forEach(track => track.stop());
      }
      renderer.render(clip, p, 0);
      const chunks = [];
      recorder = new MediaRecorder(stream, { mimeType: stream.getAudioTracks().length ? mimeType : mimeType.replace(',opus', ''), videoBitsPerSecond: 10000000 });
      const result = new Promise((resolve, reject) => {
        recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType }));
        recorder.onerror = () => reject(Error('视频编码失败。'));
      });
      // Attach a rejection handler immediately while the frame loop is active.
      result.catch(() => {});
      recorder.start(500);
      if (clip) await clip.play();
      const started = performance.now();
      await new Promise((resolve, reject) => {
        const finish = err => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', hidden); err ? reject(err) : resolve(); };
        abort = () => finish(Error('已取消导出'));
        if (signal.aborted) { abort(); return; }
        signal.addEventListener('abort', abort, { once: true });
        hidden = () => { if (document.hidden) finish(Error('标签页已隐藏，请保持前台重新导出。')); };
        document.addEventListener('visibilitychange', hidden);
        const next = now => {
          if (document.hidden) { finish(Error('标签页已隐藏，请保持前台重新导出。')); return; }
          if (recorder.state === 'inactive') { finish(Error('视频录制提前结束。')); return; }
          const t = clip ? clip.currentTime : Math.min(duration, (now - started) / 1000);
          try { renderer.render(clip, p, t); onProgress(t); }
          catch (error) { finish(error); return; }
          if (clip ? clip.ended || t >= duration : t >= duration) finish();
          else frame = requestAnimationFrame(next);
        };
        frame = requestAnimationFrame(next);
      });
      recorder.stop();
      const blob = await result;
      if (blob.size < 512) throw Error('浏览器未生成有效视频，请重试。');
      return await finalizeDuration(blob, duration);
    } finally {
      if (abort) signal.removeEventListener('abort', abort);
      if (hidden) document.removeEventListener('visibilitychange', hidden);
      cancelAnimationFrame(frame);
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      stream.getTracks().forEach(track => track.stop());
      if (clip) { clip.pause(); clip.removeAttribute('src'); clip.load(); }
      if (url) URL.revokeObjectURL(url);
      source?.disconnect();
      if (audioContext && audioContext.state !== 'closed') await audioContext.close();
    }
  }

  return { open };
})();
