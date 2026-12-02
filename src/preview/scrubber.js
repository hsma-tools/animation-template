// Timeline scrubber: scene bands, clips coloured by status, cue ticks, playhead.

const COLORS = { ok: '#35c48a', stale: '#ffb347', missing: '#56647a' };

export function createScrubber(canvas, { onSeek }) {
  let layout = null;
  let t = 0;
  let range = null;

  const toTime = (e) => {
    const r = canvas.getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * (layout?.total || 0);
  };
  let dragging = false;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    onSeek(toTime(e));
  });
  canvas.addEventListener('pointermove', (e) => dragging && onSeek(toTime(e)));
  canvas.addEventListener('pointerup', () => (dragging = false));

  function draw() {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#0b121d';
    g.fillRect(0, 0, w, h);
    if (!layout) return;
    const x = (s) => (s / layout.total) * w;

    layout.scenes.forEach((s, i) => {
      g.fillStyle = i % 2 ? '#152033' : '#101a2a';
      g.fillRect(x(s.start), 0, x(s.end) - x(s.start), h);
      g.fillStyle = '#7d8ba0';
      g.font = '11px Segoe UI, sans-serif';
      if (x(s.end) - x(s.start) > 18) g.fillText(String(i + 1), x(s.start) + 4, 13);
    });

    if (range) {
      g.fillStyle = '#3d8bfd33';
      g.fillRect(x(range.from), 0, x(range.to) - x(range.from), h);
    }

    for (const c of layout.clips) {
      g.fillStyle = COLORS[c.status];
      g.globalAlpha = c.status === 'ok' && !c.aligned ? 0.55 : 1;
      g.fillRect(x(c.start), 20, Math.max(1, x(c.end) - x(c.start)), 14);
      g.globalAlpha = 1;
    }

    g.fillStyle = '#e0459b';
    for (const ct of Object.values(layout.cues)) g.fillRect(Math.round(x(ct)), 38, 1.5, h - 42);

    g.fillStyle = '#ff5a5a';
    g.fillRect(Math.round(x(t)) - 1, 0, 2, h);
  }

  window.addEventListener('resize', draw);
  return {
    setLayout(l) {
      layout = l;
      draw();
    },
    setTime(time) {
      t = time;
      draw();
    },
    setRange(r) {
      range = r;
      draw();
    },
  };
}
