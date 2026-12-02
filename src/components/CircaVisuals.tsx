import React, { memo, useMemo } from 'react';
import { DAY, HOUR } from '../lib/dates';
import type { PlanEvent } from '../lib/engine';
import { logoDots } from '../lib/logo';

const LOGO_DOTS = logoDots();

/** Exact CIRCA mark from shift-sleep: dot-halftone crescent, orange sun, 48-tick ring. */
export const CircaLogoMark = memo(function CircaLogoMark({
  size = 40,
  fg = 'currentColor',
  tickColor = 'var(--g1)',
  ring = true,
}: {
  size?: number;
  fg?: string;
  tickColor?: string;
  ring?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {LOGO_DOTS.filter((d) => ring || (d.kind !== 'tick' && d.kind !== 'tickMajor')).map((d, i) => (
        <circle
          key={i}
          cx={d.x * size}
          cy={d.y * size}
          r={d.r * size}
          fill={d.kind === 'sun' ? 'var(--orange)' : d.kind === 'tick' ? tickColor : fg}
        />
      ))}
    </svg>
  );
});

/** Exact 24h Circadian Dial from shift-sleep/src/components/Dial.tsx */
export const CircaDial = memo(function CircaDial({
  events,
  dayStart,
  now,
  size = 248,
}: {
  events: PlanEvent[];
  dayStart: number;
  now?: number;
  size?: number;
}) {
  const cx = size / 2;
  const R = size / 2 - 16;
  const ang = (t: number) => ((t - dayStart) / DAY) * 2 * Math.PI - Math.PI / 2;
  const pt = (a: number, r: number): [number, number] => [cx + r * Math.cos(a), cx + r * Math.sin(a)];

  const arc = (t0: number, t1: number, r: number) => {
    const a0 = ang(Math.max(t0, dayStart));
    const a1 = ang(Math.min(t1, dayStart + DAY - 1));
    if (a1 <= a0) return null;
    const [x0, y0] = pt(a0, r);
    const [x1, y1] = pt(a1, r);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };

  const inDay = useMemo(
    () => events.filter((e) => e.end > dayStart && e.start < dayStart + DAY),
    [events, dayStart],
  );

  const ticks = useMemo(
    () =>
      Array.from({ length: 96 }, (_, i) => {
        const a = (i / 96) * 2 * Math.PI - Math.PI / 2;
        const major = i % 12 === 0;
        const [x, y] = [cx + (R + 10) * Math.cos(a), cx + (R + 10) * Math.sin(a)];
        return { i, x, y, major };
      }),
    [cx, R],
  );

  let nowMark: React.ReactNode = null;
  if (now !== undefined && now >= dayStart && now < dayStart + DAY) {
    const a = ang(now);
    const [x0, y0] = pt(a, R - 15);
    const [x1, y1] = pt(a, R + 11);
    nowMark = (
      <g>
        <line
          x1={x0}
          y1={y0}
          x2={x1}
          y2={y1}
          stroke="var(--orange)"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        <circle cx={x1} cy={y1} r={4.2} fill="var(--surface)" stroke="var(--orange)" strokeWidth={2} />
      </g>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="24 saatlik sirkadiyen uyku kadranı"
      style={{ display: 'block', overflow: 'visible' }}
    >
      {ticks.map((t) => (
        <circle
          key={t.i}
          cx={t.x}
          cy={t.y}
          r={t.major ? 1.7 : 0.85}
          fill={t.major ? 'var(--ink)' : 'var(--g3)'}
        />
      ))}

      {/* Base 24h track */}
      <circle cx={cx} cy={cx} r={R} stroke="var(--g4)" strokeWidth={11} fill="none" />

      {/* Work arcs (dotted) */}
      {inDay
        .filter((e) => e.type === 'work')
        .map((e) => {
          const d = arc(e.start, e.end, R);
          return d ? (
            <path
              key={e.id}
              d={d}
              stroke="var(--g2)"
              strokeWidth={11}
              strokeDasharray="1.2 4.6"
              strokeLinecap="round"
              fill="none"
            />
          ) : null;
        })}

      {/* Sleep and nap arcs */}
      {inDay
        .filter((e) => e.type === 'sleep' || e.type === 'nap')
        .map((e) => {
          const d = arc(e.start, e.end, R);
          return d ? (
            <path
              key={e.id}
              d={d}
              stroke={e.type === 'nap' ? 'var(--g1)' : 'var(--ink)'}
              strokeWidth={11}
              strokeLinecap="round"
              fill="none"
            />
          ) : null;
        })}

      {/* Light (orange) and dark/sunglasses (grey) inner ring */}
      {inDay
        .filter((e) => e.type === 'light' || e.type === 'dark')
        .map((e) => {
          const d = arc(e.start, Math.max(e.end, e.start + 0.25 * HOUR), R - 14);
          return d ? (
            <path
              key={e.id}
              d={d}
              stroke={e.type === 'light' ? 'var(--orange)' : 'var(--g2)'}
              strokeWidth={3.2}
              strokeLinecap="round"
              fill="none"
            />
          ) : null;
        })}

      {/* Caffeine cutoff dot */}
      {inDay
        .filter((e) => e.type === 'caffeine')
        .map((e) => {
          const [x, y] = pt(ang(e.start), R - 14);
          return <circle key={e.id} cx={x} cy={y} r={4} fill="var(--red)" />;
        })}

      {/* Cardinal hours */}
      {[0, 6, 12, 18].map((h) => {
        const a = (h / 24) * 2 * Math.PI - Math.PI / 2;
        const labelInset = size < 210 ? 22 : 27;
        const [x, y] = pt(a, R - labelInset);
        return (
          <text
            key={h}
            x={x}
            y={y + 3.2}
            fontSize={size < 210 ? 8.5 : 10}
            fontWeight={500}
            fill="var(--g2)"
            textAnchor="middle"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {`${h}`.padStart(2, '0')}
          </text>
        );
      })}

      {nowMark}
    </svg>
  );
});

/** Stacked dot-matrix column chart from shift-sleep/src/components/Dots.tsx */
export const DotBars = memo(function DotBars({
  values,
  max,
  rows = 9,
  width = 160,
  height = 72,
  highlight,
}: {
  values: number[];
  max: number;
  rows?: number;
  width?: number;
  height?: number;
  highlight?: number;
}) {
  const cols = values.length;
  const cw = width / cols;
  const rh = height / rows;
  const r = Math.min(cw, rh) * 0.24;

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ display: 'block' }} aria-hidden="true">
      {values.map((v, c) => {
        const lit = Math.round((Math.max(0, Math.min(v, max)) / max) * rows);
        return Array.from({ length: rows }, (_, i) => {
          const on = i < lit;
          return (
            <circle
              key={`${c}-${i}`}
              cx={c * cw + cw / 2}
              cy={height - i * rh - rh / 2}
              r={on ? r : r * 0.58}
              fill={on ? (c === highlight ? 'var(--orange)' : 'var(--ink)') : 'var(--g4)'}
            />
          );
        });
      })}
    </svg>
  );
});

/** Halftone sphere decorative dot art from shift-sleep/src/components/Dots.tsx */
export const HalftoneSphere = memo(function HalftoneSphere({
  size = 260,
  color = 'var(--g2)',
}: {
  size?: number;
  color?: string;
}) {
  const dots = useMemo(() => {
    const step = 10;
    const n = Math.floor(size / step);
    const c = size / 2;
    const lx = size * 0.3;
    const ly = size * 0.28;
    const out: { x: number; y: number; r: number; o: number }[] = [];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const px = x * step + step / 2;
        const py = y * step + step / 2;
        const d = Math.hypot(px - c, py - c);
        if (d > c - 2) continue;
        const shade = Math.min(1, Math.hypot(px - lx, py - ly) / (size * 0.95));
        out.push({ x: px, y: py, r: 0.55 + shade * 3.1, o: 0.14 + shade * 0.72 });
      }
    }
    return out;
  }, [size]);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" style={{ display: 'block' }}>
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={color} opacity={d.o} />
      ))}
    </svg>
  );
});

/** Weekly fatigue dot-matrix chart from shift-sleep/src/app/(tabs)/stats.tsx */
export const FatigueDotGrid = memo(function FatigueDotGrid({
  values,
}: {
  values: (number | undefined)[];
}) {
  const width = 260;
  const height = 112;
  const leftPad = 42;
  const labels = ['Bitkin', 'Yorgun', 'Normal', 'İyi', 'Dinç'];
  const cw = width / 7;
  const rh = height / 5;
  const py = (v: number) => (5 - v) * rh + rh / 2;
  const px = (i: number) => leftPad + i * cw + cw / 2;

  return (
    <svg
      width="100%"
      viewBox={`0 0 ${width + leftPad} ${height}`}
      style={{ display: 'block' }}
      aria-label="Haftalık yorgunluk grafiği"
    >
      {labels.map((l, r) => (
        <text
          key={l}
          x={0}
          y={r * rh + rh / 2 + 3}
          fontSize={8.5}
          fontWeight={500}
          fill="var(--g2)"
        >
          {l}
        </text>
      ))}
      {Array.from({ length: 5 }).map((_, r) =>
        Array.from({ length: 28 }).map((__, c) => (
          <circle
            key={`${r}-${c}`}
            cx={leftPad + (c / 28) * width + width / 56}
            cy={r * rh + rh / 2}
            r={0.95}
            fill="var(--g3)"
          />
        )),
      )}
      {values.map((v, i) => {
        const j = values.findIndex((w, k) => k > i && !!w);
        if (!v || j < 0) return null;
        return (
          <line
            key={`l${i}`}
            x1={px(i)}
            y1={py(v)}
            x2={px(j)}
            y2={py(values[j]!)}
            stroke="var(--ink)"
            strokeWidth={1.1}
            strokeDasharray="2.2 3.2"
          />
        );
      })}
      {values.map((v, i) =>
        v ? (
          <circle
            key={`p${i}`}
            cx={px(i)}
            cy={py(v)}
            r={4.8}
            fill={v >= 4 ? 'var(--orange)' : 'var(--ink)'}
          />
        ) : null,
      )}
    </svg>
  );
});
