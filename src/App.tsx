/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  Lock,
  Mic,
  QrCode,
  RotateCcw,
  Share2,
  Sparkles,
  Square,
  Tv,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import {FormEvent, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {InviteFriendModal} from './components/InviteFriendModal';
import {LegalDocType, LegalModal} from './components/LegalModal';
import {OfflineIndicator, PWAInstallButton} from './components/PWAInstallButton';
import {SignOffIntermission} from './components/SignOffIntermission';
import {EMBLEMS_BY_ID, SHOW_EMBLEMS, ShowEmblem} from './data/showEmblems';
import {RawTriviaQuestion, SHOWS_BY_ID, SHOWS_MANIFEST, ShowMeta} from './data/shows';
import {AnnouncerVoiceId, useAnnouncerVoice} from './hooks/useAnnouncerVoice';

const AMAZON_TAG = 'retrodial-20';
const STORAGE_KEY = 'retrodial_70s_tv_state_v4';
const LIGHTNING_SECONDS = 15;

type TabName = 'quiz' | 'guide' | 'badges' | 'community' | 'adfree';
type BroadcastMode = 'daily' | 'show' | 'playlist' | 'fresh' | 'replay';

interface BroadcastPlaylist {
  id: string;
  title: string;
  subtitle: string;
  showIds: string[];
}

interface ActiveQuestion {
  showId: string;
  showTitle: string;
  amazonQuery: string;
  amazonUrl?: string;
  qIndex: number;
  q: string;
  options: string[];
  correctIndex: number;
  fact: string;
}

interface RoundHistoryEntry {
  question: ActiveQuestion;
  selectedIdx: number | null;
  isCorrect: boolean;
  timedOut: boolean;
  pointsEarned: number;
}

interface FanFact {
  show: string;
  text: string;
}

interface AppIdea {
  title: string;
  notes: string;
}

interface PersistedState {
  soundOn: boolean;
  announcerAuto: boolean;
  announcerVoice: AnnouncerVoiceId;
  adFree: boolean;
  score: number;
  streak: number;
  lastPlayDate: string;
  roundsPlayed: number;
  perfectRounds: number;
  answeredByShow: Record<string, number[]>;
  masteredShows: Record<string, boolean>;
  fanFacts: FanFact[];
  appIdeas: AppIdea[];
}

const DEFAULT_PERSISTED: PersistedState = {
  soundOn: true,
  announcerAuto: false,
  announcerVoice: 'booth',
  adFree: false,
  score: 0,
  streak: 0,
  lastPlayDate: '',
  roundsPlayed: 0,
  perfectRounds: 0,
  answeredByShow: {},
  masteredShows: {},
  fanFacts: [],
  appIdeas: [],
};

function loadPersistedState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED;
    const saved = JSON.parse(raw) as Partial<PersistedState>;
    const savedVoice =
      saved.announcerVoice === 'host' ||
      saved.announcerVoice === 'hostess' ||
      saved.announcerVoice === 'booth'
        ? saved.announcerVoice
        : 'booth';
    return {
      soundOn: typeof saved.soundOn === 'boolean' ? saved.soundOn : true,
      announcerAuto: typeof saved.announcerAuto === 'boolean' ? saved.announcerAuto : false,
      announcerVoice: savedVoice,
      adFree: typeof saved.adFree === 'boolean' ? saved.adFree : false,
      score: typeof saved.score === 'number' ? saved.score : 0,
      streak: typeof saved.streak === 'number' ? saved.streak : 0,
      lastPlayDate: typeof saved.lastPlayDate === 'string' ? saved.lastPlayDate : '',
      roundsPlayed: typeof saved.roundsPlayed === 'number' ? saved.roundsPlayed : 0,
      perfectRounds: typeof saved.perfectRounds === 'number' ? saved.perfectRounds : 0,
      answeredByShow:
        saved.answeredByShow && typeof saved.answeredByShow === 'object' ? saved.answeredByShow : {},
      masteredShows:
        saved.masteredShows && typeof saved.masteredShows === 'object' ? saved.masteredShows : {},
      fanFacts: Array.isArray(saved.fanFacts) ? saved.fanFacts : [],
      appIdeas: Array.isArray(saved.appIdeas) ? saved.appIdeas : [],
    };
  } catch {
    return DEFAULT_PERSISTED;
  }
}

function savePersistedState(data: PersistedState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore localStorage quota/privacy errors inside embedded frames
  }
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function getLocalDateStr(dateObj = new Date()): string {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getRank(pts: number): string {
  if (pts >= 2500) return 'Network Mogul';
  if (pts >= 1500) return 'Prime-Time Legend';
  if (pts >= 800) return 'TV Guide Editor';
  if (pts >= 300) return 'Rerun Regular';
  return 'Couch Potato';
}

function getAmazonProductUrl(question: ActiveQuestion): string {
  if (question.amazonUrl) {
    return question.amazonUrl;
  }
  return `https://www.amazon.com/s?k=${encodeURIComponent(question.amazonQuery)}&tag=${encodeURIComponent(AMAZON_TAG)}`;
}

function buildQuestionObj(
  showMeta: ShowMeta,
  qIndex: number,
  rawQ: RawTriviaQuestion
): ActiveQuestion {
  const dataset = SHOWS_BY_ID[showMeta.id];
  const correctText = rawQ.a[rawQ.correct];
  const shuffledOptions = shuffleArray(rawQ.a);
  const newCorrectIndex = shuffledOptions.indexOf(correctText);
  return {
    showId: showMeta.id,
    showTitle: dataset?.title || showMeta.title,
    amazonQuery: dataset?.amazonQuery || showMeta.amazonQuery || `${showMeta.title} complete series DVD`,
    amazonUrl: dataset?.amazonUrl || showMeta.amazonUrl,
    qIndex,
    q: rawQ.q,
    options: shuffledOptions,
    correctIndex: newCorrectIndex,
    fact: rawQ.fact || '',
  };
}

const BROADCAST_PLAYLISTS: BroadcastPlaylist[] = [
  {
    id: 'sitcom-night',
    title: '70s Sitcom & Variety',
    subtitle: 'Living-room laughs from Bunkers to Carol Burnett',
    showIds: [
      'all-in-the-family',
      'mash',
      'happy-days',
      'brady-bunch',
      'threes-company',
      'sanford-and-son',
      'the-jeffersons',
      'good-times',
      'mary-tyler-moore',
      'wkrp-in-cincinnati',
      'laverne-and-shirley',
      'the-odd-couple',
      'bob-newhart-show',
      'taxi',
      'welcome-back-kotter',
      'carol-burnett-show',
    ],
  },
  {
    id: 'crime-hour',
    title: 'Crime & Detective Hour',
    subtitle: 'Private eyes, street cruisers & precinct desks',
    showIds: [
      'columbo',
      'the-rockford-files',
      'barney-miller',
      'charlies-angels',
      'starsky-and-hutch',
    ],
  },
  {
    id: 'action-frontier',
    title: 'Action, Bionic & Frontier',
    subtitle: 'High-stakes adventures & Walnut Grove',
    showIds: [
      'six-million-dollar-man',
      'bionic-woman',
      'wonder-woman',
      'little-house-on-the-prairie',
      'charlies-angels',
      'mash',
    ],
  },
];

function createDailyMixRound(answeredByShow: Record<string, number[]>): ActiveQuestion[] {
  const pickedShows = shuffleArray(SHOWS_MANIFEST).slice(0, 5);
  return pickedShows.map((showMeta) => {
    const dataset = SHOWS_BY_ID[showMeta.id];
    const questions = dataset?.questions || [];
    const answered = answeredByShow[showMeta.id] || [];
    const pool = questions
      .map((item, index) => ({index, item}))
      .filter((entry) => !answered.includes(entry.index));
    const source = pool.length > 0 ? pool : questions.map((item, index) => ({index, item}));
    const chosen = source[Math.floor(Math.random() * source.length)];
    return buildQuestionObj(showMeta, chosen.index, chosen.item);
  });
}

function createSingleShowRound(
  showMeta: ShowMeta,
  answeredByShow: Record<string, number[]>
): ActiveQuestion[] {
  const dataset = SHOWS_BY_ID[showMeta.id];
  const questions = dataset?.questions || [];
  const answered = answeredByShow[showMeta.id] || [];
  const all = questions.map((item, index) => ({index, item}));
  const unanswered = all.filter((entry) => !answered.includes(entry.index));
  const chosenPairs = shuffleArray(unanswered).slice(0, 5);

  if (chosenPairs.length < 5) {
    const remaining = shuffleArray(all);
    for (let i = 0; i < remaining.length && chosenPairs.length < 5; i++) {
      if (!chosenPairs.some((p) => p.index === remaining[i].index)) {
        chosenPairs.push(remaining[i]);
      }
    }
  }

  return chosenPairs.map((pair) => buildQuestionObj(showMeta, pair.index, pair.item));
}

function createPlaylistRound(
  playlist: BroadcastPlaylist,
  answeredByShow: Record<string, number[]>
): ActiveQuestion[] {
  const eligibleShows = SHOWS_MANIFEST.filter((s) => playlist.showIds.includes(s.id));
  const pool: {showMeta: ShowMeta; index: number; item: RawTriviaQuestion}[] = [];

  eligibleShows.forEach((showMeta) => {
    const dataset = SHOWS_BY_ID[showMeta.id];
    const questions = dataset?.questions || [];
    const answered = answeredByShow[showMeta.id] || [];
    questions.forEach((item, index) => {
      if (!answered.includes(index)) {
        pool.push({showMeta, index, item});
      }
    });
  });

  if (pool.length < 5) {
    eligibleShows.forEach((showMeta) => {
      const dataset = SHOWS_BY_ID[showMeta.id];
      const questions = dataset?.questions || [];
      questions.forEach((item, index) => {
        if (!pool.some((p) => p.showMeta.id === showMeta.id && p.index === index)) {
          pool.push({showMeta, index, item});
        }
      });
    });
  }

  return shuffleArray(pool)
    .slice(0, 5)
    .map((entry) => buildQuestionObj(entry.showMeta, entry.index, entry.item));
}

function createFreshRerunsRound(answeredByShow: Record<string, number[]>): ActiveQuestion[] {
  const unansweredPool: {showMeta: ShowMeta; index: number; item: RawTriviaQuestion}[] = [];
  SHOWS_MANIFEST.forEach((showMeta) => {
    const dataset = SHOWS_BY_ID[showMeta.id];
    const questions = dataset?.questions || [];
    const answered = answeredByShow[showMeta.id] || [];
    questions.forEach((item, index) => {
      if (!answered.includes(index)) {
        unansweredPool.push({showMeta, index, item});
      }
    });
  });

  if (unansweredPool.length >= 5) {
    return shuffleArray(unansweredPool)
      .slice(0, 5)
      .map((entry) => buildQuestionObj(entry.showMeta, entry.index, entry.item));
  }

  return createDailyMixRound(answeredByShow);
}

function createReplayQuestion(q: ActiveQuestion): ActiveQuestion {
  const correctText = q.options[q.correctIndex];
  const shuffledOptions = shuffleArray(q.options);
  return {
    ...q,
    options: shuffledOptions,
    correctIndex: shuffledOptions.indexOf(correctText),
  };
}

const DIAL_TICKS = Array.from({length: 12}, (_, i) => i * 30);

function RotaryChannelKnob({
  emblem,
  dialAngle,
  onSpin,
  size = 'lg',
}: {
  emblem: ShowEmblem;
  dialAngle: number;
  onSpin: () => void;
  size?: 'sm' | 'lg';
}) {
  const isLarge = size === 'lg';

  return (
    <button
      type="button"
      onClick={onSpin}
      title={`${emblem.title} (${emblem.ch}) — Click to spin channel dial`}
      aria-label={`Channel selector dial, currently tuned to ${emblem.ch}, ${emblem.title}. Click to spin to next channel.`}
      className={`group relative flex cursor-pointer items-center justify-center rounded-full transition-transform duration-100 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb838] select-none ${
        isLarge ? 'h-[112px] w-[112px]' : 'h-[62px] w-[62px]'
      }`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-[0_6px_10px_rgba(0,0,0,0.7)]" aria-hidden="true">
        {/* Outer brushed metal bezel */}
        <circle cx="50" cy="50" r="47" fill="#3b3027" stroke="#b9ab94" strokeWidth="2.5" />
        {/* 12 Channel detent ticks */}
        {DIAL_TICKS.map((deg) => (
          <line
            key={deg}
            x1="50"
            y1="6"
            x2="50"
            y2="11"
            stroke="#f5d882"
            strokeWidth="2.2"
            strokeLinecap="round"
            transform={`rotate(${deg} 50 50)`}
          />
        ))}
        {/* Rotating knurled bakelite grip & chrome pointer */}
        <g transform={`rotate(${dialAngle} 50 50)`}>
          <circle cx="50" cy="50" r="35" fill="#1b120c" stroke="#7d6c57" strokeWidth="2.5" />
          <circle cx="50" cy="50" r="31" fill="none" stroke="#4f3d2d" strokeWidth="3" strokeDasharray="3 3" />
          {/* Pointer fin */}
          <rect x="46.5" y="13" width="7" height="22" rx="2" fill="#e5d9c3" stroke="#1b120c" strokeWidth="1" />
          <circle cx="50" cy="18" r="2" fill="#d4551d" />
        </g>
        {/* Center metallic cap */}
        <circle cx="50" cy="50" r="19" fill="#2d1d12" stroke="#d4aa4d" strokeWidth="2" />
      </svg>
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
        {emblem.renderSvg(isLarge ? 'w-6 h-6' : 'w-4 h-4')}
      </span>
    </button>
  );
}

export default function App() {
  const [persisted, setPersisted] = useState<PersistedState>(() => loadPersistedState());
  const [initialRoute] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedShowId = params.get('show');
    const requestedTab = params.get('tab');
    const matchedShow = requestedShowId
      ? SHOWS_MANIFEST.find((s) => s.id === requestedShowId) || null
      : null;
    const validTab: TabName =
      requestedTab === 'guide' ||
      requestedTab === 'badges' ||
      requestedTab === 'community' ||
      requestedTab === 'adfree'
        ? requestedTab
        : 'quiz';
    return {matchedShow, validTab};
  });
  const [activeTab, setActiveTab] = useState<TabName>(() =>
    initialRoute.matchedShow ? 'quiz' : initialRoute.validTab
  );
  const [mode, setMode] = useState<BroadcastMode>(() =>
    initialRoute.matchedShow ? 'show' : 'daily'
  );
  const [modeLabel, setModeLabel] = useState<string>(() =>
    initialRoute.matchedShow ? initialRoute.matchedShow.title : 'Daily Mix'
  );
  const [activeShowId, setActiveShowId] = useState<string | null>(() =>
    initialRoute.matchedShow ? initialRoute.matchedShow.id : null
  );
  const [timedMode, setTimedMode] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<number>(LIGHTNING_SECONDS);
  const [isTimedOut, setIsTimedOut] = useState<boolean>(false);
  const [lastSpeedBonus, setLastSpeedBonus] = useState<number>(0);
  const [roundQuestions, setRoundQuestions] = useState<ActiveQuestion[]>(() => {
    const saved = loadPersistedState();
    if (initialRoute.matchedShow) {
      return createSingleShowRound(initialRoute.matchedShow, saved.answeredByShow);
    }
    return createDailyMixRound(saved.answeredByShow);
  });
  const [roundHistory, setRoundHistory] = useState<RoundHistoryEntry[]>([]);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'missed'>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [roundScore, setRoundScore] = useState(0);
  const [roundPointsEarned, setRoundPointsEarned] = useState(0);
  const [hintsLeft, setHintsLeft] = useState(2);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [newlyMasteredShow, setNewlyMasteredShow] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [showSignOff, setShowSignOff] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [checkoutNotice, setCheckoutNotice] = useState('');
  const [checkoutFallbackUrl, setCheckoutFallbackUrl] = useState<string | null>(null);
  const [restoreEmail, setRestoreEmail] = useState('');
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreFeedback, setRestoreFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [dialOverrideIdx, setDialOverrideIdx] = useState<number | null>(null);
  const [shareNotice, setShareNotice] = useState('');
  const [badgeShareMsg, setBadgeShareMsg] = useState('');

  // Community form state
  const [factShow, setFactShow] = useState('');
  const [factText, setFactText] = useState('');
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaNotes, setIdeaNotes] = useState('');

  const [displayedScore, setDisplayedScore] = useState<number>(() => persisted.score);
  const [isScoreCounting, setIsScoreCounting] = useState(false);
  const [channelFlashKey, setChannelFlashKey] = useState(0);
  const [channelOsd, setChannelOsd] = useState<{ch: string; title: string} | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const displayedScoreRef = useRef<number>(persisted.score);
  const osdTimeoutRef = useRef<number | null>(null);
  const lastAutoAnnouncedRef = useRef<string>('');

  const announcer = useAnnouncerVoice(persisted.soundOn);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const stripeStatus = params.get('stripe_status');
    const sessionId = params.get('session_id');
    if (!stripeStatus) return;

    window.history.replaceState({}, '', window.location.pathname);
    setActiveTab('adfree');

    if (stripeStatus === 'cancelled') {
      setCheckoutNotice('Checkout was cancelled — no charge was made.');
      return;
    }

    if (stripeStatus === 'success' && sessionId) {
      let active = true;
      setCheckoutBusy(true);
      setCheckoutError('');
      setCheckoutNotice('Verifying your payment with Stripe...');

      void fetch('/api/stripe/verify-session', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({sessionId}),
      })
        .then(async (res) => {
          const data = (await res.json().catch(() => null)) as {
            verified?: boolean;
            customerEmail?: string | null;
            error?: string;
          } | null;
          if (!active) return;
          if (res.ok && data?.verified) {
            setPersisted((prev) => ({...prev, adFree: true}));
            setCheckoutNotice(
              data.customerEmail
                ? `Payment verified for ${data.customerEmail}! Lifetime Ad-Free is now active.`
                : 'Payment verified! Lifetime Ad-Free is now active.'
            );
          } else {
            setCheckoutNotice('');
            setCheckoutError(
              data?.error || 'Could not confirm your payment yet. Try Restore Purchase below.'
            );
          }
        })
        .catch(() => {
          if (!active) return;
          setCheckoutNotice('');
          setCheckoutError('Unable to reach payment verification right now. Try Restore Purchase below.');
        })
        .finally(() => {
          if (active) setCheckoutBusy(false);
        });

      return () => {
        active = false;
      };
    }
  }, []);

  const handleStartAdFreeCheckout = async () => {
    setCheckoutBusy(true);
    setCheckoutError('');
    setCheckoutNotice('');
    setCheckoutFallbackUrl(null);

    try {
      const response = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
      });
      const data = (await response.json().catch(() => null)) as {
        url?: string;
        error?: string;
      } | null;

      if (!response.ok || !data?.url) {
        setCheckoutError(data?.error || 'Unable to start Stripe checkout right now.');
        return;
      }

      const isEmbedded = window.self !== window.top;
      if (!isEmbedded) {
        window.location.assign(data.url);
        return;
      }

      setCheckoutFallbackUrl(data.url);
      setCheckoutNotice('Stripe Checkout is ready! Click below to open secure checkout in a new tab.');
    } catch {
      setCheckoutError('Unable to reach Stripe checkout right now. Please try again.');
    } finally {
      setCheckoutBusy(false);
    }
  };

  const handleRestorePurchase = async (e: FormEvent) => {
    e.preventDefault();
    const email = restoreEmail.trim();
    if (!email) return;

    setRestoreBusy(true);
    setRestoreFeedback(null);

    try {
      const response = await fetch('/api/stripe/restore', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email}),
      });
      const data = (await response.json().catch(() => null)) as {
        restored?: boolean;
        message?: string;
        error?: string;
      } | null;

      if (!response.ok) {
        setRestoreFeedback({
          type: 'error',
          text: data?.error || 'Unable to look up purchase right now.',
        });
        return;
      }

      if (data?.restored) {
        setPersisted((prev) => ({...prev, adFree: true}));
        setRestoreFeedback({
          type: 'success',
          text: 'Purchase found! Lifetime Ad-Free has been restored on this device.',
        });
        setRestoreEmail('');
      } else {
        setRestoreFeedback({
          type: 'info',
          text:
            data?.message ||
            'No completed RetroDial Ad-Free Lifetime purchase was found for that email.',
        });
      }
    } catch {
      setRestoreFeedback({
        type: 'error',
        text: 'Unable to reach purchase lookup right now. Please try again.',
      });
    } finally {
      setRestoreBusy(false);
    }
  };

  useEffect(() => {
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    let pageTitle = "Classic 70's TV Trivia – 25 Shows & 625 Questions";
    let pageDescription =
      'Test your memory across 25 iconic 1970s TV shows and 625 questions with our rotary VHF/UHF dial, spoken announcer, and Daily Mix on RetroDial Interactive.';
    let canonicalUrl = baseUrl;

    if (activeTab === 'quiz' && mode === 'show' && activeShowId) {
      const emblem = EMBLEMS_BY_ID[activeShowId];
      const channelText = emblem ? `${emblem.ch} ` : '';
      pageTitle = `${modeLabel} Trivia – Classic 70's TV Trivia`;
      pageDescription = `Test your memory on ${modeLabel} (${channelText}on KRD-70) with 25 classic 1970s TV trivia questions, behind-the-scenes facts, and spoken announcer playback.`;
      canonicalUrl = `${baseUrl}?show=${encodeURIComponent(activeShowId)}`;
    } else if (activeTab === 'guide') {
      pageTitle = "70's TV Guide – All 25 Classic Shows | RetroDial";
      pageDescription =
        'Browse all 25 classic 1970s TV trivia channels from All in the Family and M*A*S*H to Taxi and Columbo, plus themed marathon broadcasts.';
      canonicalUrl = `${baseUrl}?tab=guide`;
    } else if (activeTab === 'badges') {
      pageTitle = "Badges & Gold Stamps – Classic 70's TV Trivia";
    } else if (activeTab === 'community') {
      pageTitle = "Suggest Fan Facts – Classic 70's TV Trivia";
    } else if (activeTab === 'adfree') {
      pageTitle = "Ad-Free Broadcast Pass – Classic 70's TV Trivia";
    }

    document.title = pageTitle;

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute('content', pageDescription);
    }

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute('content', pageTitle);
    }

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) {
      ogDesc.setAttribute('content', pageDescription);
    }

    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) {
      ogUrl.setAttribute('content', canonicalUrl);
    }

    const twitterTitle = document.querySelector('meta[name="twitter:title"]');
    if (twitterTitle) {
      twitterTitle.setAttribute('content', pageTitle);
    }

    const twitterDesc = document.querySelector('meta[name="twitter:description"]');
    if (twitterDesc) {
      twitterDesc.setAttribute('content', pageDescription);
    }

    const canonicalLink = document.querySelector('link[rel="canonical"]');
    if (canonicalLink) {
      canonicalLink.setAttribute('href', canonicalUrl);
    }
  }, [activeShowId, activeTab, mode, modeLabel]);

  const triggerChannelFeedback = useCallback((emblem: ShowEmblem) => {
    setChannelFlashKey((prev) => prev + 1);
    setChannelOsd({ch: emblem.ch, title: emblem.title});
    if (osdTimeoutRef.current !== null) {
      window.clearTimeout(osdTimeoutRef.current);
    }
    osdTimeoutRef.current = window.setTimeout(() => {
      setChannelOsd(null);
      osdTimeoutRef.current = null;
    }, 1600);
  }, []);

  useEffect(() => {
    return () => {
      if (osdTimeoutRef.current !== null) {
        window.clearTimeout(osdTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    savePersistedState(persisted);
  }, [persisted]);

  useEffect(() => {
    const startVal = displayedScoreRef.current;
    const targetVal = persisted.score;
    if (startVal === targetVal) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || targetVal < startVal) {
      displayedScoreRef.current = targetVal;
      setDisplayedScore(targetVal);
      setIsScoreCounting(false);
      return;
    }

    const diff = targetVal - startVal;
    const duration = Math.min(700, Math.max(400, diff * 8));
    let startTime: number | null = null;
    let rafId = 0;

    setIsScoreCounting(true);

    const step = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(startVal + diff * eased);

      if (nextVal !== displayedScoreRef.current) {
        displayedScoreRef.current = nextVal;
        setDisplayedScore(nextVal);
      }

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        displayedScoreRef.current = targetVal;
        setDisplayedScore(targetVal);
        setIsScoreCounting(false);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [persisted.score]);

  const playTone = useCallback(
    (freq: number, duration: number, type: OscillatorType = 'triangle') => {
      if (!persisted.soundOn) return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
      } catch {
        // Ignore audio errors
      }
    },
    [persisted.soundOn]
  );

  const playDialStaticBurst = useCallback(() => {
    if (!persisted.soundOn) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const now = ctx.currentTime;

      // 1. Mechanical rotary detent click-thump
      const thumpOsc = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thumpOsc.type = 'triangle';
      thumpOsc.frequency.setValueAtTime(240, now);
      thumpOsc.frequency.exponentialRampToValueAtTime(75, now + 0.045);
      thumpGain.gain.setValueAtTime(0.11, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      thumpOsc.connect(thumpGain);
      thumpGain.connect(ctx.destination);
      thumpOsc.start(now);
      thumpOsc.stop(now + 0.05);

      // 2. Short bandpass-filtered white noise burst (~140ms) simulating analog UHF/VHF tuning static
      const duration = 0.14;
      const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(0.85, now);
      filter.frequency.setValueAtTime(2300, now);
      filter.frequency.exponentialRampToValueAtTime(1250, now + duration);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, now);
      noiseGain.gain.linearRampToValueAtTime(0.1, now + 0.014);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noiseSrc.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noiseSrc.start(now);
      noiseSrc.stop(now + duration + 0.01);
    } catch {
      // Ignore audio errors
    }
  }, [persisted.soundOn]);

  const currentQuestion = roundQuestions[currentIndex] || null;

  const masteredCount = useMemo(() => {
    return SHOWS_MANIFEST.reduce((acc, s) => {
      const ans = persisted.answeredByShow[s.id] || [];
      return persisted.masteredShows[s.id] || ans.length >= 25 ? acc + 1 : acc;
    }, 0);
  }, [persisted.answeredByShow, persisted.masteredShows]);

  const activeEmblem = useMemo(() => {
    if (dialOverrideIdx !== null) {
      return SHOW_EMBLEMS[dialOverrideIdx % SHOW_EMBLEMS.length];
    }
    if (currentQuestion && EMBLEMS_BY_ID[currentQuestion.showId]) {
      return EMBLEMS_BY_ID[currentQuestion.showId];
    }
    return SHOW_EMBLEMS[0];
  }, [dialOverrideIdx, currentQuestion]);

  const dialAngle = useMemo(() => {
    const idx = SHOW_EMBLEMS.findIndex((e) => e.id === activeEmblem.id);
    return Math.round(((idx >= 0 ? idx : 0) * 360) / SHOW_EMBLEMS.length);
  }, [activeEmblem.id]);

  const dialShowMeta = useMemo(() => {
    return SHOWS_MANIFEST.find((s) => s.id === activeEmblem.id) || null;
  }, [activeEmblem.id]);

  const speakQuestion = useCallback(
    (q: ActiveQuestion, qIdx: number, total: number) => {
      const channel = EMBLEMS_BY_ID[q.showId]?.ch || '';
      void announcer.speak({
        kind: 'question',
        voiceId: persisted.announcerVoice,
        showTitle: q.showTitle,
        channel,
        question: q.q,
        questionNumber: qIdx + 1,
        totalQuestions: total,
      });
    },
    [announcer, persisted.announcerVoice]
  );

  const speakWrapUp = useCallback(() => {
    void announcer.speak({
      kind: 'wrapup',
      voiceId: persisted.announcerVoice,
      modeLabel,
      accuracy: roundScore,
      totalQuestions: roundQuestions.length,
      pointsEarned: roundPointsEarned,
      streak: persisted.streak,
      rank: getRank(persisted.score),
      masteredCount,
      totalShows: SHOWS_MANIFEST.length,
    });
  }, [
    announcer,
    masteredCount,
    modeLabel,
    persisted.announcerVoice,
    persisted.score,
    persisted.streak,
    roundPointsEarned,
    roundQuestions.length,
    roundScore,
  ]);

  const speakSignOff = useCallback(() => {
    void announcer.speak({
      kind: 'signoff',
      voiceId: persisted.announcerVoice,
    });
  }, [announcer, persisted.announcerVoice]);

  const resetRoundUi = useCallback(
    (questions: ActiveQuestion[], nextMode: BroadcastMode, nextLabel: string) => {
      announcer.stop();
      announcer.clearError();
      lastAutoAnnouncedRef.current = '';
      setMode(nextMode);
      setModeLabel(nextLabel);
      setActiveTab('quiz');
      setRoundQuestions(questions);
      setRoundHistory([]);
      setReviewFilter('all');
      setCurrentIndex(0);
      setRoundScore(0);
      setRoundPointsEarned(0);
      setHintsLeft(2);
      setEliminatedIndices([]);
      setSelectedIdx(null);
      setIsTimedOut(false);
      setLastSpeedBonus(0);
      setTimeLeft(LIGHTNING_SECONDS);
      setNewlyMasteredShow(null);
      setShowSummary(false);
      setDialOverrideIdx(null);
      setShareNotice('');
    },
    [announcer]
  );

  const startDailyMix = useCallback(() => {
    setActiveShowId(null);
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    resetRoundUi(createDailyMixRound(persisted.answeredByShow), 'daily', 'Daily Mix');
  }, [persisted.answeredByShow, resetRoundUi]);

  const startSingleShow = useCallback(
    (showMeta: ShowMeta) => {
      playDialStaticBurst();
      const emblem = EMBLEMS_BY_ID[showMeta.id];
      if (emblem) triggerChannelFeedback(emblem);
      setActiveShowId(showMeta.id);
      window.history.replaceState(
        {},
        '',
        `${window.location.pathname}?show=${encodeURIComponent(showMeta.id)}`
      );
      resetRoundUi(createSingleShowRound(showMeta, persisted.answeredByShow), 'show', showMeta.title);
    },
    [persisted.answeredByShow, playDialStaticBurst, resetRoundUi, triggerChannelFeedback]
  );

  const startPlaylistRound = useCallback(
    (playlist: BroadcastPlaylist) => {
      playTone(520, 0.06, 'square');
      setActiveShowId(null);
      if (window.location.search) {
        window.history.replaceState({}, '', window.location.pathname);
      }
      resetRoundUi(
        createPlaylistRound(playlist, persisted.answeredByShow),
        'playlist',
        playlist.title
      );
    },
    [persisted.answeredByShow, playTone, resetRoundUi]
  );

  const startFreshReruns = useCallback(() => {
    playTone(520, 0.06, 'square');
    setActiveShowId(null);
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    resetRoundUi(
      createFreshRerunsRound(persisted.answeredByShow),
      'fresh',
      'Fresh Reruns (Unanswered)'
    );
  }, [persisted.answeredByShow, playTone, resetRoundUi]);

  const startMissedReplay = useCallback(() => {
    const missedQuestions = roundHistory
      .filter((entry) => !entry.isCorrect)
      .map((entry) => createReplayQuestion(entry.question));
    if (missedQuestions.length === 0) return;
    playTone(520, 0.06, 'square');
    resetRoundUi(missedQuestions, 'replay', 'Missed Questions Replay');
  }, [playTone, resetRoundUi, roundHistory]);

  const handleTabClick = (tab: TabName) => {
    playTone(520, 0.06, 'square');
    if (tab !== 'quiz') {
      announcer.stop();
    }
    setActiveTab(tab);
    if (tab === 'guide') {
      window.history.replaceState({}, '', `${window.location.pathname}?tab=guide`);
    } else if (tab === 'quiz' && (mode !== 'daily' || showSummary)) {
      setActiveShowId(null);
      if (window.location.search) {
        window.history.replaceState({}, '', window.location.pathname);
      }
      resetRoundUi(createDailyMixRound(persisted.answeredByShow), 'daily', 'Daily Mix');
    } else if (window.location.search && tab !== 'quiz') {
      window.history.replaceState({}, '', window.location.pathname);
    }
  };

  const handleDialSpin = () => {
    playDialStaticBurst();
    const nextIdx =
      dialOverrideIdx !== null
        ? (dialOverrideIdx + 1) % SHOW_EMBLEMS.length
        : ((Math.max(0, SHOW_EMBLEMS.findIndex((e) => e.id === activeEmblem.id)) + 1) %
            SHOW_EMBLEMS.length);
    setDialOverrideIdx(nextIdx);
    const nextEmblem = SHOW_EMBLEMS[nextIdx];
    if (nextEmblem) {
      triggerChannelFeedback(nextEmblem);
    }
  };

  const handleToggleSound = () => {
    const next = !persisted.soundOn;
    setPersisted((prev) => ({...prev, soundOn: next}));
    if (next) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
        if (AudioCtx) {
          const ctx = audioCtxRef.current || new AudioCtx();
          audioCtxRef.current = ctx;
          if (ctx.state === 'suspended') void ctx.resume();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.value = 660;
          gain.gain.setValueAtTime(0.08, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.08);
        }
      } catch {
        // Ignore
      }
    }
  };

  const handleUseHint = useCallback(() => {
    if (
      !currentQuestion ||
      selectedIdx !== null ||
      isTimedOut ||
      hintsLeft <= 0 ||
      eliminatedIndices.length > 0
    ) {
      return;
    }
    const wrongIndices = currentQuestion.options
      .map((_, idx) => idx)
      .filter((idx) => idx !== currentQuestion.correctIndex && !eliminatedIndices.includes(idx));
    if (wrongIndices.length < 2) return;

    playTone(660, 0.08, 'triangle');
    const toEliminate = shuffleArray(wrongIndices).slice(0, 2);
    setEliminatedIndices(toEliminate);
    setHintsLeft((prev) => prev - 1);
  }, [currentQuestion, eliminatedIndices, hintsLeft, isTimedOut, playTone, selectedIdx]);

  const handleAnswer = useCallback(
    (optIdx: number) => {
      if (!currentQuestion || selectedIdx !== null || isTimedOut) return;
      setSelectedIdx(optIdx);
      const isRight = optIdx === currentQuestion.correctIndex;
      const speedBonus = isRight && timedMode ? (timeLeft >= 8 ? 10 : timeLeft >= 1 ? 5 : 0) : 0;
      setLastSpeedBonus(speedBonus);

      if (isRight) {
        setRoundScore((prev) => prev + 1);
        playTone(587.33, 0.12, 'triangle');
        window.setTimeout(() => playTone(880, 0.22, 'triangle'), 110);
      } else {
        playTone(165, 0.3, 'sawtooth');
      }

      const existingForShow = persisted.answeredByShow[currentQuestion.showId] || [];
      const willMaster =
        !existingForShow.includes(currentQuestion.qIndex) &&
        existingForShow.length + 1 >= 25 &&
        !persisted.masteredShows[currentQuestion.showId];
      const earnedThisQ = (isRight ? 20 + speedBonus : 0) + (willMaster ? 100 : 0);

      setRoundPointsEarned((prev) => prev + earnedThisQ);
      setRoundHistory((prev) => [
        ...prev,
        {
          question: currentQuestion,
          selectedIdx: optIdx,
          isCorrect: isRight,
          timedOut: false,
          pointsEarned: earnedThisQ,
        },
      ]);

      setPersisted((prev) => {
        const existing = prev.answeredByShow[currentQuestion.showId] || [];
        let nextAnswered = existing;
        let nextMastered = prev.masteredShows;
        let bonus = 0;

        if (!existing.includes(currentQuestion.qIndex)) {
          nextAnswered = [...existing, currentQuestion.qIndex];
          if (nextAnswered.length >= 25 && !prev.masteredShows[currentQuestion.showId]) {
            nextMastered = {...prev.masteredShows, [currentQuestion.showId]: true};
            bonus = 100;
            setNewlyMasteredShow(currentQuestion.showTitle);
          }
        }

        return {
          ...prev,
          score: prev.score + (isRight ? 20 + speedBonus : 0) + bonus,
          answeredByShow: {
            ...prev.answeredByShow,
            [currentQuestion.showId]: nextAnswered,
          },
          masteredShows: nextMastered,
        };
      });
    },
    [
      currentQuestion,
      isTimedOut,
      persisted.answeredByShow,
      persisted.masteredShows,
      playTone,
      selectedIdx,
      timeLeft,
      timedMode,
    ]
  );

  const handleNextOrFinish = useCallback(() => {
    announcer.stop();
    const isLast = currentIndex >= roundQuestions.length - 1;
    if (!isLast) {
      setCurrentIndex((prev) => prev + 1);
      setEliminatedIndices([]);
      setSelectedIdx(null);
      setIsTimedOut(false);
      setLastSpeedBonus(0);
      setTimeLeft(LIGHTNING_SECONDS);
      setNewlyMasteredShow(null);
      setDialOverrideIdx(null);
      return;
    }

    const today = getLocalDateStr(new Date());
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = getLocalDateStr(yesterdayDate);

    setPersisted((prev) => {
      let nextStreak = prev.streak;
      if (prev.lastPlayDate !== today) {
        nextStreak = prev.lastPlayDate === yesterday ? prev.streak + 1 : 1;
      }
      return {
        ...prev,
        roundsPlayed: prev.roundsPlayed + 1,
        perfectRounds:
          roundScore === roundQuestions.length ? prev.perfectRounds + 1 : prev.perfectRounds,
        streak: nextStreak,
        lastPlayDate: today,
      };
    });

    if (persisted.soundOn) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
        if (AudioCtx) {
          if (!audioCtxRef.current) {
            audioCtxRef.current = new AudioCtx();
          }
          if (audioCtxRef.current.state === 'suspended') {
            void audioCtxRef.current.resume();
          }
        }
      } catch {
        // Ignore audio unlock errors
      }
    }

    setShowSignOff(true);
  }, [announcer, currentIndex, persisted.soundOn, roundQuestions.length, roundScore]);

  // Lightning Broadcast 15-second countdown effect
  useEffect(() => {
    if (
      !timedMode ||
      activeTab !== 'quiz' ||
      showSummary ||
      showSignOff ||
      !currentQuestion ||
      selectedIdx !== null ||
      isTimedOut
    ) {
      return;
    }

    if (timeLeft <= 0) {
      setIsTimedOut(true);
      setLastSpeedBonus(0);
      playTone(140, 0.35, 'sawtooth');
      setRoundHistory((prev) => [
        ...prev,
        {
          question: currentQuestion,
          selectedIdx: null,
          isCorrect: false,
          timedOut: true,
          pointsEarned: 0,
        },
      ]);
      return;
    }

    const tick = window.setTimeout(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearTimeout(tick);
  }, [
    activeTab,
    currentQuestion,
    isTimedOut,
    playTone,
    selectedIdx,
    showSignOff,
    showSummary,
    timeLeft,
    timedMode,
  ]);

  // Keyboard shortcuts (A-D / 1-4 to answer, H for 50/50 hint, Enter/Space to continue)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'quiz' || showSummary || showSignOff || !currentQuestion) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      const questionResolved = selectedIdx !== null || isTimedOut;

      if (!questionResolved) {
        const keyMap: Record<string, number> = {
          '1': 0,
          a: 0,
          '2': 1,
          b: 1,
          '3': 2,
          c: 2,
          '4': 3,
          d: 3,
        };
        if (key in keyMap) {
          const idx = keyMap[key];
          if (idx < currentQuestion.options.length && !eliminatedIndices.includes(idx)) {
            e.preventDefault();
            handleAnswer(idx);
          }
          return;
        }
        if (key === 'h') {
          e.preventDefault();
          handleUseHint();
        }
      } else if (key === 'enter' || key === ' ') {
        e.preventDefault();
        handleNextOrFinish();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    currentQuestion,
    eliminatedIndices,
    handleAnswer,
    handleNextOrFinish,
    handleUseHint,
    isTimedOut,
    selectedIdx,
    showSignOff,
    showSummary,
  ]);

  useEffect(() => {
    if (!persisted.announcerAuto || !persisted.soundOn || activeTab !== 'quiz' || showSignOff) {
      return;
    }

    if (showSummary) {
      const wrapKey = `wrapup-${persisted.roundsPlayed}-${roundScore}-${roundPointsEarned}`;
      if (lastAutoAnnouncedRef.current !== wrapKey) {
        lastAutoAnnouncedRef.current = wrapKey;
        speakWrapUp();
      }
      return;
    }

    if (currentQuestion && selectedIdx === null && !isTimedOut) {
      const qKey = `q-${modeLabel}-${currentIndex}-${currentQuestion.showId}-${currentQuestion.qIndex}`;
      if (lastAutoAnnouncedRef.current !== qKey) {
        lastAutoAnnouncedRef.current = qKey;
        speakQuestion(currentQuestion, currentIndex, roundQuestions.length);
      }
    }
  }, [
    activeTab,
    currentIndex,
    currentQuestion,
    isTimedOut,
    modeLabel,
    persisted.announcerAuto,
    persisted.roundsPlayed,
    persisted.soundOn,
    roundPointsEarned,
    roundQuestions.length,
    roundScore,
    selectedIdx,
    showSignOff,
    showSummary,
    speakQuestion,
    speakWrapUp,
  ]);

  const handleTurnTvBackOn = () => {
    announcer.stop();
    setShowSignOff(false);
    setShowSummary(true);
  };

  const handleShareProgress = async (target: 'summary' | 'badges') => {
    const shareUrl = 'https://retrodialinteractive.com';
    const text = `Classic 70's TV Trivia (RetroDial Interactive) | Streak: ${persisted.streak} Days | Score: ${persisted.score} Pts | Rank: ${getRank(persisted.score)} | Shows Mastered: ${masteredCount}/${SHOWS_MANIFEST.length}\nPlay free in Safari or Chrome (no App Store needed!): ${shareUrl}`;
    const setMsg = target === 'summary' ? setShareNotice : setBadgeShareMsg;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: "Classic 70's TV Trivia | RetroDial Interactive",
          text: `Streak: ${persisted.streak} Days | Score: ${persisted.score} Pts | Rank: ${getRank(persisted.score)} — Play free in Safari or Chrome (no App Store needed!):`,
          url: shareUrl,
        });
        setMsg('Shared! Friends can tap the link to play.');
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => setMsg('Progress & play link copied!'))
        .catch(() => setMsg(text));
    } else {
      setMsg(text);
    }
  };

  const handleFactSubmit = (e: FormEvent) => {
    e.preventDefault();
    const show = factShow.trim();
    const text = factText.trim();
    if (!show || !text) return;
    setPersisted((prev) => ({
      ...prev,
      fanFacts: [{show, text}, ...prev.fanFacts],
    }));
    setFactShow('');
    setFactText('');
  };

  const handleIdeaSubmit = (e: FormEvent) => {
    e.preventDefault();
    const title = ideaTitle.trim();
    const notes = ideaNotes.trim();
    if (!title) return;
    setPersisted((prev) => ({
      ...prev,
      appIdeas: [{title, notes}, ...prev.appIdeas],
    }));
    setIdeaTitle('');
    setIdeaNotes('');
  };

  const badges = [
    {
      title: 'First Broadcast',
      desc: 'Complete your first 5-question round.',
      earned: persisted.roundsPlayed >= 1,
    },
    {
      title: '3-Day Prime-Time Streak',
      desc: "Play Classic 70's TV Trivia 3 days in a row.",
      earned: persisted.streak >= 3,
    },
    {
      title: 'Perfect 5-for-5',
      desc: 'Score 5 out of 5 in a single broadcast.',
      earned: persisted.perfectRounds >= 1,
    },
    {
      title: 'First Gold Show Stamp',
      desc: 'Answer all 25 questions for any single show.',
      earned: masteredCount >= 1,
    },
    {
      title: '5-Show TV Historian',
      desc: 'Earn Gold Stamps on 5 different 1970s shows.',
      earned: masteredCount >= 5,
    },
    {
      title: `All-${SHOWS_MANIFEST.length} Network Legend`,
      desc: `Master all ${SHOWS_MANIFEST.length} shows (${SHOWS_MANIFEST.length * 25}/${SHOWS_MANIFEST.length * 25} questions).`,
      earned: masteredCount >= SHOWS_MANIFEST.length,
    },
    {
      title: 'Trivia Contributor',
      desc: 'Submit a fan fact or future app idea.',
      earned: persisted.fanFacts.length + persisted.appIdeas.length >= 1,
    },
  ];

  const letters = ['A', 'B', 'C', 'D'];
  const isAnswered = selectedIdx !== null || isTimedOut;
  const isRightAnswer =
    currentQuestion && selectedIdx !== null && selectedIdx === currentQuestion.correctIndex;
  const isLastQuestion = currentIndex >= roundQuestions.length - 1;
  const missedCount = roundHistory.filter((entry) => !entry.isCorrect).length;
  const filteredHistory =
    reviewFilter === 'missed'
      ? roundHistory.filter((entry) => !entry.isCorrect)
      : roundHistory;

  return (
    <div
      className={`min-h-dvh w-full px-2 pt-2 sm:px-4 sm:pt-5 ${
        persisted.adFree ? 'pb-8' : 'pb-24 sm:pb-20'
      }`}
    >
      {/* 1970s Floor-Model Walnut Console Television */}
      <div className="tv-walnut-cabinet relative mx-auto max-w-[1060px] rounded-[20px] sm:rounded-[30px] border-[4px] sm:border-[6px] border-[#1d0e05] p-2.5 sm:p-5 shadow-[0_26px_60px_rgba(0,0,0,0.78),inset_0_2px_4px_rgba(255,220,168,0.22)]">
        {/* Console Cabinet Corner Brass Rivets */}
        <span
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute top-2.5 left-2.5 h-2.5 w-2.5 rounded-full border border-[#5a3b0b] bg-[#d6a23e] shadow-inner"
        />
        <span
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full border border-[#5a3b0b] bg-[#d6a23e] shadow-inner"
        />
        <span
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute bottom-2.5 left-2.5 h-2.5 w-2.5 rounded-full border border-[#5a3b0b] bg-[#d6a23e] shadow-inner"
        />
        <span
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute bottom-2.5 right-2.5 h-2.5 w-2.5 rounded-full border border-[#5a3b0b] bg-[#d6a23e] shadow-inner"
        />

        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[minmax(0,1fr)_224px] lg:gap-4">
          {/* LEFT: Brushed Aluminum Bezel & Curved CRT Picture Tube */}
          <div className="tv-brushed-bezel rounded-[16px] sm:rounded-[24px] border-[3px] sm:border-4 border-[#6c6253] p-2 sm:p-3.5 shadow-[inset_0_2px_5px_rgba(255,255,255,0.72),0_4px_12px_rgba(0,0,0,0.45)]">
            <div className="crt-screen-surface relative overflow-hidden rounded-[14px] sm:rounded-[22px] border-[4px] sm:border-[6px] border-[#261b12] shadow-[inset_0_0_26px_rgba(38,24,10,0.22)]">
              {/* Subtle Curved CRT Glass & Phosphor Overlay */}
              <div className="crt-glass-overlay pointer-events-none absolute inset-0 z-10" />

              {/* Brief Channel-Switch Snow Static Flash */}
              {channelFlashKey > 0 && (
                <div
                  key={channelFlashKey}
                  aria-hidden="true"
                  className="crt-channel-snow-flash pointer-events-none absolute inset-0 z-20"
                />
              )}

              {/* Classic 1970s On-Screen Channel Display (OSD) */}
              {channelOsd && (
                <div
                  role="status"
                  aria-live="polite"
                  className="pointer-events-none absolute top-3 right-3 z-30 rounded border-2 border-[#7fffa8] bg-[#0b1f12]/92 px-3 py-1 font-mono-retro text-xs sm:text-sm font-bold tracking-wider text-[#7fffa8] shadow-[0_2px_10px_rgba(0,0,0,0.55)]"
                >
                  {channelOsd.ch} &middot; {channelOsd.title.toUpperCase()}
                </div>
              )}

              {/* Broadcast Station Masthead */}
              <header className="relative z-0 flex flex-wrap items-center justify-between gap-3 bg-[#24140a] px-3.5 py-3 sm:px-5 sm:py-3.5 text-[#fff6e3]">
                <div className="flex min-w-0 items-center gap-3">
                  {/* Mobile / Tablet Rotary Dial (Desktop uses console side deck) */}
                  <div className="flex shrink-0 flex-col items-center gap-1 lg:hidden">
                    <RotaryChannelKnob
                      emblem={activeEmblem}
                      dialAngle={dialAngle}
                      onSpin={handleDialSpin}
                      size="sm"
                    />
                    <span className="font-mono-retro rounded border border-[#785936] bg-[#140b05] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[#ffd166]">
                      {activeEmblem.ch}
                    </span>
                  </div>

                  {/* Desktop On-Air Channel Crest */}
                  <div
                    className={`hidden lg:flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border-2 ${activeEmblem.borderClass} ${activeEmblem.bgClass} shadow-[inset_0_0_10px_rgba(0,0,0,0.55)]`}
                  >
                    {activeEmblem.renderSvg('w-8 h-8')}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="brass-plate rounded px-1.5 py-0.5 font-mono-retro text-[10px] sm:text-[11px] font-bold tracking-wider text-[#1e1207]">
                        KRD-70
                      </span>
                      <span className="font-mono-retro text-[11px] sm:text-xs font-semibold tracking-wider text-[#e2cba4]">
                        RETRODIAL BROADCAST NETWORK
                      </span>
                    </div>
                    <h1 className="font-display m-0 mt-0.5 text-[clamp(20px,4.2vw,28px)] leading-tight font-black tracking-tight text-[#ffbe42] [text-shadow:2px_2px_0_#110803]">
                      Classic 70&apos;s TV Trivia
                    </h1>
                  </div>
                </div>

                {/* Header Right Actions: Install App (PWA) + Invite Friends QR + Mobile/Tablet Sound & Tune */}
                <div className="flex w-full sm:w-auto flex-wrap items-center justify-end gap-2">
                  <PWAInstallButton />
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(true)}
                    className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#d4aa4d] bg-[#362010] px-3 py-1.5 text-xs sm:text-sm font-extrabold text-[#ffdf94] transition hover:bg-[#492c17]"
                  >
                    <QrCode className="h-4 w-4 shrink-0" />
                    <span>Invite / QR</span>
                  </button>
                  {dialOverrideIdx !== null && dialShowMeta && (
                    <button
                      type="button"
                      onClick={() => startSingleShow(dialShowMeta)}
                      className="lg:hidden inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-lg border-2 border-[#ffd166] bg-[#366830] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#2a5425]"
                    >
                      Tune {activeEmblem.ch}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleToggleSound}
                    className={`lg:hidden inline-flex min-h-[44px] flex-1 sm:flex-none cursor-pointer items-center justify-center gap-2 rounded-lg border-2 px-3.5 py-2 text-sm font-extrabold transition ${
                      persisted.soundOn
                        ? 'border-[#ffd98e] bg-[#c94816] text-white hover:bg-[#a6390f]'
                        : 'border-[#8f8373] bg-[#463d35] text-[#e8dfd1] hover:bg-[#574c42]'
                    }`}
                  >
                    {persisted.soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                    <span>{persisted.soundOn ? 'TV Sound: ON' : 'TV Sound: OFF'}</span>
                  </button>
                </div>
              </header>

              <div className="retro-stripes" />

              {/* CRT Screen Body */}
              <main className="relative z-0 p-3 sm:p-5">
                {/* Analog Station Scoreboard Strip */}
                <section
                  aria-label="Viewer Broadcast Scoreboard"
                  className="mb-4 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#cbbba3] overflow-hidden rounded-xl border-2 border-[#2f1d11] bg-[#fffcf3] shadow-[0_2px_0_#cbbba3]"
                >
                  <div className="px-3 py-2.5 text-center">
                    <div className="font-mono-retro text-[11px] font-bold uppercase tracking-wider text-[#5a4535]">
                      Daily Streak
                    </div>
                    <div className="font-mono-retro mt-0.5 text-lg sm:text-xl font-bold text-[#c44312]">
                      {persisted.streak} {persisted.streak === 1 ? 'Day' : 'Days'}
                    </div>
                  </div>
                  <div className="px-3 py-2.5 text-center border-l border-[#cbbba3] sm:border-l-0">
                    <div className="font-mono-retro text-[11px] font-bold uppercase tracking-wider text-[#5a4535]">
                      Total Score
                    </div>
                    <div
                      className={`font-mono-retro mt-0.5 text-lg sm:text-xl font-bold transition-transform duration-150 ${
                        isScoreCounting ? 'scale-[1.05] text-[#9e2e05]' : 'text-[#c44312]'
                      }`}
                    >
                      {displayedScore} Pts
                    </div>
                  </div>
                  <div className="px-3 py-2.5 text-center">
                    <div className="font-mono-retro text-[11px] font-bold uppercase tracking-wider text-[#5a4535]">
                      Viewer Rank
                    </div>
                    <div className="mt-0.5 text-base sm:text-[17px] font-extrabold text-[#2b1a0e]">
                      {getRank(persisted.score)}
                    </div>
                  </div>
                  <div className="bg-[#fdf2d2] px-3 py-2.5 text-center border-l border-[#cbbba3] sm:border-l-0">
                    <div className="font-mono-retro text-[11px] font-bold uppercase tracking-wider text-[#6e4707]">
                      Shows Mastered
                    </div>
                    <div className="font-mono-retro mt-0.5 text-lg sm:text-xl font-bold text-[#8c5200]">
                      {masteredCount} / {SHOWS_MANIFEST.length}
                    </div>
                  </div>
                </section>

                {/* Mechanical Console Pushbutton Presets */}
                <nav aria-label="Broadcast Channels & Modes" className="mb-4 grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(
                    [
                      {id: 'quiz', label: 'Daily Mix (5)'},
                      {id: 'guide', label: `TV Guide (${SHOWS_MANIFEST.length})`},
                      {id: 'badges', label: 'Streaks & Badges'},
                      {id: 'community', label: 'Fan Facts & Ideas'},
                      {id: 'adfree', label: 'Ad-Free ($2.99)'},
                    ] satisfies {id: TabName; label: string}[]
                  ).map((tab, idx) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleTabClick(tab.id)}
                        className={`min-h-[44px] cursor-pointer rounded-lg border-2 border-[#2a190d] px-2 py-2 text-[13px] sm:text-[14px] font-extrabold transition-transform duration-150 ${
                          idx === 4 ? 'col-span-2 sm:col-span-1' : ''
                        } ${
                          isActive
                            ? 'translate-y-[2px] bg-[#c94816] text-white shadow-[inset_0_2px_4px_rgba(0,0,0,0.35)]'
                            : 'bg-[#efe6d2] text-[#23150b] shadow-[0_3px_0_#2a190d] hover:bg-[#faeac6] active:translate-y-[2px] active:shadow-none'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </nav>

                {/* QUIZ PANEL */}
                {activeTab === 'quiz' && (
                  <section className="space-y-3">
                    {/* Broadcast Mode & Lightning Speed Control Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#2f1d11] bg-[#f4ead2] px-3 py-2.5 shadow-[0_2px_0_#cbbba3]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={startDailyMix}
                          className={`min-h-[36px] cursor-pointer rounded-md border px-2.5 py-1 text-xs font-extrabold transition ${
                            mode === 'daily'
                              ? 'border-[#2b1a0e] bg-[#24140a] text-[#ffd166]'
                              : 'border-[#9e8a70] bg-white text-[#2b1a0e] hover:bg-[#fff4dc]'
                          }`}
                        >
                          Daily Mix
                        </button>
                        {BROADCAST_PLAYLISTS.map((pl) => (
                          <button
                            key={pl.id}
                            type="button"
                            onClick={() => startPlaylistRound(pl)}
                            className={`min-h-[36px] cursor-pointer rounded-md border px-2.5 py-1 text-xs font-extrabold transition ${
                              mode === 'playlist' && modeLabel === pl.title
                                ? 'border-[#2b1a0e] bg-[#24140a] text-[#ffd166]'
                                : 'border-[#9e8a70] bg-white text-[#2b1a0e] hover:bg-[#fff4dc]'
                            }`}
                          >
                            {pl.title}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={startFreshReruns}
                          className={`min-h-[36px] cursor-pointer rounded-md border px-2.5 py-1 text-xs font-extrabold transition ${
                            mode === 'fresh'
                              ? 'border-[#2b1a0e] bg-[#24140a] text-[#ffd166]'
                              : 'border-[#9e8a70] bg-white text-[#2b1a0e] hover:bg-[#fff4dc]'
                          }`}
                        >
                          Fresh Reruns
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            playTone(540, 0.04, 'triangle');
                            const order: AnnouncerVoiceId[] = ['booth', 'host', 'hostess'];
                            const nextVoice =
                              order[(order.indexOf(persisted.announcerVoice) + 1) % order.length];
                            setPersisted((prev) => ({...prev, announcerVoice: nextVoice}));
                          }}
                          className="lg:hidden inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-md border-2 border-[#8f7b62] bg-[#fffaf0] px-2.5 py-1 font-mono-retro text-xs font-bold text-[#4e3a2b] transition hover:bg-[#fff3da]"
                        >
                          <span>
                            Voice:{' '}
                            {persisted.announcerVoice === 'booth'
                              ? 'Booth'
                              : persisted.announcerVoice === 'host'
                                ? 'Host'
                                : 'Hostess'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            playTone(520, 0.05, 'square');
                            setPersisted((prev) => {
                              const next = !prev.announcerAuto;
                              if (!next) announcer.stop();
                              return {...prev, announcerAuto: next};
                            });
                          }}
                          aria-pressed={persisted.announcerAuto}
                          className={`lg:hidden inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border-2 px-2.5 py-1 font-mono-retro text-xs font-bold transition ${
                            persisted.announcerAuto
                              ? 'border-[#2b1a0e] bg-[#24140a] text-[#ffd166]'
                              : 'border-[#8f7b62] bg-[#fffaf0] text-[#4e3a2b] hover:bg-[#fff3da]'
                          }`}
                        >
                          <Mic className="h-3.5 w-3.5 shrink-0" />
                          <span>{persisted.announcerAuto ? 'Auto-Voice: ON' : 'Auto-Voice: OFF'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            playTone(520, 0.05, 'square');
                            setTimedMode((prev) => {
                              const next = !prev;
                              setTimeLeft(LIGHTNING_SECONDS);
                              return next;
                            });
                          }}
                          aria-pressed={timedMode}
                          className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border-2 px-2.5 py-1 font-mono-retro text-xs font-bold transition ${
                            timedMode
                              ? 'border-[#2b1a0e] bg-[#e59a1a] text-[#1e1204]'
                              : 'border-[#8f7b62] bg-[#fffaf0] text-[#4e3a2b] hover:bg-[#fff3da]'
                          }`}
                        >
                          <Zap className="h-3.5 w-3.5 shrink-0" />
                          <span>{timedMode ? 'Lightning: 15s ON' : 'Timer: Untimed'}</span>
                        </button>
                      </div>
                    </div>

                    {!showSummary && currentQuestion && (
                      <div className="rounded-xl border-2 border-[#2d1b0f] bg-[#fffcf4] p-3.5 sm:p-5 shadow-[0_3px_0_#d6c7ae]">
                        {/* Broadcast Chyron Bar */}
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#d8cbb4] pb-3">
                          <span className="font-mono-retro text-xs sm:text-sm font-bold uppercase tracking-wider text-[#4e3a2b]">
                            {modeLabel} &middot; Question {currentIndex + 1} of{' '}
                            {roundQuestions.length}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={announcer.isLoading && announcer.activeKind === 'question'}
                              onClick={() => {
                                if (announcer.isPlaying && announcer.activeKind === 'question') {
                                  announcer.stop();
                                } else {
                                  speakQuestion(
                                    currentQuestion,
                                    currentIndex,
                                    roundQuestions.length
                                  );
                                }
                              }}
                              className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono-retro text-xs font-bold transition disabled:cursor-wait disabled:opacity-70 ${
                                announcer.isPlaying && announcer.activeKind === 'question'
                                  ? 'border-[#9e1c1c] bg-[#fbe4e4] text-[#7a1212] hover:bg-[#f7d2d2]'
                                  : 'border-[#9e660c] bg-[#fdf1cc] text-[#5e3900] hover:bg-[#fbe59d]'
                              }`}
                            >
                              {announcer.isPlaying && announcer.activeKind === 'question' ? (
                                <>
                                  <Square className="h-3 w-3 fill-current" />
                                  <span>Stop Voice</span>
                                </>
                              ) : (
                                <>
                                  <Mic className="h-3.5 w-3.5" />
                                  <span>
                                    {announcer.isLoading && announcer.activeKind === 'question'
                                      ? 'Tuning Booth...'
                                      : 'Hear Announcer'}
                                  </span>
                                </>
                              )}
                            </button>
                            {timedMode && (
                              <span
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono-retro text-xs font-bold ${
                                  isAnswered
                                    ? 'border-[#9e8a70] bg-[#f4ead2] text-[#4e3a2b]'
                                    : timeLeft <= 5
                                      ? 'border-[#9e1c1c] bg-[#fbe4e4] text-[#7a1212]'
                                      : 'border-[#9e660c] bg-[#fdf1cc] text-[#6e4707]'
                                }`}
                              >
                                <Clock className="h-3.5 w-3.5" />
                                <span>{isTimedOut ? '00s' : `${String(timeLeft).padStart(2, '0')}s`}</span>
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#2a190d] bg-[#24140a] px-2.5 py-1 text-xs sm:text-sm font-extrabold tracking-wide text-[#ffd166]">
                              <Tv className="h-3.5 w-3.5 shrink-0 text-[#ffb838]" />
                              <span className="font-mono-retro text-[#ffb838]">
                                {EMBLEMS_BY_ID[currentQuestion.showId]?.ch || 'CH'}
                              </span>
                              <span aria-hidden="true">&middot;</span>
                              <span>{currentQuestion.showTitle}</span>
                            </span>
                          </div>
                        </div>

                        {announcer.error && (
                          <div
                            role="status"
                            className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-[#b52424]/40 bg-[#fdf0f0] px-3 py-2 text-xs font-bold text-[#7a1212]"
                          >
                            <span>{announcer.error}</span>
                            <button
                              type="button"
                              onClick={announcer.clearError}
                              className="cursor-pointer font-mono-retro underline"
                            >
                              Dismiss
                            </button>
                          </div>
                        )}

                        <h2 className="font-display mt-0 mb-4 text-[19px] sm:text-[24px] leading-[1.35] font-bold text-[#1a1008]">
                          {currentQuestion.q}
                        </h2>

                        <div className="mb-4 grid gap-2.5">
                          {currentQuestion.options.map((optText, optIdx) => {
                            const isEliminated = eliminatedIndices.includes(optIdx);
                            const isCorrectOpt = isAnswered && optIdx === currentQuestion.correctIndex;
                            const isWrongSelected =
                              isAnswered && !isTimedOut && optIdx === selectedIdx && !isRightAnswer;

                            return (
                              <button
                                key={`${currentIndex}-${optIdx}`}
                                type="button"
                                disabled={isAnswered || isEliminated}
                                onClick={() => handleAnswer(optIdx)}
                                className={`flex min-h-[50px] w-full items-center justify-between gap-3 rounded-lg border-2 px-3 py-2.5 text-left text-[15px] sm:text-[18px] font-bold transition-transform duration-150 ${
                                  isCorrectOpt
                                    ? 'border-[#255920] bg-[#e2f2df] text-[#143811]'
                                    : isWrongSelected
                                      ? 'border-[#9e1c1c] bg-[#fbe4e4] text-[#6d1010]'
                                      : isEliminated
                                        ? 'border-[#b9aa92] bg-[#f4ede0] text-[#7a6b5b] opacity-55 line-through cursor-default'
                                        : isAnswered
                                          ? 'border-[#8a7964] bg-[#faf5ea] text-[#3a2a1d] cursor-default'
                                          : 'border-[#2f1d11] bg-white text-[#1a1008] shadow-[0_2px_0_#cbbba3] cursor-pointer hover:border-[#c94816] hover:bg-[#fff4dc] active:translate-y-[1px]'
                                }`}
                              >
                                <span className="flex items-center gap-3">
                                  <span
                                    className={`font-mono-retro inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border text-sm font-bold ${
                                      isCorrectOpt
                                        ? 'border-[#255920] bg-[#2f6b29] text-white'
                                        : isWrongSelected
                                          ? 'border-[#9e1c1c] bg-[#b52424] text-white'
                                          : 'border-[#cbbba3] bg-[#efe3cc] text-[#24150b]'
                                    }`}
                                  >
                                    {letters[optIdx]}
                                  </span>
                                  <span>{optText}</span>
                                </span>
                                {isCorrectOpt && (
                                  <span className="font-mono-retro shrink-0 text-[11px] font-bold uppercase tracking-wider text-[#1c4b18]">
                                    Correct
                                  </span>
                                )}
                                {isWrongSelected && (
                                  <span className="font-mono-retro shrink-0 text-[11px] font-bold uppercase tracking-wider text-[#7a1212]">
                                    Your Pick
                                  </span>
                                )}
                                {isEliminated && !isAnswered && (
                                  <span className="font-mono-retro shrink-0 text-[11px] font-bold uppercase tracking-wider text-[#6e5d4c]">
                                    50/50 Out
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <button
                            type="button"
                            disabled={isAnswered || hintsLeft <= 0 || eliminatedIndices.length > 0}
                            onClick={handleUseHint}
                            className="inline-flex min-h-[44px] w-full sm:w-auto cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-[#2b1a0e] bg-[#e59a1a] px-4 py-2 text-sm sm:text-base font-extrabold text-[#1e1204] shadow-[0_2px_0_#2b1a0e] transition hover:bg-[#d88c0f] active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
                          >
                            <Sparkles className="h-4 w-4" />
                            <span>Use 50/50 Hint ({hintsLeft} Left)</span>
                          </button>
                          <span className="hidden sm:inline font-mono-retro text-[11px] text-[#6d5946]">
                            Keys: A–D or 1–4 answer &middot; H hint &middot; Enter next
                          </span>
                        </div>

                        {isAnswered && (
                          <div
                            className={`mt-4 rounded-xl border-2 p-4 ${
                              isRightAnswer
                                ? 'border-[#255920] bg-[#e7f3e5]'
                                : 'border-[#9e1c1c] bg-[#fbe9e9]'
                            }`}
                          >
                            <div className="mb-2 flex items-center gap-2 text-lg sm:text-xl font-black text-[#1a1008]">
                              {isRightAnswer ? (
                                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#255920]" />
                              ) : (
                                <XCircle className="h-5 w-5 shrink-0 text-[#9e1c1c]" />
                              )}
                              <span>
                                {isRightAnswer
                                  ? lastSpeedBonus > 0
                                    ? `Correct! +20 Pts (+${lastSpeedBonus} Speed Bonus)`
                                    : 'Correct! +20 Pts'
                                  : isTimedOut
                                    ? `Commercial Break! Time's Up — Answer: ${currentQuestion.options[currentQuestion.correctIndex]}`
                                    : `Not Quite! Correct Answer: ${currentQuestion.options[currentQuestion.correctIndex]}`}
                              </span>
                            </div>

                            {newlyMasteredShow && (
                              <p className="mt-0 mb-2.5 rounded-md border border-[#b87408] bg-[#fff4cf] px-3 py-2 text-sm sm:text-base font-black text-[#7d4700]">
                                GOLD STAMP UNLOCKED! You mastered all 25 questions for{' '}
                                {newlyMasteredShow} (+100 Bonus Pts)!
                              </p>
                            )}

                            <p className="mt-0 mb-4 text-[15px] sm:text-[17px] leading-relaxed text-[#26190f]">
                              {currentQuestion.fact}
                            </p>

                            <div className="flex flex-wrap items-center gap-2.5">
                              <button
                                type="button"
                                onClick={handleNextOrFinish}
                                className="min-h-[44px] w-full sm:w-auto cursor-pointer rounded-lg border-2 border-[#2b1a0e] bg-[#c94816] px-4 py-2.5 text-sm sm:text-base font-extrabold text-white shadow-[0_2px_0_#2b1a0e] transition hover:bg-[#a8380d] active:translate-y-[1px]"
                              >
                                {isLastQuestion ? 'Finish Broadcast' : 'Next Question >>'}
                              </button>
                              <a
                                href={getAmazonProductUrl(currentQuestion)}
                                target="_blank"
                                rel="noopener noreferrer sponsored"
                                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border-2 border-[#2b1a0e] bg-white px-4 py-2.5 text-center text-sm sm:text-base font-extrabold text-[#1e1610] no-underline shadow-[0_2px_0_#cbbba3] transition hover:bg-[#fff3da]"
                              >
                                <span>Shop {currentQuestion.showTitle} on Amazon</span>
                                <ExternalLink className="h-4 w-4 shrink-0" />
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {showSummary && (
                      <div className="space-y-4">
                        <div className="rounded-xl border-2 border-[#2d1b0f] bg-[#fffcf4] px-4 py-6 text-center shadow-[0_3px_0_#d6c7ae]">
                          <div className="font-mono-retro mb-1 text-xs font-bold uppercase tracking-widest text-[#7a4b1f]">
                            KRD-70 Broadcast Wrap-Up &middot; {modeLabel}
                          </div>
                          <h2 className="font-display mt-0 mb-2 text-2xl sm:text-[30px] font-black text-[#c94816]">
                            Broadcast Complete!
                          </h2>
                          <p className="font-mono-retro my-1.5 text-lg sm:text-xl font-bold text-[#1e140b]">
                            Accuracy: {roundScore} / {roundQuestions.length} ({roundPointsEarned}{' '}
                            Pts Earned)
                          </p>
                          <p className="my-1.5 text-sm sm:text-base font-bold text-[#523f30]">
                            Daily Streak: {persisted.streak}{' '}
                            {persisted.streak === 1 ? 'Day' : 'Days'} &middot; Shows Mastered:{' '}
                            {masteredCount} / {SHOWS_MANIFEST.length}
                          </p>
                          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                            <button
                              type="button"
                              onClick={startDailyMix}
                              className="min-h-[44px] w-full sm:w-auto cursor-pointer rounded-lg border-2 border-[#2b1a0e] bg-[#c94816] px-4 py-2.5 text-sm sm:text-base font-extrabold text-white shadow-[0_2px_0_#2b1a0e] hover:bg-[#a8380d]"
                            >
                              Play Another Daily Mix
                            </button>
                            {missedCount > 0 && (
                              <button
                                type="button"
                                onClick={startMissedReplay}
                                className="inline-flex min-h-[44px] w-full sm:w-auto cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#2b1a0e] bg-[#24140a] px-4 py-2.5 text-sm sm:text-base font-extrabold text-[#ffd166] shadow-[0_2px_0_#2b1a0e] hover:bg-[#3a2112]"
                              >
                                <RotateCcw className="h-4 w-4" />
                                <span>
                                  Replay {missedCount} Missed{' '}
                                  {missedCount === 1 ? 'Question' : 'Questions'}
                                </span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={announcer.isLoading && announcer.activeKind === 'wrapup'}
                              onClick={() => {
                                if (announcer.isPlaying && announcer.activeKind === 'wrapup') {
                                  announcer.stop();
                                } else {
                                  speakWrapUp();
                                }
                              }}
                              className="inline-flex min-h-[44px] w-full sm:w-auto cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#2b1a0e] bg-[#fdf1cc] px-4 py-2.5 text-sm sm:text-base font-extrabold text-[#5e3900] shadow-[0_2px_0_#2b1a0e] hover:bg-[#fae29c] disabled:cursor-wait disabled:opacity-70"
                            >
                              {announcer.isPlaying && announcer.activeKind === 'wrapup' ? (
                                <>
                                  <Square className="h-4 w-4 fill-current" />
                                  <span>Stop Recap Voice</span>
                                </>
                              ) : (
                                <>
                                  <Mic className="h-4 w-4" />
                                  <span>
                                    {announcer.isLoading && announcer.activeKind === 'wrapup'
                                      ? 'Tuning Booth...'
                                      : 'Hear Announcer Recap'}
                                  </span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTabClick('guide')}
                              className="min-h-[44px] w-full sm:w-auto cursor-pointer rounded-lg border-2 border-[#2b1a0e] bg-[#e59a1a] px-4 py-2.5 text-sm sm:text-base font-extrabold text-[#1e1204] shadow-[0_2px_0_#2b1a0e] hover:bg-[#d18a11]"
                            >
                              Pick Show in TV Guide
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleShareProgress('summary')}
                              className="inline-flex min-h-[44px] w-full sm:w-auto cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#2b1a0e] bg-[#366830] px-4 py-2.5 text-sm sm:text-base font-extrabold text-white shadow-[0_2px_0_#2b1a0e] hover:bg-[#2a5425]"
                            >
                              <Share2 className="h-4 w-4 shrink-0" />
                              <span>Share Progress</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowInviteModal(true)}
                              className="inline-flex min-h-[44px] w-full sm:w-auto cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#2b1a0e] bg-[#fffaf0] px-4 py-2.5 text-sm sm:text-base font-extrabold text-[#1a1008] shadow-[0_2px_0_#2b1a0e] hover:bg-[#f4ead4]"
                            >
                              <QrCode className="h-4 w-4 shrink-0" />
                              <span>Invite Friends (QR)</span>
                            </button>
                          </div>
                          {shareNotice && (
                            <p className="mt-3 text-sm sm:text-base font-bold text-[#255920]">
                              {shareNotice}
                            </p>
                          )}
                          {announcer.error && (
                            <p className="mt-3 rounded-lg border border-[#b52424]/40 bg-[#fdf0f0] px-3 py-2 text-xs sm:text-sm font-bold text-[#7a1212]">
                              {announcer.error}
                            </p>
                          )}
                        </div>

                        {/* Round Review & Behind-the-Scenes Facts */}
                        {roundHistory.length > 0 && (
                          <div className="rounded-xl border-2 border-[#2d1b0f] bg-[#fffcf4] p-4 sm:p-5 shadow-[0_3px_0_#d6c7ae]">
                            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5 border-b-2 border-[#dfd1ba] pb-3">
                              <div>
                                <h3 className="font-display m-0 text-xl font-black text-[#1a1008]">
                                  Broadcast Round Review
                                </h3>
                                <p className="m-0 text-xs sm:text-sm text-[#544031]">
                                  Revisit questions, answers, and behind-the-scenes trivia facts.
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setReviewFilter('all')}
                                  className={`min-h-[36px] cursor-pointer rounded-md border px-2.5 py-1 font-mono-retro text-xs font-bold ${
                                    reviewFilter === 'all'
                                      ? 'border-[#2b1a0e] bg-[#24140a] text-[#ffd166]'
                                      : 'border-[#9e8a70] bg-white text-[#2b1a0e]'
                                  }`}
                                >
                                  All ({roundHistory.length})
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setReviewFilter('missed')}
                                  className={`min-h-[36px] cursor-pointer rounded-md border px-2.5 py-1 font-mono-retro text-xs font-bold ${
                                    reviewFilter === 'missed'
                                      ? 'border-[#9e1c1c] bg-[#9e1c1c] text-white'
                                      : 'border-[#9e8a70] bg-white text-[#2b1a0e]'
                                  }`}
                                >
                                  Missed ({missedCount})
                                </button>
                              </div>
                            </div>

                            {filteredHistory.length === 0 ? (
                              <p className="m-0 py-3 text-center text-sm font-bold text-[#255920]">
                                Clean sweep! You didn&apos;t miss a single question in this broadcast.
                              </p>
                            ) : (
                              <div className="space-y-3">
                                {filteredHistory.map((entry, idx) => {
                                  const ch = EMBLEMS_BY_ID[entry.question.showId]?.ch || 'CH';
                                  const pickedText =
                                    entry.selectedIdx !== null
                                      ? entry.question.options[entry.selectedIdx]
                                      : null;
                                  const correctText =
                                    entry.question.options[entry.question.correctIndex];

                                  return (
                                    <article
                                      key={`${entry.question.showId}-${entry.question.qIndex}-${idx}`}
                                      className={`rounded-lg border-2 p-3.5 ${
                                        entry.isCorrect
                                          ? 'border-[#2f6b29] bg-[#eef7ed]'
                                          : 'border-[#b52424] bg-[#fdf0f0]'
                                      }`}
                                    >
                                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-mono-retro text-xs font-bold text-[#3a281a]">
                                          {ch} &middot; {entry.question.showTitle}
                                        </span>
                                        <span
                                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono-retro text-[11px] font-bold uppercase ${
                                            entry.isCorrect
                                              ? 'bg-[#255920] text-white'
                                              : 'bg-[#9e1c1c] text-white'
                                          }`}
                                        >
                                          {entry.isCorrect ? (
                                            <>
                                              <CheckCircle2 className="h-3 w-3" />
                                              <span>Correct +{entry.pointsEarned} Pts</span>
                                            </>
                                          ) : entry.timedOut ? (
                                            <>
                                              <Clock className="h-3 w-3" />
                                              <span>Time Up</span>
                                            </>
                                          ) : (
                                            <>
                                              <XCircle className="h-3 w-3" />
                                              <span>Missed</span>
                                            </>
                                          )}
                                        </span>
                                      </div>

                                      <h4 className="font-display m-0 mb-2 text-base sm:text-[17px] font-bold text-[#1a1008]">
                                        {entry.question.q}
                                      </h4>

                                      {!entry.isCorrect && (
                                        <p className="m-0 mb-1 text-sm font-bold text-[#7a1212]">
                                          {entry.timedOut
                                            ? 'Your Answer: Timed Out'
                                            : `Your Answer: ${pickedText}`}
                                        </p>
                                      )}
                                      <p className="m-0 mb-2 text-sm font-extrabold text-[#1c4b18]">
                                        Correct Answer: {correctText}
                                      </p>
                                      {entry.question.fact && (
                                        <p className="m-0 mb-2 text-sm leading-relaxed text-[#36271b]">
                                          {entry.question.fact}
                                        </p>
                                      )}
                                      <a
                                        href={getAmazonProductUrl(entry.question)}
                                        target="_blank"
                                        rel="noopener noreferrer sponsored"
                                        className="inline-flex items-center gap-1 text-xs font-extrabold text-[#9e350d] underline hover:text-[#6d2206]"
                                      >
                                        <span>Shop {entry.question.showTitle} on Amazon</span>
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    </article>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                )}

                {/* TV GUIDE PANEL */}
                {activeTab === 'guide' && (
                  <section className="space-y-4">
                    {/* Themed Broadcast Marathons */}
                    <div className="rounded-xl border-2 border-[#2f1d11] bg-[#fffcf4] p-3.5 sm:p-4 shadow-[0_2px_0_#cbbba3]">
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-display m-0 text-lg sm:text-xl font-black text-[#1a1008]">
                          Special Broadcast Marathons
                        </h2>
                        <span className="font-mono-retro text-xs font-bold text-[#6e4707]">
                          5-Question Themed Blocks
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {BROADCAST_PLAYLISTS.map((pl) => (
                          <button
                            key={pl.id}
                            type="button"
                            onClick={() => startPlaylistRound(pl)}
                            className="cursor-pointer rounded-lg border-2 border-[#2f1d11] bg-[#fdf5e0] p-3 text-left shadow-[0_2px_0_#cbbba3] transition hover:border-[#c94816] hover:bg-[#ffefc4]"
                          >
                            <div className="font-display text-[15px] font-bold text-[#1a1008]">
                              {pl.title}
                            </div>
                            <div className="mt-1 text-xs leading-snug text-[#4e3a2b]">
                              {pl.subtitle}
                            </div>
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={startFreshReruns}
                          className="cursor-pointer rounded-lg border-2 border-[#9e660c] bg-[#fdf0c4] p-3 text-left shadow-[0_2px_0_#c7912e] transition hover:border-[#c94816] hover:bg-[#ffe89c]"
                        >
                          <div className="font-display text-[15px] font-bold text-[#784600]">
                            Fresh Reruns
                          </div>
                          <div className="mt-1 text-xs leading-snug text-[#4e3a2b]">
                            Prioritizes unanswered questions toward your {SHOWS_MANIFEST.length} Gold
                            Stamps
                          </div>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#9e660c] bg-[#fdf1cc] px-4 py-3 text-sm sm:text-base font-extrabold text-[#2b1b0a]">
                      <span>
                        Vintage TV Guide &middot; Pick any 1970s series for 5 questions. Answer all
                        25 to stamp it Gold!
                      </span>
                      <span className="font-mono-retro rounded border border-[#9e660c] bg-[#fffaf0] px-2.5 py-0.5 text-xs sm:text-sm font-bold text-[#784600]">
                        Mastered: {masteredCount} / {SHOWS_MANIFEST.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(220px,100%),1fr))] gap-3">
                      {SHOWS_MANIFEST.map((showMeta, idx) => {
                        const ansCount = Math.min(
                          (persisted.answeredByShow[showMeta.id] || []).length,
                          25
                        );
                        const isMastered = persisted.masteredShows[showMeta.id] || ansCount >= 25;
                        const emblem = EMBLEMS_BY_ID[showMeta.id];
                        const chLabel = emblem?.ch || `CH ${idx + 2}`;

                        return (
                          <button
                            key={showMeta.id}
                            type="button"
                            onClick={() => startSingleShow(showMeta)}
                            className={`cursor-pointer rounded-xl p-3.5 text-left transition-transform duration-150 hover:-translate-y-0.5 ${
                              isMastered
                                ? 'border-2 border-[#b87408] bg-gradient-to-br from-[#fff9e2] to-[#fde8ab] shadow-[0_3px_0_#c7912e]'
                                : 'border-2 border-[#2f1d11] bg-[#fffcf4] shadow-[0_2px_0_#cbbba3] hover:border-[#c94816] hover:bg-[#fff7e2]'
                            }`}
                          >
                            <div className="mb-2 flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono-retro inline-block rounded border border-[#3a2515] bg-[#24140a] px-2 py-0.5 text-xs font-bold text-[#ffd166]">
                                  {chLabel}
                                </span>
                                {isMastered && (
                                  <span className="brass-plate inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono-retro text-[11px] font-bold text-[#1e1204]">
                                    <Award className="h-3 w-3" />
                                    GOLD STAMP
                                  </span>
                                )}
                              </div>
                              {emblem && (
                                <span
                                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 ${emblem.borderClass} ${emblem.bgClass}`}
                                >
                                  {emblem.renderSvg('w-5 h-5')}
                                </span>
                              )}
                            </div>
                            <div className="font-display mb-1 text-[17px] leading-snug font-bold text-[#1a1008]">
                              {showMeta.title}
                            </div>
                            <div className="font-mono-retro text-xs font-semibold text-[#523f30]">
                              {ansCount} / 25 Answered {isMastered ? '· Mastered' : ''}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* BADGES PANEL */}
                {activeTab === 'badges' && (
                  <section className="rounded-xl border-2 border-[#2d1b0f] bg-[#fffcf4] p-4 sm:p-5 shadow-[0_3px_0_#d6c7ae]">
                    <h2 className="font-display mt-0 mb-1.5 text-2xl font-black text-[#1a1008]">
                      RetroDial Trophy Case
                    </h2>
                    <p className="mt-0 mb-3.5 text-sm sm:text-base text-[#3b2c20]">
                      Keep your daily broadcast streak alive and master all {SHOWS_MANIFEST.length}{' '}
                      shows (25 questions each) to earn every honor.
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void handleShareProgress('badges')}
                        className="inline-flex min-h-[44px] w-full sm:w-auto cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#2b1a0e] bg-[#366830] px-4 py-2 text-sm sm:text-base font-extrabold text-white shadow-[0_2px_0_#2b1a0e] hover:bg-[#2a5425]"
                      >
                        <Share2 className="h-4 w-4 shrink-0" />
                        <span>Share My Stats &amp; Badges</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowInviteModal(true)}
                        className="inline-flex min-h-[44px] w-full sm:w-auto cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#2b1a0e] bg-[#fffaf0] px-4 py-2 text-sm sm:text-base font-extrabold text-[#1a1008] shadow-[0_2px_0_#2b1a0e] hover:bg-[#f4ead4]"
                      >
                        <QrCode className="h-4 w-4 shrink-0" />
                        <span>Invite Friends (QR)</span>
                      </button>
                      {badgeShareMsg && (
                        <span className="text-sm font-extrabold text-[#255920]">{badgeShareMsg}</span>
                      )}
                    </div>

                    <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(215px,100%),1fr))] gap-3">
                      {badges.map((b) => (
                        <div
                          key={b.title}
                          className={`rounded-xl border-2 p-3.5 ${
                            b.earned
                              ? 'border-[#b87408] bg-[#fdf2cf]'
                              : 'border-[#c7b69e] bg-[#f3ece0] opacity-80'
                          }`}
                        >
                          <div className="mb-1.5 flex items-center gap-1.5 font-mono-retro text-[11px] font-bold uppercase tracking-wider">
                            {b.earned ? (
                              <>
                                <Award className="h-4 w-4 text-[#9c5c00]" />
                                <span className="text-[#7d4700]">Unlocked</span>
                              </>
                            ) : (
                              <>
                                <Lock className="h-3.5 w-3.5 text-[#5e4d3e]" />
                                <span className="text-[#5e4d3e]">Locked</span>
                              </>
                            )}
                          </div>
                          <h4 className="font-display mt-0 mb-1 text-[17px] font-bold text-[#1a1008]">
                            {b.title}
                          </h4>
                          <p className="m-0 text-sm leading-snug text-[#3d2e22]">{b.desc}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* COMMUNITY PANEL */}
                {activeTab === 'community' && (
                  <section className="space-y-4">
                    <div className="rounded-xl border-2 border-[#2d1b0f] bg-[#fffcf4] p-4 sm:p-5 shadow-[0_3px_0_#d6c7ae]">
                      <h2 className="font-display mt-0 mb-3 text-xl sm:text-2xl font-black text-[#1a1008]">
                        Viewer Mailbag: Submit a 1970s TV Fan Fact
                      </h2>
                      <form onSubmit={handleFactSubmit}>
                        <div className="mb-3.5">
                          <label htmlFor="factShow" className="mb-1.5 block text-sm sm:text-base font-extrabold">
                            Show Name
                          </label>
                          <input
                            id="factShow"
                            type="text"
                            required
                            value={factShow}
                            onChange={(e) => setFactShow(e.target.value)}
                            placeholder="e.g., M*A*S*H or Columbo"
                            className="w-full rounded-lg border-2 border-[#3c2a1e] bg-white p-2.5 text-base"
                          />
                        </div>
                        <div className="mb-3.5">
                          <label htmlFor="factText" className="mb-1.5 block text-sm sm:text-base font-extrabold">
                            Behind-the-Scenes Trivia Fact
                          </label>
                          <textarea
                            id="factText"
                            rows={3}
                            required
                            value={factText}
                            onChange={(e) => setFactText(e.target.value)}
                            placeholder="Share a verified 1970s TV fact..."
                            className="w-full rounded-lg border-2 border-[#3c2a1e] bg-white p-2.5 text-base"
                          />
                        </div>
                        <button
                          type="submit"
                          className="min-h-[44px] w-full sm:w-auto cursor-pointer rounded-lg border-2 border-[#2b1a0e] bg-[#c94816] px-4 py-2 text-sm sm:text-base font-extrabold text-white shadow-[0_2px_0_#2b1a0e] hover:bg-[#a8380d]"
                        >
                          Save Fan Fact
                        </button>
                      </form>
                      <div className="mt-4 border-t-2 border-dashed border-[#cbbba6] pt-3">
                        {persisted.fanFacts.length === 0 ? (
                          <p className="m-0 text-sm text-[#544031]">No fan facts submitted yet.</p>
                        ) : (
                          <>
                            <strong className="text-sm uppercase tracking-wide text-[#4a3628]">
                              Your Saved Fan Facts:
                            </strong>
                            <div className="mt-2 space-y-2">
                              {persisted.fanFacts.map((f, i) => (
                                <div
                                  key={`${f.show}-${i}`}
                                  className="rounded-lg border border-[#cbbba6] bg-white p-2.5 text-[15px]"
                                >
                                  <strong>{f.show}:</strong> {f.text}
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl border-2 border-[#2d1b0f] bg-[#fffcf4] p-4 sm:p-5 shadow-[0_3px_0_#d6c7ae]">
                      <h2 className="font-display mt-0 mb-3 text-xl sm:text-2xl font-black text-[#1a1008]">
                        Suggest Future RetroDial Apps
                      </h2>
                      <form onSubmit={handleIdeaSubmit}>
                        <div className="mb-3.5">
                          <label htmlFor="ideaTitle" className="mb-1.5 block text-sm sm:text-base font-extrabold">
                            App Idea or Decade / Theme
                          </label>
                          <input
                            id="ideaTitle"
                            type="text"
                            required
                            value={ideaTitle}
                            onChange={(e) => setIdeaTitle(e.target.value)}
                            placeholder="e.g., Classic 80's Sitcoms or 70's Game Shows"
                            className="w-full rounded-lg border-2 border-[#3c2a1e] bg-white p-2.5 text-base"
                          />
                        </div>
                        <div className="mb-3.5">
                          <label htmlFor="ideaNotes" className="mb-1.5 block text-sm sm:text-base font-extrabold">
                            Features You&apos;d Love to See
                          </label>
                          <textarea
                            id="ideaNotes"
                            rows={2}
                            value={ideaNotes}
                            onChange={(e) => setIdeaNotes(e.target.value)}
                            placeholder="Tell RetroDial Interactive what to build next..."
                            className="w-full rounded-lg border-2 border-[#3c2a1e] bg-white p-2.5 text-base"
                          />
                        </div>
                        <button
                          type="submit"
                          className="min-h-[44px] w-full sm:w-auto cursor-pointer rounded-lg border-2 border-[#2b1a0e] bg-[#e59a1a] px-4 py-2 text-sm sm:text-base font-extrabold text-[#1e1204] shadow-[0_2px_0_#2b1a0e] hover:bg-[#d18a11]"
                        >
                          Submit App Idea
                        </button>
                      </form>
                      <div className="mt-4 border-t-2 border-dashed border-[#cbbba6] pt-3">
                        {persisted.appIdeas.length === 0 ? (
                          <p className="m-0 text-sm text-[#544031]">No app suggestions saved yet.</p>
                        ) : (
                          <>
                            <strong className="text-sm uppercase tracking-wide text-[#4a3628]">
                              Your Saved App Ideas:
                            </strong>
                            <div className="mt-2 space-y-2">
                              {persisted.appIdeas.map((it, i) => (
                                <div
                                  key={`${it.title}-${i}`}
                                  className="rounded-lg border border-[#cbbba6] bg-white p-2.5 text-[15px]"
                                >
                                  <strong>{it.title}</strong>
                                  {it.notes ? ` — ${it.notes}` : ''}
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </section>
                )}

                {/* AD-FREE PANEL */}
                {activeTab === 'adfree' && (
                  <section className="rounded-xl border-2 border-[#2d1b0f] bg-[#fffcf4] p-5 sm:p-7 text-center shadow-[0_3px_0_#d6c7ae]">
                    <div className="font-mono-retro mb-1 text-xs font-bold uppercase tracking-widest text-[#7a4b1f]">
                      Sponsor-Free Broadcast Pass
                    </div>
                    <h2 className="font-display mt-0 mb-3 text-2xl sm:text-[28px] font-black text-[#1a1008]">
                      Upgrade to Ad-Free Lifetime ($2.99)
                    </h2>
                    <p className="mx-auto mt-0 mb-5 max-w-[560px] text-base sm:text-lg leading-relaxed text-[#332419]">
                      Enjoy uninterrupted 1970s TV trivia with zero bottom sponsor banners and
                      support independent trivia development from{' '}
                      <strong>RetroDial Interactive</strong>. One-time payment via Stripe.
                    </p>

                    {!persisted.adFree ? (
                      <>
                        <button
                          type="button"
                          disabled={checkoutBusy}
                          onClick={handleStartAdFreeCheckout}
                          className="min-h-[48px] w-full sm:w-auto cursor-pointer rounded-lg border-2 border-[#2b1a0e] bg-[#e59a1a] px-6 py-3 text-base sm:text-lg font-extrabold text-[#1e1204] shadow-[0_3px_0_#2b1a0e] transition hover:bg-[#d18a11] active:translate-y-[1px] disabled:cursor-wait disabled:opacity-70"
                        >
                          {checkoutBusy
                            ? 'Connecting to Stripe...'
                            : 'Unlock Lifetime Ad-Free — $2.99'}
                        </button>

                        {checkoutFallbackUrl && (
                          <div className="mt-4">
                            <a
                              href={checkoutFallbackUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border-2 border-[#2b1a0e] bg-[#c94816] px-5 py-2.5 text-sm sm:text-base font-extrabold text-white no-underline shadow-[0_2px_0_#2b1a0e] transition hover:bg-[#a8380d]"
                            >
                              <span>Open Secure Stripe Checkout</span>
                              <ExternalLink className="h-4 w-4 shrink-0" />
                            </a>
                          </div>
                        )}

                        {checkoutNotice && (
                          <p className="mt-3 mb-0 text-sm font-bold text-[#4a3628]">
                            {checkoutNotice}
                          </p>
                        )}
                        {checkoutError && (
                          <p className="mt-3 mb-0 text-sm font-bold text-[#9c2b12]">
                            {checkoutError}
                          </p>
                        )}

                        <div className="mx-auto mt-6 max-w-[460px] border-t-2 border-dashed border-[#d8c7ab] pt-5 text-left">
                          <h3 className="m-0 mb-1 text-sm font-extrabold uppercase tracking-wide text-[#4a3628]">
                            Already Purchased? Restore by Email
                          </h3>
                          <p className="mt-0 mb-3 text-xs sm:text-sm text-[#5c4736]">
                            Enter the email address used at Stripe checkout to unlock Ad-Free on this
                            device.
                          </p>
                          <form
                            onSubmit={handleRestorePurchase}
                            className="flex flex-col sm:flex-row gap-2"
                          >
                            <input
                              type="email"
                              required
                              value={restoreEmail}
                              onChange={(e) => setRestoreEmail(e.target.value)}
                              placeholder="you@example.com"
                              aria-label="Purchase email address"
                              className="min-h-[42px] flex-1 rounded-lg border-2 border-[#3c2a1e] bg-white px-3 py-2 text-sm sm:text-base text-[#1a1008]"
                            />
                            <button
                              type="submit"
                              disabled={restoreBusy}
                              className="min-h-[42px] cursor-pointer rounded-lg border-2 border-[#2b1a0e] bg-[#f4ead4] px-4 py-2 text-sm font-extrabold text-[#1e1204] transition hover:bg-[#ead8b4] disabled:cursor-wait disabled:opacity-70"
                            >
                              {restoreBusy ? 'Checking...' : 'Restore'}
                            </button>
                          </form>
                          {restoreFeedback && (
                            <p
                              className={`mt-2.5 mb-0 text-xs sm:text-sm font-bold ${
                                restoreFeedback.type === 'success'
                                  ? 'text-[#255920]'
                                  : restoreFeedback.type === 'error'
                                    ? 'text-[#9c2b12]'
                                    : 'text-[#5c4736]'
                              }`}
                            >
                              {restoreFeedback.text}
                            </p>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="mx-auto mt-2 max-w-[480px] rounded-xl border-2 border-[#2f6f28] bg-[#eef8ec] p-4 text-[#1f5119]">
                        <p className="m-0 text-base sm:text-[17px] font-extrabold">
                          Lifetime Ad-Free Active! Thank you for supporting RetroDial Interactive.
                        </p>
                        {checkoutNotice && (
                          <p className="mt-1.5 mb-0 text-sm font-semibold text-[#255920]">
                            {checkoutNotice}
                          </p>
                        )}
                      </div>
                    )}
                  </section>
                )}
              </main>

              <footer className="relative z-0 border-t-2 border-[#dfd1ba] bg-[#f4ead4] px-4 pt-3 pb-3.5 text-center text-xs sm:text-[13px] text-[#4e3d30] space-y-1">
                <div>
                  RetroDial Interactive &bull; Classic 70&apos;s TV Trivia &bull;{' '}
                  <a
                    href="https://retrodialinteractive.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold underline decoration-[#8c6b4e] underline-offset-2 transition hover:text-[#1f130a]"
                  >
                    retrodialinteractive.com
                  </a>{' '}
                  &bull;{' '}
                  <a
                    href="mailto:support@retrodialinteractive.com"
                    className="font-semibold underline decoration-[#8c6b4e] underline-offset-2 transition hover:text-[#1f130a]"
                  >
                    support@retrodialinteractive.com
                  </a>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                  <button
                    type="button"
                    onClick={() => setLegalDoc('privacy')}
                    className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-[#4e3d30] underline decoration-[#8c6b4e] underline-offset-2 transition hover:text-[#1f130a]"
                  >
                    Privacy Policy
                  </button>
                  <span aria-hidden="true">&bull;</span>
                  <button
                    type="button"
                    onClick={() => setLegalDoc('terms')}
                    className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-[#4e3d30] underline decoration-[#8c6b4e] underline-offset-2 transition hover:text-[#1f130a]"
                  >
                    Terms of Use
                  </button>
                </div>
                <div>
                  As an Amazon Associate, RetroDial Interactive may earn from qualifying purchases.
                </div>
              </footer>
            </div>
          </div>

          {/* RIGHT: Authentic 1970s Console Speaker Grille & Rotary Tuner Deck (Desktop) */}
          <aside
            aria-label="Television Console Controls"
            className="tv-control-deck hidden lg:flex flex-col justify-between rounded-[20px] border-[3px] border-[#150b04] p-3.5 text-[#f6ebd3] shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]"
          >
            {/* Speaker Grille */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="brass-plate rounded px-2 py-0.5 font-mono-retro text-[10px] font-bold tracking-wider text-[#1e1207]">
                  KRD-70
                </span>
                <span className="font-mono-retro text-[10px] font-semibold tracking-widest text-[#b59f80]">
                  COLOR CONSOLE
                </span>
              </div>
              <div
                aria-hidden="true"
                className="tv-speaker-grille h-28 w-full rounded-xl border-2 border-[#6a5a47] shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)]"
              />
            </div>

            {/* Rotary VHF / UHF Channel Dial */}
            <div className="my-3 flex flex-col items-center rounded-xl border border-[#4a3727] bg-[#160d07]/80 px-3 py-4 text-center shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)]">
              <div className="font-mono-retro mb-2 text-[10px] font-bold uppercase tracking-widest text-[#d4b98d]">
                VHF / UHF Channel Dial
              </div>
              <RotaryChannelKnob
                emblem={activeEmblem}
                dialAngle={dialAngle}
                onSpin={handleDialSpin}
                size="lg"
              />
              <div className="mt-3 w-full rounded-md border border-[#5f472c] bg-[#0e0703] px-2.5 py-2 shadow-inner">
                <div className="font-mono-retro text-xs font-bold tracking-wider text-[#ffbe42]">
                  {activeEmblem.ch}
                </div>
                <div className="mt-0.5 truncate text-xs font-bold text-[#f4e6cb]">
                  {activeEmblem.title}
                </div>
              </div>
              <div className="mt-2 font-mono-retro text-[10px] text-[#baa68a]">
                Click dial to spin channels
              </div>
              {dialOverrideIdx !== null && dialShowMeta && (
                <button
                  type="button"
                  onClick={() => startSingleShow(dialShowMeta)}
                  className="mt-2.5 w-full cursor-pointer rounded-md border border-[#ffd98e] bg-[#c94816] px-2.5 py-1.5 text-xs font-extrabold text-white transition hover:bg-[#a8380d]"
                >
                  Tune In to {activeEmblem.ch}
                </button>
              )}
            </div>

            {/* Announcer Booth, Audio Power Switch & Solid-State Trim Plate */}
            <div className="space-y-2.5">
              <div className="rounded-lg border border-[#4a3727] bg-[#160d07]/85 p-2.5 shadow-inner">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="font-mono-retro text-[10px] font-bold uppercase tracking-wider text-[#d4b98d]">
                    70s Announcer
                  </span>
                  <span
                    className={`font-mono-retro text-[10px] font-bold ${
                      announcer.isPlaying
                        ? 'text-[#7fffa8]'
                        : announcer.isLoading
                          ? 'text-[#ffbe42]'
                          : 'text-[#8c785f]'
                    }`}
                  >
                    {announcer.isPlaying ? 'ON AIR' : announcer.isLoading ? 'TUNING' : 'STANDBY'}
                  </span>
                </div>

                <div className="mb-2 grid grid-cols-3 gap-1">
                  {(
                    [
                      {id: 'booth', label: 'Booth'},
                      {id: 'host', label: 'Host'},
                      {id: 'hostess', label: 'Hostess'},
                    ] as const
                  ).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        playTone(540, 0.04, 'triangle');
                        setPersisted((prev) => ({...prev, announcerVoice: v.id}));
                      }}
                      className={`cursor-pointer rounded border px-1 py-1 font-mono-retro text-[10px] font-bold transition ${
                        persisted.announcerVoice === v.id
                          ? 'border-[#ffd166] bg-[#d97706] text-[#1a0d04]'
                          : 'border-[#4a3727] bg-[#24160c] text-[#d9c7ab] hover:bg-[#332013]'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playTone(540, 0.05, 'square');
                    setPersisted((prev) => {
                      const next = !prev.announcerAuto;
                      if (!next) announcer.stop();
                      return {...prev, announcerAuto: next};
                    });
                  }}
                  aria-pressed={persisted.announcerAuto}
                  className={`flex min-h-[36px] w-full cursor-pointer items-center justify-between rounded border px-2.5 py-1.5 font-mono-retro text-[11px] font-bold transition ${
                    persisted.announcerAuto
                      ? 'border-[#ffd166] bg-[#366830] text-white hover:bg-[#2a5425]'
                      : 'border-[#5c4835] bg-[#26170d] text-[#dfd1b8] hover:bg-[#342012]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Mic className="h-3.5 w-3.5" />
                    <span>{persisted.announcerAuto ? 'Auto-Read: ON' : 'Auto-Read: OFF'}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${
                      persisted.announcerAuto
                        ? 'bg-[#7fffa8] shadow-[0_0_6px_#7fffa8]'
                        : 'bg-[#5c5044]'
                    }`}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={handleToggleSound}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-lg border-2 px-3 py-2 text-xs font-extrabold transition ${
                  persisted.soundOn
                    ? 'border-[#ffd98e] bg-[#c94816] text-white shadow-[0_3px_0_#661e04] hover:bg-[#b03c10]'
                    : 'border-[#7a6d5e] bg-[#3b332c] text-[#e5dccd] shadow-[0_3px_0_#1c1611] hover:bg-[#4b4138]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {persisted.soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                  <span>{persisted.soundOn ? 'Sound: ON' : 'Sound: OFF'}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 rounded-full border border-[#24140a] ${
                    persisted.soundOn
                      ? 'bg-[#ffcf40] shadow-[0_0_8px_#ffbe2e]'
                      : 'bg-[#5c5044]'
                  }`}
                />
              </button>

              <div className="brass-plate rounded-md px-2.5 py-1.5 text-center font-mono-retro text-[10px] font-bold tracking-widest text-[#1c1005] shadow-inner">
                SOLID STATE &middot; 1974 SPEC
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Compact Bottom Sponsor Banner (stays well under 15% mobile height) */}
      {!persisted.adFree && (
        <div className="fixed right-0 bottom-0 left-0 z-40 flex flex-wrap items-center justify-center gap-2 sm:gap-3 border-t-2 border-[#e59a1a] bg-[#1a0f08]/96 px-3 py-2 text-center text-xs sm:text-sm font-bold text-[#fff3d6] backdrop-blur-xs">
          <span className="truncate max-w-full sm:max-w-none">
            SPONSOR BREAK: Classic 70&apos;s Complete Series DVD Sets
          </span>
          <button
            type="button"
            onClick={() => handleTabClick('adfree')}
            className="cursor-pointer rounded-md border border-[#2b1a0e] bg-[#e59a1a] px-2.5 py-1 text-xs font-extrabold text-[#1e1204] hover:bg-[#d18a11]"
          >
            Remove Ads ($2.99)
          </button>
        </div>
      )}

      {/* KRD-70 Station Sign-Off Flag, Anthem, Test Pattern & Static Snow */}
      <SignOffIntermission
        open={showSignOff}
        soundEnabled={persisted.soundOn}
        sharedAudioCtxRef={audioCtxRef}
        onTurnBackOn={handleTurnTvBackOn}
        onSpeakSignOff={speakSignOff}
        onStopAnnouncer={announcer.stop}
        announcerBusy={announcer.isLoading && announcer.activeKind === 'signoff'}
        announcerPlaying={announcer.isPlaying && announcer.activeKind === 'signoff'}
        announcerError={showSignOff ? announcer.error : null}
      />

      <InviteFriendModal
        open={showInviteModal}
        onClose={() => setShowInviteModal(false)}
      />

      <LegalModal
        doc={legalDoc}
        onSwitchDoc={setLegalDoc}
        onClose={() => setLegalDoc(null)}
      />

      <OfflineIndicator />
    </div>
  );
}
