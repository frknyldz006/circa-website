import { addDays, dateKey, DAY, HOUR, MIN, startOfDay } from './dates';

/* ---------- Types ---------- */

export type ShiftId = 'off' | 'day' | 'evening' | 'night' | 'longDay' | 'longNight';

export type ShiftTemplate = {
  id: ShiftId;
  label: string;
  short: string; // tiny badge ('12s' for 12-hour shifts)
  start: number; // minutes from midnight
  end: number; // minutes from midnight; end <= start means it crosses midnight
};

export type Settings = {
  name: string;
  sleepNeed: number; // minutes
  commute: number; // minutes
  offBedtime: number; // minutes from midnight on free days
  caffeineHours: number;
  reminders: boolean;
  theme: 'system' | 'light' | 'dark';
};

export type Schedule = Record<string, ShiftId>; // dateKey -> shift

/** One-off start/end times for a single day (overtime, swapped shift…). */
export type Overrides = Record<string, { start: number; end: number }>; // dateKey -> minutes

/** A sleep the user actually logged. */
export type SleepEntry = { id: string; start: number; end: number }; // epoch ms

export type EventType = 'sleep' | 'nap' | 'work' | 'light' | 'dark' | 'caffeine' | 'wind' | 'meal' | 'drive';

export type PlanEvent = {
  id: string;
  type: EventType;
  start: number; // epoch ms
  end: number; // epoch ms (== start for instant events)
  title: string;
  note: string;
  main?: boolean; // main sleep of the cycle
  logged?: boolean; // real sleep entered by the user
};

export const DEFAULT_TEMPLATES: Record<ShiftId, ShiftTemplate> = {
  off: { id: 'off', label: 'İzin', short: '', start: 0, end: 0 },
  day: { id: 'day', label: 'Gündüz', short: '', start: 7 * 60, end: 15 * 60 },
  evening: { id: 'evening', label: 'Akşam', short: '', start: 15 * 60, end: 23 * 60 },
  night: { id: 'night', label: 'Gece', short: '', start: 23 * 60, end: 7 * 60 },
  longDay: { id: 'longDay', label: '12 sa gündüz', short: '12s', start: 7 * 60, end: 19 * 60 },
  longNight: { id: 'longNight', label: '12 sa gece', short: '12s', start: 19 * 60, end: 7 * 60 },
};

export const SHIFT_ORDER: ShiftId[] = ['off', 'day', 'evening', 'night', 'longDay', 'longNight'];

export const DEFAULT_SETTINGS: Settings = {
  name: '',
  sleepNeed: 8 * 60,
  commute: 30,
  offBedtime: 23 * 60,
  caffeineHours: 6,
  reminders: false,
  theme: 'system',
};

/* ---------- Helpers ---------- */

type Work = { start: number; end: number; kind: 'night' | 'early' | 'evening'; tpl: ShiftTemplate; custom: boolean };

const tod = (t: number) => {
  const d = new Date(t);
  return d.getHours() * 60 + d.getMinutes();
};
const overlaps = (a0: number, a1: number, b0: number, b1: number) => a0 < b1 && b0 < a1;

function classify(tpl: { start: number; end: number }): Work['kind'] {
  const crosses = tpl.end <= tpl.start;
  if (crosses && tpl.end >= 3 * 60 && tpl.end <= 12 * 60) return 'night';
  if (tpl.start < 4 * 60 || tpl.start >= 19 * 60) return 'night';
  if (tpl.start >= 4 * 60 && tpl.start <= 10 * 60 + 30) return 'early';
  return 'evening';
}

/** Effective start/end (minutes) of a day's shift, honouring one-off overrides. */
export function shiftTimes(
  key: string,
  schedule: Schedule,
  tpls: Record<ShiftId, ShiftTemplate>,
  overrides: Overrides = {},
): { start: number; end: number; custom: boolean } | null {
  const id = schedule[key] ?? 'off';
  if (id === 'off') return null;
  const o = overrides[key];
  return o ? { ...o, custom: true } : { start: tpls[id].start, end: tpls[id].end, custom: false };
}

export function buildWork(
  schedule: Schedule,
  tpls: Record<ShiftId, ShiftTemplate>,
  from: Date,
  days: number,
  overrides: Overrides = {},
): Work[] {
  const out: Work[] = [];
  for (let i = -2; i < days + 2; i++) {
    const d = addDays(from, i);
    const key = dateKey(d);
    const t = shiftTimes(key, schedule, tpls, overrides);
    if (!t) continue;
    const tpl = tpls[schedule[key]];
    const base = startOfDay(d).getTime();
    const start = base + t.start * MIN;
    const end = base + t.end * MIN + (t.end <= t.start ? DAY : 0);
    out.push({ start, end, kind: classify(t), tpl, custom: t.custom });
  }
  return out.sort((a, b) => a.start - b.start);
}

/* ---------- Planner ---------- */

/**
 * Builds a sleep / light / caffeine plan around the user's shifts.
 * Heuristics follow common shift-work sleep guidance:
 *  - after night shifts sleep ASAP, block morning light on the way home
 *  - seek bright light in the first half of a night shift
 *  - the day before a first night: stay up later + 90 min pre-shift nap
 *  - after the last night: short "anchor" sleep, then early normal night
 *  - early shifts: protect a full sleep window ending ~1h before leaving
 *  - caffeine cut-off N hours before every main sleep
 */
export function buildPlan(
  schedule: Schedule,
  tpls: Record<ShiftId, ShiftTemplate>,
  s: Settings,
  from: Date,
  days: number,
  overrides: Overrides = {},
): PlanEvent[] {
  const work = buildWork(schedule, tpls, from, days, overrides);
  const events: PlanEvent[] = [];
  const sleeps: PlanEvent[] = [];
  const commute = s.commute * MIN;
  const need = s.sleepNeed * MIN;
  let uid = 0;
  const id = (p: string) => `${p}-${uid++}`;

  work.forEach((w) => {
    events.push({
      id: id('work'),
      type: 'work',
      start: w.start,
      end: w.end,
      title: `${w.tpl.label} vardiyası`,
      note: w.custom ? 'Bu güne özel saat.' : 'İş saatin.',
    });
    // getting home safely: the most dangerous moment after a night / long shift
    const len = w.end - w.start;
    if ((w.kind === 'night' || len >= 11 * HOUR) && commute > 0) {
      events.push({
        id: id('drive'),
        type: 'drive',
        start: w.end,
        end: w.end + commute,
        title: 'Eve dönüş: dikkat',
        note:
          w.kind === 'night'
            ? 'Gece nöbetinden sonra kaza riski en yüksek. Gözlerin kapanıyorsa araba kullanma: 15 dk kestir ya da toplu taşıma / taksi kullan.'
            : 'Uzun nöbet sonrası dikkatin düşük. Yorgunsan araba kullanmadan önce 15 dk dinlen.',
      });
    }
  });

  const nextWork = (t: number) => work.find((w) => w.start > t);
  const prevWork = (t: number) => [...work].reverse().find((w) => w.end <= t);

  // 1) sleeps anchored to shifts
  work.forEach((w) => {
    const nxt = nextWork(w.end);
    const latestWake = nxt ? nxt.start - commute - HOUR : Infinity;

    if (w.kind === 'night') {
      const sStart = w.end + commute + 30 * MIN;
      const nextIsNight = !!nxt && nxt.kind === 'night' && nxt.start - w.end < 20 * HOUR;
      if (nextIsNight) {
        const sEnd = Math.min(sStart + need - HOUR, latestWake);
        sleeps.push({
          id: id('sleep'),
          type: 'sleep',
          main: true,
          start: sStart,
          end: sEnd,
          title: 'Gündüz uykusu',
          note: 'Perdeleri kapat, telefonu sessize al, deliksiz uyu.',
        });
      } else {
        sleeps.push({
          id: id('sleep'),
          type: 'sleep',
          main: false,
          start: sStart,
          end: Math.min(sStart + 4 * HOUR, latestWake),
          title: 'Kısa uyku (4 saat)',
          note: 'Son nöbetten sonra 4 saat uyu; akşam erken yat, normale dön.',
        });
      }
      // light strategy
      events.push({
        id: id('light'),
        type: 'light',
        start: w.start,
        end: w.start + Math.min(4 * HOUR, (w.end - w.start) / 2),
        title: 'Aydınlık yerde kal',
        note: 'Nöbetin ilk yarısında ışıkları açık tut; uykun gelmez.',
      });
      events.push({
        id: id('dark'),
        type: 'dark',
        start: w.end,
        end: sStart,
        title: 'Güneş gözlüğü tak',
        note: 'Eve dönerken sabah güneşi gözüne girmesin; yoksa uyuyamazsın.',
      });
      // inside the shift: short break nap at the 03:00–05:00 low point + light snack
      const len = w.end - w.start;
      if (len >= 7 * HOUR) {
        const base3 = startOfDay(w.end).getTime() + 3 * HOUR;
        const napStart = Math.min(Math.max(base3, w.start + 3 * HOUR), w.end - 2 * HOUR);
        sleeps.push({
          id: id('nap'),
          type: 'nap',
          start: napStart,
          end: napStart + 20 * MIN,
          title: 'Mola uykusu (20 dk)',
          note: 'En zor saatler 03–05 arası. Molanda 15–20 dk göz kapa; 30 dakikayı geçme, sersem kalkarsın.',
        });
        const snack = Math.min(w.start + 2 * HOUR, napStart - HOUR);
        events.push({
          id: id('meal'),
          type: 'meal',
          start: snack,
          end: snack + 20 * MIN,
          title: 'Hafif atıştırmalık',
          note: 'Yoğurt, meyve, kuruyemiş gibi hafif şeyler. Gece 02–06 arası ağır ve yağlı yemekten kaçın.',
        });
      }
      events.push({
        id: id('meal'),
        type: 'meal',
        start: w.start - commute - HOUR,
        end: w.start - commute - 30 * MIN,
        title: 'Nöbet öncesi ana yemek',
        note: 'Evden çıkmadan doyurucu bir yemek ye; gece midene yük olmasın.',
      });
      // first night of a run → pre-shift nap
      const prv = prevWork(w.start);
      const isFirst = !prv || prv.kind !== 'night' || w.start - prv.end > 20 * HOUR;
      if (isFirst) {
        const nEnd = w.start - commute - HOUR;
        sleeps.push({
          id: id('nap'),
          type: 'nap',
          start: nEnd - 90 * MIN,
          end: nEnd,
          title: 'Nöbet öncesi kısa uyku',
          note: '1,5 saat uyu; ilk gece nöbetine dinç başla.',
        });
      }
    } else if (w.kind === 'early') {
      const sEnd = w.start - commute - HOUR;
      sleeps.push({
        id: id('sleep'),
        type: 'sleep',
        main: true,
        start: sEnd - need,
        end: sEnd,
        title: 'Gece uykusu',
        note: 'Sabah erken işe gideceksin; yatmadan 1 saat önce telefonu bırak.',
      });
    } else {
      const sStart = w.end + commute + HOUR;
      sleeps.push({
        id: id('sleep'),
        type: 'sleep',
        main: true,
        start: sStart,
        end: Math.min(sStart + need, latestWake),
        title: 'Gece uykusu',
        note: 'Eve gelince ışıkları kıs, 1 saat dinlen, sonra yat.',
      });
    }
  });

  // 2) default free-day nights where nothing else is planned
  for (let i = -2; i < days + 1; i++) {
    const d = startOfDay(addDays(from, i)).getTime();
    let start = d + s.offBedtime * MIN;
    // day before a first night shift → go to bed 2h later and sleep in
    const tomorrowNight = work.find(
      (w) => w.kind === 'night' && w.start > d + DAY && w.start < d + 2 * DAY + 4 * HOUR,
    );
    if (tomorrowNight) {
      const prv = prevWork(tomorrowNight.start);
      if (!prv || prv.kind !== 'night') start += 2 * HOUR;
    }
    const end = start + need;
    const clash =
      work.some((w) => overlaps(start, end, w.start - commute, w.end + commute)) ||
      sleeps.some((x) => x.type !== 'nap' && overlaps(start - 3 * HOUR, end, x.start, x.end));
    if (clash) continue;
    sleeps.push({
      id: id('sleep'),
      type: 'sleep',
      main: true,
      start,
      end,
      title: tomorrowNight ? 'Bu gece geç yat' : 'Gece uykusu',
      note: tomorrowNight
        ? 'Yarın gece nöbetin var: 2 saat geç yat, sabah alarm kurma.'
        : 'İzin günü: her gün aynı saatte yat ve kalk.',
    });
  }

  // drop naps that collide with real sleeps
  const finalSleeps = sleeps.filter(
    (n) => n.type !== 'nap' || !sleeps.some((x) => x !== n && x.type === 'sleep' && overlaps(n.start, n.end, x.start, x.end)),
  );
  events.push(...finalSleeps);

  // 3) caffeine cut-off, wind-down, morning light
  const mains = finalSleeps.filter((x) => x.type === 'sleep').sort((a, b) => a.start - b.start);
  mains.forEach((sl, i) => {
    const prevWake = i > 0 ? mains[i - 1].end : -Infinity;
    const cut = sl.start - s.caffeineHours * HOUR;
    if (cut > prevWake + HOUR) {
      events.push({
        id: id('caf'),
        type: 'caffeine',
        start: cut,
        end: cut,
        title: 'Son kahve / çay',
        note: `Bundan sonra kahve, çay, kola içme — ${s.caffeineHours} saat sonra uyuyacaksın.`,
      });
    }
    if (sl.main) {
      events.push({
        id: id('wind'),
        type: 'wind',
        start: sl.start - HOUR,
        end: sl.start,
        title: 'Uykuya hazırlan',
        note: 'Işıkları kıs, telefonu bırak, odayı serin ve karanlık yap.',
      });
    }
    const wakeTod = tod(sl.end);
    const afterNight = work.some((w) => w.kind === 'night' && Math.abs(w.end - sl.start) < 3 * HOUR);
    if (!afterNight && wakeTod >= 4 * 60 && wakeTod <= 13 * 60) {
      events.push({
        id: id('light'),
        type: 'light',
        start: sl.end,
        end: sl.end + 45 * MIN,
        title: 'Güneşe çık',
        note: 'Uyanınca yarım saat dışarıda ya da pencere önünde ol.',
      });
    }
  });

  return events.sort((a, b) => a.start - b.start);
}

/* ---------- Real sleep log ---------- */

/**
 * Replaces planned sleeps with what the user actually logged. Planned sleeps
 * that weren't logged are assumed to have happened as planned.
 */
export function applySleepLog(plan: PlanEvent[], log: SleepEntry[]): PlanEvent[] {
  if (!log.length) return plan;
  const kept = plan.filter(
    (e) => !((e.type === 'sleep' || e.type === 'nap') && log.some((l) => overlaps(e.start, e.end, l.start, l.end))),
  );
  const logged: PlanEvent[] = log.map((l) => ({
    id: `log-${l.id}`,
    type: 'sleep',
    start: l.start,
    end: l.end,
    main: true,
    logged: true,
    title: 'Gerçek uykun',
    note: 'Senin kaydettiğin uyku.',
  }));
  return [...kept, ...logged].sort((a, b) => a.start - b.start);
}

/** The log entry for a planned sleep (same sleep, give or take a few hours). */
export function matchLog(planned: PlanEvent, log: SleepEntry[]): SleepEntry | undefined {
  return log.find((l) => overlaps(l.start - 3 * HOUR, l.end + 3 * HOUR, planned.start, planned.end));
}

export type ShiftWarning = {
  level: 'Orta' | 'Çok';
  work: PlanEvent;
  sleptMs: number;
  tips: string[];
};

/** Warns before a shift if the 24 h before it hold too little sleep. */
export function shiftWarning(plan: PlanEvent[], now: number, tiredToday?: number): ShiftWarning | null {
  const work = plan.find((e) => e.type === 'work' && e.start > now && e.start - now < 14 * HOUR);
  if (!work) return null;
  // real/assumed sleep so far + planned sleep still ahead before the shift
  const total = sleepInWindow(plan, work.start - 24 * HOUR, work.start);
  let level: ShiftWarning['level'] | null = total < 5 * HOUR ? 'Çok' : total < 6.5 * HOUR ? 'Orta' : null;
  if (tiredToday && tiredToday >= 4) level = level === 'Çok' || tiredToday === 5 ? 'Çok' : 'Orta';
  if (!level) return null;
  const h = new Date(work.start).getHours();
  const night = h >= 18 || h < 4;
  const tips = [
    'İşe gitmeden önce 20–30 dk kestir.',
    'Kahveyi nöbetin başında iç, sonuna doğru bırak.',
    night ? 'Molalarda aydınlık yerde dur, birkaç dakika yürü.' : 'Öğle molasında 10 dk dışarı çık, güneş al.',
    'Dönüşte araba kullanmak yerine toplu taşıma ya da taksi düşün.',
  ];
  return { level, work, sleptMs: total, tips };
}

/* ---------- Derived metrics ---------- */

export function sleepInWindow(events: PlanEvent[], a: number, b: number): number {
  return events
    .filter((e) => e.type === 'sleep' || e.type === 'nap')
    .reduce((sum, e) => sum + Math.max(0, Math.min(e.end, b) - Math.max(e.start, a)), 0);
}

/** Minutes of sleep falling in the biological night (23:00–07:00). */
function alignedSleep(events: PlanEvent[], a: number, b: number): number {
  let total = 0;
  for (let t = startOfDay(a).getTime() - DAY; t < b; t += DAY) {
    const n0 = t + 23 * HOUR;
    const n1 = n0 + 8 * HOUR;
    total += sleepInWindow(events, Math.max(a, n0), Math.min(b, n1));
  }
  return total;
}

export type DayStats = {
  key: string;
  date: Date;
  shift: ShiftId;
  sleepMs: number; // sleep attributed to this day (sleep that ends on this day)
  rhythm: number; // 0–100
  risk: 'Az' | 'Orta' | 'Çok';
  debtMs: number; // 7-day rolling debt
};

export function dayStats(
  events: PlanEvent[],
  schedule: Schedule,
  s: Settings,
  date: Date,
): DayStats {
  const d0 = startOfDay(date).getTime();
  const sleeps = events.filter((e) => e.type === 'sleep' || e.type === 'nap');
  const sleepMs = sleeps.filter((e) => e.end > d0 && e.end <= d0 + DAY).reduce((x, e) => x + (e.end - e.start), 0);
  const w0 = d0 + DAY - 7 * DAY;
  const w1 = d0 + DAY;
  const weekSleep = sleepInWindow(events, w0, w1);
  const need = 7 * s.sleepNeed * MIN;
  // Per-day balance: oversleeping one day only repays up to 1 h of debt,
  // so a short real sleep isn't silently hidden by long naps elsewhere.
  let balance = 0;
  for (let t = w0; t < w1; t += DAY) {
    const got = sleepInWindow(events, t, t + DAY);
    balance += Math.min(got - s.sleepNeed * MIN, HOUR);
  }
  const debtMs = Math.max(0, -balance);
  const align = weekSleep > 0 ? alignedSleep(events, w0, w1) / weekSleep : 0;
  const rhythm = Math.round(55 * Math.min(1, weekSleep / need) + 45 * align);

  let nightsInRow = 0;
  for (let i = 0; i < 7; i++) {
    const id = schedule[dateKey(addDays(date, -i))];
    if (id === 'night' || id === 'longNight') nightsInRow++;
    else break;
  }
  const debtH = debtMs / HOUR;
  const riskScore = debtH / 2 + nightsInRow * 1.2 + (sleepMs < 6 * HOUR ? 2 : 0);
  const risk = riskScore >= 6 ? 'Çok' : riskScore >= 3 ? 'Orta' : 'Az';
  return { key: dateKey(date), date, shift: schedule[dateKey(date)] ?? 'off', sleepMs, rhythm, risk, debtMs };
}

/** One-line coaching tip for a day. */
export function insightFor(schedule: Schedule, date: Date): string {
  const k = (n: number) => schedule[dateKey(addDays(date, n))] ?? 'off';
  const isNight = (x: ShiftId) => x === 'night' || x === 'longNight';
  const today = k(0);
  if (isNight(today) && !isNight(k(-1))) return 'İlk gece nöbeti: sabah geç kalk, akşamüstü 1,5 saat uyu.';
  if (isNight(today) && !isNight(k(1))) return 'Son gece nöbeti: eve dönünce 4 saat uyu, akşam erken yat.';
  if (isNight(today)) return 'Gece nöbetlerindesin: gündüz uykunu kimse bölmesin.';
  if (today === 'day' || today === 'longDay') return 'Sabah erken işe gideceksin: akşam erken yat.';
  if (today === 'evening') return 'Akşam nöbeti: sabah uyu, öğlen biraz güneşe çık.';
  if (isNight(k(1))) return 'Yarın gece nöbeti: bu gece geç yat, sabah alarm kurma.';
  return 'İzin günü: her zamanki saatte kalk, öğlen biraz yürü.';
}
