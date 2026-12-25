import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  HelpCircle,
  Lightbulb,
  MessageCircle,
  Sparkles,
  Timer,
  Trophy,
  Zap
} from 'lucide-react';
import { UserAvatar } from './OverlayWidgets';
import type { QuizState, QuizTheme } from '../types';

export interface QuizThemeOption {
  id: QuizTheme;
  name: string;
  tag: string;
  desc: string;
  swatches: [string, string, string];
}

export const QUIZ_THEMES: QuizThemeOption[] = [
  {
    id: 'neon-quiz',
    name: 'Neon Quiz Show',
    tag: 'Signature',
    desc: 'Kartu tebak-tebakan neon ungu-cyan tajam dengan sorotan profil pemenang pertama.',
    swatches: ['#8b5cf6', '#06b6d4', '#0b1024']
  },
  {
    id: 'game-show',
    name: 'TV Game Show',
    tag: 'Kuis TV',
    desc: 'Tampilan meriah biru-emas ala acara kuis televisi yang jelas di TikTok LIVE Studio.',
    swatches: ['#3b82f6', '#fbbf24', '#09112b']
  },
  {
    id: 'cyber-quiz',
    name: 'Cyber Esports Quiz',
    tag: 'Gaming HUD',
    desc: 'Bingkai sudut terpotong futuristik dengan aksen neon cyan & magenta.',
    swatches: ['#22d3ee', '#d946ef', '#060c1f']
  },
  {
    id: 'royal-gold',
    name: 'Sultan Quiz Arena',
    tag: 'Giveaway Mewah',
    desc: 'Bingkai emas kerajaan mewah untuk sesi tebak-tebakan berhadiah spesial.',
    swatches: ['#fbbf24', '#f59e0b', '#1c1407']
  }
];

export function normalizeQuizTheme(theme?: string): QuizTheme {
  const valid: QuizTheme[] = ['neon-quiz', 'game-show', 'cyber-quiz', 'royal-gold'];
  return valid.includes(theme as QuizTheme) ? (theme as QuizTheme) : 'neon-quiz';
}

function formatQuizClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function useQuizClock(quiz: QuizState) {
  const [sec, setSec] = useState<number>(quiz.remainingSeconds || 0);

  useEffect(() => {
    const calc = () => {
      if (quiz.status === 'active' && quiz.endsAt) {
        return Math.max(0, Math.ceil((quiz.endsAt - Date.now()) / 1000));
      }
      return Math.max(0, Number(quiz.remainingSeconds) || 0);
    };
    setSec(calc());
    if (quiz.status !== 'active' || !quiz.endsAt) return;
    const id = window.setInterval(() => setSec(calc()), 200);
    return () => window.clearInterval(id);
  }, [quiz.status, quiz.endsAt, quiz.remainingSeconds]);

  return {
    displaySeconds: sec,
    hasTimer: Number(quiz.durationSeconds) > 0,
    isUrgent: quiz.status === 'active' && Boolean(quiz.endsAt) && sec > 0 && sec <= 10
  };
}

function WinnerBigAvatar({ nickname, avatar }: { nickname: string; avatar?: string }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [avatar]);

  const initial = (nickname || '?').trim().charAt(0).toUpperCase() || '?';

  if (avatar && !failed) {
    return (
      <img
        src={avatar}
        alt={nickname}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-24 w-24 rounded-full object-cover shadow-2xl sm:h-28 sm:w-28"
      />
    );
  }

  return (
    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 via-fuchsia-500 to-cyan-400 font-display text-4xl font-black text-white shadow-2xl sm:h-28 sm:w-28 sm:text-5xl">
      {initial}
    </div>
  );
}

export function QuizOverlayRenderer({
  quiz,
  themeOverride
}: {
  quiz: QuizState;
  themeOverride?: string;
}) {
  const theme = normalizeQuizTheme(themeOverride || quiz.theme);
  const { displaySeconds, hasTimer, isUrgent } = useQuizClock(quiz);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [quiz.imageUrl]);

  const isGameShow = theme === 'game-show';
  const isCyber = theme === 'cyber-quiz';
  const isGold = theme === 'royal-gold';

  const shellCls = isCyber
    ? 'hud-clip scanline-overlay border-2 border-cyan-400/75 bg-[#060c1f]/95 shadow-[0_0_45px_rgba(6,182,212,0.38)]'
    : isGold
      ? 'rounded-3xl border-2 border-amber-400/75 bg-gradient-to-b from-[#231807]/95 via-[#13101e]/95 to-[#0a0c16]/95 shadow-[0_0_45px_rgba(245,158,11,0.38)]'
      : isGameShow
        ? 'rounded-3xl border-2 border-sky-400/75 bg-gradient-to-b from-[#0b1c47]/95 via-[#09122e]/95 to-[#080b1c]/95 shadow-[0_0_45px_rgba(59,130,246,0.4)]'
        : 'rounded-3xl border-2 border-violet-400/70 bg-gradient-to-b from-[#170f30]/95 via-[#0c1025]/95 to-[#080b18]/95 shadow-[0_0_45px_rgba(139,92,246,0.38)]';

  const top3 = (quiz.leaderboard || []).slice(0, 3);
  const recentGuesses = (quiz.recentGuesses || []).slice(0, 4);

  return (
    <div className={`relative w-full overflow-hidden p-4 backdrop-blur-xl sm:p-5 ${shellCls}`}>
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-950 shadow-lg ${
              isGold
                ? 'bg-gradient-to-br from-yellow-200 via-amber-400 to-orange-500'
                : isCyber
                  ? 'bg-gradient-to-br from-cyan-400 to-fuchsia-500'
                  : isGameShow
                    ? 'bg-gradient-to-br from-sky-300 via-blue-500 to-amber-400'
                    : 'bg-gradient-to-br from-violet-400 via-fuchsia-400 to-cyan-400'
            }`}
          >
            {isGold ? (
              <Crown className="h-5 w-5" />
            ) : isCyber ? (
              <Zap className="h-5 w-5" />
            ) : (
              <HelpCircle className="h-5 w-5" />
            )}
          </div>
          <div>
            <h3 className="font-display text-lg font-black leading-tight tracking-wide text-white uppercase drop-shadow sm:text-2xl">
              {quiz.title || 'TEBAK-TEBAKAN LIVE'}
            </h3>
            <span
              className={`mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                quiz.status === 'active'
                  ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50'
                  : quiz.status === 'answered'
                    ? 'bg-amber-400 text-slate-950'
                    : quiz.status === 'timeout'
                      ? 'bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/50'
                      : 'bg-white/10 text-slate-300'
              }`}
            >
              {quiz.status === 'active' && (
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
              )}
              {quiz.status === 'active'
                ? 'TULIS JAWABAN DI CHAT!'
                : quiz.status === 'answered'
                  ? 'PEMENANG DITEMUKAN!'
                  : quiz.status === 'timeout'
                    ? 'FINISHED'
                    : 'BERSIAP'}
            </span>
          </div>
        </div>

        {/* Countdown Timer Badge */}
        {hasTimer && (
          <div
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl border-2 px-3.5 py-2 font-mono font-black tabular-nums shadow-xl ${
              quiz.status === 'answered'
                ? 'border-emerald-400 bg-emerald-950/90 text-base text-emerald-200 uppercase'
                : quiz.status === 'timeout'
                  ? 'border-amber-400 bg-[#231506]/95 text-base text-amber-300 uppercase'
                  : isUrgent
                    ? 'animate-pulse border-rose-400 bg-[#2d0712]/95 text-2xl text-rose-100 shadow-[0_0_24px_rgba(244,63,94,0.6)]'
                    : 'border-cyan-300/70 bg-[#050814]/95 text-2xl text-white'
            }`}
          >
            <Timer className="h-4 w-4 text-amber-300" />
            <span>
              {quiz.status === 'answered'
                ? 'BENAR!'
                : quiz.status === 'timeout'
                  ? 'FINISHED'
                  : formatQuizClock(displaySeconds)}
            </span>
          </div>
        )}
      </div>

      {/* Question Card */}
      <div className="rounded-2xl border-2 border-white/20 bg-[#060916]/95 p-4 text-center shadow-inner">
        {quiz.imageUrl && !imgFailed && (
          <div className="mb-3 flex justify-center">
            <img
              src={quiz.imageUrl}
              alt="Gambar Tebak-Tebakan"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="max-h-44 rounded-2xl border-2 border-white/20 object-contain shadow-xl"
            />
          </div>
        )}
        <p className="font-display text-xl font-black leading-snug text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-2xl">
          {quiz.question || 'Siap untuk tebak-tebakan berikutnya?'}
        </p>

        {/* Optional Revealed Hint */}
        {quiz.showHint && quiz.hint && quiz.status === 'active' && (
          <div className="animate-slide-in mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/20 px-3.5 py-1 text-xs font-extrabold text-amber-200">
            <Lightbulb className="h-3.5 w-3.5 text-amber-300" />
            Petunjuk: {quiz.hint}
          </div>
        )}
      </div>

      {/* INSTANT FIRST-WINNER PROFILE POPUP (WHEN ANSWERED CORRECTLY!) */}
      {quiz.status === 'answered' && quiz.winner && (
        <div className="animate-alert-pop mt-4 rounded-3xl border-2 border-amber-300 bg-gradient-to-br from-[#2d1e07]/98 via-[#1a1033]/98 to-[#09271e]/98 p-4 text-center shadow-[0_0_45px_rgba(251,191,36,0.65)]">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-300 to-emerald-300 px-3.5 py-1 text-[11px] font-black tracking-wider text-slate-950 uppercase shadow-lg">
            <Sparkles className="h-3.5 w-3.5" /> PEMENANG PERTAMA • JAWABAN BENAR!
          </div>

          <div className="mt-3 flex flex-col items-center justify-center">
            <div className="relative">
              <Crown className="animate-float-slow mx-auto mb-1 h-7 w-7 text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]" />
              <div className="rounded-full bg-gradient-to-tr from-yellow-200 via-amber-400 to-emerald-400 p-1.5 shadow-[0_0_32px_rgba(251,191,36,0.8)]">
                <WinnerBigAvatar nickname={quiz.winner.nickname} avatar={quiz.winner.avatar} />
              </div>
              <span className="absolute -right-1 -bottom-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#0a0d1a] bg-emerald-400 text-slate-950 shadow-lg">
                <CheckCircle2 className="h-5 w-5 stroke-[2.8]" />
              </span>
            </div>

            <h4 className="mt-3 max-w-full truncate font-display text-2xl font-black text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-3xl">
              {quiz.winner.nickname}
            </h4>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/25 px-3 py-1 text-xs font-black text-emerald-200 ring-1 ring-emerald-400/60 sm:text-sm">
                ✓ "{quiz.winner.answerText}"
              </span>
              {quiz.winner.reactionMs > 0 && (
                <span className="inline-flex items-center gap-1 rounded-xl bg-amber-400/20 px-2.5 py-1 font-mono text-xs font-black text-amber-200 ring-1 ring-amber-400/45">
                  ⚡ {(quiz.winner.reactionMs / 1000).toFixed(1)}d
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TIMEOUT / REVEALED ANSWER CARD */}
      {quiz.status === 'timeout' && (
        <div className="animate-alert-pop mt-3 rounded-2xl border-2 border-rose-400/75 bg-gradient-to-r from-rose-950/95 via-[#181026]/95 to-rose-950/95 p-3.5 text-center shadow-xl">
          <div className="text-[11px] font-black tracking-widest text-rose-300 uppercase">
            WAKTU HABIS • JAWABAN YANG BENAR:
          </div>
          <div className="mt-1 font-display text-2xl font-black text-amber-300 uppercase drop-shadow">
            {quiz.answers?.[0] || '-'}
          </div>
        </div>
      )}

      {/* LIVE RECENT VIEWER GUESSES WHILE ACTIVE */}
      {quiz.status === 'active' && recentGuesses.length > 0 && (
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center gap-1.5 px-1 text-[10px] font-extrabold tracking-wider text-cyan-300 uppercase">
            <MessageCircle className="h-3 w-3" /> Tebakan Masuk Live:
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {recentGuesses.map((g) => (
              <div
                key={g.id}
                className="animate-slide-in flex items-center gap-2 rounded-xl border border-white/15 bg-[#070b18]/90 px-2.5 py-1.5 text-xs shadow"
              >
                <UserAvatar nickname={g.nickname} avatar={g.avatar} size="xs" />
                <div className="min-w-0 flex-1 truncate">
                  <span className="font-black text-cyan-200">{g.nickname}: </span>
                  <span className="font-semibold text-white">{g.comment}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COMPACT TOP 3 QUIZ CHAMPIONS FOOTER */}
      {top3.length > 0 && (
        <div className="mt-3 rounded-2xl border border-white/15 bg-[#060916]/85 p-2.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-black tracking-wider text-amber-300 uppercase">
            <Trophy className="h-3.5 w-3.5" /> Top Juara Tebak-Tebakan
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {top3.map((entry, idx) => (
              <div
                key={entry.uniqueId}
                className="flex min-w-0 items-center justify-between gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-2 py-1"
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-display text-[10px] font-black ${
                      idx === 0
                        ? 'bg-amber-400 text-slate-950'
                        : idx === 1
                          ? 'bg-slate-200 text-slate-950'
                          : 'bg-orange-400 text-slate-950'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <UserAvatar nickname={entry.nickname} avatar={entry.avatar} size="xs" />
                  <span className="truncate text-[11px] font-black text-white">
                    {entry.nickname}
                  </span>
                </div>
                <span className="shrink-0 rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-[10px] font-black text-amber-200">
                  {entry.wins}x
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
