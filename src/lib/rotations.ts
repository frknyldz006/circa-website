import type { ShiftId } from './engine';

export type Rotation = { id: string; label: string; desc: string; pattern: ShiftId[] };

const rep = (id: ShiftId, n: number): ShiftId[] => Array.from({ length: n }, () => id);

/** Common shift rotations; applied day by day from a chosen start date. */
export const ROTATIONS: Rotation[] = [
  {
    id: 'weekly',
    label: 'Haftalık dönüşüm',
    desc: '1 hafta gündüz, 1 hafta akşam, 1 hafta gece',
    pattern: [...rep('day', 5), 'off', 'off', ...rep('evening', 5), 'off', 'off', ...rep('night', 5), 'off', 'off'],
  },
  {
    id: '2d2n4o',
    label: '2 gündüz · 2 gece · 4 izin',
    desc: '12 saatlik nöbet, 8 günde bir tekrar',
    pattern: ['longDay', 'longDay', 'longNight', 'longNight', 'off', 'off', 'off', 'off'],
  },
  {
    id: '4on4off',
    label: '4 çalış · 4 izin',
    desc: '12 saatlik gündüz, 8 günde bir tekrar',
    pattern: [...rep('longDay', 4), ...rep('off', 4)],
  },
  {
    id: 'panama',
    label: '2-2-3 düzeni',
    desc: '12 saatlik, 2 hafta gündüz + 2 hafta gece',
    pattern: [
      'longDay', 'longDay', 'off', 'off', 'longDay', 'longDay', 'longDay',
      'off', 'off', 'longDay', 'longDay', 'off', 'off', 'off',
      'longNight', 'longNight', 'off', 'off', 'longNight', 'longNight', 'longNight',
      'off', 'off', 'longNight', 'longNight', 'off', 'off', 'off',
    ],
  },
  {
    id: 'nights43',
    label: '4 gece · 3 izin',
    desc: 'Sadece gece çalışanlar için',
    pattern: [...rep('night', 4), ...rep('off', 3)],
  },
  {
    id: '5on2off',
    label: 'Hafta içi gündüz',
    desc: '5 gün gündüz, hafta sonu izin',
    pattern: [...rep('day', 5), 'off', 'off'],
  },
];
