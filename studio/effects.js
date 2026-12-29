window.VideoEffects = (() => {
  const TAU = Math.PI * 2;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const defaults = {
    preset: 'sequence', key: 'color', background: '#ffffff', tolerance: 65,
    nodes: 64, rings: 3, meshColor: '#ffffff', overlay: 'video',
    tagText: '', tagShape: 'pill', tagColor: '#adff90', tagBg: '#071311',
    tagSize: 14, tagDensity: 1.3, tagOpacity: .72, emoji: '', sticker: null,
    pixel: 52, tiles: 29, ringText: 'MAKE IT MOVE', ringColor: '#d90819',
    ringSize: 1, speed: 1, glitch: 0.8, backdrop: '#fafafa'
  };
  const presets = {
    sequence: { title: 'Glitch Jump', name: '故障连切', description: '点线追踪、人物标签、环绕文字、表情拼贴与数据故障循环切换' },
    mesh: { title: 'Point Trace', name: '点线人像', description: '坐标、细线和圆环跟随人物运动' },
    tags: { title: 'Body Tags', name: '人物标签', description: '在人物轮廓内排列半透明文字标签' },
    ring: { title: 'Pixel Orbit', name: '像素剪影 · 环绕文字', description: '把主体变成方块剪影，让红色立体文字从前后穿过' },
    emoji: { title: 'Emoji Mosaic', name: '表情图案 · 轮廓填充', description: '保留人物动作，将整个人填充为密集的弹跳表情' },
    terminal: { title: 'Data Corruption', name: '数据错位 · 终端故障', description: '彩色数据流、扫描网格及随机错位包围表情主体' }
  };

  function surface(width = 1, height = 1) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function resize(canvas, width, height) {
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  function rgb(hex) {
    return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  }

  function hex(r, g, b) {
    return '#' + [r, g, b].map(n => Math.round(n).toString(16).padStart(2, '0')).join('');
  }

  function random(seed) {
    let state = seed >>> 0;
    return () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  }

  // A tiny, locally drawn animated source for initial previews and testing.
  const demoDuration = 7.8;
  function demoSource(canvas, t) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height, u = Math.min(W, H) / 720;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    const phase = t * TAU / 1.95;
    const jump = Math.max(0, Math.sin(phase)) * 160 * u;
    ctx.save();
    ctx.translate(W * (0.5 + 0.095 * Math.sin(t * 1.6)), H * 0.81 - jump);
      ctx.scale(u * 1.35, u * 1.35);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#202129';
    ctx.fillStyle = '#202129';
    const limb = (width, points) => {
      ctx.lineWidth = width;
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.stroke();
    };
    const swing = Math.sin(phase + 0.7);
    limb(34, [[-21, -109], [-38 - 30 * swing, -56], [-31 - 48 * swing, -10]]);
    limb(34, [[20, -109], [37 + 32 * swing, -60], [28 + 43 * swing, -9]]);
    limb(65, [[0, -115], [-3, -183]]);
    limb(22, [[-27, -174], [-68 - 10 * swing, -134 - 55 * Math.max(0, swing)], [-81, -120 - 65 * Math.max(0, swing)]]);
    limb(22, [[27, -174], [68 + 16 * swing, -135 - 50 * Math.max(0, -swing)], [83, -122 - 65 * Math.max(0, -swing)]]);
    ctx.beginPath();
    ctx.ellipse(-2, -234, 28, 33, -0.08, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.sample = surface();
      this.sampleContext = this.sample.getContext('2d', { willReadFrequently: true });
      this.mask = surface();
      this.fill = surface();
      this.tile = surface(96, 96);
      this.demo = surface(720, 1280);
      this.drawTile();
      this.defaultTile = this.tile;
    }

    drawTile() {
      const c = this.tile.getContext('2d');
      c.clearRect(0, 0, 96, 96);
      c.lineWidth = 4;
      c.strokeStyle = '#311d33';
      c.fillStyle = '#ffd829';
      c.beginPath(); c.arc(48, 48, 43, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#fffbea';
      for (const x of [32, 64]) {
        c.beginPath(); c.ellipse(x, 34, 13, 15, 0, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = '#311d33'; c.beginPath(); c.arc(x + 3, 36, 5, 0, TAU); c.fill(); c.fillStyle = '#fffbea';
      }
      c.fillStyle = '#4a133c';
      c.beginPath(); c.ellipse(48, 65, 23, 16, 0, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#ff729d'; c.beginPath(); c.ellipse(48, 72, 11, 6, 0, 0, TAU); c.fill();
    }

    texture(p) {
      if (p.sticker) return p.sticker;
      if (!p.emoji.trim()) return this.defaultTile;
      if (this.glyph !== p.emoji) {
        this.glyph = p.emoji;
        const glyph = typeof Intl.Segmenter === 'function'
          ? new Intl.Segmenter().segment(p.emoji.trim())[Symbol.iterator]().next().value.segment
          : Array.from(p.emoji.trim())[0];
        this.emojiTile = surface(128, 128);
        const ctx = this.emojiTile.getContext('2d');
        ctx.font = '104px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(glyph, 64, 65, 124);
      }
      return this.emojiTile;
    }

    source(video, t) {
      if (video) return video;
      demoSource(this.demo, t);
      return this.demo;
    }

    backgroundColor(source, x = null, y = null) {
      resize(this.sample, 96, 96);
      const c = this.sampleContext;
      c.clearRect(0, 0, 96, 96);
      c.drawImage(source, 0, 0, 96, 96);
      const samples = x === null ? [[3, 3], [92, 3], [3, 92], [92, 92]] : [[clamp(Math.round(x * 95), 0, 95), clamp(Math.round(y * 95), 0, 95)]];
      const colors = samples.map(([sx, sy]) => [...c.getImageData(sx, sy, 1, 1).data]);
      return hex(...[0, 1, 2].map(i => colors.map(v => v[i]).sort((a, b) => a - b)[Math.floor(colors.length / 2)]));
    }

    // Key at the desired sampling resolution. The same alpha mask is used by every preset.
    makeMask(source, p, grid) {
      const W = this.canvas.width, H = this.canvas.height;
      const w = Math.max(1, Math.round(W / Math.min(W, H) * grid));
      const h = Math.max(1, Math.round(H / Math.min(W, H) * grid));
      resize(this.sample, w, h);
      resize(this.mask, w, h);
      const c = this.sampleContext;
      c.clearRect(0, 0, w, h);
      c.drawImage(source, 0, 0, w, h);
      const input = c.getImageData(0, 0, w, h);
      const mask = this.mask.getContext('2d'), output = mask.createImageData(w, h);
      const [kr, kg, kb] = rgb(p.background);
      let left = w, top = h, right = -1, bottom = -1, covered = 0;
      for (let i = 0; i < w * h; i++) {
        const k = i * 4, r = input.data[k], g = input.data[k + 1], b = input.data[k + 2];
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        let value = Math.sqrt((r - kr) ** 2 + (g - kg) ** 2 + (b - kb) ** 2) / Math.sqrt(3);
        if (p.key === 'dark') value = 255 - lum;
        if (p.key === 'light') value = lum;
        if (this.pose) {
          const { data, width, height } = this.pose;
          const sx = Math.floor((i % w + .5) * width / w);
          const sy = Math.floor((Math.floor(i / w) + .5) * height / h);
          value = data ? data[sy * width + sx] * 255 : 0;
        }
        const alpha = clamp((value - p.tolerance + 8) / 16, 0, 1) * input.data[k + 3];
        output.data[k + 3] = alpha;
        if (alpha > 128) {
          const x = i % w, y = Math.floor(i / w);
          left = Math.min(left, x); right = Math.max(right, x);
          top = Math.min(top, y); bottom = Math.max(bottom, y);
          covered++;
        }
      }
      this.alpha = output.data;
      mask.putImageData(output, 0, 0);
      if (!covered) return null;
      return { x: left / w * W, y: top / h * H, w: (right - left + 1) / w * W, h: (bottom - top + 1) / h * H, coverage: covered / (w * h) };
    }

    paper(c, W, H, p, repeat) {
      c.fillStyle = p.backdrop;
      c.fillRect(0, 0, W, H);
      if (repeat && p.ringText.trim()) {
        const font = Math.min(W, H) * 0.12;
        c.font = `300 ${font}px Arial, sans-serif`;
        c.fillStyle = 'rgba(80,80,80,.105)';
        const phrase = p.ringText.trim() + '  ';
        const step = Math.max(font, c.measureText(phrase).width);
        for (let y = font * 0.7; y < H; y += font * .89) {
          for (let x = -step / 2; x < W; x += step) c.fillText(phrase, x, y);
        }
        c.fillStyle = '#b5b5b7';
        c.beginPath(); c.moveTo(0, H * 0.84); c.lineTo(W, H * 0.87); c.lineTo(W, H); c.lineTo(0, H); c.fill();
      }
    }

    orbit(c, W, H, bounds, p, t, front) {
      if (!bounds || !p.ringText.trim()) return;
      const letters = Array.from((p.ringText.trim() + '  ').repeat(2));
      const unit = Math.min(W, H);
      const rx = clamp(bounds.w * 1.13 * p.ringSize, unit * .23, W * .47);
      const ry = rx * .27;
      const x = clamp(bounds.x + bounds.w / 2, rx, W - rx);
      const y = bounds.y + bounds.h * .32;
      c.font = '600 100px Arial, sans-serif';
      const widths = letters.map(letter => c.measureText(letter).width / 100);
      const total = widths.reduce((sum, n) => sum + n, 0);
      const size = Math.min(unit * .17, TAU * rx / total);
      c.font = `600 ${size}px Arial, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = p.ringColor;
      const rotation = Math.PI + t * p.speed * 1.8;
      let advance = 0;
      for (let i = 0; i < letters.length; i++) {
        // Lower ellipse half is in front of the person, upper half is behind.
        const a = rotation - (advance + widths[i] / 2) / total * TAU;
        advance += widths[i];
        const depth = Math.sin(a);
        if ((depth >= 0) !== front) continue;
        c.save();
        c.translate(x + rx * Math.cos(a), y + ry * depth);
        c.rotate(-Math.cos(a) * .22);
        c.scale((front ? 1 : -1) * Math.max(.11, Math.abs(depth)), .45 + .32 * Math.abs(depth));
        c.globalAlpha = front ? 1 : .83;
        c.fillText(letters[i], 0, 0);
        c.restore();
      }
    }

    paintSubject(c, W, H, p, t, textured, bounds) {
      if (!bounds) return;
      resize(this.fill, W, H);
      const f = this.fill.getContext('2d');
      f.clearRect(0, 0, W, H);
      f.imageSmoothingEnabled = textured;
      f.drawImage(this.mask, 0, 0, W, H);
      if (textured) {
        f.globalCompositeOperation = 'source-in';
        const tile = this.texture(p);
        f.fillStyle = tile === this.defaultTile ? '#f0ae14' : '#18171c'; f.fillRect(0, 0, W, H);
        f.globalCompositeOperation = 'source-atop';
        const size = Math.min(W, H) / p.tiles;
        const phase = t * p.speed * 2;
        const offsetX = bounds.x % size;
        const offsetY = bounds.y % size;
        const firstRow = Math.floor(bounds.y / size) - 2;
        const lastRow = Math.ceil((bounds.y + bounds.h) / size) + 1;
        const firstCol = Math.floor(bounds.x / size) - 2;
        const lastCol = Math.ceil((bounds.x + bounds.w) / size) + 1;
        for (let row = firstRow; row <= lastRow; row++) {
          for (let col = firstCol; col <= lastCol; col++) {
            const x = offsetX + (col + ((row - firstRow) % 2) * .5) * size;
            const y = offsetY + row * size + Math.sin(phase + col * .9) * size * .12;
            const extent = tile === this.emojiTile ? 1.42 : 1.12;
            f.drawImage(tile, x, y, size * extent, size * extent);
          }
        }
        f.globalCompositeOperation = 'source-over';
      }
      c.drawImage(this.fill, 0, 0);
    }

    terminal(c, W, H, p, t) {
      const u = Math.min(W, H) / 720;
      const r = random(6021 + Math.floor(t * 12 * p.speed));
      const chaos = p.glitch;
      c.fillStyle = '#08070b'; c.fillRect(0, 0, W, H);
      const cell = 9 * u;
      c.strokeStyle = 'rgba(155,15,51,.24)'; c.lineWidth = Math.max(.5, u * .55);
      c.beginPath();
      for (let y = 0; y < H; y += cell) { c.moveTo(0, y); c.lineTo(W, y); }
      for (let x = 0; x < W; x += cell) { c.moveTo(x, 0); c.lineTo(x, H); }
      c.stroke();
      const chars = '0123456789ABCDEF./+*<>_';
      const code = (length) => Array.from({ length }, () => chars[Math.floor(r() * chars.length)]).join('');
      c.font = `${14 * u}px monospace`; c.textBaseline = 'top';
      for (let i = 0; i < 58 * chaos; i++) {
        const x = r() * W, y = r() * H, n = 3 + Math.floor(r() * 13);
        const rows = 1 + Math.floor(r() * 9);
        c.save(); c.translate(x, y);
        if (i % 5 === 0) c.rotate(Math.PI / 2);
        c.fillStyle = `rgba(27,92,91,${.23 + r() * .42})`;
        c.fillRect(-3 * u, -2 * u, n * 8.8 * u, rows * 14 * u + 4 * u);
        c.fillStyle = i % 4 === 0 ? '#f7c44a' : '#56afa1';
        for (let j = 0; j < rows; j++) c.fillText(code(n), 0, j * 14 * u);
        c.fillStyle = '#fbc865'; c.fillRect(-3 * u, -2 * u, (4 + r() * 11) * u, 8 * u);
        c.restore();
      }
      for (let i = 0; i < 130 * chaos; i++) {
        c.fillStyle = ['#fa3768', '#3ad49b', '#3d52cc', '#e4bd38'][Math.floor(r() * 4)];
        c.globalAlpha = .25 + r() * .55;
        c.fillRect(r() * W, r() * H, (2 + r() * 28) * u, (1 + r() * 4) * u);
      }
      c.globalAlpha = 1;
    }

    render(video, p, t, original = false) {
      const { canvas } = this, W = canvas.width, H = canvas.height, c = canvas.getContext('2d');
      const source = p.layers && !video ? LayerLab.demo(t,p) : this.source(video, t);
      c.clearRect(0, 0, W, H);
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      if (original) { c.drawImage(source, 0, 0, W, H); return null; }
      if (p.layers) { LayerLab.draw(c,source,p.layers,t,p.duration); return null; }
      const cycle = (t * p.speed % demoDuration + demoDuration) % demoDuration;
      const cuts = [[2.05, 'mesh'], [3.25, 'tags'], [4.8, 'ring'], [5.65, 'emoji'], [7.1, 'terminal'], [demoDuration, 'emoji']];
      const preset = p.preset === 'sequence' ? cuts.find(([end]) => cycle < end)[1] : p.preset;
      this.pose = video && p.key === 'person' && p.detector ? BodyFX.detect(this, video, p.detector, t) : null;
      const textured = preset !== 'ring';
      const bounds = this.makeMask(source, p, textured ? Math.max(100, p.tiles * 5) : p.pixel);
      if (preset === 'tags' || preset === 'mesh') {
        c.save();
        if (p.overlay === 'video') {
          const squeeze = p.preset === 'sequence' && preset === 'mesh'
            ? Math.max(0, 1 - Math.abs(cycle - 1.9) / .15) ** 2 : 0;
          if (squeeze) {
            c.fillStyle = '#111013';
            c.fillRect(0, 0, W, H);
          }
          const inset = H * .3 * squeeze;
          c.drawImage(source, 0, inset, W, H - 2 * inset);
        }
        else {
          c.fillStyle = p.backdrop;
          c.fillRect(0, 0, W, H);
          if (p.overlay === 'silhouette') c.drawImage(this.mask, 0, 0, W, H);
        }
        if (bounds) {
          const draw = preset === 'mesh' ? BodyFX.mesh : BodyFX.tags;
          draw(c, this, bounds, p, t * p.speed, random(128));
        }
        c.restore();
        return bounds;
      }
      if (preset === 'terminal') this.terminal(c, W, H, p, t);
      else this.paper(c, W, H, p, preset === 'ring');
      if (!textured) this.orbit(c, W, H, bounds, p, t, false);
      this.paintSubject(c, W, H, p, t, textured, bounds);
      if (!textured) this.orbit(c, W, H, bounds, p, t, true);
      if (preset === 'terminal') {
        c.fillStyle = 'rgba(0,0,0,.18)';
        const gap = Math.max(3, Math.round(Math.min(W, H) / 240));
        for (let y = 0; y < H; y += gap) c.fillRect(0, y, W, 1);
      }
      return bounds;
    }
  }

  return { Renderer, defaults, presets, demoDuration, demoSource, resize };
})();
