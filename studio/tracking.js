window.BodyFX = (() => {
  const runtime = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304';
  const model = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
  let pending;
  function prepare() {
    if (!pending) pending = (async () => {
      const { FilesetResolver, PoseLandmarker } = await import(runtime + '/vision_bundle.mjs');
      const vision = await FilesetResolver.forVisionTasks(runtime + '/wasm');
      return PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: model },
        runningMode: 'IMAGE', outputSegmentationMasks: true,
        minPoseDetectionConfidence: .35, minPosePresenceConfidence: .35
      });
    })().catch(error => { pending = null; throw error; });
    return pending;
  }

  // Inference uses a bounded frame, independent of preview and export resolution.
  function detect(renderer, source, detector, time) {
    if (renderer.motion) return renderer.motion(time);
    const frame = Math.floor(time * 15);
    if (renderer.lastPose?.source === source && renderer.lastPose.frame === frame) return renderer.lastPose;
    const canvas = renderer.poseCanvas ||= document.createElement('canvas');
    const ratio = 384 / Math.max(source.videoWidth, source.videoHeight);
    canvas.width = Math.max(1, Math.round(source.videoWidth * ratio));
    canvas.height = Math.max(1, Math.round(source.videoHeight * ratio));
    canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
    const result = detector.detect(canvas);
    try {
      const mask = result.segmentationMasks?.[0];
      renderer.lastPose = { source, frame, points: result.landmarks[0] || [],
        data: mask?.getAsFloat32Array().slice(), width: mask?.width, height: mask?.height };
      return renderer.lastPose;
    } finally { result.close(); }
  }

  function anchors(renderer, bounds, spacing, rng) {
    const { width, height } = renderer.canvas;
    const mask = renderer.mask;
    const pixels = renderer.alpha;
    const points = [];
    const step = Math.max(spacing, Math.sqrt(bounds.w * bounds.h / 3600));
    for (let row = 0; row * step < bounds.h; row++) {
      for (let col = 0; col * step < bounds.w; col++) {
        const x = bounds.x + (col + .25 + .45 * (row % 2) + rng() * .3) * step;
        const y = bounds.y + (row + .25 + rng() * .5) * step;
        if (x >= width || y >= height) continue;
        const index = Math.floor(y / height * mask.height) * mask.width + Math.floor(x / width * mask.width);
        if (pixels[index * 4 + 3] > 128) points.push({ x, y, id: row * 4096 + col });
      }
    }
    return points;
  }

  function tags(c, renderer, bounds, p, time, rng) {
    const unit = Math.min(c.canvas.width, c.canvas.height);
    const size = unit * p.tagSize / 720;
    const words = p.tagText.split(/[，,|\n]/).map(s => s.trim()).filter(Boolean);
    const points = anchors(renderer, bounds, size * 1.33 / Math.sqrt(p.tagDensity), rng);
    const tick = Math.floor(time * 6);
    c.font = '500 ' + size + 'px Consolas, monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const rowEnds = new Map();
    for (const { x, y, id } of points) {
      const row = Math.floor(id / 4096);
      const seed = Math.imul(id + 33, 2654435761) >>> 0;
      const number = String(10 + ((seed + tick * 137) % (seed % 3 ? 9990 : 990)));
      const label = words.length ? words[seed % words.length].replaceAll('#', number) : number;
      const w = Math.min(c.measureText(label).width + size * .95, unit * .34);
      if (x < (rowEnds.get(row) || 0)) continue;
      rowEnds.set(row, x + w * .84);
      const h = size * 1.35;
      const cx = Math.min(c.canvas.width - w / 2, Math.max(w / 2, x));
      c.fillStyle = p.tagBg;
      c.globalAlpha = p.tagOpacity;
      c.beginPath();
      c.roundRect(cx - w / 2, y - h / 2, w, h, p.tagShape === 'pill' ? h / 2 : p.tagShape === 'round' ? h * .22 : 0);
      c.fill();
      c.globalAlpha = 1;
      c.fillStyle = p.tagColor;
      c.fillText(label, cx, y, w - size * .65);
    }
  }

  function mesh(c, renderer, bounds, p, time, rng) {
    const W = c.canvas.width, H = c.canvas.height, u = Math.min(W, H) / 720;
    const step = Math.sqrt(bounds.coverage * W * H / p.nodes);
    const points = anchors(renderer, bounds, Math.max(step, 4 * u), rng);
    const joints = renderer.pose?.points || [];
    const focus = [0, 15, 16, 27, 28].map(i => joints[i]).filter(pt => pt && pt.visibility > .35)
      .map(pt => ({ x: pt.x * W, y: pt.y * H }));
    if (!focus.length && points.length) {
      for (const fraction of [.04, .41, .58, .94]) focus.push(points[Math.floor(points.length * fraction)]);
    }
    for (const center of focus) {
      for (let i = 0; i < 7; i++) {
        const angle = rng() * Math.PI * 2 + time * .4;
        const radius = rng() * Math.min(bounds.h * .052, u * 32);
        points.push({ x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius });
      }
    }
    c.strokeStyle = c.fillStyle = p.meshColor;
    c.lineWidth = Math.max(.6, u * 1.15);
    c.font = (u * 12) + 'px Consolas, monospace';
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.beginPath();
    points.forEach((a, i) => {
      let closest, second, firstDist = Infinity, secondDist = Infinity;
      for (let j = 0; j < i; j++) {
        const b = points[j], d = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
        if (d < firstDist) {
          second = closest; secondDist = firstDist; closest = b; firstDist = d;
        } else if (d < secondDist) { second = b; secondDist = d; }
      }
      for (const b of [closest, second]) if (b) { c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); }
    });
    for (let i = 1; i < focus.length; i++) {
      c.moveTo(focus[i - 1].x, focus[i - 1].y);
      c.lineTo(focus[i].x, focus[i].y);
    }
    c.globalAlpha = .67; c.stroke();
    points.forEach(({ x, y }, i) => {
      c.globalAlpha = .95;
      c.beginPath(); c.arc(x, y, u * (1.4 + rng() * 2), 0, Math.PI * 2); c.fill();
      if (i % 3 === 0) {
        const value = (Math.floor(time * 12) * 17 + i * 19) % 97;
        c.fillText('x:' + Math.round(x / W * 2160) + ' y:' + Math.round(y / H * 3840) + '·' + value, x, y - 7 * u);
      }
    });
    for (let i = 0; i < p.rings && points.length; i++) {
      const a = points[Math.floor((i + .5) * points.length / p.rings)];
      c.beginPath();
      c.arc(a.x, a.y, u * (10 + 13 * (i % 3) + 5 * Math.sin(time * 4 + i)), 0, Math.PI * 2);
      c.stroke();
    }
  }

  // Cache small masks for real-time recording, with a fixed total memory budget.
  async function analyze(clip, renderer, detector, signal, progress) {
    const rate = 15;
    const count = Math.ceil(clip.duration * rate);
    const scale = Math.min(240 / Math.max(clip.videoWidth, clip.videoHeight),
      Math.sqrt(96000000 / count / clip.videoWidth / clip.videoHeight));
    const width = Math.round(clip.videoWidth * scale);
    const height = Math.round(clip.videoHeight * scale);
    if (Math.min(width, height) < 64) return;
    const frames = [];
    for (let i = 0; i < count; i++) {
      signal.throwIfAborted();
      if (i) await new Promise((resolve, reject) => {
        const timer = setTimeout(() => finish(Error('视频定位超时，请重试')), 15000);
        function finish(error) {
          clearTimeout(timer);
          signal.removeEventListener('abort', cancel);
          clip.onseeked = clip.onerror = null;
          if (error) reject(error);
          else resolve();
        }
        const cancel = () => finish(Error('已取消'));
        signal.addEventListener('abort', cancel, { once: true });
        clip.onseeked = () => finish();
        clip.onerror = () => finish(Error('视频解码失败'));
        clip.currentTime = i / rate;
      });
      const pose = detect(renderer, clip, detector, (i + .1) / rate);
      const data = new Uint8Array(width * height);
      if (pose.data) {
        for (let y = 0; y < height; y++) {
          const row = Math.floor(y * pose.height / height) * pose.width;
          for (let x = 0; x < width; x++) {
            data[y * width + x] = Math.round(255 * pose.data[row + Math.floor(x * pose.width / width)]);
          }
        }
      }
      frames.push({ data, points: pose.points });
      progress(i + 1, count);
    }
    const data = new Float32Array(width * height);
    renderer.motion = time => {
      const pos = Math.min(count - 1, time * rate);
      const index = Math.floor(pos), mix = pos - index;
      const a = frames[index], b = frames[Math.min(count - 1, index + 1)];
      for (let k = 0; k < data.length; k++) data[k] = (a.data[k] * (1 - mix) + b.data[k] * mix) / 255;
      return { width, height, data, points: mix < .5 ? a.points : b.points };
    };
    clip.currentTime = 0;
  }

  return { prepare, detect, mesh, tags, analyze };
})();
