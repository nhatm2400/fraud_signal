/** Neutral center, outward edge normals; computed only after resize, never per frame. */
export function makeDisplacementMap(
  width: number,
  height: number,
  radius: number,
  bezel: number,
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4);
  const r = Math.min(radius, width / 2, height / 2);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const cx = Math.max(r, Math.min(width - r, x));
      const cy = Math.max(r, Math.min(height - r, y));
      let dx = x - cx,
        dy = y - cy,
        distance: number;
      if (dx || dy) {
        const length = Math.hypot(dx, dy);
        distance = r - length;
        dx /= length;
        dy /= length;
      } else {
        const edges = [x, width - 1 - x, y, height - 1 - y];
        distance = Math.min(...edges);
        const edge = edges.indexOf(distance);
        dx = edge === 0 ? -1 : edge === 1 ? 1 : 0;
        dy = edge === 2 ? -1 : edge === 3 ? 1 : 0;
      }
      const strength =
        distance >= 0 && distance < bezel ? (1 - distance / bezel) * 60 : 0;
      const i = (y * width + x) * 4;
      data[i] = 128 + dx * strength;
      data[i + 1] = 128 + dy * strength;
      data[i + 2] = 128;
      data[i + 3] = 255;
    }
  return new ImageData(data, width, height);
}
