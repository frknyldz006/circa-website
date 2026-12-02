// Shared CIRCA mark geometry (unit square 0..1). Used by the in-app <Logo/>
// and by scripts/make-icons.js to render the app icons.
export type Dot = { x: number; y: number; r: number; kind: 'moon' | 'tick' | 'tickMajor' | 'sun' };

export function logoDots(): Dot[] {
  const dots: Dot[] = [];
  const step = 0.042;
  const C = { x: 0.5, y: 0.5, r: 0.3 };
  const cut = { x: 0.63, y: 0.4, r: 0.255 };
  for (let y = step / 2; y < 1; y += step) {
    for (let x = step / 2; x < 1; x += step) {
      const dc = Math.hypot(x - C.x, y - C.y);
      const dk = Math.hypot(x - cut.x, y - cut.y);
      if (dc > C.r || dk < cut.r) continue;
      const t = Math.min(1, (dk - cut.r) / 0.16); // halftone: fuller toward outer rim
      dots.push({ x, y, r: step * (0.16 + 0.26 * t), kind: 'moon' });
    }
  }
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2 - Math.PI / 2;
    const major = i % 12 === 0;
    dots.push({ x: 0.5 + 0.43 * Math.cos(a), y: 0.5 + 0.43 * Math.sin(a), r: major ? 0.011 : 0.0055, kind: major ? 'tickMajor' : 'tick' });
  }
  dots.push({ x: 0.735, y: 0.285, r: 0.042, kind: 'sun' });
  return dots;
}
