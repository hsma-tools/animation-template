// Tiny SVG helpers. Nothing runs at import time, so Node can import scene modules safely.

export const NS = 'http://www.w3.org/2000/svg';
export const W = 1920;
export const H = 1080;

/** el('rect', { x: 0, width: 10, fill: 'red' }, parent) */
export function el(tag, attrs = {}, parent) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    if (k === 'text') node.textContent = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else node.setAttribute(k, String(v));
  }
  if (parent) parent.appendChild(node);
  return node;
}

export function group(parent, attrs = {}) {
  return el('g', attrs, parent);
}

/** Multi-line text. `str` may contain \n; long lines wrap at maxChars. */
export function text(parent, str, { x = 0, y = 0, size = 40, lineHeight = 1.25, maxChars = 0, anchor = 'middle', ...attrs } = {}) {
  const t = el('text', { x, y, 'font-size': size, 'text-anchor': anchor, ...attrs }, parent);
  const lines = [];
  for (const para of String(str).split('\n')) {
    if (!maxChars) {
      lines.push(para);
      continue;
    }
    let line = '';
    for (const word of para.split(' ')) {
      if (line && (line + ' ' + word).length > maxChars) {
        lines.push(line);
        line = word;
      } else line = line ? line + ' ' + word : word;
    }
    lines.push(line);
  }
  lines.forEach((ln, i) => {
    el('tspan', { x, dy: i === 0 ? 0 : size * lineHeight, text: ln }, t);
  });
  return t;
}

/**
 * Place an element's transform origin at its own centre (for scale/rotate tweens).
 * GSAP resolves SVG percentages against the element's bounding box itself; adding the CSS
 * transform-box: fill-box as well shifts the origin twice whenever the end scale isn't 1.
 */
export const centre = { transformOrigin: '50% 50%' };
