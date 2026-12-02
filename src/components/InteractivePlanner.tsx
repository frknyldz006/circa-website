import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Car,
  Check,
  Coffee,
  Copy,
  EyeOff,
  Moon,
  Share2,
  Sparkles,
  Sun,
  Utensils,
  Wind,
} from 'lucide-react';
import { addDays, DAY, DAYS_LONG, DAYS_SHORT, dateKey, dow, durLabel, hhmm, HOUR, minToHHMM, shortDate, startOfDay, startOfWeek } from '../lib/dates';
import {
  buildPlan,
  dayStats,
  DEFAULT_SETTINGS,
  DEFAULT_TEMPLATES,
  insightFor,
  type PlanEvent,
  type Schedule,
  type Settings,
  SHIFT_ORDER,
  type ShiftId,
} from '../lib/engine';
import { ROTATIONS } from '../lib/rotations';
import { CircaDial } from './CircaVisuals';

function buildScheduleFromPattern(pattern: ShiftId[], weekStart: Date): Schedule {
  const sched: Schedule = {};
  for (let i = -7; i < 21; i++) {
    const d = addDays(weekStart, i);
    const idx = ((i % pattern.length) + pattern.length) % pattern.length;
    sched[dateKey(d)] = pattern[idx];
  }
  return sched;
}

export function eventIcon(type: PlanEvent['type']) {
  switch (type) {
    case 'sleep':
      return <Moon size={14} />;
    case 'nap':
      return <Moon size={14} />;
    case 'work':
      return <Briefcase size={14} />;
    case 'light':
      return <Sun size={14} />;
    case 'dark':
      return <EyeOff size={14} />;
    case 'caffeine':
      return <Coffee size={14} />;
    case 'wind':
      return <Wind size={14} />;
    case 'meal':
      return <Utensils size={14} />;
    case 'drive':
      return <Car size={14} />;
  }
}

export interface InteractivePlannerProps {
  externalRotationId?: string;
  onRotationSynced?: () => void;
}

export const InteractivePlanner: React.FC<InteractivePlannerProps> = ({
  externalRotationId,
  onRotationSynced,
}) => {
  const weekStart = useMemo(() => startOfWeek(startOfDay(new Date())), []);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const [activeRotId, setActiveRotId] = useState<string>('2d2n4o');
  const [schedule, setSchedule] = useState<Schedule>(() =>
    buildScheduleFromPattern(ROTATIONS.find((r) => r.id === '2d2n4o')!.pattern, weekStart),
  );
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(2); // First night shift in 2d2n4o
  const [settings, setSettings] = useState<Settings>({ ...DEFAULT_SETTINGS, sleepNeed: 8 * 60, commute: 30, caffeineHours: 6 });
  const [copiedShare, setCopiedShare] = useState(false);

  // Sync if user clicks a persona card's "Simülatörde aç" CTA
  React.useEffect(() => {
    if (!externalRotationId) return;
    const found = ROTATIONS.find((r) => r.id === externalRotationId);
    if (found) {
      setActiveRotId(found.id);
      setSchedule(buildScheduleFromPattern(found.pattern, weekStart));
      const firstNight = found.pattern.slice(0, 7).findIndex((s) => s === 'night' || s === 'longNight');
      setSelectedDayIdx(firstNight >= 0 ? firstNight : 0);
      onRotationSynced?.();
    }
  }, [externalRotationId, weekStart, onRotationSynced]);

  const applyRot = (rotId: string) => {
    const found = ROTATIONS.find((r) => r.id === rotId)!;
    setActiveRotId(rotId);
    setSchedule(buildScheduleFromPattern(found.pattern, weekStart));
    const firstNight = found.pattern.slice(0, 7).findIndex((s) => s === 'night' || s === 'longNight');
    setSelectedDayIdx(firstNight >= 0 ? firstNight : 0);
  };

  const setDayShift = (day: Date, shift: ShiftId) => {
    setActiveRotId('custom');
    setSchedule((prev) => ({ ...prev, [dateKey(day)]: shift }));
  };

  const plan = useMemo(
    () => buildPlan(schedule, DEFAULT_TEMPLATES, settings, addDays(weekStart, -2), 12),
    [schedule, settings, weekStart],
  );

  const selectedDate = days[selectedDayIdx];
  const d0 = selectedDate.getTime();
  const d1 = d0 + DAY;
  const p0 = d0 + 4 * HOUR;
  const p1 = d1 + 4 * HOUR;

  const dayEvents = useMemo(
    () => plan.filter((e) => e.end > d0 && e.start < d1),
    [plan, d0, d1],
  );

  const steps = useMemo(
    () =>
      plan.filter((e) =>
        e.type === 'sleep' || e.type === 'work' ? e.end > p0 + HOUR && e.start < p1 : e.start >= p0 && e.start < p1,
      ),
    [plan, p0, p1],
  );

  const stats = useMemo(
    () => dayStats(plan, schedule, settings, selectedDate),
    [plan, schedule, settings, selectedDate],
  );

  const selectedShiftId = schedule[dateKey(selectedDate)] ?? 'off';
  const selectedTpl = DEFAULT_TEMPLATES[selectedShiftId];
  const focus = steps.find((e) => e.type === 'sleep') ?? steps[0];
  const lastCoffee = steps.find((e) => e.type === 'caffeine');
  const tip = insightFor(schedule, selectedDate);

  const familyText = useMemo(() => {
    const lines = days.map((d) => {
      const id = schedule[dateKey(d)] ?? 'off';
      const tpl = DEFAULT_TEMPLATES[id];
      const label = id === 'off' ? 'İzin' : `${tpl.label} ${minToHHMM(tpl.start)}–${minToHHMM(tpl.end)}`;
      return `${DAYS_SHORT[dow(d)]} ${shortDate(d)} · ${label}`;
    });
    const a = days[0].getTime();
    const b = days[6].getTime() + DAY;
    const daySleeps = plan.filter((e) => {
      const h = new Date(e.start).getHours();
      return e.type === 'sleep' && e.start >= a && e.start < b && h >= 6 && h < 19;
    });
    const out = [`Bu haftaki nöbetlerim (${shortDate(days[0])} – ${shortDate(days[6])}):`, ...lines];
    if (daySleeps.length) {
      out.push('', 'Gündüz uyuduğum saatler — lütfen arama, zili çalma:');
      daySleeps.forEach((e) => out.push(`${DAYS_SHORT[dow(e.start)]} ${hhmm(e.start)}–${hhmm(e.end)}`));
    }
    return out.join('\n');
  }, [days, schedule, plan]);

  const copyFamilyMessage = async () => {
    try {
      await navigator.clipboard.writeText(familyText);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <section id="planlayici" className="section">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="eyebrow">CANLI SİRKADİYEN MOTORU · GERÇEK HESAPLAMA</span>
            <h2 className="section-title">Kendi nöbet çizelgenle hemen dene.</h2>
          </div>
          <p className="section-sub">
            Bu simülatör Circa mobil uygulamasının gerçek <code>engine.ts</code> algoritmasını tarayıcında çalıştırır.
            Hazır bir nöbet döngüsü seç veya günlere dokunarak kendi haftanı kur.
          </p>
        </div>

        {/* Rotation presets */}
        <div className="rot-bar" role="group" aria-label="Hazır nöbet döngüleri">
          {ROTATIONS.map((r) => {
            const on = activeRotId === r.id;
            return (
              <button
                key={r.id}
                type="button"
                className={`rot-pill ${on ? 'is-active' : ''}`}
                onClick={() => applyRot(r.id)}
              >
                <span className="rot-pill-title">{r.label}</span>
                <span className="rot-pill-desc">{r.desc}</span>
              </button>
            );
          })}
        </div>

        <div className="planner-grid">
          {/* Left column: Week editor + settings + share preview */}
          <div className="planner-left">
            <div className="card">
              <div className="card-head">
                <h3 className="card-title">.Haftalık Nöbetin</h3>
                <span className="mono-tag">Bir güne dokun, incele</span>
              </div>

              <div className="week-editor">
                {days.map((d, i) => {
                  const id = schedule[dateKey(d)] ?? 'off';
                  const on = i === selectedDayIdx;
                  return (
                    <div
                      key={dateKey(d)}
                      className={`week-row ${on ? 'is-selected' : ''}`}
                      onClick={() => setSelectedDayIdx(i)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedDayIdx(i);
                        }
                      }}
                    >
                      <div className="week-row-day">
                        <span className="week-day-name">{DAYS_LONG[i]}</span>
                        <span className="mono-sub">{shortDate(d)}</span>
                      </div>
                      <div className="shift-selector" onClick={(e) => e.stopPropagation()}>
                        {SHIFT_ORDER.map((sid) => {
                          const active = sid === id;
                          const shortLabel =
                            sid === 'longDay'
                              ? '12s Gün'
                              : sid === 'longNight'
                                ? '12s Gece'
                                : DEFAULT_TEMPLATES[sid].label;
                          return (
                            <button
                              key={sid}
                              type="button"
                              className={`shift-chip ${active ? 'is-on' : ''}`}
                              onClick={() => {
                                setDayShift(d, sid);
                                setSelectedDayIdx(i);
                              }}
                            >
                              {shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Personal Parameters */}
            <div className="card">
              <div className="card-head">
                <h3 className="card-title">.Kişisel Ayarlar</h3>
                <span className="mono-tag">Anında güncellenir</span>
              </div>
              <div className="param-list">
                <div className="param-row">
                  <div>
                    <div className="param-label">Uyku ihtiyacı</div>
                    <div className="param-hint">Günde hedeflediğin toplam uyku</div>
                  </div>
                  <div className="stepper">
                    <button
                      type="button"
                      aria-label="Uyku ihtiyacını azalt"
                      onClick={() => setSettings((s) => ({ ...s, sleepNeed: Math.max(360, s.sleepNeed - 30) }))}
                    >
                      −
                    </button>
                    <span className="tabular">{(settings.sleepNeed / 60).toFixed(1)} sa</span>
                    <button
                      type="button"
                      aria-label="Uyku ihtiyacını artır"
                      onClick={() => setSettings((s) => ({ ...s, sleepNeed: Math.min(600, s.sleepNeed + 30) }))}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="param-row">
                  <div>
                    <div className="param-label">İşe gidiş süresi</div>
                    <div className="param-hint">Eve dönüş sürüş uyarısını da belirler</div>
                  </div>
                  <div className="stepper">
                    <button
                      type="button"
                      aria-label="Yol süresini azalt"
                      onClick={() => setSettings((s) => ({ ...s, commute: Math.max(0, s.commute - 10) }))}
                    >
                      −
                    </button>
                    <span className="tabular">{settings.commute} dk</span>
                    <button
                      type="button"
                      aria-label="Yol süresini artır"
                      onClick={() => setSettings((s) => ({ ...s, commute: Math.min(120, s.commute + 10) }))}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="param-row">
                  <div>
                    <div className="param-label">Son kahve / çay sınırı</div>
                    <div className="param-hint">Ana uykudan kaç saat önce kafein kesilsin</div>
                  </div>
                  <div className="stepper">
                    <button
                      type="button"
                      aria-label="Kafein sınırını azalt"
                      onClick={() => setSettings((s) => ({ ...s, caffeineHours: Math.max(3, s.caffeineHours - 1) }))}
                    >
                      −
                    </button>
                    <span className="tabular">{settings.caffeineHours} sa önce</span>
                    <button
                      type="button"
                      aria-label="Kafein sınırını artır"
                      onClick={() => setSettings((s) => ({ ...s, caffeineHours: Math.min(9, s.caffeineHours + 1) }))}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Family Share Card */}
            <div className="card card-dark">
              <div className="card-head">
                <h3 className="card-title" style={{ color: 'var(--on-dark-text)' }}>
                  .Ailene Gönder Önizlemesi
                </h3>
                <button type="button" className="copy-mini-btn" onClick={copyFamilyMessage}>
                  {copiedShare ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedShare ? 'Kopyalandı' : 'Mesajı kopyala'}</span>
                </button>
              </div>
              <p className="dark-sub">
                Gündüz uyuyacağın saatleri ev arkadaşlarına veya ailene tek dokunuşla gönder:
              </p>
              <pre className="share-preview">{familyText}</pre>
              <div className="share-foot">
                <Share2 size={13} />
                <span>Uygulamada WhatsApp, SMS veya sistem paylaşımıyla tek dokunuşta iletilir.</span>
              </div>
            </div>
          </div>

          {/* Right column: Live 24h Dial + Metrics + Timeline */}
          <div className="planner-right">
            <div className="card">
              <div className="card-head">
                <div>
                  <h3 className="card-title">
                    .{DAYS_LONG[selectedDayIdx]} Planı
                  </h3>
                  <span className="mono-sub">
                    {selectedShiftId === 'off'
                      ? 'İzin günü'
                      : `${selectedTpl.label} (${minToHHMM(selectedTpl.start)}–${minToHHMM(selectedTpl.end)})`}
                  </span>
                </div>
                <span className="badge-pill">{steps.length} adım</span>
              </div>

              <div className="metrics-strip">
                <div className="metric-box">
                  <span className="metric-label">Uyku düzeni</span>
                  <div className="metric-val tabular">
                    {stats.rhythm}
                    <small>/100</small>
                  </div>
                </div>
                <div className="metric-divider" />
                <div className="metric-box">
                  <span className="metric-label">Uyku süresi</span>
                  <div className="metric-val tabular">
                    {(stats.sleepMs / HOUR).toFixed(1)}
                    <small>saat</small>
                  </div>
                </div>
                <div className="metric-divider" />
                <div className="metric-box">
                  <span className="metric-label">Yorgunluk</span>
                  <div
                    className="metric-val"
                    style={{
                      color:
                        stats.risk === 'Çok'
                          ? 'var(--red)'
                          : stats.risk === 'Orta'
                            ? 'var(--orange)'
                            : 'var(--ink)',
                    }}
                  >
                    {stats.risk}
                  </div>
                </div>
                <div className="metric-divider" />
                <div className="metric-box">
                  <span className="metric-label">Son kahve</span>
                  <div className="metric-val tabular" style={{ color: lastCoffee ? 'var(--red)' : 'var(--ink)' }}>
                    {lastCoffee ? hhmm(lastCoffee.start) : '--:--'}
                  </div>
                </div>
              </div>

              <div className="dial-stage">
                <CircaDial events={dayEvents} dayStart={d0} size={252} />
                <div className="dial-center-readout">
                  <span className="dial-kicker">
                    {focus ? (focus.type === 'sleep' ? 'ANA UYKU' : 'İLK ADIM') : 'PLAN'}
                  </span>
                  <strong className="dial-time tabular">{focus ? hhmm(focus.start) : '--:--'}</strong>
                  <span className="dial-label">{focus ? focus.title : 'İzin günü'}</span>
                </div>
              </div>

              <div className="dial-legend">
                <span>
                  <i className="leg-bar" style={{ background: 'var(--ink)' }} /> Uyku
                </span>
                <span>
                  <i className="leg-bar leg-dotted" /> İş
                </span>
                <span>
                  <i className="leg-bar" style={{ background: 'var(--orange)' }} /> Işık / Güneş
                </span>
                <span>
                  <i className="leg-dot" style={{ background: 'var(--red)' }} /> Son kahve
                </span>
              </div>

              <div className="tip-bar">
                <Sparkles size={15} className="tip-ico" />
                <p>
                  <strong>Günün ipucu:</strong> {tip}
                </p>
              </div>
            </div>

            {/* Step-by-step timeline */}
            <div className="card">
              <div className="card-head">
                <h3 className="card-title">.Ne Zaman Ne Yapmalı?</h3>
                <span className="mono-tag">04:00 → 04:00 plan günü</span>
              </div>

              <div className="timeline">
                {steps.map((e, idx) => {
                  const accent =
                    e.type === 'caffeine' || e.type === 'drive'
                      ? 'var(--red)'
                      : e.type === 'light'
                        ? 'var(--orange)'
                        : 'var(--ink)';
                  const isAlert = e.type === 'drive';
                  return (
                    <div key={e.id} className="tl-row">
                      <div className="tl-time tabular">
                        <span>{e.start < p0 ? `←${hhmm(e.start)}` : hhmm(e.start)}</span>
                        {e.end !== e.start && <small>{hhmm(e.end)}</small>}
                      </div>
                      <div className="tl-rail">
                        <div
                          className="tl-node"
                          style={{
                            color: accent,
                            borderColor: isAlert ? 'var(--red)' : undefined,
                          }}
                        >
                          {eventIcon(e.type)}
                        </div>
                        {idx < steps.length - 1 && <div className="tl-line" />}
                      </div>
                      <div className="tl-body">
                        <div className="tl-title-row">
                          <span className="tl-title">{e.title}</span>
                          {e.end !== e.start && e.type !== 'work' && (
                            <span className="tl-dur tabular">{durLabel(e.end - e.start)}</span>
                          )}
                          {isAlert && (
                            <span className="tl-warn">
                              <AlertTriangle size={11} /> Güvenlik
                            </span>
                          )}
                        </div>
                        <p className="tl-note">{e.note}</p>
                      </div>
                    </div>
                  );
                })}
                {steps.length === 0 && <p className="tl-note">Bu gün için planlanmış etkinlik yok.</p>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
