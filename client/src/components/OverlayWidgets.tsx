import { useEffect, useState } from 'react';
import {
  Crown,
  Flame,
  Heart,
  Sparkles,
  Shield,
  Star,
  Share2,
  UserPlus,
  Coins
} from 'lucide-react';
import { AuctionOverlayRenderer } from './AuctionOverlayTemplates';
import { EliminationOverlayRenderer } from './EliminationOverlayTemplates';
import { GachaOverlayRenderer } from './GachaOverlayTemplates';
import { QuizOverlayRenderer } from './QuizOverlayTemplates';
import type {
  AlertOverlayConfig,
  AuctionState,
  AuctionTheme,
  ChatOverlayConfig,
  EliminationState,
  GachaState,
  GoalOverlayConfig,
  LeaderboardEntry,
  LeaderboardOverlayConfig,
  LiveEvent,
  QuizState
} from '../types';

function hashColor(str: string): string {
  const palette = [
    'from-fuchsia-500 to-purple-600',
    'from-cyan-500 to-blue-600',
    'from-emerald-500 to-teal-600',
    'from-amber-500 to-orange-600',
    'from-rose-500 to-pink-600',
    'from-indigo-500 to-violet-600'
  ];
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
}

export function UserAvatar({
  nickname,
  avatar,
  size = 'sm'
}: {
  nickname: string;
  avatar?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatar]);

  const sizeClass =
    size === 'xs'
      ? 'h-6 w-6 text-[10px]'
      : size === 'sm'
        ? 'h-7 w-7 text-xs'
        : size === 'md'
          ? 'h-9 w-9 text-sm'
          : 'h-14 w-14 text-xl';

  if (avatar && !imgFailed) {
    return (
      <img
        src={avatar}
        alt={nickname}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-2 ring-white/30 shadow`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} shrink-0 rounded-full bg-gradient-to-br ${hashColor(
        nickname
      )} flex items-center justify-center font-bold text-white shadow-inner ring-1 ring-white/25`}
    >
      {(nickname || '?').slice(0, 1).toUpperCase()}
    </div>
  );
}

/* =========================================================
 * 1. CHAT BOX OVERLAY WIDGET
 * ========================================================= */
export function ChatBoxWidget({
  events,
  config
}: {
  events: LiveEvent[];
  config: ChatOverlayConfig;
}) {
  const chatMessages = events
    .filter((e) => e.type === 'chat' || e.type === 'gift' || e.type === 'follow')
    .slice(-Math.max(1, config.maxMessages || 8));

  const containerTheme =
    config.theme === 'neon'
      ? 'bg-slate-950/85 border border-cyan-400/40 shadow-[0_0_24px_rgba(6,182,212,0.22)]'
      : config.theme === 'glass'
        ? 'bg-white/10 backdrop-blur-md border border-white/20 shadow-xl'
        : config.theme === 'minimal'
          ? 'bg-transparent border-none shadow-none'
          : 'bg-[#0b1022]/85 backdrop-blur-md border border-violet-500/30 shadow-[0_10px_30px_rgba(0,0,0,0.5)]';

  return (
    <div className="flex w-full flex-col gap-2">
      {chatMessages.length === 0 ? (
        <div
          className={`${containerTheme} rounded-xl px-4 py-3 text-center text-xs text-slate-400`}
        >
          Menunggu komentar TikTok LIVE...
        </div>
      ) : (
        chatMessages.map((msg) => {
          const isGift = msg.type === 'gift';
          const isFollow = msg.type === 'follow';

          return (
            <div
              key={msg.id}
              className={`animate-slide-in flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 transition-all ${
                isGift
                  ? 'border border-amber-400/60 bg-[#141024]/95 bg-gradient-to-r from-amber-500/25 via-fuchsia-500/15 to-transparent shadow-lg'
                  : isFollow
                    ? 'border border-pink-400/55 bg-[#161024]/95 bg-gradient-to-r from-pink-500/25 to-transparent shadow-lg'
                    : containerTheme
              }`}
              style={{
                borderLeft:
                  !isGift && !isFollow && config.theme !== 'minimal'
                    ? `3px solid ${config.accentColor}`
                    : undefined
              }}
            >
              {config.showAvatar && (
                <UserAvatar nickname={msg.nickname} avatar={msg.avatar} size="sm" />
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="truncate font-bold tracking-tight"
                    style={{
                      fontSize: `${Math.max(12, config.fontSize - 1)}px`,
                      color: isGift ? '#fcd34d' : isFollow ? '#f9a8d4' : config.accentColor
                    }}
                  >
                    {msg.nickname}
                  </span>

                  {config.showBadges && msg.isModerator && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/40">
                      <Shield className="h-2.5 w-2.5" /> MOD
                    </span>
                  )}

                  {config.showBadges && msg.isSubscriber && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-violet-500/25 px-1.5 py-0.5 text-[10px] font-bold text-violet-200 ring-1 ring-violet-400/40">
                      <Star className="h-2.5 w-2.5" /> SUB
                    </span>
                  )}

                  {config.showTimestamp && (
                    <span className="ml-auto font-mono text-[10px] text-slate-400">
                      {new Date(msg.timestamp).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  )}
                </div>

                {isGift ? (
                  <p
                    className="mt-0.5 font-semibold text-amber-100"
                    style={{ fontSize: `${config.fontSize}px` }}
                  >
                    Mengirim {msg.giftIcon || '🎁'} {msg.repeatCount || 1}x{' '}
                    <span className="text-amber-300">{msg.giftName}</span>{' '}
                    <span className="ml-1 inline-flex items-center gap-0.5 rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[11px] font-bold text-amber-300">
                      +{msg.coins?.toLocaleString('id-ID')} koin
                    </span>
                  </p>
                ) : isFollow ? (
                  <p
                    className="mt-0.5 font-medium text-pink-100"
                    style={{ fontSize: `${config.fontSize}px` }}
                  >
                    Mulai mengikuti live ini! 💖
                  </p>
                ) : (
                  <p
                    className="mt-0.5 break-words leading-snug text-slate-100 drop-shadow"
                    style={{ fontSize: `${config.fontSize}px` }}
                  >
                    {msg.comment}
                  </p>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

/* =========================================================
 * 2. GOAL TRACKER OVERLAY WIDGET
 * ========================================================= */
export function GoalTrackerWidget({ config }: { config: GoalOverlayConfig }) {
  const target = Math.max(1, Number(config.target) || 1);
  const current = Math.max(0, Number(config.current) || 0);
  const pct = Math.min(100, Math.round((current / target) * 100));
  const completed = current >= target;

  const metricLabel =
    config.metric === 'followers'
      ? 'Followers'
      : config.metric === 'likes'
        ? 'Likes'
        : 'Koin Gift';

  const MetricIcon =
    config.metric === 'followers' ? UserPlus : config.metric === 'likes' ? Heart : Coins;

  const barBg =
    config.theme === 'solid'
      ? config.accentColor
      : `linear-gradient(90deg, ${config.accentColor}, ${config.secondaryColor})`;

  return (
    <div
      className={`w-full overflow-hidden rounded-2xl border p-4 backdrop-blur-md transition-all ${
        config.theme === 'neon'
          ? 'border-cyan-400/50 bg-slate-950/90 shadow-[0_0_28px_rgba(139,92,246,0.3)]'
          : 'border-white/15 bg-[#0b1022]/90 shadow-2xl'
      }`}
    >
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white shadow-md"
            style={{ background: barBg }}
          >
            <MetricIcon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-display text-sm font-bold text-white sm:text-base">
              {config.title || 'Target Live'}
            </h3>
            <p className="text-[11px] font-medium text-slate-400">
              {completed ? '🎉 Target Tercapai!' : `Target ${metricLabel}`}
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <div className="font-mono text-sm font-bold text-white sm:text-base">
            {current.toLocaleString('id-ID')}{' '}
            <span className="text-slate-400">/ {target.toLocaleString('id-ID')}</span>
          </div>
          {config.showPercentage && (
            <div className="text-[11px] font-bold" style={{ color: config.secondaryColor }}>
              {pct}%
            </div>
          )}
        </div>
      </div>

      <div className="relative h-5 w-full overflow-hidden rounded-full bg-slate-800/90 p-0.5 ring-1 ring-white/10">
        <div
          className="relative h-full overflow-hidden rounded-full transition-all duration-500 ease-out"
          style={{
            width: `${Math.max(pct, current > 0 ? 4 : 0)}%`,
            background: barBg,
            boxShadow: `0 0 18px ${config.accentColor}88`
          }}
        >
          <div className="animate-shimmer absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
        </div>
      </div>
    </div>
  );
}

/* =========================================================
 * 3. TOP GIFTER LEADERBOARD WIDGET
 * ========================================================= */
export function TopGifterWidget({
  leaderboard,
  config
}: {
  leaderboard: LeaderboardEntry[];
  config: LeaderboardOverlayConfig;
}) {
  const items = leaderboard.slice(0, Math.max(1, config.maxItems || 5));

  const rankStyles = [
    {
      badge: 'bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 shadow-amber-500/40',
      row: 'border-amber-400/40 bg-amber-500/10'
    },
    {
      badge: 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-950',
      row: 'border-slate-300/30 bg-slate-400/10'
    },
    {
      badge: 'bg-gradient-to-br from-orange-400 to-amber-700 text-white',
      row: 'border-orange-400/30 bg-orange-500/10'
    }
  ];

  const shellClass =
    config.theme === 'gold'
      ? 'border-amber-400/40 bg-gradient-to-b from-amber-950/75 via-[#0f1325]/92 to-[#0b0e1b]/95 shadow-[0_0_30px_rgba(245,158,11,0.18)]'
      : config.theme === 'minimal'
        ? 'border-white/10 bg-slate-950/60 backdrop-blur-sm'
        : 'border-violet-500/35 bg-[#0b1022]/90 backdrop-blur-md shadow-2xl';

  return (
    <div className={`w-full rounded-2xl border p-4 ${shellClass}`}>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-950 shadow"
            style={{ backgroundColor: config.accentColor }}
          >
            <Crown className="h-4 w-4" />
          </div>
          <h3 className="font-display text-sm font-bold tracking-wide text-white sm:text-base">
            {config.title || 'Top Sultan Live'}
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
          <Flame className="h-3 w-3" /> LIVE
        </span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 py-6 text-center text-xs text-slate-400">
          Belum ada gift masuk. Jadilah Top #1!
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((entry, idx) => {
            const rankStyle = rankStyles[idx] || {
              badge: 'bg-slate-800 text-slate-200 ring-1 ring-white/10',
              row: 'border-white/10 bg-white/[0.03]'
            };

            return (
              <div
                key={entry.uniqueId}
                className={`animate-slide-in flex items-center gap-2 rounded-xl border px-2.5 py-2 ${rankStyle.row}`}
              >
                <div
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold shadow ${rankStyle.badge}`}
                >
                  {idx + 1}
                </div>
                <UserAvatar nickname={entry.nickname} avatar={entry.avatar} size="xs" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-white sm:text-sm">
                    {entry.nickname}
                  </p>
                  <p className="text-[10px] text-slate-400">{entry.giftCount} gift</p>
                </div>
                {config.showCoins && (
                  <div className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-400/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-300 ring-1 ring-amber-400/30">
                    <Coins className="h-3 w-3 text-amber-300" />
                    {entry.totalCoins.toLocaleString('id-ID')}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================================================
 * 4. GIFT & FOLLOW ALERT POPUP WIDGET
 * ========================================================= */
export function formatAlertMessage(event: LiveEvent, config: AlertOverlayConfig): string {
  if (event.type === 'gift') {
    return (config.giftTemplate || '{user} mengirim {count}x {gift} ({coins} koin)!')
      .replace(/\{user\}/g, event.nickname)
      .replace(/\{count\}/g, String(event.repeatCount || 1))
      .replace(/\{gift\}/g, event.giftName || 'Gift')
      .replace(/\{coins\}/g, (event.coins || 0).toLocaleString('id-ID'));
  }
  if (event.type === 'share') {
    return `${event.nickname} membagikan siaran LIVE ini!`;
  }
  return (config.followTemplate || 'Terima kasih {user} sudah follow!').replace(
    /\{user\}/g,
    event.nickname
  );
}

export function AlertPopupWidget({
  event,
  config
}: {
  event: LiveEvent | null;
  config: AlertOverlayConfig;
}) {
  if (!event) return null;

  const isGift = event.type === 'gift';
  const isShare = event.type === 'share';
  const highlight = isGift ? event.giftColor || config.accentColor : config.accentColor;
  const text = formatAlertMessage(event, config);

  return (
    <div
      key={event.id}
      className="animate-alert-pop relative mx-auto w-full max-w-md overflow-hidden rounded-3xl border-2 bg-[#0b1024]/95 p-5 text-center shadow-[0_0_50px_rgba(236,72,153,0.35)] backdrop-blur-xl"
      style={{
        borderColor: highlight,
        boxShadow: `0 0 42px ${highlight}55`
      }}
    >
      {/* Top glow gradient */}
      <div
        className="pointer-events-none absolute -top-20 left-1/2 h-40 w-72 -translate-x-1/2 rounded-full opacity-35 blur-3xl"
        style={{ background: highlight }}
      />

      <div className="relative z-10 flex flex-col items-center">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-extrabold tracking-widest text-white uppercase ring-1 ring-white/20">
          {isGift ? (
            <>
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              {event.giftTier ? `${event.giftTier} gift alert` : 'Gift Alert'}
            </>
          ) : isShare ? (
            <>
              <Share2 className="h-3.5 w-3.5 text-cyan-300" /> Share Alert
            </>
          ) : (
            <>
              <UserPlus className="h-3.5 w-3.5 text-pink-300" /> New Follower
            </>
          )}
        </div>

        <div className="my-2 flex items-center justify-center gap-3">
          <UserAvatar nickname={event.nickname} avatar={event.avatar} size="lg" />
          {isGift && (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-4xl shadow-inner ring-1 ring-white/20">
              {event.giftImage ? (
                <img
                  src={event.giftImage}
                  alt={event.giftName}
                  className="h-12 w-12 object-contain"
                />
              ) : (
                event.giftIcon || '🎁'
              )}
            </div>
          )}
        </div>

        <h4 className="font-display text-2xl font-extrabold tracking-tight text-white drop-shadow">
          {event.nickname}
        </h4>

        <p className="mt-1.5 text-sm font-semibold text-slate-200">{text}</p>

        {isGift && (
          <div
            className="mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-1 font-mono text-sm font-extrabold text-slate-950 shadow-lg"
            style={{ backgroundColor: highlight }}
          >
            <Coins className="h-4 w-4" /> {(event.coins || 0).toLocaleString('id-ID')} KOIN
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
 * 5. TIKTOK COIN AUCTION (LELANG KOIN) WIDGET (6 TEMPLATES)
 * ========================================================= */
export function AuctionWidget({
  auction,
  themeOverride
}: {
  auction: AuctionState;
  themeOverride?: AuctionTheme | string;
}) {
  return <AuctionOverlayRenderer auction={auction} themeOverride={themeOverride} />;
}

/* =========================================================
 * 6. ELIMINATION MODE WIDGET (6 TEMPLATES)
 * ========================================================= */
export function EliminationWidget({
  elimination,
  themeOverride
}: {
  elimination: EliminationState;
  themeOverride?: string;
}) {
  return <EliminationOverlayRenderer elimination={elimination} themeOverride={themeOverride} />;
}

/* =========================================================
 * 7. MODE GACHA WIDGET (4 TEMPLATES)
 * ========================================================= */
export function GachaWidget({
  gacha,
  themeOverride
}: {
  gacha: GachaState;
  themeOverride?: string;
}) {
  return <GachaOverlayRenderer gacha={gacha} themeOverride={themeOverride} />;
}

/* =========================================================
 * 8. TEBAK-TEBAKAN LIVE (QUIZ) WIDGET (4 TEMPLATES)
 * ========================================================= */
export function QuizWidget({
  quiz,
  themeOverride
}: {
  quiz: QuizState;
  themeOverride?: string;
}) {
  return <QuizOverlayRenderer quiz={quiz} themeOverride={themeOverride} />;
}
