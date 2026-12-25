import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Coins, Crown, Dices, Gift, Sparkles, Timer, Trophy, Zap } from 'lucide-react';
import { UserAvatar } from './OverlayWidgets';
import type { GachaItem, GachaSpin, GachaState, GachaTheme } from '../types';

export interface GachaThemeOption {
  id: GachaTheme;
  name: string;
  tag: string;
  desc: string;
  swatches: [string, string, string];
}

export const GACHA_THEMES: GachaThemeOption[] = [
  {
    id: 'neon-wheel',
    name: 'Roda Gacha Neon',
    tag: 'Spin Wheel',
    desc: 'Roda putar penuh warna dengan lampu LED neon, jarum penunjuk atas & papan Top 1-2-3.',
    swatches: ['#06b6d4', '#ec4899', '#0b1024']
  },
  {
    id: 'slot-reel',
    name: 'Horizontal Gacha Roller',
    tag: 'Case Opening',
    desc: 'Strip kartu hadiah bergulir horizontal ala lootbox dengan jarum tengah tajam di TikTok Studio.',
    swatches: ['#8b5cf6', '#f59e0b', '#0a0f1f']
  },
  {
    id: 'cyber-capsule',
    name: 'Cyber Esports Wheel',
    tag: 'Gaming HUD',
    desc: 'Roda gacha futuristik dengan bingkai cyber HUD neon cyan & magenta.',
    swatches: ['#22d3ee', '#d946ef', '#060c1d']
  },
  {
    id: 'royal-gold',
    name: 'Sultan Royal Wheel',
    tag: 'Giveaway Mewah',
    desc: 'Roda gacha berbingkai emas kerajaan dengan mahkota sultan di tengah.',
    swatches: ['#fbbf24', '#f59e0b', '#1b1307']
  }
];

export function normalizeGachaTheme(theme?: string): GachaTheme {
  const valid: GachaTheme[] = ['neon-wheel', 'slot-reel', 'cyber-capsule', 'royal-gold'];
  return valid.includes(theme as GachaTheme) ? (theme as GachaTheme) : 'neon-wheel';
}

function hashNumber(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function useGachaRoundClock(gacha: GachaState) {
  const [sec, setSec] = useState<number>(gacha.remainingSeconds ?? gacha.durationSeconds ?? 60);

  useEffect(() => {
    const calc = () => {
      if (gacha.roundStatus === 'running' && gacha.endsAt) {
        return Math.max(0, Math.ceil((gacha.endsAt - Date.now()) / 1000));
      }
      return Math.max(0, Number(gacha.remainingSeconds ?? gacha.durationSeconds ?? 60));
    };
    setSec(calc());
    if (gacha.roundStatus !== 'running') return;
    const id = window.setInterval(() => setSec(calc()), 250);
    return () => window.clearInterval(id);
  }, [gacha.roundStatus, gacha.endsAt, gacha.remainingSeconds, gacha.durationSeconds]);

  return {
    displaySeconds: sec,
    isUrgent: gacha.roundStatus === 'running' && sec > 0 && sec <= 10
  };
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  };
}

function describeSlice(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

function GachaItemMedia({
  imageUrl,
  icon,
  label,
  sizeClass = 'h-12 w-12',
  emojiClass = 'text-3xl'
}: {
  imageUrl?: string;
  icon: string;
  label: string;
  sizeClass?: string;
  emojiClass?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  if (imageUrl && !failed) {
    return (
      <img
        src={imageUrl}
        alt={label}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} shrink-0 rounded-xl object-cover ring-2 ring-white/35 shadow-lg`}
      />
    );
  }
  return <span className={`${emojiClass} leading-none drop-shadow`}>{icon}</span>;
}

/* =========================================================
 * SHARED: AUCTION TOP 1-2-3 LEADERBOARD + TIMER BAR
 * ========================================================= */
function GachaAuctionTopBoard({
  gacha,
  displaySeconds,
  isUrgent,
  compact = false
}: {
  gacha: GachaState;
  displaySeconds: number;
  isUrgent: boolean;
  compact?: boolean;
}) {
  if ((gacha.mode || 'auction') !== 'auction') return null;
  const bids = (gacha.bids || []).slice(0, 3);
  const isSpinning = gacha.status === 'spinning';
  const isResult = gacha.status === 'result';

  return (
    <div className="mt-2.5 space-y-2">
      {/* Auction Timer Strip */}
      <div
        className={`flex items-center justify-between rounded-2xl border-2 px-3.5 py-2 shadow-lg ${
          isSpinning
            ? 'border-fuchsia-400 bg-[#210b30]/95 shadow-[0_0_24px_rgba(217,70,239,0.5)]'
            : isUrgent
              ? 'animate-pulse border-rose-400 bg-[#2d0712]/95 shadow-[0_0_22px_rgba(244,63,94,0.55)]'
              : 'border-amber-300/60 bg-[#060914]/95'
        }`}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-black tracking-wide text-slate-100 uppercase">
          <Timer
            className={`h-4 w-4 ${
              isSpinning ? 'text-fuchsia-300' : isUrgent ? 'text-rose-300' : 'text-amber-300'
            }`}
          />
          <span>
            {isSpinning
              ? 'TOP 1 SEDANG SPIN!'
              : isResult
                ? 'HASIL GACHA TOP 1'
                : 'TOP 1 OTOMATIS SPIN'}
          </span>
        </div>

        <span
          className={`font-mono font-black leading-none tracking-wider tabular-nums ${
            isSpinning
              ? 'text-base text-fuchsia-300 uppercase sm:text-lg'
              : gacha.roundStatus === 'ended'
                ? 'text-base text-amber-300 uppercase sm:text-lg'
                : isUrgent
                  ? 'text-xl text-rose-200 sm:text-2xl'
                  : 'text-xl text-white sm:text-2xl'
          }`}
        >
          {isSpinning
            ? 'SPINNING!'
            : gacha.roundStatus === 'ended'
              ? 'FINISHED'
              : formatClock(displaySeconds)}
        </span>
      </div>

      {/* Top 1, 2, 3 Bidders Row */}
      {!isResult && (
        <div className={`grid gap-1.5 ${compact ? 'grid-cols-3' : 'grid-cols-1 sm:grid-cols-3'}`}>
          {[0, 1, 2].map((idx) => {
            const b = bids[idx];
            const rank = idx + 1;
            const rankCls =
              rank === 1
                ? 'bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-500 text-slate-950'
                : rank === 2
                  ? 'bg-gradient-to-br from-white via-slate-200 to-slate-400 text-slate-950'
                  : 'bg-gradient-to-br from-amber-300 via-orange-400 to-amber-600 text-slate-950';

            if (!b) {
              return (
                <div
                  key={`g-empty-${rank}`}
                  className="flex items-center justify-between gap-1.5 rounded-xl border border-dashed border-white/15 bg-[#070b18]/65 px-2.5 py-1.5"
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-display text-xs font-black ${rankCls}`}
                  >
                    {rank}
                  </span>
                  <span className="font-mono text-[11px] font-bold text-slate-500">0</span>
                </div>
              );
            }

            return (
              <div
                key={b.uniqueId}
                className={`flex items-center justify-between gap-1.5 rounded-xl border-2 px-2 py-1.5 shadow ${
                  rank === 1
                    ? 'border-amber-400/85 bg-[#1f1507]/95 shadow-[0_0_16px_rgba(251,191,36,0.35)]'
                    : 'border-white/20 bg-[#070b18]/92'
                }`}
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-display text-xs font-black ${rankCls}`}
                  >
                    {rank}
                  </span>
                  <UserAvatar nickname={b.nickname} avatar={b.avatar} size="xs" />
                  <span className="truncate text-xs font-black text-white">{b.nickname}</span>
                </div>
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-lg bg-amber-400/20 px-1.5 py-0.5 font-mono text-[11px] font-black text-amber-200">
                  <Coins className="h-3 w-3 text-amber-300" />
                  {b.totalCoins.toLocaleString('id-ID')}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================================================
 * SHARED: PRIZE SHOWCASE (DAFTAR HADIAH YANG BISA DIDAPAT)
 * ========================================================= */
function GachaPrizeShowcase({ gacha }: { gacha: GachaState }) {
  const items = gacha.items || [];
  if (items.length === 0) return null;

  const totalWeight = items.reduce((sum, it) => sum + Math.max(1, Number(it.weight) || 1), 0);
  const prizes = items.filter((it) => !it.isZonk);
  const zonkCount = items.length - prizes.length;
  const listToShow = prizes.length > 0 ? prizes : items;
  const wonId =
    gacha.status === 'result' && gacha.currentSpin && !gacha.currentSpin.resultItem.isZonk
      ? gacha.currentSpin.resultItem.id
      : null;

  return (
    <div className="mt-3 rounded-2xl border border-white/15 bg-[#060916]/90 p-2.5 shadow-inner">
      <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-black tracking-wider text-amber-300 uppercase">
          <Gift className="h-3.5 w-3.5" /> Hadiah Yang Bisa Didapat
        </span>
        {zonkCount > 0 && (
          <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[9px] font-black text-rose-200 ring-1 ring-rose-400/40">
            😭 {zonkCount} Slot Zonk
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {listToShow.map((item) => {
          const pct =
            totalWeight > 0
              ? Math.max(1, Math.round((Math.max(1, Number(item.weight) || 1) / totalWeight) * 100))
              : 0;
          const isWon = wonId === item.id;
          return (
            <div
              key={item.id}
              style={{
                borderColor: isWon ? '#fbbf24' : `${item.color}80`,
                background: isWon
                  ? 'linear-gradient(135deg, rgba(251,191,36,0.35), rgba(15,23,42,0.95))'
                  : `linear-gradient(135deg, ${item.color}28, rgba(9,13,28,0.95))`
              }}
              className={`flex items-center gap-2 rounded-xl border px-2 py-1.5 shadow transition ${
                isWon ? 'ring-2 ring-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.55)]' : ''
              }`}
            >
              <GachaItemMedia
                imageUrl={item.imageUrl}
                icon={item.icon}
                label={item.label}
                sizeClass="h-9 w-9"
                emojiClass="text-2xl"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] font-black leading-tight text-white">
                  {item.label}
                </div>
                <div className="mt-0.5 font-mono text-[9px] font-bold text-amber-200/90">
                  Peluang {pct}%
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
 * SHARED: WINNER PROFILE + RESULT CARD (WITH CRYING EMOJI ON ZONK!)
 * ========================================================= */
function GachaResultCard({ spin }: { spin: GachaSpin }) {
  const isZonk = Boolean(spin.resultItem.isZonk);

  return (
    <div
      className={`animate-alert-pop mt-3 rounded-2xl border-2 p-3.5 shadow-2xl ${
        isZonk
          ? 'border-rose-500/90 bg-gradient-to-br from-[#2a0914]/98 via-[#121629]/98 to-[#240a15]/98 shadow-[0_0_36px_rgba(244,63,94,0.55)]'
          : 'border-amber-300 bg-gradient-to-br from-[#2b1d07]/98 via-[#1b1030]/98 to-[#0b231e]/98 shadow-[0_0_38px_rgba(251,191,36,0.6)]'
      }`}
    >
      {/* Winner Profile + Prize/Zonk Visual Side by Side */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Prominent Winner Profile Picture & Name */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative shrink-0">
            <div
              className={`rounded-full p-1 ${
                isZonk
                  ? 'bg-gradient-to-tr from-rose-500 via-sky-400 to-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.6)]'
                  : 'bg-gradient-to-tr from-yellow-200 via-amber-400 to-fuchsia-400 shadow-[0_0_22px_rgba(251,191,36,0.75)]'
              }`}
            >
              <UserAvatar nickname={spin.nickname} avatar={spin.avatar} size="lg" />
            </div>
            {/* Corner badge: Crying emoji when Zonk, Crown when Prize! */}
            <span
              className={`absolute -right-1 -bottom-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0a0d1a] text-base shadow-lg ${
                isZonk ? 'animate-bounce bg-rose-600' : 'bg-amber-400 text-slate-950'
              }`}
            >
              {isZonk ? '😭' : <Crown className="h-4 w-4" />}
            </span>
          </div>

          <div className="min-w-0">
            <div
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-wider uppercase ${
                isZonk
                  ? 'bg-rose-500/30 text-rose-200 ring-1 ring-rose-400/50'
                  : 'bg-amber-400 text-slate-950'
              }`}
            >
              {isZonk ? '😭 ZONK! SABAR YA... 😢' : '🏆 PEMENANG TOP 1'}
            </div>
            <div className="mt-1 truncate font-display text-lg font-black text-white drop-shadow sm:text-xl">
              {spin.nickname}
            </div>
            <div className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-amber-300">
              <Coins className="h-3 w-3" /> {spin.coins.toLocaleString('id-ID')} koin
            </div>
          </div>
        </div>

        {/* Right: Prize Image/Icon OR Crying Zonk Box */}
        <div
          className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2 ${
            isZonk
              ? 'border-rose-400/50 bg-rose-950/60'
              : 'border-amber-300/60 bg-black/50'
          }`}
        >
          {isZonk && !spin.resultItem.imageUrl ? (
            <div className="flex items-center gap-0.5 text-3xl leading-none">
              <span className="animate-bounce">😭</span>
              <span>😢</span>
            </div>
          ) : (
            <GachaItemMedia
              imageUrl={spin.resultItem.imageUrl}
              icon={spin.resultItem.icon}
              label={spin.resultItem.label}
              sizeClass="h-14 w-14"
              emojiClass="text-3xl"
            />
          )}
          <div className="min-w-0 text-left">
            <div
              className={`flex items-center gap-1 text-[10px] font-black uppercase ${
                isZonk ? 'text-rose-300' : 'text-emerald-300'
              }`}
            >
              {isZonk ? (
                'Kena Zonk 😭'
              ) : (
                <>
                  <Trophy className="h-3 w-3" /> Dapat Hadiah!
                </>
              )}
            </div>
            <div className="max-w-[160px] truncate font-display text-sm font-black text-white sm:text-base">
              {spin.resultItem.label}
            </div>
          </div>
        </div>
      </div>

      {/* Extra expressive crying strip when Zonk */}
      {isZonk && (
        <div className="mt-2.5 flex items-center justify-center gap-2 rounded-xl bg-rose-500/20 py-1.5 text-xs font-black text-rose-100">
          <span className="text-lg">😭</span>
          <span>Yah {spin.nickname} kena ZONK! Coba lagi di ronde berikutnya!</span>
          <span className="text-lg">😢</span>
        </div>
      )}
    </div>
  );
}

/* =========================================================
 * LAYOUT A: HORIZONTAL GACHA ROLLER (CASE OPENING STRIP)
 * ========================================================= */
function SlotReelGachaView({ gacha }: { gacha: GachaState }) {
  const items = gacha.items.length > 0 ? gacha.items : [];
  const spin = gacha.currentSpin;
  const { displaySeconds, isUrgent } = useGachaRoundClock(gacha);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [offsetX, setOffsetX] = useState(0);
  const [animDuration, setAnimDuration] = useState(0);
  const lastSpinIdRef = useRef<string | null>(null);

  const CARD_W = 124;
  const GAP = 8;
  const STEP = CARD_W + GAP;
  const WIN_IDX = 34;
  const TOTAL_CARDS = 44;

  const strip = useMemo<GachaItem[]>(() => {
    if (items.length === 0) return [];
    const seed = hashNumber(spin?.id || 'idle-strip');
    const out: GachaItem[] = [];
    for (let i = 0; i < TOTAL_CARDS; i++) {
      if (spin && i === WIN_IDX) {
        out.push(spin.resultItem);
      } else {
        out.push(items[(seed + i * 7 + (i % 3)) % items.length]);
      }
    }
    return out;
  }, [items, spin?.id, spin?.resultItem]);

  useEffect(() => {
    if (!spin || items.length === 0) {
      lastSpinIdRef.current = null;
      setAnimDuration(0);
      setOffsetX(0);
      return;
    }

    const width = containerRef.current?.clientWidth || 480;
    const jitter = (hashNumber(spin.id) % 40) - 20;
    const targetX = WIN_IDX * STEP + CARD_W / 2 - width / 2 + jitter;

    if (gacha.status === 'spinning' && lastSpinIdRef.current !== spin.id) {
      lastSpinIdRef.current = spin.id;
      const remainingMs = Math.max(800, spin.endsAt - Date.now());
      setAnimDuration(0);
      setOffsetX(0);
      const raf1 = requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setAnimDuration(remainingMs);
          setOffsetX(targetX);
        });
      });
      return () => cancelAnimationFrame(raf1);
    } else if (gacha.status === 'result') {
      setAnimDuration(0);
      setOffsetX(targetX);
    }
  }, [spin?.id, gacha.status, items.length]);

  const isResult = gacha.status === 'result' && spin;
  const isAuctionMode = (gacha.mode || 'auction') === 'auction';

  return (
    <div className="relative w-full overflow-hidden rounded-3xl border-2 border-violet-400/65 bg-gradient-to-br from-[#130f29]/95 via-[#0a0f22]/95 to-[#170c26]/95 p-4 shadow-[0_0_45px_rgba(139,92,246,0.35)] backdrop-blur-xl sm:p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-400 via-fuchsia-500 to-amber-400 text-slate-950 shadow-lg">
            <Dices className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-black tracking-wide text-white uppercase sm:text-xl">
              {gacha.title || 'GACHA LELANG TOP 1'}
            </h3>
            {!isAuctionMode && (
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 font-mono text-amber-200 ring-1 ring-amber-400/40">
                  <Coins className="h-3 w-3" />
                  {gacha.triggerMode === 'exact'
                    ? `Tepat ${gacha.minCoins.toLocaleString('id-ID')} Koin`
                    : gacha.triggerMode === 'multi'
                      ? `Per ${gacha.minCoins.toLocaleString('id-ID')} Koin = 1x Spin`
                      : `Min. ${gacha.minCoins.toLocaleString('id-ID')} Koin`}
                </span>
              </div>
            )}
          </div>
        </div>

        {spin && gacha.status === 'spinning' && (
          <div className="flex items-center gap-2.5 rounded-2xl border-2 border-amber-400/80 bg-[#1f1407]/95 px-3 py-1.5 shadow-lg">
            <UserAvatar nickname={spin.nickname} avatar={spin.avatar} size="sm" />
            <div>
              <div className="text-[9px] font-black tracking-wider text-amber-300 uppercase">
                👑 PEMENANG SPIN
              </div>
              <div className="max-w-[140px] truncate text-xs font-black text-white">
                {spin.nickname}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Auction Timer & Top 1-2-3 Board */}
      <GachaAuctionTopBoard
        gacha={gacha}
        displaySeconds={displaySeconds}
        isUrgent={isUrgent}
        compact
      />

      {/* Scrolling Case-Opening Track */}
      <div
        ref={containerRef}
        className="relative mt-3 overflow-hidden rounded-2xl border-2 border-white/20 bg-[#050814]/95 py-4 shadow-inner"
      >
        {/* Center Pointer Needle */}
        <div className="pointer-events-none absolute inset-y-0 left-1/2 z-20 -translate-x-1/2">
          <div className="mx-auto h-0 w-0 border-x-[10px] border-t-[14px] border-x-transparent border-t-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
          <div className="mx-auto h-[calc(100%-28px)] w-[3px] bg-gradient-to-b from-amber-400 via-yellow-200 to-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.9)]" />
          <div className="mx-auto h-0 w-0 border-x-[10px] border-b-[14px] border-x-transparent border-b-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
        </div>

        {/* Left/Right Fade Vignette */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#050814] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#050814] to-transparent" />

        <div
          className="flex items-center will-change-transform"
          style={{
            gap: `${GAP}px`,
            transform: `translate3d(${-offsetX}px, 0, 0)`,
            transition:
              animDuration > 0
                ? `transform ${animDuration}ms cubic-bezier(0.1, 0.88, 0.14, 1)`
                : 'none'
          }}
        >
          {strip.map((item, idx) => {
            const isWinCard = Boolean(isResult && idx === WIN_IDX);
            return (
              <div
                key={`${item.id}-${idx}`}
                style={{
                  width: `${CARD_W}px`,
                  borderColor: isWinCard ? '#fbbf24' : `${item.color}99`,
                  background: item.isZonk
                    ? 'linear-gradient(180deg, rgba(30,41,59,0.95), rgba(15,23,42,0.98))'
                    : `linear-gradient(180deg, ${item.color}40, rgba(9,13,28,0.96))`
                }}
                className={`flex h-[126px] shrink-0 flex-col items-center justify-center rounded-xl border-2 px-2 text-center shadow-lg transition-transform ${
                  isWinCard ? 'scale-105 shadow-[0_0_28px_rgba(251,191,36,0.75)]' : ''
                }`}
              >
                <GachaItemMedia
                  imageUrl={item.imageUrl}
                  icon={item.isZonk && !item.icon ? '😭' : item.icon}
                  label={item.label}
                  sizeClass="h-14 w-14"
                  emojiClass="text-3xl"
                />
                <span className="mt-1.5 line-clamp-2 text-[11px] font-black leading-tight text-white">
                  {item.label}
                </span>
                <span
                  className={`mt-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${
                    item.isZonk
                      ? 'bg-rose-500/30 text-rose-200'
                      : 'bg-emerald-500/25 text-emerald-200'
                  }`}
                >
                  {item.isZonk ? '😭 ZONK' : 'HADIAH'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Prominent Winner Profile & Result Card */}
      {isResult && spin && <GachaResultCard spin={spin} />}

      {/* Visible Prize Showcase (Hadiah Yang Bisa Didapat) */}
      <GachaPrizeShowcase gacha={gacha} />
    </div>
  );
}

/* =========================================================
 * LAYOUT B: SVG SPIN WHEEL (neon-wheel, cyber-capsule, royal-gold)
 * ========================================================= */
function SpinWheelGachaView({
  gacha,
  theme
}: {
  gacha: GachaState;
  theme: 'neon-wheel' | 'cyber-capsule' | 'royal-gold';
}) {
  const clipPrefix = useId().replace(/:/g, '');
  const items = gacha.items.length > 0 ? gacha.items : [];
  const spin = gacha.currentSpin;
  const { displaySeconds, isUrgent } = useGachaRoundClock(gacha);
  const [rotation, setRotation] = useState(0);
  const [animDuration, setAnimDuration] = useState(0);
  const rotationRef = useRef(0);
  const lastSpinIdRef = useRef<string | null>(null);

  const count = Math.max(1, items.length);
  const sliceDeg = 360 / count;

  useEffect(() => {
    if (!spin || items.length === 0) {
      lastSpinIdRef.current = null;
      return;
    }

    const winIdx = Math.max(0, Math.min(items.length - 1, spin.winnerIndex));
    const sliceCenterFromTop = winIdx * sliceDeg + sliceDeg / 2;
    const targetMod = (360 - (sliceCenterFromTop % 360)) % 360;
    const jitterRatio = ((hashNumber(spin.id) % 100) / 100 - 0.5) * 0.45;
    const jitterDeg = jitterRatio * sliceDeg;

    if (gacha.status === 'spinning' && lastSpinIdRef.current !== spin.id) {
      lastSpinIdRef.current = spin.id;
      const cur = rotationRef.current;
      const fullSpins = 6 * 360;
      let next = Math.floor(cur / 360) * 360 + fullSpins + targetMod + jitterDeg;
      while (next < cur + 4 * 360) next += 360;

      const remainingMs = Math.max(800, spin.endsAt - Date.now());
      rotationRef.current = next;
      setAnimDuration(remainingMs);
      requestAnimationFrame(() => {
        setRotation(next);
      });
    } else if (gacha.status === 'result' && lastSpinIdRef.current !== spin.id) {
      lastSpinIdRef.current = spin.id;
      const landed = targetMod + jitterDeg;
      rotationRef.current = landed;
      setAnimDuration(0);
      setRotation(landed);
    }
  }, [spin?.id, gacha.status, items.length, sliceDeg]);

  const isCyber = theme === 'cyber-capsule';
  const isGold = theme === 'royal-gold';
  const isResult = gacha.status === 'result' && spin;
  const isAuctionMode = (gacha.mode || 'auction') === 'auction';
  const top1Bidder = gacha.bids?.[0];

  const shellCls = isCyber
    ? 'hud-clip scanline-overlay border-2 border-cyan-400/70 bg-[#060c1f]/95 shadow-[0_0_45px_rgba(6,182,212,0.35)]'
    : isGold
      ? 'rounded-3xl border-2 border-amber-400/75 bg-gradient-to-b from-[#231807]/95 via-[#13101d]/95 to-[#0a0b15]/95 shadow-[0_0_45px_rgba(245,158,11,0.35)]'
      : 'rounded-3xl border-2 border-fuchsia-400/60 bg-gradient-to-b from-[#170f2e]/95 via-[#0d1024]/95 to-[#090d1b]/95 shadow-[0_0_45px_rgba(217,70,239,0.3)]';

  const rimColor = isGold ? '#fbbf24' : isCyber ? '#22d3ee' : '#e879f9';

  return (
    <div className={`relative w-full overflow-hidden p-4 backdrop-blur-xl sm:p-5 ${shellCls}`}>
      {/* Header */}
      <div className="flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2">
          {isGold ? (
            <Crown className="h-5 w-5 text-amber-300" />
          ) : isCyber ? (
            <Zap className="h-5 w-5 text-cyan-300" />
          ) : (
            <Sparkles className="h-5 w-5 text-fuchsia-300" />
          )}
          <h3 className="font-display text-lg font-black tracking-wide text-white uppercase sm:text-xl">
            {gacha.title || 'GACHA LELANG TOP 1'}
          </h3>
        </div>

        {!isAuctionMode && (
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 font-mono text-amber-200 ring-1 ring-amber-400/45">
              <Coins className="h-3 w-3" />
              {gacha.triggerMode === 'exact'
                ? `Kirim Tepat ${gacha.minCoins.toLocaleString('id-ID')} Koin`
                : gacha.triggerMode === 'multi'
                  ? `Kelipatan ${gacha.minCoins.toLocaleString('id-ID')} Koin`
                  : `Min. ${gacha.minCoins.toLocaleString('id-ID')} Koin = Spin`}
            </span>
          </div>
        )}
      </div>

      {/* Auction Timer + Top 1-2-3 Leaderboard */}
      <GachaAuctionTopBoard gacha={gacha} displaySeconds={displaySeconds} isUrgent={isUrgent} />

      {/* Active Spinner Winner Spotlight (while spinning) */}
      {spin && gacha.status === 'spinning' && (
        <div className="mt-3 flex items-center justify-center">
          <div className="inline-flex items-center gap-2.5 rounded-2xl border-2 border-amber-400/80 bg-[#1e1407]/95 px-3.5 py-2 shadow-[0_0_24px_rgba(251,191,36,0.4)]">
            <UserAvatar nickname={spin.nickname} avatar={spin.avatar} size="md" />
            <div className="text-left">
              <div className="text-[10px] font-black tracking-wider text-amber-300 uppercase">
                👑 TOP 1 MEMUTAR RODA...
              </div>
              <div className="max-w-[160px] truncate font-display text-sm font-black text-white">
                {spin.nickname}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Wheel Container */}
      <div className="relative mx-auto mt-3 flex aspect-square w-full max-w-[320px] items-center justify-center">
        {/* Top Pointer Triangle */}
        <div className="pointer-events-none absolute -top-2 left-1/2 z-30 -translate-x-1/2">
          <div
            className="h-0 w-0 border-x-[15px] border-t-[26px] border-x-transparent drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]"
            style={{ borderTopColor: '#fbbf24' }}
          />
        </div>

        {/* Outer Glowing Rim */}
        <div
          className="relative h-full w-full rounded-full p-2.5 shadow-2xl"
          style={{
            background: `radial-gradient(circle, rgba(15,23,42,0.95) 60%, ${rimColor}55 100%)`,
            boxShadow: `0 0 36px ${rimColor}55, inset 0 0 18px rgba(0,0,0,0.85)`
          }}
        >
          {/* Rotating SVG Wheel */}
          <div
            className="h-full w-full rounded-full will-change-transform"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition:
                animDuration > 0
                  ? `transform ${animDuration}ms cubic-bezier(0.12, 0.85, 0.15, 1)`
                  : 'none'
            }}
          >
            <svg viewBox="0 0 320 320" className="h-full w-full drop-shadow-2xl">
              <defs>
                {items.map((item, idx) => {
                  if (!item.imageUrl) return null;
                  const midDeg = idx * sliceDeg - 90 + sliceDeg / 2;
                  const iconPos = polarToCartesian(160, 160, 112, midDeg);
                  const imgR = count > 8 ? 15 : 21;
                  return (
                    <clipPath key={`clip-${item.id}-${idx}`} id={`${clipPrefix}-clip-${idx}`}>
                      <circle cx={iconPos.x} cy={iconPos.y} r={imgR} />
                    </clipPath>
                  );
                })}
              </defs>
              <circle cx="160" cy="160" r="156" fill="#090d1b" stroke={rimColor} strokeWidth="5" />
              {items.map((item, idx) => {
                const startDeg = idx * sliceDeg - 90;
                const endDeg = startDeg + sliceDeg;
                const midDeg = startDeg + sliceDeg / 2;
                const iconPos = polarToCartesian(160, 160, 112, midDeg);
                const textPos = polarToCartesian(160, 160, 68, midDeg);
                const imgR = count > 8 ? 15 : 21;
                const shortLabel =
                  item.label.length > 12 ? `${item.label.slice(0, 11)}…` : item.label;

                return (
                  <g key={item.id}>
                    <path
                      d={describeSlice(160, 160, 152, startDeg, endDeg)}
                      fill={item.isZonk ? (idx % 2 === 0 ? '#1e293b' : '#334155') : item.color}
                      stroke="#090d1b"
                      strokeWidth="2.5"
                    />
                    {/* Custom Prize Image or Emoji Icon */}
                    {item.imageUrl ? (
                      <g transform={`rotate(${midDeg + 90}, ${iconPos.x}, ${iconPos.y})`}>
                        <circle
                          cx={iconPos.x}
                          cy={iconPos.y}
                          r={imgR + 2}
                          fill="#090d1b"
                          stroke="#ffffff"
                          strokeWidth="1.8"
                        />
                        <image
                          href={item.imageUrl}
                          x={iconPos.x - imgR}
                          y={iconPos.y - imgR}
                          width={imgR * 2}
                          height={imgR * 2}
                          preserveAspectRatio="xMidYMid slice"
                          clipPath={`url(#${clipPrefix}-clip-${idx})`}
                        />
                      </g>
                    ) : (
                      <text
                        x={iconPos.x}
                        y={iconPos.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={count > 8 ? '17' : '22'}
                        transform={`rotate(${midDeg + 90}, ${iconPos.x}, ${iconPos.y})`}
                      >
                        {item.icon}
                      </text>
                    )}
                    {/* Label */}
                    <text
                      x={textPos.x}
                      y={textPos.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#ffffff"
                      fontSize={count > 8 ? '8.5' : '9.5'}
                      fontWeight="900"
                      style={{ textShadow: '0 1px 4px rgba(0,0,0,0.95)' }}
                      transform={`rotate(${midDeg + 90}, ${textPos.x}, ${textPos.y})`}
                    >
                      {shortLabel}
                    </text>
                  </g>
                );
              })}
              {/* Rim LED dots */}
              {Array.from({ length: 16 }).map((_, i) => {
                const pt = polarToCartesian(160, 160, 155, i * (360 / 16));
                return (
                  <circle
                    key={i}
                    cx={pt.x}
                    cy={pt.y}
                    r="3.2"
                    fill={i % 2 === 0 ? '#fef08a' : rimColor}
                  />
                );
              })}
            </svg>
          </div>

          {/* Center Hub: Always highlights Winner / Top 1 Profile Picture! */}
          <div className="pointer-events-none absolute top-1/2 left-1/2 z-20 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-amber-300 bg-[#070b18] shadow-[0_0_24px_rgba(0,0,0,0.95)]">
            {spin ? (
              <UserAvatar nickname={spin.nickname} avatar={spin.avatar} size="md" />
            ) : top1Bidder ? (
              <UserAvatar nickname={top1Bidder.nickname} avatar={top1Bidder.avatar} size="md" />
            ) : isGold ? (
              <Crown className="h-7 w-7 text-amber-300" />
            ) : (
              <Gift className="h-7 w-7 text-fuchsia-300" />
            )}
          </div>
        </div>
      </div>

      {/* Prominent Winner Profile + Prize/Crying Zonk Result Card */}
      {isResult && spin && <GachaResultCard spin={spin} />}

      {/* Visible Prize Showcase (Hadiah Yang Bisa Didapat) */}
      <GachaPrizeShowcase gacha={gacha} />
    </div>
  );
}

export function GachaOverlayRenderer({
  gacha,
  themeOverride
}: {
  gacha: GachaState;
  themeOverride?: string;
}) {
  const theme = normalizeGachaTheme(themeOverride || gacha.theme);

  if (theme === 'slot-reel') {
    return <SlotReelGachaView gacha={gacha} />;
  }

  return <SpinWheelGachaView gacha={gacha} theme={theme} />;
}
