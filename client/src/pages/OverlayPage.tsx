import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { getSocket } from '../lib/socket';
import { playCountdownBeep, playCountdownFinish } from '../lib/audio';
import { normalizeAuctionTheme } from '../components/AuctionOverlayTemplates';
import { OverlayWallpaperLayer } from '../components/OverlayWallpaper';
import { TikTokStudioStage } from '../components/TikTokStudioStage';
import { NowPlayingWidget, YouTubeMusicPlayer } from '../components/YouTubeMusicPlayer';
import {
  AlertPopupWidget,
  AuctionWidget,
  ChatBoxWidget,
  EliminationWidget,
  GachaWidget,
  GoalTrackerWidget,
  QuizWidget,
  TopGifterWidget
} from '../components/OverlayWidgets';
import { normalizeGachaTheme } from '../components/GachaOverlayTemplates';
import type { LiveEvent, RoomState } from '../types';

export default function OverlayPage() {
  const { roomKey = 'demo', type = 'all' } = useParams();
  const [searchParams] = useSearchParams();
  const styleOverride = searchParams.get('style') || undefined;
  const safeZoneParam = searchParams.get('safezone') === '1';
  const audioParam = searchParams.get('audio') === '1';
  const orientationParam =
    searchParams.get('orientation') === 'portrait' ||
    searchParams.get('orientation') === 'landscape'
      ? (searchParams.get('orientation') as 'portrait' | 'landscape')
      : undefined;
  const [room, setRoom] = useState<RoomState | null>(null);
  const [activeAlert, setActiveAlert] = useState<LiveEvent | null>(null);
  const alertQueueRef = useRef<LiveEvent[]>([]);
  const alertTimerRef = useRef<number | null>(null);
  const roomRef = useRef<RoomState | null>(null);
  const lastBeepSecRef = useRef<number | null>(null);

  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  // 15 -> 1 Countdown Sound Effect for Auction Overlays (no TTS voice)
  useEffect(() => {
    const auction = room?.auction;
    const isAuctionOverlay =
      type === 'auction' || type === 'tiktok-studio' || type === 'all';
    if (!isAuctionOverlay || !auction || auction.status !== 'running' || !auction.endsAt) {
      lastBeepSecRef.current = null;
      return;
    }

    const checkTick = () => {
      const latestRoom = roomRef.current;
      if (latestRoom?.auction?.muted) return;

      const rem = Math.max(0, Math.ceil((auction.endsAt! - Date.now()) / 1000));
      if (rem > 15) {
        lastBeepSecRef.current = null;
        return;
      }
      if (rem >= 1 && rem <= 15 && lastBeepSecRef.current !== rem) {
        lastBeepSecRef.current = rem;
        playCountdownBeep(rem);
      }
    };

    checkTick();
    const id = window.setInterval(checkTick, 150);
    return () => window.clearInterval(id);
  }, [type, room?.auction?.status, room?.auction?.endsAt]);

  useEffect(() => {
    document.body.classList.add('obs-transparent');
    return () => {
      document.body.classList.remove('obs-transparent');
    };
  }, []);

  useEffect(() => {
    const processQueue = () => {
      if (alertTimerRef.current !== null) return;
      const next = alertQueueRef.current.shift();
      if (!next) {
        setActiveAlert(null);
        return;
      }

      const cfg = roomRef.current?.overlays.alert;
      setActiveAlert(next);

      const durationMs = Math.max(2, cfg?.durationSeconds || 5) * 1000;
      alertTimerRef.current = window.setTimeout(() => {
        alertTimerRef.current = null;
        setActiveAlert(null);
        window.setTimeout(processQueue, 250);
      }, durationMs);
    };

    const socket = getSocket();
    const join = () => socket.emit('room:join', roomKey);

    const handleRoomState = (state: RoomState) => {
      setRoom(state);
    };

    const handleLiveEvent = (ev: LiveEvent) => {
      const cfg = roomRef.current?.overlays.alert;
      if (!cfg || !cfg.enabled) return;

      const shouldAlert =
        (ev.type === 'gift' && cfg.showGiftAlerts && (ev.coins || 0) >= (cfg.minCoins || 1)) ||
        (ev.type === 'follow' && cfg.showFollowAlerts) ||
        (ev.type === 'share' && cfg.showShareAlerts);

      if (shouldAlert) {
        alertQueueRef.current.push(ev);
        processQueue();
      }
    };

    const handleAuctionEnded = () => {
      const latestRoom = roomRef.current;
      const isAuctionOverlay =
        type === 'auction' || type === 'tiktok-studio' || type === 'all';
      if (isAuctionOverlay && !latestRoom?.auction?.muted) {
        playCountdownFinish();
      }
    };

    socket.on('connect', join);
    socket.on('room:state', handleRoomState);
    socket.on('live:event', handleLiveEvent);
    socket.on('auction:ended', handleAuctionEnded);

    if (socket.connected) join();

    return () => {
      socket.off('connect', join);
      socket.off('room:state', handleRoomState);
      socket.off('live:event', handleLiveEvent);
      socket.off('auction:ended', handleAuctionEnded);
      if (alertTimerRef.current !== null) {
        window.clearTimeout(alertTimerRef.current);
      }
    };
  }, [roomKey, type]);

  if (!room) {
    return null;
  }

  const tsWallpaperCfg = room.overlays.tiktokStudio;
  const globalWallpaper =
    tsWallpaperCfg?.applyWallpaperToAllOverlays !== false ? (
      <OverlayWallpaperLayer config={tsWallpaperCfg} />
    ) : null;

  if (type === 'chat') {
    return (
      <div className="relative flex min-h-screen w-full items-end p-4">
        {globalWallpaper}
        <div className="relative z-10 w-full max-w-md">
          <ChatBoxWidget events={room.recentEvents} config={room.overlays.chat} />
        </div>
      </div>
    );
  }

  if (type === 'goal') {
    return (
      <div className="relative flex min-h-screen w-full items-start justify-center p-4">
        {globalWallpaper}
        <div className="relative z-10 w-full max-w-lg">
          <GoalTrackerWidget config={room.overlays.goal} />
        </div>
      </div>
    );
  }

  if (type === 'leaderboard') {
    return (
      <div className="relative flex min-h-screen w-full items-start justify-end p-4">
        {globalWallpaper}
        <div className="relative z-10 w-full max-w-sm">
          <TopGifterWidget leaderboard={room.leaderboard} config={room.overlays.leaderboard} />
        </div>
      </div>
    );
  }

  if (type === 'alert') {
    return (
      <div className="relative flex min-h-screen w-full items-center justify-center p-6">
        {globalWallpaper}
        <div className="relative z-10 w-full">
          <AlertPopupWidget event={activeAlert} config={room.overlays.alert} />
        </div>
      </div>
    );
  }

  if (type === 'auction') {
    const resolvedTheme = normalizeAuctionTheme(styleOverride || room.auction.theme);
    const isTicker = resolvedTheme === 'broadcast-ticker';
    const isPodium = resolvedTheme === 'podium-stage';

    return (
      <div
        className={`relative flex min-h-screen w-full p-4 ${
          isTicker ? 'items-center justify-center' : 'items-start justify-end'
        }`}
      >
        {globalWallpaper}
        <div
          className={`relative z-10 w-full ${
            isTicker ? 'max-w-6xl' : isPodium ? 'max-w-md' : 'max-w-sm'
          }`}
        >
          <AuctionWidget auction={room.auction} themeOverride={styleOverride} />
        </div>
      </div>
    );
  }

  if (type === 'elimination' && room.elimination) {
    if (!room.elimination.visible) {
      return null;
    }

    return (
      <div className="relative flex min-h-screen w-full items-center justify-center p-6">
        {globalWallpaper}
        <div className="relative z-10 w-full max-w-3xl">
          <EliminationWidget elimination={room.elimination} themeOverride={styleOverride} />
        </div>
      </div>
    );
  }

  if (type === 'gacha' && room.gacha) {
    if (!room.gacha.visible) {
      return null;
    }
    const resolvedTheme = normalizeGachaTheme(styleOverride || room.gacha.theme);
    const isReel = resolvedTheme === 'slot-reel';

    return (
      <div className="relative flex min-h-screen w-full items-center justify-center p-5">
        {globalWallpaper}
        <div className={`relative z-10 w-full ${isReel ? 'max-w-3xl' : 'max-w-md'}`}>
          <GachaWidget gacha={room.gacha} themeOverride={styleOverride} />
        </div>
      </div>
    );
  }

  if (type === 'quiz' && room.quiz) {
    if (!room.quiz.visible) {
      return null;
    }

    return (
      <div className="relative flex min-h-screen w-full items-center justify-center p-5">
        {globalWallpaper}
        <div className="relative z-10 w-full max-w-xl">
          <QuizWidget quiz={room.quiz} themeOverride={styleOverride} />
        </div>
      </div>
    );
  }

  if (type === 'music' && room.music) {
    return (
      <div className="relative flex min-h-screen w-full items-end justify-start p-5">
        {globalWallpaper}
        <div className="relative z-10 w-full max-w-md">
          <NowPlayingWidget music={room.music} />
        </div>
        {audioParam && (
          <YouTubeMusicPlayer
            track={room.music.currentTrack}
            isPlaying={room.music.isPlaying}
            volume={room.music.volume}
            visible={false}
            onTrackEnded={(trackId) => {
              getSocket().emit('music:track-ended', { roomKey, trackId });
            }}
          />
        )}
      </div>
    );
  }

  if (type === 'tiktok-studio') {
    return (
      <div className="h-screen w-screen overflow-hidden">
        <TikTokStudioStage
          room={room}
          activeAlert={activeAlert}
          showSafeZoneGuide={safeZoneParam}
          orientationOverride={orientationParam}
        />
      </div>
    );
  }

  // Combined "all" stage layout for quick single-URL OBS setup
  const showAuctionOnStage = room.auction && room.auction.status !== 'idle';
  const stageAuctionTheme = normalizeAuctionTheme(styleOverride || room.auction?.theme);
  const isStageTicker = stageAuctionTheme === 'broadcast-ticker';

  return (
    <div className="relative h-screen w-screen overflow-hidden p-6">
      {globalWallpaper}
      <div className="absolute top-6 left-6 z-10 w-full max-w-md xl:left-1/2 xl:max-w-lg xl:-translate-x-1/2">
        <GoalTrackerWidget config={room.overlays.goal} />
      </div>

      <div className="absolute top-6 right-6 z-10 w-80">
        <TopGifterWidget leaderboard={room.leaderboard} config={room.overlays.leaderboard} />
      </div>

      {showAuctionOnStage && (
        <div
          className={
            isStageTicker
              ? 'absolute right-6 bottom-6 left-[430px] z-10 max-w-4xl'
              : 'absolute right-6 bottom-6 z-10 w-[380px]'
          }
        >
          <AuctionWidget auction={room.auction} themeOverride={styleOverride} />
        </div>
      )}

      <div className="absolute bottom-6 left-6 z-10 w-96">
        <ChatBoxWidget events={room.recentEvents} config={room.overlays.chat} />
      </div>

      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-6">
        <AlertPopupWidget event={activeAlert} config={room.overlays.alert} />
      </div>
    </div>
  );
}
