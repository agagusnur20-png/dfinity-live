import { useEffect, useState } from 'react';
import {
  Coins,
  Crown,
  Flame,
  Gavel,
  Sparkles,
  Timer,
  Trophy,
  Zap
} from 'lucide-react';
import { UserAvatar } from './OverlayWidgets';
import { OverlayWallpaperLayer } from './OverlayWallpaper';
import type { AuctionBid, AuctionState, AuctionTheme, WallpaperPreset } from '../types';

export type NormalizedAuctionTheme =
  | 'royal-gold'
  | 'cyber-esports'
  | 'arcade-fire'
  | 'kawaii-pastel'
  | 'podium-stage'
  | 'broadcast-ticker';

export interface AuctionThemeOption {
  id: NormalizedAuctionTheme;
  name: string;
  tag: string;
  layout: 'Vertikal' | 'Podium 1-2-3' | 'Horizontal Bar';
  desc: string;
  swatches: [string, string, string];
}

export const AUCTION_THEMES: AuctionThemeOption[] = [
  {
    id: 'royal-gold',
    name: 'Sultan Royal Gold',
    tag: 'Mewah & Elegan',
    layout: 'Vertikal',
    desc: 'Bingkai emas kerajaan dengan sudut berornamen & aura mahkota sultan.',
    swatches: ['#f59e0b', '#fbbf24', '#1a1408']
  },
  {
    id: 'cyber-esports',
    name: 'Cyber Esports HUD',
    tag: 'Turnamen Gaming',
    layout: 'Vertikal',
    desc: 'Sudut terpotong futuristik dengan scanline neon cyan & magenta.',
    swatches: ['#06b6d4', '#ec4899', '#090f24']
  },
  {
    id: 'arcade-fire',
    name: 'Inferno War',
    tag: 'Hype Perang Bid',
    layout: 'Vertikal',
    desc: 'Nuansa api merah-oranye intens untuk suasana perang bid panas.',
    swatches: ['#f43f5e', '#f97316', '#1f0b14']
  },
  {
    id: 'kawaii-pastel',
    name: 'Kawaii Neon Pop',
    tag: 'VTuber / Talkshow',
    layout: 'Vertikal',
    desc: 'Sudut membulat lembut dengan kilau pink, lavender & biru langit.',
    swatches: ['#f472b6', '#c084fc', '#38bdf8']
  },
  {
    id: 'podium-stage',
    name: 'Podium Juara 1-2-3',
    tag: 'Panggung Kompetisi',
    layout: 'Podium 1-2-3',
    desc: 'Tampilan podium 3 besar emas, perak & perunggu dengan avatar menonjol.',
    swatches: ['#fbbf24', '#8b5cf6', '#0e1226']
  },
  {
    id: 'broadcast-ticker',
    name: 'Horizontal Broadcast 16:8',
    tag: 'Widescreen 16:8',
    layout: 'Horizontal Bar',
    desc: 'Papan skor lelang lebar rasio 16:8 yang besar, tajam & mudah dibaca di TikTok Studio.',
    swatches: ['#22d3ee', '#a855f7', '#0a0f1f']
  }
];

export function normalizeAuctionTheme(theme?: AuctionTheme | string): NormalizedAuctionTheme {
  switch (theme) {
    case 'cyber':
    case 'cyber-esports':
      return 'cyber-esports';
    case 'fire':
    case 'arcade-fire':
      return 'arcade-fire';
    case 'kawaii-pastel':
      return 'kawaii-pastel';
    case 'podium-stage':
      return 'podium-stage';
    case 'broadcast-ticker':
      return 'broadcast-ticker';
    case 'gold':
    case 'royal-gold':
    default:
      return 'royal-gold';
  }
}

function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function RankNumberBadge({
  rank,
  size = 'md'
}: {
  rank: number;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeCls =
    size === 'lg'
      ? 'h-10 w-10 text-lg sm:h-12 sm:w-12 sm:text-2xl'
      : size === 'sm'
        ? 'h-6 w-6 text-xs'
        : 'h-8 w-8 text-sm sm:h-9 sm:w-9 sm:text-base';

  const colorCls =
    rank === 1
      ? 'bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-500 text-slate-950 ring-2 ring-yellow-200/80 shadow-[0_0_16px_rgba(251,191,36,0.65)]'
      : rank === 2
        ? 'bg-gradient-to-br from-white via-slate-200 to-slate-400 text-slate-950 ring-2 ring-white/75 shadow-[0_0_12px_rgba(226,232,240,0.45)]'
        : rank === 3
          ? 'bg-gradient-to-br from-amber-300 via-orange-400 to-amber-600 text-slate-950 ring-2 ring-orange-200/70 shadow-[0_0_12px_rgba(251,146,60,0.45)]'
          : 'bg-slate-800/95 text-cyan-200 ring-1 ring-cyan-300/50';

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-display font-black leading-none ${sizeCls} ${colorCls}`}
    >
      {rank}
    </div>
  );
}

function useAuctionClock(auction: AuctionState) {
  const [displaySeconds, setDisplaySeconds] = useState<number>(auction.remainingSeconds || 0);
  const [drawFlash, setDrawFlash] = useState(false);
  const [extraTimeFlash, setExtraTimeFlash] = useState(false);

  useEffect(() => {
    const compute = () => {
      if (auction.status === 'running' && auction.endsAt) {
        return Math.max(0, Math.ceil((auction.endsAt - Date.now()) / 1000));
      }
      return Math.max(0, Number(auction.remainingSeconds) || 0);
    };
    setDisplaySeconds(compute());
    if (auction.status !== 'running') return;

    const id = window.setInterval(() => {
      setDisplaySeconds(compute());
    }, 250);
    return () => window.clearInterval(id);
  }, [auction.status, auction.endsAt, auction.remainingSeconds]);

  useEffect(() => {
    if (!auction.lastDrawAt) return;
    if (Date.now() - auction.lastDrawAt > 5000) return;
    setDrawFlash(true);
    const t = window.setTimeout(() => setDrawFlash(false), 4500);
    return () => window.clearTimeout(t);
  }, [auction.lastDrawAt]);

  useEffect(() => {
    if (!auction.lastExtraTimeAt) return;
    if (Date.now() - auction.lastExtraTimeAt > 5000) return;
    setExtraTimeFlash(true);
    const t = window.setTimeout(() => setExtraTimeFlash(false), 4500);
    return () => window.clearTimeout(t);
  }, [auction.lastExtraTimeAt]);

  const isUrgent = auction.status === 'running' && displaySeconds > 0 && displaySeconds <= 15;
  const inExtraTime = Boolean(auction.status === 'running' && auction.inExtraTime);
  const inDrawTime = Boolean(auction.status === 'running' && auction.inDrawTime);
  const isTied =
    (auction.bids?.length || 0) >= 2 &&
    auction.bids[0].totalCoins > 0 &&
    auction.bids[0].totalCoins === auction.bids[1].totalCoins;
  return { displaySeconds, drawFlash, extraTimeFlash, inExtraTime, inDrawTime, isUrgent, isTied };
}

function AuctionCardWallpaper({ auction }: { auction: AuctionState }) {
  const preset = auction.wallpaperPreset;
  if (!preset || preset === 'none' || preset === 'transparent') return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <OverlayWallpaperLayer
        config={{
          wallpaperPreset: preset as WallpaperPreset,
          wallpaperUrl: auction.wallpaperUrl || '',
          wallpaperOpacity: auction.wallpaperOpacity ?? 85,
          wallpaperBlur: auction.wallpaperBlur ?? 0
        }}
      />
      {/* Dark readability veil so white/gold auction text stays crystal clear */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-black/60" />
    </div>
  );
}

/* =========================================================
 * LAYOUT A: PODIUM JUARA 1-2-3
 * ========================================================= */
function PodiumAuctionView({
  auction,
  displaySeconds,
  drawFlash,
  extraTimeFlash,
  inExtraTime,
  inDrawTime,
  isUrgent,
  isTied
}: {
  auction: AuctionState;
  displaySeconds: number;
  drawFlash: boolean;
  extraTimeFlash: boolean;
  inExtraTime: boolean;
  inDrawTime: boolean;
  isUrgent: boolean;
  isTied: boolean;
}) {
  const bids = auction.bids || [];
  const first = bids[0];
  const second = bids[1];
  const third = bids[2];
  const others = bids.slice(3, Math.max(3, auction.maxDisplayedBids || 5));

  const renderSlot = (bid: AuctionBid | undefined, rank: 1 | 2 | 3) => {
    const isFirst = rank === 1;
    const heightCls = isFirst ? 'h-24' : rank === 2 ? 'h-16' : 'h-12';
    const pillarCls = isFirst
      ? 'bg-gradient-to-t from-amber-600/90 via-amber-400 to-yellow-200 text-slate-950 shadow-[0_0_28px_rgba(251,191,36,0.45)]'
      : rank === 2
        ? 'bg-gradient-to-t from-slate-600/90 via-slate-300 to-white text-slate-950'
        : 'bg-gradient-to-t from-amber-900/90 via-orange-500 to-amber-300 text-slate-950';

    return (
      <div className={`flex flex-1 flex-col items-center justify-end ${isFirst ? 'z-10' : ''}`}>
        {bid ? (
          <>
            <div className="relative mb-1.5 flex flex-col items-center">
              {isFirst && (
                <Crown className="animate-float-slow mb-0.5 h-5 w-5 text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
              )}
              <div
                className={`rounded-full p-0.5 ${
                  isFirst
                    ? 'bg-gradient-to-tr from-amber-400 to-yellow-200 shadow-lg shadow-amber-400/40'
                    : 'bg-white/30'
                }`}
              >
                <UserAvatar nickname={bid.nickname} avatar={bid.avatar} size={isFirst ? 'md' : 'sm'} />
              </div>
              <p className="mt-1.5 max-w-[120px] truncate rounded-lg border border-white/20 bg-[#060914]/92 px-2 py-0.5 text-center text-xs font-black text-white shadow drop-shadow">
                {bid.nickname}
              </p>
              <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 font-mono text-[11px] font-black text-slate-950 shadow">
                <Coins className="h-3 w-3" />
                {bid.totalCoins.toLocaleString('id-ID')}
              </div>
            </div>
          </>
        ) : (
          <div className="mb-2 flex flex-col items-center opacity-45">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-white/30 text-xs font-bold text-slate-400">
              ?
            </div>
          </div>
        )}
        <div
          className={`flex w-full flex-col items-center justify-center rounded-t-xl ${heightCls} ${pillarCls}`}
        >
          <span className="font-display text-2xl font-black leading-none">{rank}</span>
          {isFirst && auction.status === 'ended' && bid && (
            <span className="mt-0.5 rounded bg-slate-950/20 px-1.5 py-0.5 text-[9px] font-black uppercase">
              JUARA
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="relative w-full overflow-hidden rounded-3xl border border-violet-400/45 bg-gradient-to-b from-[#171230]/95 via-[#0e1125]/95 to-[#090c1a]/95 p-4 shadow-[0_0_40px_rgba(139,92,246,0.3)] backdrop-blur-xl">
      <AuctionCardWallpaper auction={auction} />
      <div className="relative z-10">
      {/* Clean Auction Title */}
      {auction.title && (
        <div className="mb-3 flex items-center justify-center gap-2.5 text-center">
          <Trophy className="h-6 w-6 shrink-0 text-amber-300 drop-shadow" />
          <h3 className="font-display text-xl font-black leading-tight tracking-wide text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] sm:text-2xl">
            {auction.title}
          </h3>
        </div>
      )}

      {/* Compact Timer */}
      <div
        className={`flex items-center justify-between rounded-2xl border-2 px-4 py-2.5 shadow-xl ${
          isUrgent
            ? 'animate-pulse border-rose-400 bg-[#2d0712]/95 shadow-[0_0_24px_rgba(244,63,94,0.55)]'
            : inExtraTime
              ? 'border-orange-400 bg-[#261105]/95 shadow-[0_0_24px_rgba(251,146,60,0.45)]'
              : 'border-amber-300/60 bg-[#060914]/95'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold tracking-wide text-slate-200 uppercase">
          <Timer
            className={`h-5 w-5 ${
              isUrgent ? 'text-rose-300' : inExtraTime ? 'text-orange-300' : 'text-amber-300'
            }`}
          />
          <span>
            {inDrawTime ? 'DRAW TIME' : inExtraTime ? 'EXTRA TIME' : 'Sisa Waktu'}
          </span>
          {inDrawTime && (
            <span
              className={`${drawFlash ? 'animate-alert-pop' : ''} rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-slate-950 shadow`}
            >
              ⚔️ DRAW TIME
            </span>
          )}
          {!inDrawTime && inExtraTime && (
            <span
              className={`${extraTimeFlash ? 'animate-alert-pop' : ''} inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-400 to-amber-300 px-2.5 py-0.5 text-[10px] font-black text-slate-950 shadow`}
            >
              <Zap className="h-3 w-3" /> EXTRA TIME
            </span>
          )}
          {!inDrawTime && isTied && auction.status === 'running' && (
            <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-amber-200 ring-1 ring-amber-400/50">
              TOP 1 & 2 SERI
            </span>
          )}
        </div>

        <span
          className={`font-mono font-black leading-none tracking-wider tabular-nums drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] ${
            auction.status === 'ended'
              ? 'text-2xl text-amber-300 uppercase'
              : isUrgent
                ? 'text-3xl text-rose-200'
                : 'text-3xl text-white'
          }`}
        >
          {auction.status === 'ended' ? 'FINISHED' : formatCountdown(displaySeconds)}
        </span>
      </div>

      {/* 3-Column Podium Stage */}
      <div className="mt-3 flex items-end gap-2 rounded-2xl border border-white/10 bg-black/30 px-3 pt-4 pb-0">
        {renderSlot(second, 2)}
        {renderSlot(first, 1)}
        {renderSlot(third, 3)}
      </div>

      {/* Challengers (#4+) */}
      {others.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {others.map((b, i) => (
            <div
              key={b.uniqueId}
              className="flex items-center justify-between rounded-xl border border-white/20 bg-[#070b18]/92 px-3 py-2 text-xs shadow"
            >
              <div className="flex min-w-0 items-center gap-2">
                <RankNumberBadge rank={i + 4} size="sm" />
                <UserAvatar nickname={b.nickname} avatar={b.avatar} size="xs" />
                <span className="truncate text-sm font-black text-white">{b.nickname}</span>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-400/20 px-2 py-0.5 font-mono text-xs font-black text-amber-300 ring-1 ring-amber-400/40">
                <Coins className="h-3 w-3" /> {b.totalCoins.toLocaleString('id-ID')}
              </span>
            </div>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}

/* =========================================================
 * LAYOUT B: HORIZONTAL BROADCAST 16:8 (2:1 WIDESCREEN SCOREBOARD)
 * ========================================================= */
function BroadcastTickerView({
  auction,
  displaySeconds,
  drawFlash,
  extraTimeFlash,
  inExtraTime,
  inDrawTime,
  isUrgent,
  isTied
}: {
  auction: AuctionState;
  displaySeconds: number;
  drawFlash: boolean;
  extraTimeFlash: boolean;
  inExtraTime: boolean;
  inDrawTime: boolean;
  isUrgent: boolean;
  isTied: boolean;
}) {
  const bids = auction.bids || [];
  const leader = bids[0];
  const runners = bids.slice(1, 4);
  const topCoins = leader?.totalCoins || 1;

  // Detect the most recent gift bidder so incoming gifts flash super clearly
  const latestBidder = bids.reduce<AuctionBid | null>((latest, cur) => {
    if (!cur.lastBidAt) return latest;
    if (!latest || cur.lastBidAt > latest.lastBidAt) return cur;
    return latest;
  }, null);

  const [giftFlashId, setGiftFlashId] = useState<string | null>(null);
  const [giftFlashAt, setGiftFlashAt] = useState<number>(0);

  useEffect(() => {
    if (!latestBidder || !latestBidder.lastBidAt) return;
    if (Date.now() - latestBidder.lastBidAt > 6000) return;
    setGiftFlashId(latestBidder.uniqueId);
    setGiftFlashAt(latestBidder.lastBidAt);
    const t = window.setTimeout(() => setGiftFlashId(null), 4500);
    return () => window.clearTimeout(t);
  }, [latestBidder?.uniqueId, latestBidder?.lastBidAt, latestBidder?.totalCoins]);

  const showGiftBanner = Boolean(giftFlashId && latestBidder);

  return (
    <div className="relative flex w-full flex-col justify-between overflow-hidden rounded-[26px] border-2 border-cyan-400/70 bg-[#080d1e]/95 bg-gradient-to-br from-[#0e1733]/95 via-[#090e20]/95 to-[#170e2b]/95 shadow-[0_22px_65px_rgba(6,182,212,0.38)] backdrop-blur-xl md:aspect-[16/8]">
      <AuctionCardWallpaper auction={auction} />
      {/* Top gradient accent bar */}
      <div className="relative z-10 h-2 w-full shrink-0 bg-gradient-to-r from-cyan-400 via-violet-500 to-fuchsia-500" />

      {/* Ambient corner glow */}
      <div className="pointer-events-none absolute -top-24 -right-20 h-64 w-64 rounded-full bg-fuchsia-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl" />

      <div className="relative z-10 flex flex-1 flex-col justify-between gap-3 p-4 sm:p-6">
        {/* Top Row: Gavel + Title + Giant Countdown */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 text-slate-950 shadow-xl shadow-cyan-500/30 sm:h-15 sm:w-15">
              <Gavel className="h-5 w-5 sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              {auction.title && (
                <h3 className="truncate font-display text-2xl font-black leading-tight tracking-wide text-white drop-shadow-[0_3px_12px_rgba(0,0,0,0.95)] sm:text-4xl md:text-5xl">
                  {auction.title}
                </h3>
              )}
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                {inDrawTime && auction.status === 'running' && (
                  <span
                    className={`${drawFlash ? 'animate-alert-pop' : ''} inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-0.5 text-xs font-black tracking-wider text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.7)]`}
                  >
                    <Zap className="h-3.5 w-3.5" />
                    DRAW TIME! (TOP 1 & 2 SERI)
                  </span>
                )}
                {!inDrawTime && inExtraTime && auction.status === 'running' && (
                  <span
                    className={`${extraTimeFlash ? 'animate-alert-pop' : ''} inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-300 px-3 py-0.5 text-xs font-black tracking-wider text-slate-950 shadow-[0_0_18px_rgba(251,146,60,0.65)]`}
                  >
                    <Zap className="h-3.5 w-3.5" /> EXTRA TIME
                  </span>
                )}
                {!inDrawTime && isTied && auction.status === 'running' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-black text-amber-200 ring-1 ring-amber-400/60">
                    TOP 1 & 2 SERI
                  </span>
                )}
              </div>
            </div>
          </div>

          <div
            className={`shrink-0 rounded-2xl border-2 px-4 py-2 font-mono font-black tracking-wider tabular-nums shadow-2xl sm:px-7 sm:py-3 ${
              auction.status === 'ended'
                ? 'border-amber-400 bg-[#231506]/95 text-2xl text-amber-300 uppercase sm:text-4xl md:text-5xl'
                : isUrgent
                  ? 'animate-pulse border-rose-400 bg-[#2d0712]/95 text-3xl text-rose-100 shadow-[0_0_36px_rgba(244,63,94,0.7)] sm:text-5xl md:text-6xl'
                  : inDrawTime || inExtraTime
                    ? 'border-orange-400 bg-[#261105]/95 text-3xl text-amber-200 shadow-[0_0_32px_rgba(251,146,60,0.55)] sm:text-5xl md:text-6xl'
                    : 'border-cyan-300/80 bg-[#050814]/95 text-3xl text-white drop-shadow-[0_2px_10px_rgba(34,211,238,0.45)] sm:text-5xl md:text-6xl'
            }`}
          >
            {auction.status === 'ended' ? 'FINISHED' : formatCountdown(displaySeconds)}
          </div>
        </div>

        {/* Live Incoming Gift Flash Banner (clearly highlights who just gifted!) */}
        {showGiftBanner && latestBidder && (
          <div
            key={`${latestBidder.uniqueId}-${giftFlashAt}`}
            className="animate-alert-pop flex items-center justify-between gap-2.5 rounded-2xl border-2 border-amber-300 bg-[#1a0d2e]/95 bg-gradient-to-r from-fuchsia-600/45 via-amber-500/35 to-cyan-500/35 px-3.5 py-2 shadow-[0_0_35px_rgba(232,121,249,0.55)]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-black tracking-wider text-slate-950 uppercase sm:px-2.5 sm:py-1 sm:text-xs">
                <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> GIFT!
              </span>
              <UserAvatar nickname={latestBidder.nickname} avatar={latestBidder.avatar} size="xs" />
              <div className="min-w-0 truncate text-xs font-black text-white sm:text-base md:text-lg">
                {latestBidder.nickname}{' '}
                <span className="font-bold text-amber-200">
                  ({latestBidder.lastGiftName})
                </span>
              </div>
            </div>
            <div className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-2.5 py-1 font-mono text-xs font-black text-slate-950 shadow sm:px-3 sm:text-base">
              <Coins className="h-3.5 w-3.5 text-amber-600 sm:h-4 sm:w-4" />
              {latestBidder.totalCoins.toLocaleString('id-ID')}
            </div>
          </div>
        )}

        {/* Middle Hero: #1 Leader Spotlight */}
        {leader ? (
          <div
            className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 transition-all sm:px-6 sm:py-4 ${
              giftFlashId === leader.uniqueId
                ? 'border-amber-300 bg-[#241608]/95 bg-gradient-to-r from-amber-500/45 via-fuchsia-500/30 to-amber-500/30 shadow-[0_0_42px_rgba(251,191,36,0.6)] ring-2 ring-amber-300/80'
                : 'border-amber-400/80 bg-[#1a130a]/95 bg-gradient-to-r from-amber-500/30 via-fuchsia-500/15 to-amber-500/15 shadow-[0_0_30px_rgba(245,158,11,0.28)]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <RankNumberBadge rank={1} size="lg" />
              <Crown className="hidden h-7 w-7 shrink-0 text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.85)] sm:block" />
              <UserAvatar nickname={leader.nickname} avatar={leader.avatar} size="md" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-black tracking-[0.16em] text-amber-300 uppercase sm:text-xs">
                    {auction.status === 'ended' ? '🏆 PEMENANG #1' : 'POSISI 1 • MEMIMPIN'}
                  </span>
                  {leader.lastGiftName && (
                    <span className="rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold text-amber-200 ring-1 ring-amber-300/35">
                      🎁 {leader.lastGiftName}
                    </span>
                  )}
                </div>
                <div className="truncate font-display text-lg font-black text-white drop-shadow sm:text-2xl md:text-3xl">
                  {leader.nickname}
                </div>
              </div>
            </div>

            <div className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 px-3 py-2 font-mono text-sm font-black text-slate-950 shadow-xl sm:rounded-2xl sm:px-5 sm:py-3 sm:text-2xl">
              <Coins className="h-4 w-4 sm:h-6 sm:w-6" />
              {leader.totalCoins.toLocaleString('id-ID')}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-amber-400/40 bg-[#141008]/75 px-4 py-3 sm:px-6 sm:py-4">
            <div className="flex items-center gap-3">
              <RankNumberBadge rank={1} size="lg" />
            </div>
            <span className="font-mono text-xs font-bold text-amber-300/70 sm:text-sm">0</span>
          </div>
        )}

        {/* Bottom Row: #2, #3, #4 Challengers (stacks cleanly on narrow 9:16, 3-col on wide!) */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
          {[0, 1, 2].map((slotIdx) => {
            const r = runners[slotIdx];
            const rankNum = slotIdx + 2;
            if (!r) {
              return (
                <div
                  key={`empty-${rankNum}`}
                  className={`${rankNum <= 3 ? 'flex' : 'hidden sm:flex'} items-center justify-between gap-2 rounded-2xl border border-dashed border-white/20 bg-[#070b18]/70 px-3 py-2.5 text-slate-400 sm:px-4 sm:py-3`}
                >
                  <div className="flex items-center gap-2.5">
                    <RankNumberBadge rank={rankNum} size="md" />
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-500">0</span>
                </div>
              );
            }
            const pct = Math.max(10, Math.round((r.totalCoins / topCoins) * 100));
            const isFlashing = giftFlashId === r.uniqueId;
            return (
              <div
                key={r.uniqueId}
                className={`relative overflow-hidden rounded-xl border-2 px-3 py-2.5 shadow-lg transition-all sm:rounded-2xl sm:px-4 sm:py-3 ${
                  isFlashing
                    ? 'border-fuchsia-300 bg-[#230e34]/95 shadow-[0_0_28px_rgba(232,121,249,0.6)] ring-2 ring-fuchsia-300/80'
                    : 'border-cyan-400/35 bg-[#070b18]/95'
                }`}
              >
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 bg-cyan-400/20 transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <RankNumberBadge rank={rankNum} size="md" />
                    <UserAvatar nickname={r.nickname} avatar={r.avatar} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-black text-white drop-shadow sm:text-lg">
                        {r.nickname}
                      </div>
                      {r.lastGiftName && (
                        <div className="truncate text-[11px] font-bold text-cyan-200">
                          🎁 {r.lastGiftName}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-cyan-400/20 px-2.5 py-1.5 font-mono text-sm font-black text-white ring-1 ring-cyan-300/60 sm:text-base">
                    <Coins className="h-4 w-4 text-cyan-300" />
                    {r.totalCoins.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
 * LAYOUT C: 4 VERTICAL STYLED CARDS
 * (royal-gold, cyber-esports, arcade-fire, kawaii-pastel)
 * ========================================================= */
function VerticalAuctionView({
  auction,
  theme,
  displaySeconds,
  drawFlash,
  extraTimeFlash,
  inExtraTime,
  inDrawTime,
  isUrgent,
  isTied
}: {
  auction: AuctionState;
  theme: 'royal-gold' | 'cyber-esports' | 'arcade-fire' | 'kawaii-pastel';
  displaySeconds: number;
  drawFlash: boolean;
  extraTimeFlash: boolean;
  inExtraTime: boolean;
  inDrawTime: boolean;
  isUrgent: boolean;
  isTied: boolean;
}) {
  const items = (auction.bids || []).slice(0, Math.max(1, auction.maxDisplayedBids || 5));
  const topCoins = items[0]?.totalCoins || 1;

  const isCyber = theme === 'cyber-esports';
  const isFire = theme === 'arcade-fire';
  const isKawaii = theme === 'kawaii-pastel';

  const shellClass = isCyber
    ? 'hud-clip scanline-overlay border-2 border-cyan-400/60 bg-[#080e22]/95 shadow-[0_0_38px_rgba(6,182,212,0.3)]'
    : isFire
      ? 'rounded-2xl border-2 border-orange-500/65 bg-gradient-to-b from-[#2a0c12]/95 via-[#180c1c]/95 to-[#0c0a16]/95 shadow-[0_0_38px_rgba(249,115,22,0.32)]'
      : isKawaii
        ? 'rounded-[28px] border-2 border-pink-400/65 bg-gradient-to-b from-[#231233]/95 via-[#19112c]/95 to-[#121226]/95 shadow-[0_0_38px_rgba(244,114,182,0.3)]'
        : 'rounded-2xl border-2 border-amber-400/60 bg-gradient-to-b from-[#211708]/95 via-[#131222]/95 to-[#0b0d1a]/95 shadow-[0_0_40px_rgba(245,158,11,0.28)]';

  const iconBoxClass = isCyber
    ? 'bg-gradient-to-br from-cyan-400 to-fuchsia-500 text-slate-950'
    : isFire
      ? 'bg-gradient-to-br from-amber-400 via-orange-500 to-rose-600 text-white'
      : isKawaii
        ? 'bg-gradient-to-br from-pink-400 via-fuchsia-400 to-sky-400 text-white rounded-2xl'
        : 'bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-600 text-slate-950';

  const leaderRowClass = isCyber
    ? 'border-cyan-400/70 bg-cyan-500/15 shadow-[0_0_16px_rgba(34,211,238,0.2)]'
    : isFire
      ? 'border-orange-400/70 bg-gradient-to-r from-orange-500/25 to-rose-500/15'
      : isKawaii
        ? 'border-pink-400/70 bg-gradient-to-r from-pink-500/25 via-purple-500/20 to-sky-500/15'
        : 'border-amber-400/70 bg-gradient-to-r from-amber-500/25 to-yellow-500/10 shadow-md';

  const coinPillClass = isCyber
    ? 'bg-cyan-400/20 text-cyan-200 ring-cyan-400/45'
    : isFire
      ? 'bg-orange-500/25 text-amber-200 ring-orange-400/50'
      : isKawaii
        ? 'bg-pink-400/25 text-pink-100 ring-pink-300/50 rounded-full'
        : 'bg-amber-400/20 text-amber-300 ring-amber-400/45';

  const barColor = isCyber
    ? '#22d3ee'
    : isFire
      ? '#f97316'
      : isKawaii
        ? '#f472b6'
        : '#f59e0b';

  const HeaderIcon = isFire ? Flame : isKawaii ? Sparkles : isCyber ? Zap : Gavel;

  return (
    <div className={`relative w-full overflow-hidden p-4 backdrop-blur-xl ${shellClass}`}>
      <AuctionCardWallpaper auction={auction} />
      {/* Decorative corner brackets for Royal Gold & Cyber */}
      {theme === 'royal-gold' && (
        <>
          <div className="pointer-events-none absolute top-2 left-2 h-3 w-3 border-t-2 border-l-2 border-amber-300/70" />
          <div className="pointer-events-none absolute top-2 right-2 h-3 w-3 border-t-2 border-r-2 border-amber-300/70" />
          <div className="pointer-events-none absolute bottom-2 left-2 h-3 w-3 border-b-2 border-l-2 border-amber-300/70" />
          <div className="pointer-events-none absolute right-2 bottom-2 h-3 w-3 border-r-2 border-b-2 border-amber-300/70" />
        </>
      )}

      {/* Top glow strip */}
      <div
        className={`pointer-events-none absolute -top-16 left-1/2 h-28 w-56 -translate-x-1/2 rounded-full opacity-25 blur-3xl ${
          isCyber
            ? 'bg-cyan-400'
            : isFire
              ? 'bg-orange-500'
              : isKawaii
                ? 'bg-pink-400'
                : 'bg-amber-400'
        }`}
      />

      {/* Clean Centered Auction Title */}
      {auction.title && (
        <div className="relative z-10 mb-3 flex items-center justify-center gap-2.5 text-center">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shadow-lg ${iconBoxClass}`}
          >
            <HeaderIcon className="h-4 w-4" />
          </div>
          <h3 className="font-display text-xl font-black leading-tight tracking-wide text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] sm:text-2xl">
            {auction.title}
          </h3>
        </div>
      )}

      {/* Countdown Timer */}
      <div
        className={`relative z-10 flex items-center justify-between border-2 px-4 py-3 shadow-xl transition-all ${
          isKawaii ? 'rounded-2xl' : 'rounded-xl'
        } ${
          isUrgent
            ? 'animate-pulse border-rose-400 bg-[#2e0713]/95 shadow-[0_0_28px_rgba(244,63,94,0.6)]'
            : inExtraTime
              ? 'border-orange-400 bg-[#261105]/95 shadow-[0_0_24px_rgba(251,146,60,0.5)]'
              : isCyber
                ? 'border-cyan-300/75 bg-[#050916]/95'
                : isKawaii
                  ? 'border-pink-300/75 bg-[#190a26]/95'
                  : 'border-amber-300/70 bg-[#060914]/95'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold tracking-wide text-slate-100 uppercase">
          <Timer
            className={`h-5 w-5 ${
              isUrgent
                ? 'text-rose-300'
                : inExtraTime
                  ? 'text-orange-300'
                  : isCyber
                    ? 'text-cyan-300'
                    : isKawaii
                      ? 'text-pink-300'
                      : 'text-amber-300'
            }`}
          />
          <span>
            {inDrawTime
              ? 'DRAW TIME'
              : inExtraTime
                ? 'EXTRA TIME'
                : isCyber
                  ? 'TIME LEFT'
                  : 'Sisa Waktu'}
          </span>
          {inDrawTime && (
            <span
              className={`${drawFlash ? 'animate-alert-pop' : ''} inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-slate-950 shadow`}
            >
              <Zap className="h-3 w-3" /> DRAW TIME
            </span>
          )}
          {!inDrawTime && inExtraTime && (
            <span
              className={`${extraTimeFlash ? 'animate-alert-pop' : ''} inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-400 to-amber-300 px-2.5 py-0.5 text-[10px] font-black text-slate-950 shadow`}
            >
              <Zap className="h-3 w-3" /> EXTRA TIME
            </span>
          )}
          {!inDrawTime && isTied && auction.status === 'running' && (
            <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-amber-200 ring-1 ring-amber-400/50">
              TOP 1 & 2 SERI
            </span>
          )}
        </div>

        <div
          className={`font-mono font-black leading-none tracking-wider tabular-nums drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] ${
            auction.status === 'ended'
              ? 'text-2xl text-amber-300 uppercase sm:text-3xl'
              : isUrgent
                ? 'text-3xl text-rose-200 sm:text-4xl'
                : isCyber
                  ? 'text-3xl text-cyan-100 sm:text-4xl'
                  : 'text-3xl text-white sm:text-4xl'
          }`}
        >
          {auction.status === 'ended' ? 'FINISHED' : formatCountdown(displaySeconds)}
        </div>
      </div>

      {/* Winner Banner */}
      {auction.status === 'ended' && auction.winner && (
        <div
          className={`animate-alert-pop relative z-10 mt-3 border p-3 text-center shadow-lg ${
            isKawaii ? 'rounded-2xl' : 'rounded-xl'
          } ${
            isCyber
              ? 'border-cyan-400/70 bg-gradient-to-r from-cyan-500/25 via-fuchsia-500/20 to-cyan-500/25'
              : isKawaii
                ? 'border-pink-400/70 bg-gradient-to-r from-pink-500/25 via-purple-500/25 to-sky-500/25'
                : 'border-amber-400/70 bg-gradient-to-r from-amber-500/25 via-fuchsia-500/20 to-amber-500/25'
          }`}
        >
          <div className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-widest text-amber-300 uppercase">
            <Trophy className="h-3.5 w-3.5" /> Pemenang Lelang
          </div>
          <div className="mt-1 flex items-center justify-center gap-2">
            <UserAvatar nickname={auction.winner.nickname} avatar={auction.winner.avatar} size="sm" />
            <span className="font-display text-lg font-extrabold text-white">
              {auction.winner.nickname}
            </span>
          </div>
          <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-0.5 font-mono text-xs font-black text-slate-950">
            <Coins className="h-3.5 w-3.5" />
            {auction.winner.totalCoins.toLocaleString('id-ID')} KOIN
          </div>
        </div>
      )}

      {/* Bidders List (always shows at least ranked slots 1, 2, 3) */}
      <div className="relative z-10 mt-3 space-y-2">
        {Array.from({
          length: Math.max(Math.min(3, Math.max(1, auction.maxDisplayedBids || 5)), items.length)
        }).map((_, idx) => {
          const bid = items[idx];
          const rankNum = idx + 1;
          const isLeader = idx === 0;

          if (!bid) {
            return (
              <div
                key={`empty-slot-${rankNum}`}
                className={`flex items-center justify-between gap-2.5 border border-dashed border-white/20 bg-[#070b18]/75 px-3 py-2.5 ${
                  isKawaii ? 'rounded-2xl' : 'rounded-xl'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <RankNumberBadge rank={rankNum} size="md" />
                </div>
                <span className="font-mono text-xs font-bold text-slate-500">0</span>
              </div>
            );
          }

          const pct = Math.max(8, Math.round((bid.totalCoins / topCoins) * 100));

          return (
            <div
              key={bid.uniqueId}
              className={`animate-slide-in relative overflow-hidden border-2 px-3 py-2.5 shadow-lg ${
                isKawaii ? 'rounded-2xl' : 'rounded-xl'
              } ${
                isLeader
                  ? `${leaderRowClass} bg-[#181006]/95`
                  : 'border-white/25 bg-[#070b18]/92'
              }`}
            >
              <div
                className="pointer-events-none absolute inset-y-0 left-0 opacity-20 transition-all duration-500"
                style={{ width: `${pct}%`, backgroundColor: barColor }}
              />
              <div className="relative z-10 flex items-center gap-2.5">
                <RankNumberBadge rank={rankNum} size="md" />
                <UserAvatar nickname={bid.nickname} avatar={bid.avatar} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-black text-white drop-shadow sm:text-base">
                      {bid.nickname}
                    </span>
                    {isLeader && (
                      <Crown className="h-4 w-4 shrink-0 text-amber-300" />
                    )}
                  </div>
                  <p className="truncate text-[11px] font-semibold text-slate-200/85">
                    {bid.lastGiftName} ({bid.bidCount}x)
                  </p>
                </div>
                <div
                  className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 font-mono text-sm font-black ring-1 ${coinPillClass}`}
                >
                  <Coins className="h-3.5 w-3.5" />
                  {bid.totalCoins.toLocaleString('id-ID')}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* =========================================================
 * MAIN EXPORT: AUTO-SELECTS TEMPLATE BY THEME
 * ========================================================= */
export function AuctionOverlayRenderer({
  auction,
  themeOverride
}: {
  auction: AuctionState;
  themeOverride?: AuctionTheme | string;
}) {
  const { displaySeconds, drawFlash, extraTimeFlash, inExtraTime, inDrawTime, isUrgent, isTied } =
    useAuctionClock(auction);
  const resolved = normalizeAuctionTheme(themeOverride || auction.theme);

  if (resolved === 'podium-stage') {
    return (
      <PodiumAuctionView
        auction={auction}
        displaySeconds={displaySeconds}
        drawFlash={drawFlash}
        extraTimeFlash={extraTimeFlash}
        inExtraTime={inExtraTime}
        inDrawTime={inDrawTime}
        isUrgent={isUrgent}
        isTied={isTied}
      />
    );
  }

  if (resolved === 'broadcast-ticker') {
    return (
      <BroadcastTickerView
        auction={auction}
        displaySeconds={displaySeconds}
        drawFlash={drawFlash}
        extraTimeFlash={extraTimeFlash}
        inExtraTime={inExtraTime}
        inDrawTime={inDrawTime}
        isUrgent={isUrgent}
        isTied={isTied}
      />
    );
  }

  return (
    <VerticalAuctionView
      auction={auction}
      theme={resolved}
      displaySeconds={displaySeconds}
      drawFlash={drawFlash}
      extraTimeFlash={extraTimeFlash}
      inExtraTime={inExtraTime}
      inDrawTime={inDrawTime}
      isUrgent={isUrgent}
      isTied={isTied}
    />
  );
}
