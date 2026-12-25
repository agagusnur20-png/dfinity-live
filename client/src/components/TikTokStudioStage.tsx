import { useEffect, useState } from 'react';
import { Coins, Crown, Sparkles } from 'lucide-react';
import { OverlayWallpaperLayer } from './OverlayWallpaper';
import {
  AlertPopupWidget,
  AuctionWidget,
  ChatBoxWidget,
  EliminationWidget,
  GoalTrackerWidget,
  TopGifterWidget,
  UserAvatar
} from './OverlayWidgets';
import type { LiveEvent, RoomState, TikTokStudioOverlayConfig } from '../types';

export const DEFAULT_TIKTOK_STUDIO_CONFIG: TikTokStudioOverlayConfig = {
  orientation: 'portrait',
  respectSafeZone: true,
  showGoal: true,
  showLeaderboard: true,
  showAuction: true,
  showElimination: true,
  showChat: false,
  showAlert: true,
  compactLeaderboard: true,
  wallpaperPreset: 'transparent',
  wallpaperUrl: '',
  wallpaperOpacity: 90,
  wallpaperBlur: 0,
  applyWallpaperToAllOverlays: true
};

function CompactTopSultanBar({ room }: { room: RoomState }) {
  const top3 = (room.leaderboard || []).slice(0, 3);
  if (top3.length === 0) return null;

  const medals = [
    'from-amber-300 to-amber-500 text-slate-950',
    'from-slate-200 to-slate-400 text-slate-950',
    'from-orange-400 to-amber-700 text-white'
  ];

  return (
    <div className="w-full rounded-2xl border-2 border-amber-400/55 bg-[#090d1e]/95 px-3.5 py-2.5 shadow-[0_10px_30px_rgba(0,0,0,0.65)] backdrop-blur-md">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-black tracking-wider text-amber-300 uppercase">
          <Crown className="h-3.5 w-3.5" /> {room.overlays.leaderboard.title || 'Top Sultan Live'}
        </span>
        <span className="rounded bg-amber-400/15 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-amber-200">
          TOP 3
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {top3.map((entry, idx) => (
          <div
            key={entry.uniqueId}
            className="flex min-w-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.07] px-2 py-1.5"
          >
            <div
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-[10px] font-black shadow ${
                medals[idx] || 'from-slate-600 to-slate-700 text-white'
              }`}
            >
              {idx + 1}
            </div>
            <UserAvatar nickname={entry.nickname} avatar={entry.avatar} size="xs" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[11px] font-extrabold text-white">{entry.nickname}</div>
              <div className="inline-flex items-center gap-0.5 font-mono text-[10px] font-black text-amber-300">
                <Coins className="h-3 w-3" />
                {entry.totalCoins.toLocaleString('id-ID')}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TikTokStudioStage({
  room,
  activeAlert,
  showSafeZoneGuide = false,
  orientationOverride
}: {
  room: RoomState;
  activeAlert: LiveEvent | null;
  showSafeZoneGuide?: boolean;
  orientationOverride?: 'portrait' | 'landscape';
}) {
  const cfg: TikTokStudioOverlayConfig = {
    ...DEFAULT_TIKTOK_STUDIO_CONFIG,
    ...(room.overlays.tiktokStudio || {})
  };

  const orientation = orientationOverride || cfg.orientation || 'portrait';
  const showAuction =
    cfg.showAuction &&
    room.auction &&
    (room.auction.status !== 'idle' || (room.auction.bids?.length || 0) > 0);
  const showElimination =
    cfg.showElimination &&
    room.elimination &&
    room.elimination.visible &&
    (room.elimination.boxes?.length > 0 || room.elimination.status !== 'idle');

  // Track latest incoming gift event so TikTok LIVE Studio always shows a bright clear gift banner!
  const latestGiftEvent = [...(room.recentEvents || [])]
    .reverse()
    .find((e) => e.type === 'gift');
  const [recentGiftBanner, setRecentGiftBanner] = useState<LiveEvent | null>(null);

  useEffect(() => {
    if (!latestGiftEvent) return;
    if (Date.now() - latestGiftEvent.timestamp > 5000) return;
    setRecentGiftBanner(latestGiftEvent);
    const t = window.setTimeout(() => setRecentGiftBanner(null), 4500);
    return () => window.clearTimeout(t);
  }, [latestGiftEvent?.id]);

  const giftToastBanner = recentGiftBanner && !activeAlert && (
    <div
      key={recentGiftBanner.id}
      className="animate-alert-pop flex items-center justify-between gap-2.5 rounded-2xl border-2 border-amber-300 bg-[#180d2c]/95 bg-gradient-to-r from-fuchsia-600/45 via-amber-500/35 to-cyan-500/35 px-3.5 py-2.5 shadow-[0_0_32px_rgba(251,191,36,0.55)]"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-black text-slate-950 uppercase">
          <Sparkles className="h-3 w-3" /> GIFT!
        </span>
        <UserAvatar
          nickname={recentGiftBanner.nickname}
          avatar={recentGiftBanner.avatar}
          size="xs"
        />
        <div className="min-w-0 truncate text-xs font-black text-white">
          {recentGiftBanner.nickname}{' '}
          <span className="text-amber-200">
            {recentGiftBanner.giftIcon || '🎁'} {recentGiftBanner.repeatCount || 1}x{' '}
            {recentGiftBanner.giftName}
          </span>
        </div>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-mono text-xs font-black text-slate-950 shadow">
        <Coins className="h-3.5 w-3.5 text-amber-600" />
        {(recentGiftBanner.coins || 0).toLocaleString('id-ID')}
      </span>
    </div>
  );

  if (orientation === 'landscape') {
    return (
      <div className="relative h-full w-full overflow-hidden p-5">
        <OverlayWallpaperLayer config={cfg} />
        {cfg.showGoal && (
          <div className="absolute top-5 left-1/2 z-10 w-full max-w-lg -translate-x-1/2">
            <GoalTrackerWidget config={room.overlays.goal} />
          </div>
        )}

        {cfg.showLeaderboard && (
          <div className="absolute top-5 right-5 z-10 w-72">
            <TopGifterWidget
              leaderboard={room.leaderboard}
              config={room.overlays.leaderboard}
            />
          </div>
        )}

        {cfg.showChat && (
          <div className="absolute bottom-5 left-5 z-10 w-80">
            <ChatBoxWidget events={room.recentEvents} config={room.overlays.chat} />
          </div>
        )}

        {showAuction && (
          <div className="absolute right-5 bottom-5 z-10 w-80">
            <AuctionWidget auction={room.auction} />
          </div>
        )}

        {showElimination && (
          <div className="absolute top-28 left-5 z-10 w-[420px]">
            <EliminationWidget elimination={room.elimination} />
          </div>
        )}

        {cfg.showAlert && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-6">
            <AlertPopupWidget event={activeAlert} config={room.overlays.alert} />
          </div>
        )}
      </div>
    );
  }

  // PORTRAIT 9:16 TIKTOK LIVE STUDIO STAGE (1080x1920)
  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden px-4 ${
        cfg.respectSafeZone ? 'pt-[11%] pb-[23%]' : 'py-5'
      }`}
    >
      <OverlayWallpaperLayer config={cfg} />
      {/* Optional Visual Safe-Zone Alignment Guide */}
      {showSafeZoneGuide && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex h-[10.5%] items-center justify-center border-b border-dashed border-rose-400/70 bg-rose-500/15 text-center font-mono text-[10px] font-bold text-rose-200">
            SAFE ZONE ATAS — Header Host & Viewers TikTok
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex h-[22%] items-center justify-center border-t border-dashed border-rose-400/70 bg-rose-500/15 text-center font-mono text-[10px] font-bold text-rose-200">
            SAFE ZONE BAWAH — Kolom Komentar & Tombol Gift HP TikTok
          </div>
        </>
      )}

      {/* TOP STACK: Goal Tracker + Top Sultan + Live Gift Flash */}
      <div className="z-10 flex w-full flex-col gap-2.5">
        {cfg.showGoal && <GoalTrackerWidget config={room.overlays.goal} />}

        {cfg.showLeaderboard &&
          (cfg.compactLeaderboard ? (
            <CompactTopSultanBar room={room} />
          ) : (
            <TopGifterWidget
              leaderboard={room.leaderboard}
              config={{ ...room.overlays.leaderboard, maxItems: 3 }}
            />
          ))}

        {giftToastBanner}
      </div>

      {/* CENTER OVERLAY ALERT POPUP */}
      {cfg.showAlert && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-5">
          <AlertPopupWidget event={activeAlert} config={room.overlays.alert} />
        </div>
      )}

      {/* BOTTOM SAFE STACK: Elimination / Auction / Optional Chat */}
      <div className="z-10 flex w-full flex-col gap-2.5">
        {showElimination && <EliminationWidget elimination={room.elimination} />}

        {showAuction && <AuctionWidget auction={room.auction} />}

        {cfg.showChat && (
          <div className="max-w-[88%]">
            <ChatBoxWidget
              events={room.recentEvents}
              config={{ ...room.overlays.chat, maxMessages: Math.min(4, room.overlays.chat.maxMessages) }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
