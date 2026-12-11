import { useEffect, useState } from "react";

type Story = {
  id: string;
  title: string;
  originalTitle: string;
  description: string;
  tone: "blue" | "gold" | "rose" | "forest";
};

const stories: Story[] = [
  {
    id: "cinderella",
    title: "신데렐라",
    originalTitle: "Cinderella",
    description: "유리 구두가 이끄는 마법 같은 밤",
    tone: "blue",
  },
  {
    id: "little-prince",
    title: "어린 왕자",
    originalTitle: "The Little Prince",
    description: "별과 장미, 그리고 소중한 우정",
    tone: "gold",
  },
  {
    id: "snow-white",
    title: "백설공주",
    originalTitle: "Snow White",
    description: "깊은 숲속에 피어난 용기와 사랑",
    tone: "rose",
  },
  {
    id: "hansel-gretel",
    title: "헨젤과 그레텔",
    originalTitle: "Hansel & Gretel",
    description: "달콤한 집 너머 기다리는 모험",
    tone: "forest",
  },
];

const CINDERELLA_ENTRY_URL = "/cinderella/index.html";

let curtainAudioCtx: AudioContext | null = null;

function unlockCurtainAudio() {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  if (!curtainAudioCtx) {
    curtainAudioCtx = new AudioCtx();
  }
  if (curtainAudioCtx.state === "suspended") {
    curtainAudioCtx.resume();
  }
}

function playCurtainOpenSound() {
  unlockCurtainAudio();
  if (!curtainAudioCtx) return;

  const ctx = curtainAudioCtx;
  const now = ctx.currentTime;
  const duration = 1.65;

  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  // 1) 무거운 벨벳 커튼이 걷히는 소리
  const velvetSrc = ctx.createBufferSource();
  velvetSrc.buffer = buffer;

  const velvetFilter = ctx.createBiquadFilter();
  velvetFilter.type = "bandpass";
  velvetFilter.frequency.setValueAtTime(320, now);
  velvetFilter.frequency.exponentialRampToValueAtTime(880, now + 0.45);
  velvetFilter.frequency.exponentialRampToValueAtTime(260, now + duration);
  velvetFilter.Q.setValueAtTime(1.1, now);

  const velvetGain = ctx.createGain();
  velvetGain.gain.setValueAtTime(0.001, now);
  velvetGain.gain.exponentialRampToValueAtTime(0.32, now + 0.22);
  velvetGain.gain.exponentialRampToValueAtTime(0.18, now + 0.95);
  velvetGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  velvetSrc.connect(velvetFilter);
  velvetFilter.connect(velvetGain);
  velvetGain.connect(ctx.destination);
  velvetSrc.start(now);
  velvetSrc.stop(now + duration);

  // 2) 커튼 레일이 부드럽게 미끄러지는 고음결
  const railSrc = ctx.createBufferSource();
  railSrc.buffer = buffer;

  const railFilter = ctx.createBiquadFilter();
  railFilter.type = "bandpass";
  railFilter.frequency.setValueAtTime(1900, now);
  railFilter.frequency.exponentialRampToValueAtTime(1100, now + 1.1);
  railFilter.Q.setValueAtTime(4.5, now);

  const railGain = ctx.createGain();
  railGain.gain.setValueAtTime(0.001, now);
  railGain.gain.exponentialRampToValueAtTime(0.06, now + 0.15);
  railGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

  railSrc.connect(railFilter);
  railFilter.connect(railGain);
  railGain.connect(ctx.destination);
  railSrc.start(now);
  railSrc.stop(now + 1.2);
}

function playStageLightOffSound() {
  unlockCurtainAudio();
  if (!curtainAudioCtx) return;

  const ctx = curtainAudioCtx;
  const now = ctx.currentTime;

  // 1) 극장 대형 조명 스위치 내려가는 '툭/찰칵' 소리
  const clickSize = Math.floor(ctx.sampleRate * 0.045);
  const clickBuffer = ctx.createBuffer(1, clickSize, ctx.sampleRate);
  const clickData = clickBuffer.getChannelData(0);
  for (let i = 0; i < clickSize; i++) {
    clickData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.008));
  }

  const clickSrc = ctx.createBufferSource();
  clickSrc.buffer = clickBuffer;

  const clickFilter = ctx.createBiquadFilter();
  clickFilter.type = "bandpass";
  clickFilter.frequency.setValueAtTime(1400, now);
  clickFilter.Q.setValueAtTime(1.8, now);

  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(0.45, now);
  clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

  clickSrc.connect(clickFilter);
  clickFilter.connect(clickGain);
  clickGain.connect(ctx.destination);
  clickSrc.start(now);

  // 2) 조명이 꺼지며 남는 묵직한 저음 울림 (차단기 떨어지는 느낌)
  const thudOsc = ctx.createOscillator();
  const thudGain = ctx.createGain();
  thudOsc.type = "sine";
  thudOsc.frequency.setValueAtTime(135, now);
  thudOsc.frequency.exponentialRampToValueAtTime(42, now + 0.16);

  thudGain.gain.setValueAtTime(0.28, now);
  thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

  thudOsc.connect(thudGain);
  thudGain.connect(ctx.destination);
  thudOsc.start(now);
  thudOsc.stop(now + 0.2);
}

function openCinderellaStorybook() {
  window.location.href = CINDERELLA_ENTRY_URL;
}

function TheaterCurtainTransition({
  active,
  onClose,
}: {
  active: boolean;
  onClose: () => void;
}) {
  const [openCurtain, setOpenCurtain] = useState(false);
  const [showStartButton, setShowStartButton] = useState(false);
  const [isEntering, setIsEntering] = useState(false);

  useEffect(() => {
    if (!active) {
      setOpenCurtain(false);
      setShowStartButton(false);
      setIsEntering(false);
      return;
    }

    const startOpenTimer = window.setTimeout(() => {
      setOpenCurtain(true);
      playCurtainOpenSound();
    }, 1250);

    const buttonTimer = window.setTimeout(() => {
      setShowStartButton(true);
    }, 2900);

    return () => {
      window.clearTimeout(startOpenTimer);
      window.clearTimeout(buttonTimer);
    };
  }, [active]);

  const handleEnterStory = () => {
    if (isEntering) return;
    setIsEntering(true);

    // 글자가 사라지기 시작한 직후 조명이 툭 꺼지는 타이밍에 맞춰 효과음 재생
    window.setTimeout(() => {
      playStageLightOffSound();
    }, 240);

    window.setTimeout(() => {
      openCinderellaStorybook();
    }, 950);
  };

  if (!active) return null;

  return (
    <div
      className={`cinema-curtain-stage ${openCurtain ? "is-open" : ""} ${isEntering ? "is-entering" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="신데렐라 무대 입장"
    >
      {/* 양쪽 상단 무대 스포트라이트 */}
      <div className="cinema-spotlight cinema-spotlight-left" aria-hidden="true" />
      <div className="cinema-spotlight cinema-spotlight-right" aria-hidden="true" />

      <div className="cinema-stage-backdrop">
        <p className="cinema-stage-subtitle">A LITTLE FOREST OF STORIES</p>
        <h2 className="cinema-stage-heading">신데렐라</h2>
        <p className="cinema-stage-copy">
          유리 구두가 이끄는 마법 같은 밤, 이야기를 시작할 준비가 되었어요.
        </p>
        <div className={`cinema-start-actions ${showStartButton ? "is-visible" : ""}`}>
          <button
            type="button"
            className="cinema-start-btn"
            onClick={handleEnterStory}
          >
            이야기 시작
          </button>
          <button
            type="button"
            className="cinema-back-btn"
            onClick={onClose}
            disabled={isEntering}
          >
            돌아가기
          </button>
        </div>
        <p className={`cinema-mobile-notice ${showStartButton ? "is-visible" : ""}`}>
          ※ 모바일 환경에서는 일부 인터랙션이 원활하지 않을 수 있습니다.
        </p>
      </div>

      <div className="cinema-curtain cinema-curtain-left" />
      <div className="cinema-curtain cinema-curtain-right" />
      <div className="cinema-curtain-label">CINDERELLA</div>
      <div className="cinema-enter-veil" aria-hidden="true" />
    </div>
  );
}

function IconHeart({ filled = false }: { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function IconArrow({ direction = "right" }: { direction?: "left" | "right" }) {
  return (
    <svg
      className={direction === "left" ? "rotate-180" : ""}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d="M5 12h14m-6-6 6 6-6 6"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function IconClose() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="m6 6 12 12M18 6 6 18"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 42 42">
        <path d="M7 10c5.5 0 10.2 1.8 14 5.3C24.8 11.8 29.5 10 35 10v22c-5.5 0-10.2 1.1-14 4-3.8-2.9-8.5-4-14-4V10Z" />
        <path d="M21 15v21" />
        <path d="m28.5 5 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
      </svg>
    </span>
  );
}

function OpeningAnimation({ onComplete }: { onComplete: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onComplete, 2400);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="opening" aria-hidden="true">
      <div className="watercolor-bloom bloom-one" />
      <div className="watercolor-bloom bloom-two" />
      <div className="watercolor-bloom bloom-three" />
      <div className="opening-content">
        <div className="opening-book">
          <span className="opening-page opening-page-left" />
          <span className="opening-page opening-page-right" />
          <span className="opening-sprout">
            <i />
            <i />
          </span>
        </div>
        <p>마음에 오래 머무는 이야기</p>
        <div className="opening-title">
          <span>이</span>
          <span>야</span>
          <span>기</span>
          <span className="opening-space" />
          <span>숲</span>
        </div>
      </div>
    </div>
  );
}

function StoryArt({ tone }: { tone: Story["tone"] }) {
  const palette = {
    blue: { sky: "#d9e5ea", wash: "#8da8b7", dark: "#506b79", accent: "#f8e4b9" },
    gold: { sky: "#efe4c8", wash: "#ddb95f", dark: "#667d72", accent: "#d48b67" },
    rose: { sky: "#eadfdc", wash: "#c98f8b", dark: "#4e7067", accent: "#f3d9b4" },
    forest: { sky: "#dce5d5", wash: "#8aa181", dark: "#506454", accent: "#d99c72" },
  }[tone];

  return (
    <svg className="story-art" viewBox="0 0 600 440" preserveAspectRatio="xMidYMid slice">
      <defs>
        <filter id={`paper-${tone}`}>
          <feTurbulence baseFrequency=".012" numOctaves="3" seed={tone.length} type="fractalNoise" />
          <feDisplacementMap in="SourceGraphic" scale="9" />
        </filter>
        <linearGradient id={`sky-${tone}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={palette.sky} />
          <stop offset="1" stopColor="#f8f3e8" />
        </linearGradient>
      </defs>
      <rect width="600" height="440" fill={`url(#sky-${tone})`} />
      <g filter={`url(#paper-${tone})`} opacity=".75">
        <ellipse cx="95" cy="95" fill="#fff" opacity=".5" rx="130" ry="90" />
        <ellipse cx="530" cy="170" fill={palette.wash} opacity=".17" rx="170" ry="125" />

        {tone === "blue" && (
          <>
            <circle cx="465" cy="82" r="34" fill={palette.accent} opacity=".75" />
            <path d="M-20 360Q95 260 210 355T430 338T650 345V460H-20Z" fill={palette.wash} opacity=".35" />
            <path d="M352 337h170l-18-132-36-39-33 39-19 54-20-32-21 32Z" fill={palette.dark} opacity=".72" />
            <path d="M439 170h58v167h-58z" fill={palette.dark} opacity=".68" />
            <path d="M172 370c35-44 52-95 54-154 19 32 36 75 41 133l-28 32Z" fill="#6c7b8b" />
            <circle cx="227" cy="198" r="13" fill="#6c7b8b" />
            <path d="M218 235c-26 19-50 23-72 13 26-5 44-17 55-36Z" fill="#9aafbc" />
          </>
        )}

        {tone === "gold" && (
          <>
            <circle cx="478" cy="88" r="47" fill={palette.wash} opacity=".62" />
            <circle cx="92" cy="88" r="3" fill="#fff" />
            <circle cx="182" cy="52" r="2.5" fill="#fff" />
            <circle cx="365" cy="110" r="2" fill="#fff" />
            <path d="M0 364Q125 306 250 363T470 346T620 365V450H0Z" fill={palette.dark} opacity=".3" />
            <ellipse cx="305" cy="345" rx="105" ry="27" fill={palette.accent} opacity=".25" />
            <path d="M295 333c8-53 8-88 0-105m0 39-42-28m43 12 38-31" fill="none" stroke={palette.dark} strokeWidth="8" />
            <circle cx="295" cy="214" r="18" fill={palette.dark} />
            <path d="M277 199q18-31 37 0" fill={palette.wash} />
            <path d="m253 239-22-25m3 4-22 2m77 14 32-23" fill="none" stroke={palette.dark} strokeLinecap="round" strokeWidth="7" />
            <path d="M140 347c4-39 12-60 24-65 15 11 19 32 13 65" fill={palette.accent} opacity=".8" />
            <path d="M159 283c-14-26-3-41 7-50 10 12 16 28-7 50Z" fill="#b76861" />
          </>
        )}

        {tone === "rose" && (
          <>
            <circle cx="477" cy="78" r="27" fill={palette.accent} opacity=".7" />
            <path d="M0 200Q70 95 145 200T295 200T445 200T610 180V450H0Z" fill={palette.dark} opacity=".25" />
            <g fill={palette.dark} opacity=".75">
              <path d="m45 370 53-205 47 205Z" />
              <path d="m110 370 66-245 54 245Z" />
              <path d="m425 370 58-220 57 220Z" />
              <path d="m493 370 54-188 51 188Z" />
            </g>
            <path d="M245 359c22-41 31-83 27-126 34 25 52 65 57 122l-39 28Z" fill="#71847c" />
            <circle cx="274" cy="218" r="14" fill="#71847c" />
            <path d="M263 207q14-29 29-2l-8 11Z" fill="#b9807d" />
            <circle cx="351" cy="352" r="25" fill={palette.accent} opacity=".8" />
            <circle cx="370" cy="363" r="20" fill="#b94f50" opacity=".75" />
          </>
        )}

        {tone === "forest" && (
          <>
            <path d="M0 342Q120 275 250 348T480 330T620 354V450H0Z" fill={palette.dark} opacity=".3" />
            <g fill={palette.dark} opacity=".73">
              <path d="m10 355 62-245 59 245Z" />
              <path d="m70 355 74-290 64 290Z" />
              <path d="m430 355 70-280 70 280Z" />
              <path d="m510 355 55-214 50 214Z" />
            </g>
            <path d="M235 345V210h142v135Z" fill={palette.accent} opacity=".83" />
            <path d="m212 226 94-92 95 92Z" fill="#b87962" opacity=".9" />
            <path d="M286 345v-68h39v68m-60-99h22v24h-22zm79 0h22v24h-22z" fill="#f5e4b9" />
            <path d="m215 223 16-35 19 17 20-35 24 16 23-44 23 42 22-15 21 36 18-17 17 35" fill="none" stroke="#f4e3c1" strokeLinecap="round" strokeWidth="15" />
            <path d="M166 366c6-39 10-60 26-80m0 0c15 10 20 37 16 80m-20-60-17-11m23 16 17-12" fill="none" stroke="#6e8171" strokeLinecap="round" strokeWidth="8" />
          </>
        )}
      </g>
      <rect width="600" height="440" fill="#fff" opacity=".07" />
    </svg>
  );
}

function Header({
  activeTab,
  onTabChange,
  onHome,
}: {
  activeTab: "all" | "saved";
  onTabChange: (tab: "all" | "saved") => void;
  onHome: () => void;
}) {
  return (
    <header className="site-header">
      <button className="brand" onClick={onHome} aria-label="이야기 숲 홈">
        <BrandMark />
        <span>이야기 숲</span>
      </button>
      <nav aria-label="주요 메뉴">
        <button className={activeTab === "all" ? "active" : ""} onClick={() => onTabChange("all")}>
          전체 동화
        </button>
        <button
          className={activeTab === "saved" ? "active" : ""}
          onClick={() => onTabChange("saved")}
        >
          찜한 동화
        </button>
      </nav>
    </header>
  );
}

function HomePage({ onStartCinderella }: { onStartCinderella: () => void }) {
  const [activeTab, setActiveTab] = useState<"all" | "saved">("all");
  const [saved, setSaved] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("favorite-stories") ?? "[]");
    } catch {
      return [];
    }
  });
  const [comingSoon, setComingSoon] = useState<Story | null>(null);

  useEffect(() => {
    localStorage.setItem("favorite-stories", JSON.stringify(saved));
  }, [saved]);

  useEffect(() => {
    if (!comingSoon) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setComingSoon(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [comingSoon]);

  const visibleStories =
    activeTab === "all" ? stories : stories.filter((story) => saved.includes(story.id));

  const toggleSaved = (id: string) => {
    setSaved((current) =>
      current.includes(id) ? current.filter((storyId) => storyId !== id) : [...current, id],
    );
  };

  return (
    <div className="site-shell">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onHome={() => setActiveTab("all")}
      />
      <main className="home-main">
        <section className="intro">
          <p className="eyebrow">A LITTLE FOREST OF STORIES</p>
          <h1>
            오늘은 어떤 이야기를
            <br />
            만나볼까요?
          </h1>
          <p className="intro-copy">
            페이지를 넘기며 만나는 작은 기적,
            <br className="mobile-break" /> 오래도록 마음에 머무는 이야기를 들려드릴게요.
          </p>
          <span className="leaf leaf-one" />
          <span className="leaf leaf-two" />
        </section>

        {visibleStories.length > 0 ? (
          <section className="story-grid" aria-label={activeTab === "all" ? "전체 동화" : "찜한 동화"}>
            {visibleStories.map((story, index) => {
              const isSaved = saved.includes(story.id);
              return (
                <article className="story-card" key={story.id} style={{ "--delay": `${index * 80}ms` } as React.CSSProperties}>
                  <button
                    className="art-button"
                    onClick={() =>
                      story.id === "cinderella"
                        ? onStartCinderella()
                        : setComingSoon(story)
                    }
                    aria-label={`${story.title} 동화 열기`}
                  >
                    <StoryArt tone={story.tone} />
                    <span className="read-label">
                      이야기 열기 <IconArrow />
                    </span>
                  </button>
                  <div className="card-content">
                    <div>
                      <p className="original-title">{story.originalTitle}</p>
                      <h2>{story.title}</h2>
                      <p className="story-description">{story.description}</p>
                    </div>
                    <button
                      className={`heart-button ${isSaved ? "saved" : ""}`}
                      onClick={() => toggleSaved(story.id)}
                      aria-label={isSaved ? `${story.title} 찜 해제` : `${story.title} 찜하기`}
                      aria-pressed={isSaved}
                    >
                      <IconHeart filled={isSaved} />
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        ) : (
          <section className="empty-state">
            <span className="empty-heart">
              <IconHeart />
            </span>
            <h2>아직 찜한 동화가 없어요</h2>
            <p>마음에 드는 동화의 하트를 눌러<br />나만의 책장을 채워보세요.</p>
            <button onClick={() => setActiveTab("all")}>동화 둘러보기</button>
          </section>
        )}
      </main>

      {comingSoon && (
        <div className="modal-backdrop" onMouseDown={() => setComingSoon(null)}>
          <section
            className="coming-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button className="modal-close" onClick={() => setComingSoon(null)} aria-label="닫기">
              <IconClose />
            </button>
            <div className="modal-art">
              <StoryArt tone={comingSoon.tone} />
            </div>
            <p className="eyebrow">COMING SOON</p>
            <h2 id="modal-title">{comingSoon.title}</h2>
            <p>새로운 이야기를 정성껏 준비하고 있어요.<br />조금만 기다려 주세요.</p>
            <button className="modal-confirm" onClick={() => setComingSoon(null)}>
              알겠어요
            </button>
          </section>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [showOpening, setShowOpening] = useState(true);
  const [isOpeningCurtain, setIsOpeningCurtain] = useState(false);

  useEffect(() => {
    if (window.location.pathname === "/story/cinderella") {
      openCinderellaStorybook();
    }
  }, []);

  const handleStartCinderella = () => {
    unlockCurtainAudio();
    setIsOpeningCurtain(true);
  };

  return (
    <>
      <HomePage onStartCinderella={handleStartCinderella} />
      <TheaterCurtainTransition
        active={isOpeningCurtain}
        onClose={() => setIsOpeningCurtain(false)}
      />
      {showOpening && <OpeningAnimation onComplete={() => setShowOpening(false)} />}
    </>
  );
}