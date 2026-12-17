import type { GestureInfo } from '@/services/api/types';

// Decorative cycle colours. A curve's shape (not its hue) identifies the method.
const palettes = [
  ['#90f1d6', '#13e8cb', '#419dfc', '#d4f797', '#baffed'],
  ['#cdb5ff', '#6650ff', '#bf78ff', '#ff93ca', '#e2cfff'],
  ['#ffba84', '#ff4b50', '#ff982d', '#ffd2ad', '#ffe3ac'],
  ['#96d9ff', '#295aff', '#27d3ff', '#a48fff', '#b5e6ff'],
] as const;
const tau = 2 * Math.PI;
const tint = (color: string, amount: number) =>
  color +
  Math.round(Math.min(1, amount) * 255)
    .toString(16)
    .padStart(2, '0');

function mix(a: string, b: string, t: number) {
  let color = '#';
  for (const offset of [1, 3, 5]) {
    const x = parseInt(a.slice(offset, offset + 2), 16);
    const y = parseInt(b.slice(offset, offset + 2), 16);
    color += Math.round(x + (y - x) * t)
      .toString(16)
      .padStart(2, '0');
  }
  return color;
}

/**
 * Outer angle is ordinal, inner angle is elapsed time. The same two endpoints
 * become horizontal scales when the circle opens. Geometry is resolution
 * independent so playback and resizing reuse the expensive part.
 */
export function compose(gestures: readonly GestureInfo[], end: number, cycle: number) {
  const palette = palettes[cycle % palettes.length]!;
  const start = gestures[0]?.TimeStamp ?? end;
  const duration = Math.max(1, end - start);
  const threads = gestures.map((gesture, i) => {
    const order = (i + 0.5) / gestures.length;
    const elapsed = gesture.TimeStamp - start;
    const time = elapsed / duration;
    const a = tau * (order - 0.25);
    const b = tau * (time - 0.25);
    const x = Math.cos(a),
      y = Math.sin(a),
      r = Math.cos(b),
      s = Math.sin(b);
    const curve = gesture.GestureType === 2 ? 0.5 : gesture.GestureType === 1 ? 1.1 : 1.45;
    const color = mix(
      mix(palette[1], palette[2], 0.5 - 0.5 * Math.cos((time + order) * tau * 0.825)),
      palette[3],
      0.48 + 0.48 * Math.sin(2 * a + 1.1 * b),
    );
    return {
      order,
      time,
      elapsed,
      color,
      address: gesture.BidderAddr.toLowerCase(),
      turn: gesture.GestureType === 2 ? 0.255 : 0.6,
      x,
      y,
      cx: x * 0.35 - y * 0.76 * curve,
      cy: y * 0.35 + x * 0.76 * curve,
      dx: r * 0.01 - s * 0.77 * curve,
      dy: s * 0.01 + r * 0.77 * curve,
      u: r * 0.81,
      v: s * 0.81,
    };
  });
  return { threads, palette, duration };
}

type Scene = ReturnType<typeof compose>;
type Brush = CanvasRenderingContext2D;

function dot(c: Brush, x: number, y: number, r: number, color: string) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = color;
  c.fill();
}

function line(c: Brush, x: number, y: number, u: number, v: number, color: string, width: number) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function haze(c: Brush, x: number, y: number, r: number, color: string, strength: number) {
  const glow = c.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, tint(color, strength));
  glow.addColorStop(0.28, tint(color, strength * 0.38));
  glow.addColorStop(1, tint(color, 0));
  c.fillStyle = glow;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

function star(c: Brush, x: number, y: number, palette: Scene['palette'], scale: number) {
  haze(c, x, y, 16 * scale, palette[2], 0.7);
  haze(c, x, y, 5 * scale, palette[4], 0.65);
  dot(c, x, y, 1.34 * scale, '#ffffff');
  line(c, x - 7 * scale, y, x + 7 * scale, y, palette[4], 0.47);
  line(c, x, y - 7 * scale, x, y + 7 * scale, palette[4], 0.47);
}

interface Painting {
  elapsed?: number;
  address?: string;
  index?: number;
  /** 0 = radial, 1 = unfolded. */
  unfold?: number;
}

export function paint(
  canvas: HTMLCanvasElement,
  { threads, duration, palette }: Scene,
  { elapsed = duration, address, index, unfold = 0 }: Painting,
) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const scale = Math.min(3, Math.max(2, window.devicePixelRatio * 1.4), 4096 / Math.max(w, h));
  if (canvas.width !== Math.round(w * scale)) canvas.width = Math.round(w * scale);
  if (canvas.height !== Math.round(h * scale)) canvas.height = Math.round(h * scale);
  const c = canvas.getContext('2d');
  if (!c) return;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.clearRect(0, 0, w, h);
  const m = w / 2,
    n = h / 2,
    size = Math.min(w, h),
    radius = size * 0.41;
  const mobile = w < 520;
  const color = palette[4];
  const radial = 1 - unfold;
  c.globalCompositeOperation = 'lighter';
  if (radial > 0) {
    haze(c, m, n, size / 2, palette[2], 0.1 * radial);
    if (size > 78) {
      const start = radius + size * 0.023;
      for (let k = 0; k < 120; k++) {
        const angle = (k / 120) * tau,
          x = Math.cos(angle),
          y = Math.sin(angle);
        const end = start + (k % 10 === 0 ? 0.021 : k % 5 === 0 ? 0.011 : 0.006) * size;
        line(
          c,
          m + x * start,
          n + y * start,
          m + x * end,
          n + y * end,
          tint(color, (k % 10 === 0 ? 0.75 : 0.37) * radial),
          0.58,
        );
        if (k % 30 === 0)
          dot(c, m + x * (end + 3), n + y * (end + 3), 0.86, tint(color, 0.77 * radial));
      }
    }
    for (const ratio of [1, 0.81]) {
      c.beginPath();
      c.arc(m, n, radius * ratio, 0, tau);
      c.strokeStyle = tint(color, 0.49 * ratio * radial);
      c.lineWidth = 0.5;
      c.stroke();
    }
  }

  const selected = address?.toLowerCase();
  const count = selected ? threads.filter((t) => t.address === selected).length : 0;
  const intensity = selected ? Math.max(1.18, 5.1 / Math.sqrt(1 + count / 24)) : 1;
  const exposure = 1.06 * Math.min(7, 1000 / threads.length);
  const height = h - 18;
  const length = w - 12;
  const render = (i: number, highlight: boolean) => {
    const t = threads[i]!;
    const active =
      (index == null ? t.elapsed <= elapsed : i <= index) && (!selected || t.address === selected);
    const top = 6 + length * t.order,
      bottom = 6 + length * t.time;
    const x = (m + radius * t.x) * radial + top * unfold;
    const y = (n + radius * t.y) * radial + 6 * unfold;
    const u = (m + radius * t.u) * radial + bottom * unfold;
    const v = (n + radius * t.v) * radial + (height + 6) * unfold;
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(
      (m + radius * t.cx) * radial + top * unfold,
      (n + radius * t.cy) * radial + (6 + t.turn * height) * unfold,
      (m + radius * t.dx) * radial + bottom * unfold,
      (n + radius * t.dy) * radial + (6 + (1 - t.turn) * height) * unfold,
      u,
      v,
    );
    const strength =
      index == null
        ? (i % 17 === 0 ? 0.42 : 0.114) * Math.pow(size / 220, 0.64) * (active ? intensity : 0.05)
        : (active ? 0.16 : 0.043) *
          (i % 23 === 0 ? 2.5 : 1) *
          (radial * 0.79 + unfold * Math.pow(w / 850, 0.52));
    c.strokeStyle = highlight ? '#fffefb' : tint(t.color, exposure * strength);
    c.lineWidth = highlight ? 1.5 : selected && active ? 0.69 : 0.38 + unfold * 0.18;
    c.stroke();
    if (highlight) {
      star(c, x, y, palette, 0.97);
      star(c, u, v, palette, 0.97);
      dot(c, x, y, 2.6, '#ffffff');
      dot(c, u, v, 2.6, '#ffffff');
    } else if (active && index == null) {
      dot(c, u, v, 0.47, tint(t.color, 0.46));
      if (i % 31 === 2) dot(c, x, y, 0.65, tint(color, 0.82));
    }
  };
  for (let i = 0; i < threads.length; i++) render(i, false);
  if (index != null) render(index, true);
  const clock = tau * (Math.min(1, elapsed / duration) - 0.25);
  if (index == null) {
    star(
      c,
      m + 0.81 * radius * Math.cos(clock),
      n + 0.81 * radius * Math.sin(clock),
      palette,
      Math.min(1.3, size / 165),
    );
  } else if (!unfold) {
    c.beginPath();
    c.arc(m, n, radius * 0.81, -tau / 4, clock);
    c.strokeStyle = palette[0];
    c.lineWidth = 1.3;
    c.stroke();
  } else {
    for (const y of [6, height + 6]) {
      line(c, 6, y, w - 6, y, tint(color, 0.45 * unfold), 0.8);
      const ticks = mobile ? 36 : 72;
      for (let k = 0; k <= ticks; k++) {
        const x = 6 + (length * k) / ticks;
        line(c, x, y, x, y + (y === 6 ? -1 : 1) * (k % 6 ? 2 : 5), tint(color, 0.6 * unfold), 0.6);
      }
    }
  }
  c.globalCompositeOperation = 'source-over';
}
