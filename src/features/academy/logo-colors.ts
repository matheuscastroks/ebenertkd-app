/** Agrupa variações de antialiasing e evita que o fundo domine a paleta. */
export function logoColors(pixels: Uint8ClampedArray) {
  const groups = new Map<number, { count: number; rgb: number[] }>();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 160) continue;
    const [r, g, b] = pixels.subarray(i, i + 3);
    if (Math.min(r, g, b) > 235) continue;
    const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
    const group = groups.get(key) ?? { count: 0, rgb: [0, 0, 0] };
    group.count++;
    group.rgb[0] += r;
    group.rgb[1] += g;
    group.rgb[2] += b;
    groups.set(key, group);
  }
  const candidates = Array.from(groups.values(), ({ count, rgb }) => {
    const color = rgb.map((value) => Math.round(value / count));
    const chroma = Math.max(...color) - Math.min(...color);
    return { color, score: count * (0.1 + chroma / 100) };
  }).sort((a, b) => b.score - a.score);
  const selected: number[][] = [];
  for (const { color } of candidates) {
    if (selected.some((other) => Math.hypot(...color.map((v, i) => v - other[i])) < 78)) continue;
    selected.push(color);
    if (selected.length === 4) break;
  }
  return selected.map((rgb) => "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join(""));
}
