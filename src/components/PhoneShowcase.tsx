import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  Check,
  Clock,
  Coffee,
  Moon,
  Share2,
  Sparkles,
  User,
} from 'lucide-react';
import { addDays, DAY, DAYS_SHORT, dateKey, hhmm, HOUR, minToHHMM, shortDate, startOfDay, startOfWeek } from '../lib/dates';
import {
  buildPlan,
  dayStats,
  DEFAULT_SETTINGS,
  DEFAULT_TEMPLATES,
  insightFor,
  type Schedule,
  type ShiftId,
} from '../lib/engine';
import { CircaDial, CircaLogoMark, DotBars, FatigueDotGrid } from './CircaVisuals';

type TabId = 'today' | 'schedule' | 'stats' | 'profile';

const DEMO_PATTERN: ShiftId[] = ['longDay', 'longDay', 'longNight', 'longNight', 'off', 'off', 'off'];
const PREP_ITEMS = [
  'Odayı karart: kalın perde ya da göz bandı',
  'Kulak tıkacı ya da beyaz gürültü',
  'Telefon "Rahatsız Etmeyin" modunda',
  'Oda serin: 18–20 °C',
  'Zil kapalı, kapıda "uyuyorum" notu',
  'Evdekilere haber verdin',
];

const FATIGUE_LABELS = ['Dinç', 'İyi', 'Normal', 'Yorgun', 'Bitkin'];

export const HeroPhonePreview: React.FC = () => {
  const weekStart = useMemo(() => startOfWeek(startOfDay(new Date())), []);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const schedule = useMemo<Schedule>(() => {
    const s: Schedule = {};
    for (let i = -7; i < 14; i++) {
      const d = addDays(weekStart, i);
      const idx = ((i % DEMO_PATTERN.length) + DEMO_PATTERN.length) % DEMO_PATTERN.length;
      s[dateKey(d)] = DEMO_PATTERN[idx];
    }
    return s;
  }, [weekStart]);

  const [selIdx, setSelIdx] = useState(2); // 12 sa gece
  const [fatigue, setFatigue] = useState(2);
  const [checkedPrep, setCheckedPrep] = useState<number[]>([0, 2, 3]);

  const plan = useMemo(
    () => buildPlan(schedule, DEFAULT_TEMPLATES, DEFAULT_SETTINGS, addDays(weekStart, -2), 12),
    [schedule, weekStart],
  );

  const selDate = days[selIdx];
  const d0 = selDate.getTime();
  const dayEvents = useMemo(() => plan.filter((e) => e.end > d0 && e.start < d0 + DAY), [plan, d0]);
  const stats = useMemo(
    () => dayStats(plan, schedule, DEFAULT_SETTINGS, selDate),
    [plan, schedule, selDate],
  );
  const shift = DEFAULT_TEMPLATES[schedule[dateKey(selDate)] ?? 'off'];
  const simNow = d0 + 16 * HOUR + 20 * 60_000;
  const nextEvent = dayEvents.find((e) => e.start > simNow && e.type !== 'work') ?? dayEvents[0];

  const togglePrep = (i: number) =>
    setCheckedPrep((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));

  return (
    <div className="phone-shell" aria-label="CIRCA mobil uygulama önizlemesi">
      <div className="phone-notch" />
      <div className="phone-screen">
        {/* App Header */}
        <div className="app-top">
          <div className="app-brand">
            <div className="app-avatar">
              <CircaLogoMark size={26} fg="var(--surface)" />
            </div>
            <span className="app-wordmark">CIRCA</span>
          </div>
          <div className="app-bell">
            <Bell size={14} />
            <i className="bell-dot" />
          </div>
        </div>

        <div className="app-greet">
          <span>İyi günler,</span>
          <strong>AYŞE</strong>
          <div className="app-date-line">
            <i />
            <span>
              {DAYS_SHORT[selIdx]} · {shortDate(selDate)} · {shift.id === 'off' ? 'İzin' : `${shift.label}`}
            </span>
          </div>
        </div>

        {/* Interactive week strip */}
        <div className="app-week-strip">
          {days.map((d, i) => {
            const sid = schedule[dateKey(d)] ?? 'off';
            const on = i === selIdx;
            const isNight = sid === 'night' || sid === 'longNight';
            const isOff = sid === 'off';
            return (
              <button
                key={dateKey(d)}
                type="button"
                className={`app-day-pill ${on ? 'is-on' : ''}`}
                onClick={() => setSelIdx(i)}
              >
                <span className="app-day-lbl">{DAYS_SHORT[i]}</span>
                <strong className="app-day-num tabular">{d.getDate()}</strong>
                <span className="app-day-ico" aria-hidden="true">
                  {isOff ? '·' : isNight ? '☾' : '☀'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Main Overview Card */}
        <div className="app-card">
          <div className="app-card-head">
            <span>.Günün Planı</span>
            <small>{shift.short || shift.label}</small>
          </div>
          <div className="app-metrics">
            <div>
              <small>Uyku düzeni</small>
              <strong className="tabular">
                {stats.rhythm}
                <em>/100</em>
              </strong>
            </div>
            <div>
              <small>Uyku süresi</small>
              <strong className="tabular">
                {(stats.sleepMs / HOUR).toFixed(1)}
                <em>sa</em>
              </strong>
            </div>
            <div>
              <small>Yorgunluk</small>
              <strong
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
              </strong>
            </div>
          </div>

          <div className="app-dial-wrap">
            <CircaDial events={dayEvents} dayStart={d0} now={simNow} size={184} />
            <div className="app-dial-center">
              <small>SIRADAKİ</small>
              <strong className="tabular">{nextEvent ? hhmm(nextEvent.start) : '23:00'}</strong>
              <span>{nextEvent ? nextEvent.title : 'Gece uykusu'}</span>
            </div>
          </div>

          <p className="app-tip">
            <Sparkles size={12} />
            <span>{insightFor(schedule, selDate)}</span>
          </p>
        </div>

        {/* Interactive Prep or Fatigue mini card */}
        <div className="app-card app-card-compact">
          <div className="app-card-head">
            <span>.Gündüz Uykusu Hazırlığı</span>
            <small className="tabular">{checkedPrep.length}/6</small>
          </div>
          <div className="app-prep-mini">
            {PREP_ITEMS.slice(0, 3).map((txt, i) => {
              const done = checkedPrep.includes(i);
              return (
                <button
                  key={txt}
                  type="button"
                  className={`app-prep-row ${done ? 'is-done' : ''}`}
                  onClick={() => togglePrep(i)}
                >
                  <span className="prep-check">{done && <Check size={10} />}</span>
                  <span>{txt}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dark Fatigue Check-in */}
        <div className="app-card app-card-dark">
          <div className="app-card-head">
            <span>.Bugün Nasılsın?</span>
            <small>{FATIGUE_LABELS[fatigue - 1]}</small>
          </div>
          <div className="app-fatigue-row">
            {[1, 2, 3, 4, 5].map((v) => (
              <button
                key={v}
                type="button"
                className={`app-f-btn tabular ${fatigue === v ? 'is-on' : ''}`}
                onClick={() => setFatigue(v)}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const AppScreensShowcase: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const weekStart = useMemo(() => startOfWeek(startOfDay(new Date())), []);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const schedule = useMemo<Schedule>(() => {
    const s: Schedule = {};
    for (let i = -7; i < 14; i++) {
      const d = addDays(weekStart, i);
      const idx = ((i % DEMO_PATTERN.length) + DEMO_PATTERN.length) % DEMO_PATTERN.length;
      s[dateKey(d)] = DEMO_PATTERN[idx];
    }
    return s;
  }, [weekStart]);

  const plan = useMemo(
    () => buildPlan(schedule, DEFAULT_TEMPLATES, DEFAULT_SETTINGS, addDays(weekStart, -2), 12),
    [schedule, weekStart],
  );
  const weekStats = useMemo(
    () => days.map((d) => dayStats(plan, schedule, DEFAULT_SETTINGS, d)),
    [days, plan, schedule],
  );

  const tabs: { id: TabId; label: string; icon: React.ReactNode; headline: string; copy: string; bullets: string[] }[] = [
    {
      id: 'today',
      label: 'Bugün',
      icon: <Clock size={16} />,
      headline: 'Tek bakışta 24 saatlik sirkadiyen plan.',
      copy: 'Güne başladığında ne zaman uyuman gerektiğini, son kahve saatini, gündüz uykusu hazırlık listeni ve yorgunluk uyarını tek akışta görürsün.',
      bullets: [
        'Canlı 24 saat kadranında uyku, nöbet, güneş ve kafein noktaları',
        'Gerçekte ne kadar uyuduğunu 15 dk adımlarla kaydetme (Plan vs Gerçek)',
        'Nöbet öncesi yorgunluk alarmı ve eve dönüş sürüş güvenliği uyarısı',
        '1–5 arası günlük yorgunluk check-in kartı',
      ],
    },
    {
      id: 'schedule',
      label: 'Nöbetler',
      icon: <Calendar size={16} />,
      headline: '6 hazır döngü, fazla mesaiye tek dokunuşla özel saat.',
      copy: 'Hemşire 12 saatlik (2G·2N·4İ), haftalık dönüşüm, Panama 2-2-3 veya sadece gece düzenini tek dokunuşla 4, 8 veya 12 haftaya yay.',
      bullets: [
        '8 saatlik (Gündüz/Akşam/Gece) ve 12 saatlik nöbet şablonları',
        'Tek bir gün fazla mesai veya nöbet takası için özel saat (override)',
        'Haftayı sonraki haftaya tek tuşla kopyalama',
        '“Ailene gönder” ile nöbet ve gündüz uyku saatlerini paylaşma',
      ],
    },
    {
      id: 'stats',
      label: 'İstatistik',
      icon: <BarChart3 size={16} />,
      headline: 'Nokta-matris grafiklerle uyku borcu ve ritim skoru.',
      copy: 'Geçen hafta, bu hafta ve gelecek haftayı kıyasla. Gerçek uyku kayıtlarınla 7 günlük kayan uyku borcunu ve yorgunluk trendini takip et.',
      bullets: [
        'Günlük ortalama uyku ve 0–100 sirkadiyen ritim skoru nokta grafikleri',
        '5 seviyeli haftalık yorgunluk matrisi (geçen haftaya göre % değişim)',
        'Haftalık gece / gündüz / akşam / izin dağılım çubuğu',
        '7 günlük kayan uyku borcu hesabı (fazla uyku günde en fazla 1 sa borç kapatır)',
      ],
    },
    {
      id: 'profile',
      label: 'Profil',
      icon: <User size={16} />,
      headline: 'Kişisel uyku profili, 7 günlük yerel bildirim ve tema.',
      copy: 'Uyku ihtiyacını, işe gidiş süreni, izin günü yatma saatini ve kafein eşiğini kendine göre ayarla. Tüm veriler yalnızca telefonunda kalır.',
      bullets: [
        'Uyku ihtiyacı (5–10 sa), yol süresi (0–180 dk) ve kafein kesim saati',
        '7 gün ileriye dönük otomatik yerel bildirim zamanlama (internet gerektirmez)',
        'Otomatik / Açık / Koyu (göz yormayan grafit) tema desteği',
        'Hesap, bulut, takipçi ve reklam yok — tek tuşla sıfırlama',
      ],
    },
  ];

  const current = tabs.find((t) => t.id === activeTab)!;

  return (
    <section id="ekranlar" className="section">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="eyebrow">4 SEKME · SIFIR KARMAŞA</span>
            <h2 className="section-title">Uygulamanın içinden birebir.</h2>
          </div>
          <p className="section-sub">
            Göz yormayan mat taş ve grafit paletler, tek yazı tipi (Inter Tight) ve yüksek okunabilirlik.
            Sekmeler arasında geçiş yaparak her ekranı incele.
          </p>
        </div>

        <div className="screens-tabs" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className={`screen-tab-btn ${activeTab === t.id ? 'is-active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="screens-stage">
          <div className="screens-copy">
            <span className="mono-tag">{current.label.toLocaleUpperCase('tr')} SEKMESİ</span>
            <h3>{current.headline}</h3>
            <p>{current.copy}</p>
            <ul className="check-list">
              {current.bullets.map((b) => (
                <li key={b}>
                  <span className="check-dot">
                    <Check size={12} />
                  </span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="screens-mock">
            <div className="mock-device">
              {activeTab === 'today' && (
                <div className="mock-content">
                  <div className="mock-kicker">BUGÜN · 12 SA GECE</div>
                  <div className="mock-alert-card">
                    <div className="mock-alert-ico">!</div>
                    <div>
                      <strong>Eve dönüş: dikkat</strong>
                      <p>Gece nöbetinden sonra kaza riski en yüksek. Gözlerin kapanıyorsa 15 dk kestir.</p>
                    </div>
                  </div>
                  <div className="mock-two-col">
                    <div className="mock-mini-card">
                      <div className="mock-mini-head">
                        <span>.Eksik Uyku</span>
                        <Moon size={13} />
                      </div>
                      <strong className="tabular">
                        1.5 <small>saat</small>
                      </strong>
                      <em>son 7 günde</em>
                    </div>
                    <div className="mock-mini-card">
                      <div className="mock-mini-head">
                        <span>.Son Kahve</span>
                        <Coffee size={13} />
                      </div>
                      <strong className="tabular" style={{ color: 'var(--red)' }}>
                        02:00
                      </strong>
                      <em>kahve, çay, kola</em>
                    </div>
                  </div>
                  <div className="mock-mini-card">
                    <div className="mock-mini-head">
                      <span>.Gerçekte Ne Kadar Uyudun?</span>
                      <small>Son uyku</small>
                    </div>
                    <div className="mock-log-line">
                      <span>Uyudum: Çar 08:00</span>
                      <span>Uyandım: Çar 14:30</span>
                    </div>
                    <div className="mock-log-total">
                      <span>Toplam</span>
                      <strong className="tabular">6 sa 30 dk (−30 dk)</strong>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'schedule' && (
                <div className="mock-content">
                  <div className="mock-kicker">NÖBETLER · 8 HAFTA DÖNGÜ</div>
                  <div className="mock-summary-strip">
                    <div>
                      <strong className="tabular">2</strong>
                      <span>Gündüz</span>
                    </div>
                    <div>
                      <strong className="tabular">0</strong>
                      <span>Akşam</span>
                    </div>
                    <div>
                      <strong className="tabular">2</strong>
                      <span>Gece</span>
                    </div>
                    <div>
                      <strong className="tabular">3</strong>
                      <span>İzin</span>
                    </div>
                  </div>
                  <div className="mock-day-list">
                    {days.slice(0, 5).map((d, i) => {
                      const sid = schedule[dateKey(d)] ?? 'off';
                      const tp = DEFAULT_TEMPLATES[sid];
                      const isCustom = i === 2;
                      return (
                        <div key={dateKey(d)} className="mock-day-row">
                          <div>
                            <strong>{DAYS_SHORT[i]}</strong>
                            <small>{shortDate(d)}</small>
                          </div>
                          <div className="mock-day-right">
                            <span>{sid === 'off' ? 'İzin günü' : tp.label}</span>
                            <small className="tabular">
                              {isCustom && <em className="custom-badge">Özel</em>}
                              {sid === 'off' ? 'çalışmıyorsun' : `${minToHHMM(tp.start)}–${minToHHMM(tp.end)}`}
                            </small>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mock-share-pill">
                    <Share2 size={13} />
                    <span>Ailene gönder · Gündüz uyku saatleriyle</span>
                  </div>
                </div>
              )}

              {activeTab === 'stats' && (
                <div className="mock-content">
                  <div className="mock-kicker">İSTATİSTİK · BU HAFTA</div>
                  <div className="mock-two-col">
                    <div className="mock-mini-card">
                      <div className="mock-mini-head">
                        <span>.Uyku / Gün</span>
                        <Moon size={13} />
                      </div>
                      <strong className="tabular">
                        7.4 <small>saat</small>
                      </strong>
                      <div style={{ marginTop: 8 }}>
                        <DotBars
                          values={weekStats.map((x) => x.sleepMs / HOUR)}
                          max={10}
                          rows={8}
                          width={126}
                          height={56}
                          highlight={2}
                        />
                      </div>
                    </div>
                    <div className="mock-mini-card">
                      <div className="mock-mini-head">
                        <span>.Uyku Düzeni</span>
                        <Sparkles size={13} />
                      </div>
                      <strong className="tabular">
                        78 <small>/100</small>
                      </strong>
                      <div style={{ marginTop: 8 }}>
                        <DotBars
                          values={weekStats.map((x) => x.rhythm)}
                          max={100}
                          rows={8}
                          width={126}
                          height={56}
                          highlight={2}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="mock-mini-card">
                    <div className="mock-mini-head">
                      <span>.Ne Kadar Yorgundun?</span>
                      <small className="tabular">ort. 2.6</small>
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <FatigueDotGrid values={[2, 2, 4, 4, 3, 2, 1]} />
                    </div>
                    <p className="mock-delta">
                      <strong>↓ %18</strong> geçen haftaya göre daha dinçsin.
                    </p>
                  </div>
                </div>
              )}

              {activeTab === 'profile' && (
                <div className="mock-content">
                  <div className="mock-kicker">PROFİL & AYARLAR</div>
                  <div className="mock-profile-hero">
                    <div>
                      <strong className="tabular">8.0</strong>
                      <span>saat uyumalısın</span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <strong className="tabular" style={{ fontSize: '1.6rem' }}>
                        6
                      </strong>
                      <span>saat önce son kahve</span>
                    </div>
                  </div>
                  <div className="mock-mini-card">
                    <div className="mock-setting-row">
                      <span>İzin günü yatma saati</span>
                      <strong className="tabular">23:00</strong>
                    </div>
                    <div className="mock-setting-row">
                      <span>İşe gidiş süresi</span>
                      <strong className="tabular">30 dk</strong>
                    </div>
                    <div className="mock-setting-row">
                      <span>7 günlük yerel bildirim</span>
                      <strong style={{ color: 'var(--orange)' }}>Açık</strong>
                    </div>
                    <div className="mock-setting-row">
                      <span>Veri depolama</span>
                      <strong>Yalnızca cihazda</strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Floating bottom nav bar inside mock */}
              <div className="mock-tabbar">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`mock-tabbar-item ${activeTab === t.id ? 'is-on' : ''}`}
                    onClick={() => setActiveTab(t.id)}
                  >
                    {t.icon}
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
