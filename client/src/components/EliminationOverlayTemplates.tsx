import { useEffect, useState } from 'react';
import {
  Crown,
  Gift,
  Skull,
  Sparkles,
  Timer,
  Trophy,
  Users,
  X,
  Zap
} from 'lucide-react';
import { UserAvatar } from './OverlayWidgets';
import type { EliminationBox, EliminationState, EliminationTheme } from '../types';

export interface EliminationThemeOption {
  id: EliminationTheme;
  name: string;
  tag: string;
  desc: string;
  swatches: [string, string, string];
}

export const ELIMINATION_THEMES: EliminationThemeOption[] = [
  {
    id: 'indofinity-classic',
    name: 'IndoFinity Classic',
    tag: 'Signature',
    desc: 'Profil penonton bulat tanpa bingkai kotak dengan cincin neon violet-cyan.',
    swatches: ['#8b5cf6', '#06b6d4', '#0b1024']
  },
  {
    id: 'squid-survival',
    name: 'Neon Survival',
    tag: 'Survival ○△□',
    desc: 'Cincin emerald menyala untuk peserta bertahan, langsung padam merah saat gugur.',
    swatches: ['#10b981', '#ec4899', '#080b16']
  },
  {
    id: 'cyber-esports',
    name: 'Cyber Esports',
    tag: 'Gaming Glow',
    desc: 'Profil bulat bercahaya neon cyan & magenta tanpa garis kotak.',
    swatches: ['#22d3ee', '#d946ef', '#070d20']
  },
  {
    id: 'royal-gold',
    name: 'Sultan Royal Gold',
    tag: 'Giveaway Mewah',
    desc: 'Cincin emas sultan berkilau di sekeliling foto profil penonton.',
    swatches: ['#f59e0b', '#fbbf24', '#1d1508']
  },
  {
    id: 'circle-bubbles',
    name: 'Circle Avatar Arena',
    tag: 'Token Bulat',
    desc: 'Foto profil bulat bersih bercahaya biru-ungu — ikon tengkorak saat gugur.',
    swatches: ['#38bdf8', '#f43f5e', '#0d1428']
  },
  {
    id: 'kawaii-pop',
    name: 'Kawaii Pastel',
    tag: 'VTuber / Chill',
    desc: 'Cincin lembut pink, lavender & biru langit tanpa garis persegi.',
    swatches: ['#f472b6', '#c084fc', '#38bdf8']
  }
];

export function normalizeEliminationTheme(theme?: string): EliminationTheme {
  const valid: EliminationTheme[] = [
    'indofinity-classic',
    'squid-survival',
    'cyber-esports',
    'royal-gold',
    'circle-bubbles',
    'kawaii-pop'
  ];
  return valid.includes(theme as EliminationTheme)
    ? (theme as EliminationTheme)
    : 'indofinity-classic';
}

function getGridColsClass(count: number): string {
  if (count <= 4) return 'grid-cols-2 sm:grid-cols-4';
  if (count <= 9) return 'grid-cols-3';
  if (count <= 16) return 'grid-cols-4';
  if (count <= 25) return 'grid-cols-5';
  if (count <= 36) return 'grid-cols-6';
  return 'grid-cols-7';
}

function useNextElimCountdown(elimination: EliminationState) {
  const [secLeft, setSecLeft] = useState<number>(elimination.intervalSeconds || 5);
  const [flashElim, setFlashElim] = useState(false);

  useEffect(() => {
    const calc = () => {
      if (elimination.status === 'running' && elimination.nextEliminationAt) {
        return Math.max(0, Math.ceil((elimination.nextEliminationAt - Date.now()) / 1000));
      }
      return elimination.intervalSeconds || 5;
    };
    setSecLeft(calc());
    if (elimination.status !== 'running') return;
    const id = window.setInterval(() => setSecLeft(calc()), 200);
    return () => window.clearInterval(id);
  }, [elimination.status, elimination.nextEliminationAt, elimination.intervalSeconds]);

  useEffect(() => {
    const at = elimination.lastEliminated?.at;
    if (!at || Date.now() - at > 4000) return;
    setFlashElim(true);
    const t = window.setTimeout(() => setFlashElim(false), 3200);
    return () => window.clearTimeout(t);
  }, [elimination.lastEliminated?.at]);

  return { secLeft, flashElim };
}

function getStatusPill(status: EliminationState['status']) {
  if (status === 'registering') {
    return {
      text: 'PENDAFTARAN DIBUKA',
      dot: true,
      cls: 'bg-cyan-500/25 text-cyan-200 ring-cyan-400/50'
    };
  }
  if (status === 'running') {
    return {
      text: 'ELIMINASI BERJALAN',
      dot: true,
      cls: 'bg-rose-500/30 text-rose-100 ring-rose-400/60'
    };
  }
  if (status === 'paused') {
    return {
      text: 'DIHENTIKAN',
      dot: false,
      cls: 'bg-amber-500/25 text-amber-200 ring-amber-400/50'
    };
  }
  if (status === 'ended') {
    return {
      text: 'FINISHED',
      dot: false,
      cls: 'bg-fuchsia-500/30 text-fuchsia-100 ring-fuchsia-400/55'
    };
  }
  return {
    text: 'MENUNGGU',
    dot: false,
    cls: 'bg-slate-900/80 text-slate-300 ring-white/15'
  };
}

export function EliminationOverlayRenderer({
  elimination,
  themeOverride
}: {
  elimination: EliminationState;
  themeOverride?: string;
}) {
  const { secLeft, flashElim } = useNextElimCountdown(elimination);
  const theme = normalizeEliminationTheme(themeOverride || elimination.theme);

  const boxes = elimination.boxes || [];
  const aliveBoxes = boxes.filter((b) => !b.eliminated);
  const displayTitle = elimination.title?.trim() || 'ELIMINATION MODE';
  const pill = getStatusPill(elimination.status);
  const gridCols = getGridColsClass(Math.max(4, boxes.length));
  const avatarSize: 'sm' | 'md' | 'lg' =
    boxes.length > 36 ? 'sm' : boxes.length > 16 ? 'md' : 'lg';

  const isSquid = theme === 'squid-survival';
  const isCyber = theme === 'cyber-esports';
  const isGold = theme === 'royal-gold';
  const isCircle = theme === 'circle-bubbles';
  const isKawaii = theme === 'kawaii-pop';

  const activeRingCls = isSquid
    ? 'bg-gradient-to-tr from-emerald-400 via-teal-300 to-pink-400 shadow-[0_0_18px_rgba(16,185,129,0.55)]'
    : isCyber
      ? 'bg-gradient-to-tr from-cyan-400 via-sky-300 to-fuchsia-500 shadow-[0_0_18px_rgba(34,211,238,0.55)]'
      : isGold
        ? 'bg-gradient-to-tr from-yellow-200 via-amber-400 to-orange-500 shadow-[0_0_18px_rgba(251,191,36,0.55)]'
        : isCircle
          ? 'bg-gradient-to-tr from-sky-400 via-violet-400 to-fuchsia-400 shadow-[0_0_18px_rgba(56,189,248,0.55)]'
          : isKawaii
            ? 'bg-gradient-to-tr from-pink-400 via-purple-400 to-sky-300 shadow-[0_0_18px_rgba(244,114,182,0.55)]'
            : 'bg-gradient-to-tr from-violet-400 via-fuchsia-400 to-cyan-400 shadow-[0_0_18px_rgba(139,92,246,0.55)]';

  const renderViewerAvatar = (box: EliminationBox) => {
    const isJustEliminated = flashElim && elimination.lastEliminated?.id === box.id;

    return (
      <div
        key={box.id}
        title={box.nickname}
        className={`animate-slide-in relative flex items-center justify-center transition-all duration-300 ${
          box.eliminated
            ? isJustEliminated
              ? 'scale-105'
              : 'scale-90 opacity-35 grayscale'
            : 'hover:scale-105'
        }`}
      >
        <div
          className={`relative rounded-full p-[3px] transition-all duration-300 ${
            box.eliminated
              ? isJustEliminated
                ? 'bg-rose-500 shadow-[0_0_24px_rgba(244,63,94,0.85)]'
                : 'bg-slate-700/70'
              : activeRingCls
          }`}
        >
          <UserAvatar nickname={box.nickname} avatar={box.avatar} size={avatarSize} />

          {box.eliminated && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-full bg-black/55">
              {isCircle ? (
                <Skull className="h-5 w-5 text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.95)]" />
              ) : (
                <X className="h-7 w-7 stroke-[3.2] text-rose-500 drop-shadow-[0_0_10px_rgba(244,63,94,0.95)]" />
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="relative w-full bg-transparent p-2">
      {/* Compact Borderless Floating Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#070b18]/85 px-3.5 py-1.5 shadow-lg backdrop-blur-md">
            {isGold ? (
              <Crown className="h-4 w-4 shrink-0 text-amber-300" />
            ) : isCyber ? (
              <Zap className="h-4 w-4 shrink-0 text-cyan-300" />
            ) : isKawaii ? (
              <Sparkles className="h-4 w-4 shrink-0 text-pink-300" />
            ) : (
              <Trophy className="h-4 w-4 shrink-0 text-violet-300" />
            )}
            <h3 className="font-display text-sm font-black tracking-wide text-white uppercase sm:text-base">
              {displayTitle}
            </h3>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold tracking-wider ring-1 backdrop-blur-md ${pill.cls}`}
          >
            {pill.dot && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
            {pill.text}
          </span>

          {elimination.triggerGift && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#070b18]/80 px-2.5 py-1 text-[10px] font-bold text-amber-200 shadow backdrop-blur-md">
              <Gift className="h-3 w-3 text-amber-300" />
              {elimination.triggerGift === 'ANY' ? 'Semua Gift' : elimination.triggerGift}
            </span>
          )}
        </div>

        {/* Right Compact Counters */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#070b18]/85 px-3 py-1 font-mono text-xs font-black text-white shadow-lg backdrop-blur-md">
            <Users className="h-3.5 w-3.5 text-cyan-300" />
            <span>
              {aliveBoxes.length}
              <span className="text-slate-400">/{boxes.length}</span>
            </span>
          </div>

          {elimination.status === 'running' && (
            <div
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-xs font-black text-white shadow-lg tabular-nums backdrop-blur-md ${
                secLeft <= 2
                  ? 'animate-pulse bg-rose-600/90'
                  : 'bg-[#070b18]/85'
              }`}
            >
              <Timer className="h-3.5 w-3.5 text-rose-300" />
              <span>{secLeft}d</span>
            </div>
          )}
        </div>
      </div>

      {/* Winner Celebration Showcase */}
      {elimination.status === 'ended' && elimination.winner && (
        <div className="animate-alert-pop my-3 flex flex-col items-center justify-center text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-0.5 text-[10px] font-black tracking-widest text-slate-950 uppercase shadow-lg">
            <Crown className="h-3.5 w-3.5" /> Pemenang Eliminasi
          </div>
          <div className="mt-2 rounded-full bg-gradient-to-tr from-yellow-200 via-amber-400 to-fuchsia-400 p-1 shadow-[0_0_32px_rgba(251,191,36,0.6)]">
            <UserAvatar
              nickname={elimination.winner.nickname}
              avatar={elimination.winner.avatar}
              size="lg"
            />
          </div>
          <h4 className="mt-1.5 rounded-full bg-[#070b18]/85 px-4 py-1 font-display text-lg font-black text-white drop-shadow">
            {elimination.winner.nickname}
          </h4>
        </div>
      )}

      {/* Pure Viewer Profile Avatars Grid (NO square borders / boxes) */}
      {boxes.length > 0 && (
        <div className={`mt-2 grid place-items-center gap-3 ${gridCols}`}>
          {boxes.map((box) => renderViewerAvatar(box))}
        </div>
      )}
    </div>
  );
}
