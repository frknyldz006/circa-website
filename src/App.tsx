import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Calendar,
  Car,
  Check,
  Clock,
  Coffee,
  Copy,
  EyeOff,
  Github,
  HeartPulse,
  Lock,
  Moon,
  Shield,
  Smartphone,
  Sparkles,
  Sun,
  Terminal,
  Wrench,
} from 'lucide-react';
import { CircaLogoMark, HalftoneSphere } from './components/CircaVisuals';
import { InteractivePlanner } from './components/InteractivePlanner';
import { AppScreensShowcase, HeroPhonePreview } from './components/PhoneShowcase';

type Theme = 'light' | 'dark';

const FEATURES = [
  {
    icon: <Clock size={20} />,
    tag: '24 SAAT KADRAN',
    title: 'Tüm günün tek çemberde.',
    desc: 'Uyku blokların, nöbet saatlerin, güneş ışığı alacağın ve kaçınacağın pencereler ile son kahve noktan 96 noktalı 24 saat kadranında birleşir.',
  },
  {
    icon: <Sun size={20} />,
    tag: 'IŞIK & KAFEİN BİLİMİ',
    title: 'Biyolojik saatini ışığa göre ayarla.',
    desc: 'Gece nöbetinin ilk yarısında aydınlık ortam, sabah eve dönerken güneş gözlüğü ve uykudan 6 saat önce kafein kesimi ile melatonin ritmini korur.',
  },
  {
    icon: <Calendar size={20} />,
    tag: '6 HAZIR DÖNGÜ + ÖZEL SAAT',
    title: 'Nöbet değişimi ve fazla mesaiye hazır.',
    desc: '12 saatlik 2G·2N·4İ, haftalık dönüşüm, Panama 2-2-3 veya 4 gece düzenini tek dokunuşla 12 haftaya yay. Tek bir gün değiştiyse saatini 30 dk adımlarla güncelle.',
  },
  {
    icon: <Car size={20} />,
    tag: 'YORGUNLUK & SÜRÜŞ GÜVENLİĞİ',
    title: 'Kritik saatlerde zamanında uyarır.',
    desc: 'Nöbet öncesi son 24 saatte uykun 6,5 saatin altındaysa risk uyarısı verir. Gece veya 12 saatlik nöbet çıkışında eve dönüş sürüş güvenliğini hatırlatır.',
  },
  {
    icon: <Moon size={20} />,
    tag: 'GÜNDÜZ UYKUSU KORUMASI',
    title: 'Oda hazırlığı ve aileye tek tık mesaj.',
    desc: 'Gündüz uykun kolay bölünmesin diye 6 maddelik hazırlık listesi sunar; “Bugün 08:00–14:00 uyuyorum, zili çalma” mesajını ailene tek dokunuşta paylaşır.',
  },
  {
    icon: <Lock size={20} />,
    tag: '%100 CİHAZ İÇİ & ÇEVRİMDIŞI',
    title: 'Hesap yok, bulut yok, takipçi yok.',
    desc: 'Verilerin yalnızca telefonunun yerel belleğinde saklanır. 7 gün ileriye dönük yerel bildirimler internet bağlantısı olmadan bile tam saatinde çalar.',
  },
];

const NIGHT_ANATOMY = [
  {
    time: '16:00 – 17:30',
    tag: 'İLK GECE ÖNCESİ',
    title: '90 dk nöbet öncesi şekerleme',
    desc: 'İlk gece nöbetine girmeden önce tam bir uyku döngüsü (90 dk) uyuyarak gece boyunca dikkat kaybını yarıya indirirsin.',
    icon: <Moon size={16} />,
    accent: 'ink',
  },
  {
    time: '17:30 – 18:00',
    tag: 'BESLENME',
    title: 'Nöbet öncesi ana yemek',
    desc: 'Evden çıkmadan doyurucu ana öğününü yersin; 02:00–06:00 arası ağır ve yağlı yemek sindirim ritmini bozmaz.',
    icon: <Sparkles size={16} />,
    accent: 'ink',
  },
  {
    time: '19:00 – 23:00',
    tag: 'IŞIK STRATEJİSİ',
    title: 'Nöbetin ilk yarısında aydınlık kal',
    desc: 'İlk 4 saatte parlak ışık sirkadiyen fazı kaydırır ve uyanıklığını destekler. Hafif atıştırmalık bu pencerede planlanır.',
    icon: <Sun size={16} />,
    accent: 'orange',
  },
  {
    time: '02:00',
    tag: 'KAFEİN SINIRI',
    title: 'Son kahve / çay saati',
    desc: 'Ana gündüz uykundan 6 saat önce kafein durdurulur. Böylece sabah eve döndüğünde uykuya dalmakta zorlanmazsın.',
    icon: <Coffee size={16} />,
    accent: 'red',
  },
  {
    time: '03:00 – 03:20',
    tag: 'DÜŞÜK NOKTA',
    title: '20 dk mola uykusu',
    desc: 'Vücut ısısının en düşük olduğu 03:00–05:00 aralığında 15–20 dk göz kapama sersemlik yaratmadan zihnini tazeler.',
    icon: <Clock size={16} />,
    accent: 'ink',
  },
  {
    time: '07:00 – 07:30',
    tag: 'EVE DÖNÜŞ',
    title: 'Güneş gözlüğü + dikkat uyarısı',
    desc: 'Sabah güneşi beynine “gün başladı” sinyali göndermesin diye gözlük takarsın; yorgunsan 15 dk dinlenmeden araç kullanmazsın.',
    icon: <EyeOff size={16} />,
    accent: 'red',
  },
  {
    time: '08:00 – 14:00',
    tag: 'GÜNDÜZ UYKUSU',
    title: 'Deliksiz uyku ya da 4 saatlik çapa',
    desc: 'Ertesi gün yine gece nöbetin varsa tam gündüz uykusu; son gecense sadece 4 saat uyuyup akşam normal saate dönerek ritmini sıfırlarsın.',
    icon: <Bell size={16} />,
    accent: 'orange',
  },
];

const PERSONAS = [
  {
    icon: <HeartPulse size={20} />,
    role: 'Hemşireler & Sağlık Çalışanları',
    rotationId: '2d2n4o',
    patternLabel: '2 gündüz · 2 gece · 4 izin (12 saat)',
    desc: '12 saatlik yoğun hastane nöbetleri arasında ilk gece öncesi 90 dk şekerleme ve son gece çıkışı 4 saatlik çapa uykusuyla normale dönüş.',
  },
  {
    icon: <Shield size={20} />,
    role: 'Güvenlik Görevlileri',
    rotationId: 'nights43',
    patternLabel: '4 gece · 3 izin (23:00–07:00)',
    desc: 'Arka arkaya gece vardiyalarında 03:00–05:00 mola uykusu, sabah güneşinden korunma ve gündüz uykusunu böldürmeme araçları.',
  },
  {
    icon: <Wrench size={20} />,
    role: 'Fabrika & Üretim Operatörleri',
    rotationId: 'weekly',
    patternLabel: 'Haftalık dönüşüm (Gündüz → Akşam → Gece)',
    desc: 'Her hafta dönen 3 vardiya sisteminde hafta sonu geçişlerini yumuşatan, kademeli yatış saati ve kafein kesim planları.',
  },
  {
    icon: <Clock size={20} />,
    role: '7/24 Acil & Operasyon Ekipleri',
    rotationId: 'panama',
    patternLabel: '2-2-3 Panama düzeni (12 saat)',
    desc: 'İki hafta gündüz, iki hafta gece dönen sistemlerde tek günlük fazla mesai ve nöbet takaslarına anında uyum sağlayan plan motoru.',
  },
];

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = window.localStorage.getItem('circa-web-theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return 'light';
  });

  const [pendingRotationId, setPendingRotationId] = useState<string | undefined>(undefined);
  const [copiedCmd, setCopiedCmd] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('circa-web-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#222221' : '#E6E6E1');
  }, [theme]);

  const openPersonaInPlanner = (rotationId: string) => {
    setPendingRotationId(rotationId);
    const el = document.getElementById('planlayici');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const copyQuickStart = async () => {
    try {
      await navigator.clipboard.writeText(
        'git clone https://github.com/frknyldz006/circa.git && cd circa && npm install && npx expo start',
      );
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2200);
    } catch {
      // ignore
    }
  };

  return (
    <div className="site-root">
      {/* Top Navigation */}
      <header className="navbar">
        <div className="container navbar-inner">
          <a href="#top" className="brand-link" aria-label="CIRCA ana sayfa">
            <span className="brand-badge">
              <CircaLogoMark size={28} fg="var(--surface)" />
            </span>
            <span className="brand-text">
              <strong>CIRCA</strong>
              <small>circa.furkanyldz.com</small>
            </span>
          </a>

          <nav className="nav-links" aria-label="Ana menü">
            <a href="#ozellikler">Özellikler</a>
            <a href="#planlayici">Canlı Planlayıcı</a>
            <a href="#ekranlar">Ekranlar</a>
            <a href="#bilim">Gece Protokolü</a>
            <a href="#basla">Telefonda Dene</a>
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              className="theme-btn"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? 'Koyu temaya geç' : 'Açık temaya geç'}
              title={theme === 'light' ? 'Koyu tema' : 'Açık tema'}
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
              <span>{theme === 'light' ? 'Koyu' : 'Açık'}</span>
            </button>
            <a href="#planlayici" className="btn btn-primary btn-sm">
              Planını gör
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        {/* HERO SECTION */}
        <section className="hero">
          <div className="hero-halftone" aria-hidden="true">
            <HalftoneSphere size={380} color="var(--g2)" />
          </div>

          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="hero-kicker">
                <span className="pulse-dot" />
                <span>CIRCADIAN RHYTHM COACH · iOS &amp; ANDROID</span>
              </div>

              <h1 className="hero-title">
                Nöbetin değişse de
                <br />
                uykun düzende kalsın.
              </h1>

              <p className="hero-lead">
                Vardiyalı çalışanlar — hemşireler, güvenlik görevlileri ve fabrika operatörleri — için
                sirkadiyen uyku planlayıcı. Haftalık nöbet çizelgeni alır;{' '}
                <strong>ne zaman uyuyacağını, ne zaman güneş alacağını / ışıktan kaçacağını ve son kahveni ne zaman içeceğini</strong>{' '}
                adım adım söyler.
              </p>

              <div className="hero-ctas">
                <a href="#planlayici" className="btn btn-primary">
                  <span>Canlı Planlayıcıyı Dene</span>
                  <ArrowRight size={17} />
                </a>
                <a
                  href="https://github.com/frknyldz006/circa"
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost"
                >
                  <Github size={17} />
                  <span>GitHub’da İncele</span>
                </a>
              </div>

              <div className="trust-pills">
                <span>
                  <Lock size={13} /> %100 cihaz içi gizlilik
                </span>
                <span>
                  <Bell size={13} /> 7 günlük yerel bildirim
                </span>
                <span>
                  <Smartphone size={13} /> Expo / React Native
                </span>
              </div>
            </div>

            <div className="hero-visual">
              <HeroPhonePreview />
            </div>
          </div>
        </section>

        {/* METRICS STRIP */}
        <section className="metrics-banner">
          <div className="container metrics-banner-grid">
            <div className="banner-stat">
              <strong className="tabular">24 sa</strong>
              <span>Nokta-matris sirkadiyen kadran</span>
            </div>
            <div className="banner-stat">
              <strong className="tabular">6</strong>
              <span>Hazır nöbet döngüsü (8s &amp; 12s)</span>
            </div>
            <div className="banner-stat">
              <strong className="tabular">9</strong>
              <span>Akıllı etkinlik türü (uyku, ışık, kafein, sürüş…)</span>
            </div>
            <div className="banner-stat">
              <strong className="tabular">%0</strong>
              <span>Sunucuya giden veri · tamamen çevrimdışı</span>
            </div>
          </div>
        </section>

        {/* FEATURES BENTO */}
        <section id="ozellikler" className="section">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">NEDEN CIRCA?</span>
                <h2 className="section-title">Sadece uyku takibi değil, vardiya rehberi.</h2>
              </div>
              <p className="section-sub">
                Standart uyku uygulamaları herkesin 23:00’te yatıp 07:00’de kalktığını varsayar. Circa,
                gece nöbetleri ve dönen vardiyalar için sıfırdan tasarlandı.
              </p>
            </div>

            <div className="features-grid">
              {FEATURES.map((f) => (
                <article key={f.title} className="card feature-card">
                  <div className="feature-top">
                    <div className="feature-icon">{f.icon}</div>
                    <span className="mono-tag">{f.tag}</span>
                  </div>
                  <h3>{f.title}</h3>
                  <p>{f.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* LIVE INTERACTIVE PLANNER */}
        <InteractivePlanner
          externalRotationId={pendingRotationId}
          onRotationSynced={() => setPendingRotationId(undefined)}
        />

        {/* APP 4 SCREENS TOUR */}
        <AppScreensShowcase />

        {/* NIGHT SHIFT PROTOCOL ANATOMY */}
        <section id="bilim" className="section">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">SİRKADİYEN PROTOKOL · GECE NÖBETİ ANATOMİSİ</span>
                <h2 className="section-title">Bir gece nöbeti saat saat nasıl yönetilir?</h2>
              </div>
              <p className="section-sub">
                Circa’nın plan motoru, vardiya uyku hijyeni ilkelerini 12 saatlik veya 8 saatlik nöbet
                saatlerine otomatik uyarlar. İşte bir ilk gece nöbetinin perde arkası:
              </p>
            </div>

            <div className="anatomy-grid">
              {NIGHT_ANATOMY.map((step, i) => (
                <div key={step.time} className="card anatomy-card">
                  <div className="anatomy-top">
                    <span className="anatomy-step tabular">0{i + 1}</span>
                    <span className="anatomy-time tabular">{step.time}</span>
                  </div>
                  <div className="anatomy-title-row">
                    <span
                      className="anatomy-ico"
                      style={{
                        color:
                          step.accent === 'orange'
                            ? 'var(--orange)'
                            : step.accent === 'red'
                              ? 'var(--red)'
                              : 'var(--ink)',
                      }}
                    >
                      {step.icon}
                    </span>
                    <span className="mono-tag">{step.tag}</span>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* WHO IS IT FOR */}
        <section id="kimler-icin" className="section">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">GERÇEK VARDİYA DÜZENLERİ</span>
                <h2 className="section-title">Hangi düzende çalışırsan çalış.</h2>
              </div>
              <p className="section-sub">
                Kartlardan birine tıkla; o meslek grubunun tipik nöbet döngüsünü yukarıdaki canlı
                planlayıcıda anında incele.
              </p>
            </div>

            <div className="persona-grid">
              {PERSONAS.map((p) => (
                <article key={p.role} className="card persona-card">
                  <div className="feature-icon">{p.icon}</div>
                  <h3>{p.role}</h3>
                  <span className="persona-pattern">{p.patternLabel}</span>
                  <p>{p.desc}</p>
                  <button
                    type="button"
                    className="persona-cta"
                    onClick={() => openPersonaInPlanner(p.rotationId)}
                  >
                    <span>Bu düzeni simülatörde aç</span>
                    <ArrowUpRight size={15} />
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* HOW TO TRY / DOWNLOAD & TECH */}
        <section id="basla" className="section">
          <div className="container">
            <div className="cta-panel">
              <div className="cta-halftone" aria-hidden="true">
                <HalftoneSphere size={260} color="var(--g1)" />
              </div>

              <div className="cta-grid">
                <div>
                  <span className="eyebrow">iOS &amp; ANDROID · AÇIK KAYNAK</span>
                  <h2 className="section-title" style={{ marginTop: 8 }}>
                    CIRCA’yı kendi telefonunda dene.
                  </h2>
                  <p className="cta-desc">
                    CIRCA, Expo &amp; React Native (TypeScript) ile iOS ve Android için geliştirildi.
                    Açık kaynak kodunu GitHub’dan inceleyebilir veya Expo Go ile dakikalar içinde kendi
                    telefonunda çalıştırabilirsin.
                  </p>

                  <div className="steps-mini">
                    <div>
                      <strong className="tabular">01</strong>
                      <span>Telefonuna Expo Go kur (App Store / Google Play)</span>
                    </div>
                    <div>
                      <strong className="tabular">02</strong>
                      <span>Repoyu indir, bağımlılıkları kur ve sunucuyu başlat</span>
                    </div>
                    <div>
                      <strong className="tabular">03</strong>
                      <span>QR kodu okut — nöbet çizelgeni girip planını oluştur</span>
                    </div>
                  </div>

                  <div className="hero-ctas" style={{ marginTop: 24 }}>
                    <a
                      href="https://github.com/frknyldz006/circa"
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-primary"
                    >
                      <Github size={17} />
                      <span>github.com/frknyldz006/circa</span>
                      <ArrowUpRight size={15} />
                    </a>
                  </div>
                </div>

                <div className="cta-right">
                  <div className="terminal-card">
                    <div className="terminal-head">
                      <span className="terminal-title">
                        <Terminal size={14} /> Hızlı Başlangıç (Expo Go)
                      </span>
                      <button type="button" className="copy-mini-btn" onClick={copyQuickStart}>
                        {copiedCmd ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedCmd ? 'Kopyalandı' : 'Kopyala'}</span>
                      </button>
                    </div>
                    <pre className="terminal-code">
{`git clone https://github.com/frknyldz006/circa.git
cd circa
npm install
npx expo start`}
                    </pre>
                    <div className="tech-pills">
                      <span>Expo 58</span>
                      <span>React Native</span>
                      <span>TypeScript</span>
                      <span>AsyncStorage</span>
                      <span>Expo Notifications</span>
                      <span>SVG Dial</span>
                    </div>
                  </div>

                  {/* Signature Circa inverted medical disclaimer card */}
                  <div className="card card-dark">
                    <div className="card-head">
                      <h3 className="card-title" style={{ color: 'var(--on-dark-text)' }}>
                        .Bilgi
                      </h3>
                      <span className="mono-tag" style={{ color: 'var(--on-dark-muted)' }}>
                        CIRCA V1.0
                      </span>
                    </div>
                    <p className="dark-sub" style={{ marginBottom: 0 }}>
                      Öneriler vardiyalı çalışma için genel uyku hijyeni ilkelerine dayanır; tıbbi tavsiye
                      değildir. Sürekli uykusuzluk, aşırı gündüz uyuklaması veya uyku bozukluğu yaşıyorsan
                      bir hekime danış.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <div className="container footer-inner">
          <div className="footer-left">
            <div className="brand-link">
              <span className="brand-badge">
                <CircaLogoMark size={24} fg="var(--surface)" />
              </span>
              <span className="brand-text">
                <strong>CIRCA</strong>
                <small>Circadian Rhythm Coach · Shift Sleep</small>
              </span>
            </div>
            <p className="footer-note">
              Furkan Yıldız tarafından tasarlandı ve geliştirildi.
            </p>
          </div>

          <div className="footer-links">
            <a href="https://furkanyldz.com" target="_blank" rel="noreferrer">
              furkanyldz.com <ArrowUpRight size={13} />
            </a>
            <a href="https://github.com/frknyldz006/circa" target="_blank" rel="noreferrer">
              Uygulama Reposu <ArrowUpRight size={13} />
            </a>
            <a href="https://github.com/frknyldz006/circa-website" target="_blank" rel="noreferrer">
              Web Sitesi Kodu <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
