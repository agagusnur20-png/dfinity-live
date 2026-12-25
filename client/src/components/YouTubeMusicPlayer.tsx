import { useEffect, useRef } from 'react';
import { Disc3, ListMusic, Music, User } from 'lucide-react';
import type { MusicState, MusicTrack } from '../types';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          height?: string | number;
          width?: string | number;
          videoId?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
            onError?: (e: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  loadVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  setVolume: (vol: number) => void;
  destroy: () => void;
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeAPI(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
  });
  return ytApiPromise;
}

/**
 * Persistent YouTube IFrame Player that auto-advances when a song ends or fails to embed.
 */
export function YouTubeMusicPlayer({
  track,
  isPlaying,
  volume,
  onTrackEnded,
  visible = true
}: {
  track: MusicTrack | null;
  isPlaying: boolean;
  volume: number;
  onTrackEnded: (trackId: string) => void;
  visible?: boolean;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const readyRef = useRef(false);
  const loadedTrackIdRef = useRef<string | null>(null);
  const currentTrackRef = useRef<MusicTrack | null>(track);
  const onEndedRef = useRef(onTrackEnded);
  const isPlayingRef = useRef(isPlaying);
  const volumeRef = useRef(volume);

  currentTrackRef.current = track;
  onEndedRef.current = onTrackEnded;
  isPlayingRef.current = isPlaying;
  volumeRef.current = volume;

  useEffect(() => {
    let destroyed = false;

    loadYouTubeIframeAPI().then(() => {
      if (destroyed || !hostRef.current || !window.YT?.Player) return;

      const inner = document.createElement('div');
      hostRef.current.innerHTML = '';
      hostRef.current.appendChild(inner);

      playerRef.current = new window.YT.Player(inner, {
        width: '100%',
        height: '100%',
        videoId: currentTrackRef.current?.videoId || '',
        playerVars: {
          autoplay: 1,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1
        },
        events: {
          onReady: (e) => {
            readyRef.current = true;
            e.target.setVolume(volumeRef.current);
            if (currentTrackRef.current) {
              loadedTrackIdRef.current = currentTrackRef.current.id;
              if (isPlayingRef.current) {
                e.target.playVideo();
              } else {
                e.target.pauseVideo();
              }
            }
          },
          onStateChange: (e) => {
            // 0 = ENDED
            if (e.data === 0 && currentTrackRef.current) {
              onEndedRef.current(currentTrackRef.current.id);
            }
          },
          onError: () => {
            // Skip unembeddable/blocked videos automatically after 1.5s
            const failedId = currentTrackRef.current?.id;
            if (failedId) {
              window.setTimeout(() => {
                if (currentTrackRef.current?.id === failedId) {
                  onEndedRef.current(failedId);
                }
              }, 1500);
            }
          }
        }
      });
    });

    return () => {
      destroyed = true;
      readyRef.current = false;
      loadedTrackIdRef.current = null;
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, []);

  // Load new track when track.id changes
  useEffect(() => {
    if (!readyRef.current || !playerRef.current) return;
    if (!track) {
      loadedTrackIdRef.current = null;
      try {
        playerRef.current.stopVideo();
      } catch {
        // ignore
      }
      return;
    }
    if (loadedTrackIdRef.current !== track.id) {
      loadedTrackIdRef.current = track.id;
      try {
        playerRef.current.loadVideoById(track.videoId);
        playerRef.current.setVolume(volume);
        if (!isPlaying) {
          window.setTimeout(() => playerRef.current?.pauseVideo(), 300);
        }
      } catch {
        // ignore
      }
    }
  }, [track?.id, track?.videoId]);

  // Sync play/pause
  useEffect(() => {
    if (!readyRef.current || !playerRef.current || !track) return;
    try {
      if (isPlaying) playerRef.current.playVideo();
      else playerRef.current.pauseVideo();
    } catch {
      // ignore
    }
  }, [isPlaying, track?.id]);

  // Sync volume
  useEffect(() => {
    if (!readyRef.current || !playerRef.current) return;
    try {
      playerRef.current.setVolume(volume);
    } catch {
      // ignore
    }
  }, [volume]);

  return (
    <div
      className={
        visible
          ? 'aspect-video w-full overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl'
          : 'pointer-events-none fixed -bottom-96 -left-96 h-48 w-64 opacity-0'
      }
    >
      <div ref={hostRef} className="h-full w-full" />
    </div>
  );
}

/* =========================================================
 * NOW PLAYING OVERLAY WIDGET (3 STYLES: vinyl | glass | compact)
 * ========================================================= */
export function NowPlayingWidget({ music }: { music: MusicState }) {
  const track = music.currentTrack;
  const nextTrack = music.queue?.[0] || null;
  const theme = music.overlayTheme || 'vinyl';

  if (!track) {
    return (
      <div className="flex w-full items-center gap-3 rounded-2xl border border-white/15 bg-[#090d1e]/92 px-4 py-3 shadow-xl backdrop-blur-md">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-fuchsia-600 text-white">
          <Music className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="font-display text-xs font-extrabold text-white sm:text-sm">
            Song Request YouTube Music
          </div>
          <p className="truncate text-[11px] text-slate-300">
            Ketik <span className="font-mono font-bold text-cyan-300">{music.command} judul lagu</span> di
            komentar live!
          </p>
        </div>
      </div>
    );
  }

  if (theme === 'compact') {
    return (
      <div className="animate-slide-in flex w-full items-center gap-3 rounded-full border-2 border-rose-400/55 bg-[#080c1c]/95 py-2 pr-4 pl-2 shadow-[0_10px_35px_rgba(244,63,94,0.3)] backdrop-blur-xl">
        <img
          src={track.thumbnail}
          alt={track.title}
          className={`h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-rose-400 ${
            music.isPlaying ? 'animate-spin' : ''
          }`}
          style={{ animationDuration: '9s' }}
        />
        <div className="min-w-0 flex-1">
          <div className="truncate font-display text-sm font-black text-white">{track.title}</div>
          <div className="flex items-center gap-2 text-[11px] text-slate-300">
            <span className="truncate font-semibold text-rose-300">{track.artist}</span>
            <span className="text-slate-500">•</span>
            <span className="truncate text-cyan-200">Req: {track.requestedBy}</span>
          </div>
        </div>
        {music.showQueueCount && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-mono text-[11px] font-bold text-white">
            <ListMusic className="h-3 w-3 text-rose-300" /> {music.queue.length}
          </span>
        )}
      </div>
    );
  }

  if (theme === 'glass') {
    return (
      <div className="animate-slide-in w-full overflow-hidden rounded-2xl border-2 border-cyan-400/55 bg-[#090e20]/95 p-3.5 shadow-[0_14px_42px_rgba(6,182,212,0.3)] backdrop-blur-xl">
        <div className="flex items-center gap-3.5">
          <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl ring-1 ring-white/20">
            <img
              src={track.thumbnail}
              alt={track.title}
              className="h-full w-full object-cover"
            />
            <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
              {track.durationText}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[9px] font-black tracking-wider text-rose-300 uppercase ring-1 ring-rose-400/40">
              {music.isPlaying ? '▶ NOW PLAYING • YT MUSIC' : '❚❚ PAUSED'}
            </div>
            <h4 className="mt-1 truncate font-display text-sm font-black text-white sm:text-base">
              {track.title}
            </h4>
            <p className="truncate text-xs font-semibold text-slate-300">{track.artist}</p>
            <div className="mt-1 flex items-center gap-2 text-[11px] text-cyan-300">
              <User className="h-3 w-3 shrink-0" />
              <span className="truncate font-bold">Diminta oleh {track.requestedBy}</span>
            </div>
          </div>
        </div>
        {nextTrack && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px]">
            <span className="truncate text-slate-300">
              <strong className="text-amber-300">Next:</strong> {nextTrack.title}
            </span>
            {music.showQueueCount && (
              <span className="shrink-0 font-mono text-[10px] font-bold text-slate-400">
                +{music.queue.length} antrean
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  // Default: Vinyl Neon style
  return (
    <div className="animate-slide-in relative w-full overflow-hidden rounded-3xl border-2 border-fuchsia-500/55 bg-gradient-to-r from-[#160c28]/95 via-[#0d1024]/95 to-[#0a1326]/95 p-4 shadow-[0_16px_48px_rgba(217,70,239,0.32)] backdrop-blur-xl">
      <div className="flex items-center gap-4">
        <div className="relative h-16 w-16 shrink-0">
          <div
            className={`h-16 w-16 overflow-hidden rounded-full border-2 border-fuchsia-400/70 shadow-lg ${
              music.isPlaying ? 'animate-spin' : ''
            }`}
            style={{ animationDuration: '8s' }}
          >
            <img
              src={track.thumbnail}
              alt={track.title}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="absolute inset-0 m-auto flex h-5 w-5 items-center justify-center rounded-full border border-white/30 bg-[#090d1c]">
            <Disc3 className="h-3 w-3 text-fuchsia-300" />
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black tracking-widest text-fuchsia-300 uppercase">
              <span
                className={`h-2 w-2 rounded-full ${
                  music.isPlaying ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              {music.isPlaying ? 'SEDANG DIPUTAR' : 'DIJEDA'}
            </span>
            <span className="font-mono text-[10px] font-bold text-slate-400">
              {track.durationText}
            </span>
          </div>

          <h4 className="mt-0.5 truncate font-display text-base font-black text-white drop-shadow">
            {track.title}
          </h4>
          <p className="truncate text-xs font-semibold text-slate-300">{track.artist}</p>

          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 truncate rounded-full bg-cyan-500/15 px-2.5 py-0.5 font-bold text-cyan-200 ring-1 ring-cyan-400/35">
              <User className="h-3 w-3" /> {track.requestedBy}
            </span>
            {music.showQueueCount && (
              <span className="shrink-0 font-mono text-[10px] font-bold text-fuchsia-200">
                Antrean: {music.queue.length}
              </span>
            )}
          </div>
        </div>
      </div>

      {nextTrack && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 text-[11px] text-slate-300">
          <ListMusic className="h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span className="truncate">
            <strong className="text-amber-300">Berikutnya:</strong> {nextTrack.title} (
            {nextTrack.requestedBy})
          </span>
        </div>
      )}
    </div>
  );
}
