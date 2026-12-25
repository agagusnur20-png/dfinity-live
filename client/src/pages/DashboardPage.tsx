import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  ArrowUp,
  Bell,
  Check,
  Coins,
  Copy,
  Crown,
  Dices,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Gavel,
  Gift,
  Globe,
  Heart,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  ListMusic,
  MessageSquare,
  Music,
  Pause,
  Play,
  Plug,
  Plus,
  Radio,
  RotateCcw,
  Send,
  Share2,
  Shuffle,
  SkipForward,
  Skull,
  Smartphone,
  Sparkles,
  Square,
  Swords,
  Target,
  Trash2,
  Trophy,
  Unplug,
  Upload,
  UserPlus,
  Volume2,
  VolumeX,
  Zap
} from 'lucide-react';
import { getSocket } from '../lib/socket';
import { playCountdownBeep, playCountdownFinish } from '../lib/audio';
import {
  AUCTION_THEMES,
  normalizeAuctionTheme
} from '../components/AuctionOverlayTemplates';
import {
  ELIMINATION_THEMES,
  normalizeEliminationTheme
} from '../components/EliminationOverlayTemplates';
import {
  GACHA_THEMES,
  normalizeGachaTheme
} from '../components/GachaOverlayTemplates';
import {
  QUIZ_THEMES,
  normalizeQuizTheme
} from '../components/QuizOverlayTemplates';
import {
  DEFAULT_TIKTOK_STUDIO_CONFIG,
  TikTokStudioStage
} from '../components/TikTokStudioStage';
import { WALLPAPER_PRESETS } from '../components/OverlayWallpaper';
import { NowPlayingWidget, YouTubeMusicPlayer } from '../components/YouTubeMusicPlayer';
import {
  AlertPopupWidget,
  AuctionWidget,
  ChatBoxWidget,
  EliminationWidget,
  GachaWidget,
  GoalTrackerWidget,
  QuizWidget,
  TopGifterWidget,
  UserAvatar,
  formatAlertMessage
} from '../components/OverlayWidgets';
import type {
  AuctionState,
  EliminationState,
  GachaItem,
  GachaState,
  GiftMeta,
  LiveEvent,
  MusicState,
  QuizState,
  RoomState,
  TikTokStudioOverlayConfig
} from '../types';

type TabKey =
  | 'overview'
  | 'tiktok-studio'
  | 'auction'
  | 'elimination'
  | 'gacha'
  | 'quiz'
  | 'music'
  | 'chat'
  | 'goal'
  | 'leaderboard'
  | 'alert'
  | 'obs';

const SAMPLE_USERS = [
  'Sultan_Rizky',
  'NadiaGaming',
  'BangDimas99',
  'PutriChan',
  'FajarID',
  'RafiLive',
  'AlyaStream',
  'KokoBudi'
];

const SAMPLE_COMMENTS = [
  'Halo bang, semangat live-nya! 🔥',
  'Overlay-nya keren banget asli!',
  'Gas mabar bang, aku udah follow nih!',
  'Keren suara TTS-nya jelas banget 😂',
  'Ayo tembusin target goal hari ini guys!',
  'Wih mantap sultan turun gunung 👑',
  'Salam dari Bandung bang!'
];

export default function DashboardPage() {
  const { roomKey = 'demo' } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [room, setRoom] = useState<RoomState | null>(null);
  const [gifts, setGifts] = useState<GiftMeta[]>([]);
  const [socketConnected, setSocketConnected] = useState(false);

  // TikTok Live connection input
  const [tiktokInput, setTiktokInput] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [connectMessage, setConnectMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Room switcher
  const [roomDraft, setRoomDraft] = useState(roomKey);

  // Simulator controls
  const [simName, setSimName] = useState('Sultan_Rizky');
  const [simComment, setSimComment] = useState('Semangat live-nya bang! 🔥');
  const [simGiftName, setSimGiftName] = useState('Galaxy');
  const [simRepeat, setSimRepeat] = useState(1);
  const [simMod, setSimMod] = useState(false);
  const [simSub, setSimSub] = useState(true);
  const [autoCrowd, setAutoCrowd] = useState(false);
  const [previewAudio, setPreviewAudio] = useState(false);

  // Alert preview state inside dashboard
  const [previewAlert, setPreviewAlert] = useState<LiveEvent | null>(null);
  const alertTimeoutRef = useRef<number | null>(null);

  // Copy feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [customExtraSec, setCustomExtraSec] = useState(20);

  // Elimination feedback message
  const [elimMessage, setElimMessage] = useState<string | null>(null);

  // YouTube Music (!play) state
  const [musicQuery, setMusicQuery] = useState('');
  const [musicSearching, setMusicSearching] = useState(false);
  const [musicMessage, setMusicMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // TikTok Studio Safe Zone preview guide toggle
  const [showSafeZonePreview, setShowSafeZonePreview] = useState(true);
  const [wallpaperUploading, setWallpaperUploading] = useState(false);
  const [gachaUploadingId, setGachaUploadingId] = useState<string | null>(null);
  const [gachaUploadError, setGachaUploadError] = useState<string | null>(null);
  const [quizImageUploading, setQuizImageUploading] = useState(false);
  const [quizMessage, setQuizMessage] = useState<string | null>(null);
  const [quizAnswersInput, setQuizAnswersInput] = useState('');
  const [wallpaperError, setWallpaperError] = useState<string | null>(null);
  const [auctionWpUploading, setAuctionWpUploading] = useState(false);
  const [auctionWpError, setAuctionWpError] = useState<string | null>(null);

  // Public HTTPS Tunnel state (required by TikTok LIVE Studio Link Source)
  const [tunnel, setTunnel] = useState<{
    status: 'stopped' | 'starting' | 'running' | 'error';
    publicUrl: string | null;
    error: string | null;
  }>({ status: 'stopped', publicUrl: null, error: null });
  const [usePublicLink, setUsePublicLink] = useState(true);

  const roomRef = useRef<RoomState | null>(null);
  const previewAudioRef = useRef(previewAudio);
  const dashBeepSecRef = useRef<number | null>(null);

  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  useEffect(() => {
    previewAudioRef.current = previewAudio;
  }, [previewAudio]);

  useEffect(() => {
    setRoomDraft(roomKey);
    setTiktokInput('');
    setConnectMessage(null);
    setElimMessage(null);
    setMusicMessage(null);
    setPreviewAlert(null);
  }, [roomKey]);

  // Fetch gift catalog
  useEffect(() => {
    fetch('/api/gifts')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.gifts)) setGifts(data.gifts);
      })
      .catch(() => {});
  }, []);

  // Connect Socket.IO to room
  useEffect(() => {
    const socket = getSocket();

    const handleConnect = () => {
      setSocketConnected(true);
      socket.emit('room:join', roomKey);
    };

    const handleDisconnect = () => setSocketConnected(false);

    const handleRoomState = (state: RoomState) => {
      setRoom(state);
      setTiktokInput((prev) => (prev ? prev : state.tiktokUsername || ''));
    };

    const handleStats = (stats: RoomState['stats']) => {
      setRoom((prev) => (prev ? { ...prev, stats } : prev));
    };

    const handleConnectionStatus = (connection: RoomState['connection']) => {
      setRoom((prev) => (prev ? { ...prev, connection } : prev));
    };

    const handleTunnelStatus = (t: {
      status: 'stopped' | 'starting' | 'running' | 'error';
      publicUrl: string | null;
      error: string | null;
    }) => {
      setTunnel(t);
    };

    const handleLiveEvent = (ev: LiveEvent) => {
      const cfg = roomRef.current?.overlays.alert;
      if (!cfg || !cfg.enabled) return;

      const shouldAlert =
        (ev.type === 'gift' && cfg.showGiftAlerts && (ev.coins || 0) >= (cfg.minCoins || 1)) ||
        (ev.type === 'follow' && cfg.showFollowAlerts) ||
        (ev.type === 'share' && cfg.showShareAlerts);

      if (shouldAlert) {
        setPreviewAlert(ev);
        if (alertTimeoutRef.current) window.clearTimeout(alertTimeoutRef.current);
        alertTimeoutRef.current = window.setTimeout(() => {
          setPreviewAlert(null);
        }, Math.max(2, cfg.durationSeconds || 5) * 1000);
      }
    };

    const handleAuctionEnded = () => {
      const latestRoom = roomRef.current;
      if (previewAudioRef.current && !latestRoom?.auction?.muted) {
        playCountdownFinish();
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('room:state', handleRoomState);
    socket.on('room:stats', handleStats);
    socket.on('connection:status', handleConnectionStatus);
    socket.on('tunnel:status', handleTunnelStatus);
    socket.on('live:event', handleLiveEvent);
    socket.on('auction:ended', handleAuctionEnded);

    fetch('/api/tunnel')
      .then((r) => r.json())
      .then(handleTunnelStatus)
      .catch(() => {});

    if (socket.connected) {
      handleConnect();
    } else {
      fetch(`/api/rooms/${encodeURIComponent(roomKey)}`)
        .then((r) => r.json())
        .then(handleRoomState)
        .catch(() => {});
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('room:state', handleRoomState);
      socket.off('room:stats', handleStats);
      socket.off('connection:status', handleConnectionStatus);
      socket.off('tunnel:status', handleTunnelStatus);
      socket.off('live:event', handleLiveEvent);
      socket.off('auction:ended', handleAuctionEnded);
      if (alertTimeoutRef.current) window.clearTimeout(alertTimeoutRef.current);
    };
  }, [roomKey]);

  // Dashboard 15 -> 1 countdown beep (only when Audio Dashboard: ON)
  useEffect(() => {
    const auction = room?.auction;
    if (!previewAudio || !auction || auction.status !== 'running' || !auction.endsAt) {
      dashBeepSecRef.current = null;
      return;
    }

    const checkTick = () => {
      const latestRoom = roomRef.current;
      if (latestRoom?.auction?.muted) return;

      const rem = Math.max(0, Math.ceil((auction.endsAt! - Date.now()) / 1000));
      if (rem > 15) {
        dashBeepSecRef.current = null;
        return;
      }
      if (rem >= 1 && rem <= 15 && dashBeepSecRef.current !== rem) {
        dashBeepSecRef.current = rem;
        playCountdownBeep(rem);
      }
    };

    checkTick();
    const id = window.setInterval(checkTick, 150);
    return () => window.clearInterval(id);
  }, [previewAudio, room?.auction?.status, room?.auction?.endsAt]);

  // Auto-Crowd Simulator interval
  useEffect(() => {
    if (!autoCrowd) return;

    const timer = window.setInterval(() => {
      const user = SAMPLE_USERS[Math.floor(Math.random() * SAMPLE_USERS.length)];
      const roll = Math.random();

      if (roll < 0.55) {
        const comment = SAMPLE_COMMENTS[Math.floor(Math.random() * SAMPLE_COMMENTS.length)];
        triggerSimulate({
          type: 'chat',
          nickname: user,
          comment,
          isSubscriber: Math.random() > 0.65,
          isModerator: Math.random() > 0.88
        });
      } else if (roll < 0.8) {
        const pool = gifts.length > 0 ? gifts.slice(0, 10) : [{ name: 'Rose', coins: 1 }];
        const pick = pool[Math.floor(Math.random() * pool.length)];
        triggerSimulate({
          type: 'gift',
          nickname: user,
          giftName: pick.name,
          repeatCount: pick.coins <= 5 ? Math.ceil(Math.random() * 5) : 1
        });
      } else if (roll < 0.92) {
        triggerSimulate({ type: 'follow', nickname: user });
      } else {
        triggerSimulate({ type: 'like', nickname: user, likeCount: 25 });
      }
    }, 2600);

    return () => window.clearInterval(timer);
  }, [autoCrowd, gifts, roomKey]);

  const updateOverlay = <K extends keyof RoomState['overlays']>(
    section: K,
    patch: Partial<NonNullable<RoomState['overlays'][K]>>
  ) => {
    setRoom((prev) =>
      prev
        ? {
            ...prev,
            overlays: {
              ...prev.overlays,
              [section]: {
                ...(section === 'tiktokStudio' ? DEFAULT_TIKTOK_STUDIO_CONFIG : {}),
                ...(prev.overlays[section] || {}),
                ...patch
              }
            }
          }
        : prev
    );
    const socket = getSocket();
    socket.emit('overlay:update', { roomKey, section, patch });
  };

  const updateAuctionConfig = (patch: Partial<AuctionState>) => {
    setRoom((prev) =>
      prev
        ? {
            ...prev,
            auction: {
              ...prev.auction,
              ...patch,
              ...(patch.durationSeconds !== undefined && prev.auction.status === 'idle'
                ? { remainingSeconds: patch.durationSeconds }
                : {})
            }
          }
        : prev
    );
    const socket = getSocket();
    socket.emit('auction:config', { roomKey, patch });
  };

  const triggerAuctionAction = async (
    action: 'start' | 'pause' | 'extend' | 'extratime' | 'end' | 'reset',
    body?: Record<string, unknown>
  ) => {
    try {
      await fetch(`/api/rooms/${encodeURIComponent(roomKey)}/auction/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {})
      });
    } catch {
      // ignore network error
    }
  };

  const updateEliminationConfig = (patch: Partial<EliminationState>) => {
    setRoom((prev) =>
      prev && prev.elimination
        ? {
            ...prev,
            elimination: { ...prev.elimination, ...patch }
          }
        : prev
    );
    const socket = getSocket();
    socket.emit('elimination:config', { roomKey, patch });
  };

  const triggerEliminationAction = async (
    action:
      | 'open-registration'
      | 'start'
      | 'eliminate-now'
      | 'stop'
      | 'toggle-visibility'
      | 'reset'
      | 'demo-fill',
    body?: Record<string, unknown>
  ) => {
    setElimMessage(null);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(roomKey)}/elimination/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {})
      });
      const data = await res.json();
      if (!res.ok || data.ok === false) {
        setElimMessage(data.error || 'Gagal menjalankan aksi eliminasi.');
      }
    } catch {
      setElimMessage('Gagal menghubungi server.');
    }
  };

  const updateGachaConfig = (patch: Partial<GachaState>) => {
    setRoom((prev) =>
      prev && prev.gacha
        ? {
            ...prev,
            gacha: { ...prev.gacha, ...patch }
          }
        : prev
    );
    const socket = getSocket();
    socket.emit('gacha:config', { roomKey, patch });
  };

  const triggerGachaAction = async (
    action:
      | 'spin'
      | 'start-round'
      | 'pause-round'
      | 'extend-round'
      | 'finish-round'
      | 'toggle-enabled'
      | 'toggle-visibility'
      | 'clear-queue'
      | 'clear-history'
      | 'reset',
    body?: Record<string, unknown>
  ) => {
    try {
      await fetch(`/api/rooms/${encodeURIComponent(roomKey)}/gacha/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {})
      });
    } catch {
      // ignore network error
    }
  };

  const updateQuizConfig = (patch: Partial<QuizState>) => {
    setRoom((prev) =>
      prev && prev.quiz
        ? {
            ...prev,
            quiz: { ...prev.quiz, ...patch }
          }
        : prev
    );
    const socket = getSocket();
    socket.emit('quiz:config', { roomKey, patch });
  };

  const triggerQuizAction = async (
    action:
      | 'start'
      | 'next-random'
      | 'reveal'
      | 'toggle-hint'
      | 'toggle-visibility'
      | 'reset'
      | 'reset-leaderboard',
    body?: Record<string, unknown>
  ) => {
    setQuizMessage(null);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(roomKey)}/quiz/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {})
      });
      const data = await res.json();
      if (!res.ok || data.ok === false) {
        setQuizMessage(data.error || 'Gagal menjalankan aksi tebak-tebakan.');
      }
    } catch {
      setQuizMessage('Gagal menghubungi server.');
    }
  };

  const handleUploadQuizImage = (file: File | null) => {
    if (!file) return;
    setQuizMessage(null);
    if (file.size > 5 * 1024 * 1024) {
      setQuizMessage('Ukuran gambar soal maksimal 5 MB.');
      return;
    }
    setQuizImageUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch(`/api/rooms/${encodeURIComponent(roomKey)}/quiz/image/upload`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl: reader.result })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setQuizMessage(data.error || 'Gagal mengunggah gambar soal.');
        }
      } catch {
        setQuizMessage('Gagal menghubungi server saat mengunggah gambar soal.');
      } finally {
        setQuizImageUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const updateMusicConfig = (patch: Partial<MusicState>) => {
    setRoom((prev) =>
      prev && prev.music
        ? {
            ...prev,
            music: { ...prev.music, ...patch }
          }
        : prev
    );
    const socket = getSocket();
    socket.emit('music:config', { roomKey, patch });
  };

  const handleMusicRequest = async (queryText: string, requesterName = 'Host') => {
    const clean = queryText.trim();
    if (!clean) return;
    setMusicSearching(true);
    setMusicMessage(null);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(roomKey)}/music/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: clean,
          nickname: requesterName,
          uniqueId: requesterName === 'Host' ? 'host' : requesterName.toLowerCase()
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setMusicMessage({ type: 'err', text: data.error || 'Lagu tidak ditemukan.' });
      } else {
        setMusicMessage({
          type: 'ok',
          text: `Berhasil masuk: "${data.track.title}" (${data.track.artist})`
        });
        setMusicQuery('');
      }
    } catch {
      setMusicMessage({ type: 'err', text: 'Gagal menghubungi server pencarian YouTube.' });
    } finally {
      setMusicSearching(false);
    }
  };

  const triggerMusicAction = async (
    action: 'next' | 'toggle-play' | 'clear' | 'promote' | 'remove',
    trackId?: string
  ) => {
    try {
      if (action === 'remove' && trackId) {
        await fetch(
          `/api/rooms/${encodeURIComponent(roomKey)}/music/queue/${encodeURIComponent(trackId)}`,
          { method: 'DELETE' }
        );
      } else if (action === 'promote' && trackId) {
        await fetch(
          `/api/rooms/${encodeURIComponent(roomKey)}/music/promote/${encodeURIComponent(trackId)}`,
          { method: 'POST' }
        );
      } else {
        await fetch(`/api/rooms/${encodeURIComponent(roomKey)}/music/${action}`, {
          method: 'POST'
        });
      }
    } catch {
      // ignore
    }
  };

  const triggerSimulate = async (payload: Record<string, unknown>) => {
    try {
      await fetch(`/api/rooms/${encodeURIComponent(roomKey)}/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch {
      // ignore network errors
    }
  };

  const handleConnectTikTok = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tiktokInput.trim()) return;
    setConnecting(true);
    setConnectMessage(null);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(roomKey)}/connect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: tiktokInput.trim() })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setConnectMessage({
          type: 'err',
          text:
            data.error ||
            'Gagal terhubung. Pastikan akun TikTok tersebut sedang LIVE sekarang.'
        });
      } else {
        setConnectMessage({
          type: 'ok',
          text: `Berhasil terhubung ke TikTok LIVE @${data.connection?.username}!`
        });
      }
    } catch {
      setConnectMessage({
        type: 'err',
        text: 'Tidak dapat menghubungi server backend.'
      });
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnectTikTok = async () => {
    setConnectMessage(null);
    await fetch(`/api/rooms/${encodeURIComponent(roomKey)}/disconnect`, { method: 'POST' });
  };

  const handleReset = async (target: 'leaderboard' | 'goal' | 'events' | 'stats') => {
    await fetch(`/api/rooms/${encodeURIComponent(roomKey)}/reset/${target}`, { method: 'POST' });
  };

  const handleToggleTunnel = async () => {
    const endpoint = tunnel.status === 'running' ? '/api/tunnel/stop' : '/api/tunnel/start';
    try {
      const res = await fetch(endpoint, { method: 'POST' });
      const data = await res.json();
      setTunnel(data);
    } catch {
      // ignore
    }
  };

  const handleUploadWallpaper = (file: File | null) => {
    if (!file) return;
    setWallpaperError(null);
    if (file.size > 5 * 1024 * 1024) {
      setWallpaperError('Ukuran gambar maksimal 5 MB.');
      return;
    }
    setWallpaperUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch(`/api/rooms/${encodeURIComponent(roomKey)}/wallpaper/upload`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl: reader.result })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setWallpaperError(data.error || 'Gagal mengunggah wallpaper.');
        }
      } catch {
        setWallpaperError('Gagal menghubungi server.');
      } finally {
        setWallpaperUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadAuctionWallpaper = (file: File | null) => {
    if (!file) return;
    setAuctionWpError(null);
    if (file.size > 5 * 1024 * 1024) {
      setAuctionWpError('Ukuran gambar maksimal 5 MB.');
      return;
    }
    setAuctionWpUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch(
          `/api/rooms/${encodeURIComponent(roomKey)}/auction/wallpaper/upload`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dataUrl: reader.result })
          }
        );
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setAuctionWpError(data.error || 'Gagal mengunggah wallpaper lelang.');
        }
      } catch {
        setAuctionWpError('Gagal menghubungi server.');
      } finally {
        setAuctionWpUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadGachaItemImage = (itemId: string, file: File | null) => {
    if (!file) return;
    setGachaUploadError(null);
    if (file.size > 5 * 1024 * 1024) {
      setGachaUploadError('Ukuran gambar hadiah maksimal 5 MB.');
      return;
    }
    setGachaUploadingId(itemId);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch(
          `/api/rooms/${encodeURIComponent(roomKey)}/gacha/item-image/upload`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dataUrl: reader.result, itemId })
          }
        );
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setGachaUploadError(data.error || 'Gagal mengunggah gambar hadiah.');
        }
      } catch {
        setGachaUploadError('Gagal menghubungi server saat mengunggah gambar.');
      } finally {
        setGachaUploadingId(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const isPermanentHttps =
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1';

  const getOverlayUrl = (
    type:
      | 'chat'
      | 'goal'
      | 'leaderboard'
      | 'alert'
      | 'auction'
      | 'elimination'
      | 'gacha'
      | 'quiz'
      | 'music'
      | 'tiktok-studio'
      | 'all'
  ) => {
    const localOrigin =
      typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3001';
    const base =
      !isPermanentHttps && usePublicLink && tunnel.publicUrl ? tunnel.publicUrl : localOrigin;
    return `${base}/overlay/${room?.roomKey || roomKey}/${type}`;
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleRoomSwitch = (e: React.FormEvent) => {
    e.preventDefault();
    const clean =
      roomDraft
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '') || 'demo';
    navigate(`/dashboard/${clean}`);
  };

  if (!room) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070913] text-slate-300">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/80 px-6 py-4">
          <Zap className="h-5 w-5 animate-pulse text-fuchsia-400" />
          <span className="text-sm font-semibold">Memuat Dashboard Dfinity...</span>
        </div>
      </div>
    );
  }

  const connStatus = room.connection?.status || 'disconnected';

  const navItems: { key: TabKey; label: string; icon: typeof Activity; badge?: string }[] = [
    { key: 'overview', label: 'Koneksi & Live Feed', icon: Radio },
    { key: 'tiktok-studio', label: 'TikTok LIVE Studio', icon: Smartphone, badge: '9:16' },
    {
      key: 'auction',
      label: 'Lelang Koin',
      icon: Gavel,
      badge: room.auction?.status === 'running' ? 'LIVE' : undefined
    },
    {
      key: 'elimination',
      label: 'Mode Eliminasi',
      icon: Swords,
      badge: room.elimination?.status === 'running' ? 'LIVE' : undefined
    },
    {
      key: 'gacha',
      label: 'Mode Gacha',
      icon: Dices,
      badge: room.gacha?.status === 'spinning' ? 'SPIN' : undefined
    },
    {
      key: 'quiz',
      label: 'Tebak-Tebakan',
      icon: HelpCircle,
      badge: room.quiz?.status === 'active' ? 'LIVE' : 'BARU'
    },
    {
      key: 'music',
      label: 'Song Request (!play)',
      icon: Music,
      badge: room.music?.currentTrack ? 'PLAY' : undefined
    },
    { key: 'chat', label: 'Chat Box Overlay', icon: MessageSquare },
    { key: 'goal', label: 'Goal Tracker', icon: Target },
    { key: 'leaderboard', label: 'Top Gifter', icon: Crown },
    { key: 'alert', label: 'Alert Gift & TTS', icon: Bell },
    { key: 'obs', label: 'Semua Link Overlay', icon: Layers, badge: '11 URL' }
  ];

  const renderUrlBar = (
    type:
      | 'chat'
      | 'goal'
      | 'leaderboard'
      | 'alert'
      | 'auction'
      | 'elimination'
      | 'gacha'
      | 'quiz'
      | 'music'
      | 'tiktok-studio'
      | 'all',
    label: string
  ) => {
    const url = getOverlayUrl(type);
    const isCopied = copiedKey === type;
    const isHttpsPublic = url.startsWith('https://');
    return (
      <div
        className={`flex flex-col gap-2 rounded-2xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
          isHttpsPublic
            ? 'border-emerald-500/35 bg-emerald-950/20'
            : 'border-cyan-500/25 bg-cyan-950/20'
        }`}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
              URL Overlay — {label}
            </span>
            {isHttpsPublic ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300 ring-1 ring-emerald-400/40">
                <Globe className="h-2.5 w-2.5" /> HTTPS SIAP TIKTOK STUDIO
              </span>
            ) : tunnel.status === 'starting' ? (
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                Menyiapkan HTTPS Publik...
              </span>
            ) : (
              <button
                type="button"
                onClick={handleToggleTunnel}
                className="cursor-pointer rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200 ring-1 ring-amber-400/40 hover:bg-amber-500/35"
              >
                Klik Aktifkan HTTPS untuk TikTok Studio
              </button>
            )}
          </div>
          <div className="mt-1 truncate font-mono text-xs text-slate-100">{url}</div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => copyText(type, url)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-cyan-500/20 px-3 py-2 text-xs font-bold text-cyan-200 ring-1 ring-cyan-400/40 transition hover:bg-cyan-500/30"
          >
            {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {isCopied ? 'Tersalin!' : 'Salin Link'}
          </button>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/20"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Buka
          </a>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#070913] text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080b18]/90 backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400">
                <Zap className="h-4 w-4 text-white" />
              </div>
              <span className="font-display text-lg font-extrabold tracking-tight text-white">
                D<span className="text-cyan-400">finity</span>
              </span>
            </Link>

            <form onSubmit={handleRoomSwitch} className="hidden items-center gap-1.5 md:flex">
              <span className="text-xs text-slate-400">Room:</span>
              <input
                value={roomDraft}
                onChange={(e) => setRoomDraft(e.target.value)}
                className="w-32 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 font-mono text-xs text-white outline-none focus:border-violet-400"
              />
              <button
                type="submit"
                className="cursor-pointer rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-white/20"
              >
                Ganti
              </button>
            </form>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Permanent Cloud HTTPS badge OR local Cloudflare Tunnel toggle */}
            {isPermanentHttps ? (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-200 ring-1 ring-emerald-400/45">
                <Globe className="h-3.5 w-3.5" />
                HTTPS Permanen: AKTIF
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleToggleTunnel}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1 transition ${
                    tunnel.status === 'running'
                      ? 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/45 hover:bg-emerald-500/30'
                      : tunnel.status === 'starting'
                        ? 'bg-amber-500/20 text-amber-200 ring-amber-400/45'
                        : 'bg-white/5 text-slate-300 ring-white/15 hover:bg-white/15'
                  }`}
                  title={
                    tunnel.publicUrl
                      ? `HTTPS Publik Aktif: ${tunnel.publicUrl} (klik untuk matikan)`
                      : 'Aktifkan link HTTPS publik agar bisa ditempel di TikTok LIVE Studio'
                  }
                >
                  <Globe
                    className={`h-3.5 w-3.5 ${tunnel.status === 'starting' ? 'animate-spin' : ''}`}
                  />
                  {tunnel.status === 'running'
                    ? 'HTTPS TikTok Studio: ON'
                    : tunnel.status === 'starting'
                      ? 'Menghubungkan HTTPS...'
                      : 'Aktifkan HTTPS Studio'}
                </button>

                {tunnel.publicUrl && (
                  <button
                    type="button"
                    onClick={() => setUsePublicLink((v) => !v)}
                    className="cursor-pointer rounded-xl bg-white/5 px-2.5 py-1.5 font-mono text-[11px] font-bold text-slate-300 ring-1 ring-white/10 hover:bg-white/10"
                    title="Ganti antara link HTTPS Publik (TikTok Studio) dan Localhost (OBS lokal)"
                  >
                    Link: {usePublicLink ? 'HTTPS' : 'Lokal'}
                  </button>
                )}
              </>
            )}

            {/* Server WS Status */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1 ${
                socketConnected
                  ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 ring-rose-500/30'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  socketConnected ? 'animate-pulse bg-emerald-400' : 'bg-rose-400'
                }`}
              />
              {socketConnected ? 'Real-Time Sync Aktif' : 'Menghubungkan...'}
            </div>

            {/* Audio/TTS preview toggle in dashboard */}
            <button
              type="button"
              onClick={() => setPreviewAudio((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ring-1 transition ${
                previewAudio
                  ? 'bg-violet-500/25 text-violet-200 ring-violet-400/50'
                  : 'bg-white/5 text-slate-400 ring-white/10 hover:text-white'
              }`}
              title="Aktifkan suara hitungan mundur 15 detik di browser Dashboard"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Suara 15d Dashboard: {previewAudio ? 'ON' : 'OFF'}
            </button>

            <a
              href={getOverlayUrl('all')}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-md transition hover:brightness-110"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Buka Stage OBS
            </a>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-12">
        {/* LEFT SIDEBAR */}
        <aside className="lg:col-span-2">
          <div className="sticky top-20 space-y-1.5 rounded-2xl border border-white/10 bg-[#0b1022]/80 p-2.5">
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-bold transition ${
                    active
                      ? 'bg-gradient-to-r from-violet-600/90 to-fuchsia-600/80 text-white shadow-lg shadow-violet-600/20'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <item.icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.badge && (
                    <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Auto-Crowd quick toggle */}
            <div className="mt-4 border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => setAutoCrowd((v) => !v)}
                className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                  autoCrowd
                    ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/50 hover:bg-rose-500/30'
                    : 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30 hover:bg-emerald-500/25'
                }`}
              >
                {autoCrowd ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" /> Stop Auto-Crowd
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" /> Auto-Simulasi Live
                  </>
                )}
              </button>
              <p className="mt-1.5 px-1 text-[10px] leading-relaxed text-slate-400">
                Otomatis kirim chat, gift & follow acak tiap 2.6 detik untuk mengetes OBS overlay.
              </p>
            </div>
            {/* Persistent Mini Now Playing Bar in Sidebar when on other tabs */}
            {room.music?.currentTrack && activeTab !== 'music' && (
              <div className="mt-3 rounded-xl border border-fuchsia-500/35 bg-fuchsia-950/30 p-2.5">
                <div className="flex items-center gap-2">
                  <img
                    src={room.music.currentTrack.thumbnail}
                    alt={room.music.currentTrack.title}
                    className="h-8 w-8 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-bold text-white">
                      {room.music.currentTrack.title}
                    </div>
                    <div className="truncate text-[9px] text-fuchsia-200">
                      Req: {room.music.currentTrack.requestedBy}
                    </div>
                  </div>
                </div>
                <div className="mt-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => triggerMusicAction('toggle-play')}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-white/10 py-1 text-[10px] font-bold text-white hover:bg-white/20"
                  >
                    {room.music.isPlaying ? (
                      <>
                        <Pause className="h-3 w-3" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3" /> Play
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerMusicAction('next')}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-fuchsia-500/25 py-1 text-[10px] font-bold text-fuchsia-100 hover:bg-fuchsia-500/35"
                  >
                    <SkipForward className="h-3 w-3" /> Skip
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* CENTER WORKSPACE */}
        <main className="space-y-6 lg:col-span-7">
          {/* Single persistent YouTube Music Player so audio NEVER interrupts when switching tabs! */}
          {room.music && (
            <div className={activeTab === 'music' ? 'block' : 'pointer-events-none fixed -bottom-96 -left-96 h-48 w-64 opacity-0'}>
              <YouTubeMusicPlayer
                track={room.music.currentTrack}
                isPlaying={room.music.isPlaying}
                volume={room.music.volume}
                visible={true}
                onTrackEnded={(trackId) => {
                  getSocket().emit('music:track-ended', { roomKey, trackId });
                }}
              />
            </div>
          )}
          {/* TAB 1: OVERVIEW & TIKTOK CONNECTION */}
          {activeTab === 'overview' && (
            <>
              {/* TikTok Live Connection Card */}
              <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-white">
                      Koneksi Akun TikTok LIVE
                    </h2>
                    <p className="text-xs text-slate-400">
                      Masukkan username akun TikTok yang sedang LIVE untuk menarik Chat, Gift,
                      Follow, Like, dan Viewers real-time.
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1 ${
                      connStatus === 'connected'
                        ? 'bg-emerald-500/20 text-emerald-300 ring-emerald-400/40'
                        : connStatus === 'connecting'
                          ? 'bg-amber-500/20 text-amber-300 ring-amber-400/40'
                          : 'bg-slate-800 text-slate-300 ring-white/10'
                    }`}
                  >
                    <Radio
                      className={`h-3.5 w-3.5 ${connStatus === 'connected' ? 'animate-pulse' : ''}`}
                    />
                    {connStatus === 'connected'
                      ? `LIVE: @${room.connection.username}`
                      : connStatus === 'connecting'
                        ? 'Menghubungkan...'
                        : 'Mode Offline / Simulator'}
                  </span>
                </div>

                <form onSubmit={handleConnectTikTok} className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono text-sm font-bold text-cyan-400">
                      @
                    </span>
                    <input
                      type="text"
                      value={tiktokInput}
                      onChange={(e) => setTiktokInput(e.target.value)}
                      placeholder="username_tiktok_kamu"
                      className="w-full rounded-xl border border-white/15 bg-slate-950/80 py-2.5 pr-4 pl-8 text-sm font-semibold text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                    />
                  </div>
                  {connStatus === 'connected' ? (
                    <button
                      type="button"
                      onClick={handleDisconnectTikTok}
                      className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-rose-500"
                    >
                      <Unplug className="h-4 w-4" /> Putuskan
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={connecting}
                      className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
                    >
                      <Plug className="h-4 w-4" />
                      {connecting ? 'Menghubungkan...' : 'Hubungkan TikTok LIVE'}
                    </button>
                  )}
                </form>

                {connectMessage && (
                  <div
                    className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                      connectMessage.type === 'ok'
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                        : 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                    }`}
                  >
                    {connectMessage.text}
                  </div>
                )}
              </div>

              {/* Live Metrics */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                    Statistik Sesi Live
                  </span>
                  <button
                    type="button"
                    onClick={() => handleReset('stats')}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-rose-500/20 hover:text-rose-200"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset Statistik
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                  {[
                    {
                      label: 'Penonton Aktif',
                      value: room.stats.viewerCount.toLocaleString('id-ID'),
                      icon: Eye,
                      color: 'text-cyan-400'
                    },
                    {
                      label: 'Total Koin Gift',
                      value: room.stats.totalCoins.toLocaleString('id-ID'),
                      icon: Coins,
                      color: 'text-amber-400'
                    },
                    {
                      label: 'Total Likes',
                      value: room.stats.likeCount.toLocaleString('id-ID'),
                      icon: Heart,
                      color: 'text-rose-400'
                    },
                    {
                      label: 'Follower Baru',
                      value: room.stats.followerCount.toLocaleString('id-ID'),
                      icon: UserPlus,
                      color: 'text-fuchsia-400'
                    }
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-slate-400">
                          {stat.label}
                        </span>
                        <stat.icon className={`h-4 w-4 ${stat.color}`} />
                      </div>
                      <div className="mt-2 font-mono text-2xl font-extrabold text-white">
                        {stat.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Activity Feed */}
              <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-cyan-400" />
                    <h3 className="font-display text-base font-bold text-white">
                      Aktivitas Live Real-Time
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleReset('events')}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-white/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Bersihkan
                  </button>
                </div>

                <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                  {room.recentEvents.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/10 py-10 text-center text-xs text-slate-400">
                      Belum ada event masuk. Coba kirim simulasi dari panel sebelah kanan!
                    </div>
                  ) : (
                    [...room.recentEvents].reverse().map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-center gap-3 rounded-xl border border-white/5 bg-slate-900/60 px-3.5 py-2.5 text-sm"
                      >
                        <UserAvatar nickname={ev.nickname} avatar={ev.avatar} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-bold text-white">{ev.nickname}</span>
                            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-slate-300 uppercase">
                              {ev.type}
                            </span>
                            {ev.source === 'simulator' && (
                              <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-violet-300">
                                SIM
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-slate-300">
                            {ev.type === 'chat' && ev.comment}
                            {ev.type === 'gift' &&
                              `Mengirim ${ev.giftIcon || '🎁'} ${ev.repeatCount}x ${ev.giftName} (${ev.coins?.toLocaleString('id-ID')} koin)`}
                            {ev.type === 'follow' && 'Mulai mengikuti live kamu!'}
                            {ev.type === 'share' && 'Membagikan siaran live kamu!'}
                            {ev.type === 'like' && `Memberi +${ev.likeCount} likes ❤️`}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-slate-500">
                          {new Date(ev.timestamp).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit'
                          })}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {/* TAB 1.2: TIKTOK LIVE STUDIO OVERLAY (9:16 PORTRAIT & 16:9 LANDSCAPE) */}
          {activeTab === 'tiktok-studio' && (() => {
            const tsCfg: TikTokStudioOverlayConfig = {
              ...DEFAULT_TIKTOK_STUDIO_CONFIG,
              ...(room.overlays.tiktokStudio || {})
            };
            const isPortrait = tsCfg.orientation === 'portrait';
            const studioUrl = getOverlayUrl('tiktok-studio');
            const studioSafeUrl = `${studioUrl}?safezone=1`;

            return (
              <div className="space-y-5">
                {renderUrlBar(
                  'tiktok-studio',
                  `TikTok LIVE Studio (${isPortrait ? 'Potret 1080×1920' : 'Lanskap 1920×1080'})`
                )}

                <div className="grid gap-5 lg:grid-cols-12">
                  {/* Left: Controls & Setup Guide */}
                  <div className="space-y-4 lg:col-span-6">
                    <div className="rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-[#0e172a] via-[#0c1124] to-[#0a0d1c] p-5">
                      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                        <Smartphone className="h-5 w-5 text-cyan-400" /> Pengaturan TikTok LIVE
                        Studio
                      </h2>
                      <p className="mt-1 text-xs text-slate-400">
                        Dirancang khusus untuk <strong>TikTok LIVE Studio</strong> (mode HP Vertikal
                        9:16 maupun PC Lanskap 16:9) agar overlay tidak tertutup kolom komentar &
                        header TikTok.
                      </p>

                      {/* Orientation Switch */}
                      <div className="mt-4">
                        <label className="mb-1.5 block text-xs font-semibold text-slate-400">
                          Orientasi Kanvas TikTok LIVE Studio
                        </label>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateOverlay('tiktokStudio', { orientation: 'portrait' })
                            }
                            className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                              isPortrait
                                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                                : 'border-white/10 bg-slate-950/60 text-slate-300 hover:bg-slate-900'
                            }`}
                          >
                            <div className="text-xs font-extrabold">Potret HP (9:16)</div>
                            <div className="mt-0.5 font-mono text-[10px] opacity-80">
                              1080 × 1920 px
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateOverlay('tiktokStudio', { orientation: 'landscape' })
                            }
                            className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                              !isPortrait
                                ? 'border-violet-400 bg-violet-500/20 text-violet-100'
                                : 'border-white/10 bg-slate-950/60 text-slate-300 hover:bg-slate-900'
                            }`}
                          >
                            <div className="text-xs font-extrabold">Lanskap Gaming (16:9)</div>
                            <div className="mt-0.5 font-mono text-[10px] opacity-80">
                              1920 × 1080 px
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* Widget Toggles */}
                      <div className="mt-4 space-y-2">
                        <div className="text-xs font-semibold text-slate-400">
                          Widget Aktif di Layar TikTok LIVE Studio
                        </div>
                        {(
                          [
                            { key: 'showGoal', label: 'Goal Tracker (Target Koin/Follow/Like)' },
                            { key: 'showLeaderboard', label: 'Top Sultan Leaderboard' },
                            {
                              key: 'compactLeaderboard',
                              label: 'Top Sultan Mode Bar Tipis 1 Baris (Hemat Layar HP)'
                            },
                            { key: 'showAuction', label: 'Lelang Koin (tampil saat aktif)' },
                            {
                              key: 'showElimination',
                              label: 'Game Eliminasi (tampil saat peserta ada)'
                            },
                            { key: 'showAlert', label: 'Pop-Up Alert Gift & Follow + TTS' },
                            {
                              key: 'showChat',
                              label: 'Chat Box Kustom (opsional — HP sudah ada chat TikTok)'
                            },
                            {
                              key: 'respectSafeZone',
                              label: 'Aktifkan Margin Safe Zone UI HP TikTok'
                            }
                          ] as { key: keyof TikTokStudioOverlayConfig; label: string }[]
                        ).map((opt) => (
                          <label
                            key={opt.key}
                            className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-xs font-medium text-slate-200"
                          >
                            <span>{opt.label}</span>
                            <input
                              type="checkbox"
                              checked={Boolean(tsCfg[opt.key])}
                              onChange={(e) =>
                                updateOverlay('tiktokStudio', { [opt.key]: e.target.checked })
                              }
                              className="h-4 w-4 accent-cyan-400"
                            />
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Wallpaper Overlay Picker */}
                    <div className="rounded-2xl border border-violet-500/35 bg-[#0e1226]/95 p-5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                          <ImageIcon className="h-4 w-4 text-fuchsia-400" /> Ganti Wallpaper Overlay
                        </h3>
                        <span className="rounded-full bg-fuchsia-500/20 px-2.5 py-0.5 text-[10px] font-bold text-fuchsia-200">
                          REAL-TIME
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        Pilih wallpaper preset, tempel URL gambar, atau upload foto sendiri dari PC
                        untuk latar belakang overlay.
                      </p>

                      {/* 6 Preset Swatches */}
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        {WALLPAPER_PRESETS.map((wp) => {
                          const active = (tsCfg.wallpaperPreset || 'transparent') === wp.id;
                          return (
                            <button
                              key={wp.id}
                              type="button"
                              onClick={() =>
                                updateOverlay('tiktokStudio', { wallpaperPreset: wp.id })
                              }
                              className={`cursor-pointer overflow-hidden rounded-xl border p-1.5 text-left transition ${
                                active
                                  ? 'border-fuchsia-400 bg-fuchsia-500/20 ring-2 ring-fuchsia-400/50'
                                  : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                              }`}
                            >
                              <div
                                className="h-10 w-full rounded-lg border border-white/10"
                                style={wp.previewStyle}
                              />
                              <div className="mt-1.5 truncate text-center text-[11px] font-bold text-white">
                                {wp.name}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Upload Custom Image or Paste URL */}
                      <div className="mt-3.5 space-y-2.5 border-t border-white/10 pt-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3.5 py-2 text-xs font-bold text-white shadow transition hover:brightness-110">
                            <Upload className="h-3.5 w-3.5" />
                            {wallpaperUploading ? 'Mengunggah...' : 'Upload Gambar dari PC'}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/gif"
                              className="hidden"
                              onChange={(e) =>
                                handleUploadWallpaper(e.target.files?.[0] || null)
                              }
                            />
                          </label>
                          {tsCfg.wallpaperPreset === 'custom' && tsCfg.wallpaperUrl && (
                            <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                              ✓ Gambar Kustom Aktif
                            </span>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={tsCfg.wallpaperUrl || ''}
                            onChange={(e) =>
                              updateOverlay('tiktokStudio', {
                                wallpaperUrl: e.target.value,
                                wallpaperPreset: e.target.value.trim() ? 'custom' : 'transparent'
                              })
                            }
                            placeholder="Atau tempel URL gambar https://..."
                            className="min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-fuchsia-400"
                          />
                        </div>

                        {wallpaperError && (
                          <div className="text-xs font-semibold text-rose-300">
                            ⚠️ {wallpaperError}
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                              Opacity Wallpaper ({tsCfg.wallpaperOpacity ?? 90}%)
                            </label>
                            <input
                              type="range"
                              min={10}
                              max={100}
                              value={tsCfg.wallpaperOpacity ?? 90}
                              onChange={(e) =>
                                updateOverlay('tiktokStudio', {
                                  wallpaperOpacity: Number(e.target.value)
                                })
                              }
                              className="w-full accent-fuchsia-400"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                              Blur Latar ({tsCfg.wallpaperBlur ?? 0}px)
                            </label>
                            <input
                              type="range"
                              min={0}
                              max={16}
                              value={tsCfg.wallpaperBlur ?? 0}
                              onChange={(e) =>
                                updateOverlay('tiktokStudio', {
                                  wallpaperBlur: Number(e.target.value)
                                })
                              }
                              className="w-full accent-fuchsia-400"
                            />
                          </div>
                        </div>

                        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-xs font-medium text-slate-200">
                          <span>Terapkan wallpaper ke semua link overlay (Lelang, Eliminasi, dll.)</span>
                          <input
                            type="checkbox"
                            checked={tsCfg.applyWallpaperToAllOverlays !== false}
                            onChange={(e) =>
                              updateOverlay('tiktokStudio', {
                                applyWallpaperToAllOverlays: e.target.checked
                              })
                            }
                            className="h-4 w-4 accent-fuchsia-400"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Panduan Khusus TikTok LIVE Studio */}
                    <div className="rounded-2xl border border-fuchsia-500/30 bg-[#120e24]/90 p-5">
                      <h3 className="font-display text-sm font-bold text-white">
                        Cara Pasang di TikTok LIVE Studio (4 Langkah)
                      </h3>
                      <ol className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
                        <li>
                          <strong className="text-cyan-300">1.</strong> Buka aplikasi{' '}
                          <strong>TikTok LIVE Studio</strong> di PC, klik tombol{' '}
                          <strong>Tambahkan Sumber (Add Source)</strong>.
                        </li>
                        <li>
                          <strong className="text-cyan-300">2.</strong> Pilih sumber{' '}
                          <strong>Tautan (Link)</strong> lalu tempel URL di atas (
                          <code className="text-fuchsia-300">/overlay/{room.roomKey}/tiktok-studio</code>
                          ).
                        </li>
                        <li>
                          <strong className="text-cyan-300">3.</strong> Isi resolusi{' '}
                          <code className="rounded bg-white/10 px-1.5 py-0.5 text-cyan-200">
                            {isPortrait ? 'Lebar: 1080, Tinggi: 1920' : 'Lebar: 1920, Tinggi: 1080'}
                          </code>{' '}
                          dan centang <em>Kontrol Audio</em> bila ingin suara TTS terdengar di live.
                        </li>
                        <li>
                          <strong className="text-cyan-300">4.</strong> Mau mengecek posisi garis
                          aman HP langsung di TikTok LIVE Studio? Gunakan link uji ini sementara:
                        </li>
                      </ol>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => copyText('ts-safe', studioSafeUrl)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-fuchsia-500/20 px-3 py-2 text-xs font-bold text-fuchsia-200 ring-1 ring-fuchsia-400/40 hover:bg-fuchsia-500/30"
                        >
                          {copiedKey === 'ts-safe' ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copiedKey === 'ts-safe'
                            ? 'Link Safe Zone Tersalin!'
                            : 'Salin Link + Garis Safe Zone'}
                        </button>
                        <a
                          href={studioSafeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Buka Preview
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Right: Live 9:16 Smartphone / 16:9 Stage Preview */}
                  <div className="lg:col-span-6">
                    <div className="rounded-2xl border border-white/15 bg-[#0b1022]/90 p-4">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-cyan-300">
                          PREVIEW {isPortrait ? 'HP POTRET 9:16' : 'PC LANSKAP 16:9'}
                        </span>
                        <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                          <input
                            type="checkbox"
                            checked={showSafeZonePreview}
                            onChange={(e) => setShowSafeZonePreview(e.target.checked)}
                            className="accent-rose-400"
                          />
                          Tampilkan Garis Safe Zone HP
                        </label>
                      </div>

                      {isPortrait ? (
                        <div className="mx-auto w-full max-w-[360px] rounded-[34px] border-4 border-slate-700 bg-slate-950 p-2 shadow-[0_20px_60px_rgba(0,0,0,0.65)]">
                          <div className="checkerboard-preview relative aspect-[9/16] w-full overflow-hidden rounded-[26px]">
                            <TikTokStudioStage
                              room={room}
                              activeAlert={previewAlert}
                              showSafeZoneGuide={showSafeZonePreview}
                              orientationOverride="portrait"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="checkerboard-preview relative aspect-video w-full overflow-hidden rounded-2xl border border-white/15">
                          <TikTokStudioStage
                            room={room}
                            activeAlert={previewAlert}
                            showSafeZoneGuide={false}
                            orientationOverride="landscape"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* TAB 1.5: LELANG KOIN TIKTOK (AUCTION) */}
          {activeTab === 'auction' && room.auction && (
            <div className="space-y-5">
              {renderUrlBar('auction', 'Lelang Koin TikTok')}

              {/* Auction Control Deck */}
              <div className="rounded-2xl border border-amber-400/30 bg-gradient-to-br from-[#191326] via-[#0d1226] to-[#0b1022] p-5 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="flex flex-wrap items-center gap-2 font-display text-lg font-bold text-white">
                      <Gavel className="h-5 w-5 text-amber-400" /> Kontrol Lelang Koin TikTok
                      {room.auction.status === 'running' && room.auction.inDrawTime && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-slate-950 shadow">
                          <Zap className="h-3 w-3" /> DRAW TIME AKTIF
                        </span>
                      )}
                      {room.auction.status === 'running' &&
                        !room.auction.inDrawTime &&
                        room.auction.inExtraTime && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-amber-400 px-2.5 py-0.5 text-[11px] font-black text-slate-950 shadow">
                            <Zap className="h-3 w-3" /> EXTRA TIME AKTIF
                          </span>
                        )}
                    </h2>
                    <p className="text-xs text-slate-400">
                      Saat lelang aktif, setiap gift koin TikTok yang masuk otomatis dijumlahkan per
                      penonton sebagai penawaran (bid).
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {room.auction.status === 'running' ? (
                      <button
                        type="button"
                        onClick={() => triggerAuctionAction('pause')}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
                      >
                        <Pause className="h-4 w-4" /> Jeda Lelang
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => triggerAuctionAction('start')}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        {room.auction.status === 'paused'
                          ? 'Lanjutkan Lelang'
                          : room.auction.status === 'ended'
                            ? 'Mulai Ronde Baru'
                            : 'Mulai Lelang'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        triggerAuctionAction('extratime', {
                          seconds: Math.max(1, Number(room.auction.extraTimeSeconds) || 15)
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 px-3.5 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
                      title="Aktifkan atau tambah Extra Time sekarang (langsung tampil label EXTRA TIME di overlay)"
                    >
                      <Zap className="h-3.5 w-3.5" /> Extra Time (+{Math.max(1, Number(room.auction.extraTimeSeconds) || 15)}d)
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerAuctionAction('end')}
                      disabled={room.auction.status === 'idle' || room.auction.status === 'ended'}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-fuchsia-600 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-fuchsia-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trophy className="h-3.5 w-3.5" /> Akhiri & Umumkan
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerAuctionAction('reset')}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-rose-500/15 px-3 py-2.5 text-xs font-bold text-rose-300 ring-1 ring-rose-400/30 hover:bg-rose-500/25"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset
                    </button>

                    {(() => {
                      const isAuctionMuted = Boolean(room.auction.muted);
                      return (
                        <button
                          type="button"
                          onClick={() => updateAuctionConfig({ muted: !isAuctionMuted })}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold ring-1 transition ${
                            isAuctionMuted
                              ? 'bg-rose-600/25 text-rose-200 ring-rose-400/60 hover:bg-rose-600/35'
                              : 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/45 hover:bg-emerald-500/30'
                          }`}
                          title="Bisukan atau aktifkan efek suara hitungan mundur 15 detik terakhir"
                        >
                          {isAuctionMuted ? (
                            <>
                              <VolumeX className="h-4 w-4" /> Mode Mute: AKTIF
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-4 w-4" /> Suara 15d: ON
                            </>
                          )}
                        </button>
                      );
                    })()}
                  </div>
                </div>

                {/* Bar Extra Time / Tambahan Waktu Cepat & Kustom */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-300">
                    <Zap className="h-3.5 w-3.5" /> Extra Time / Tambah Waktu:
                  </span>
                  {[
                    { sec: 10, label: '+10d' },
                    { sec: 15, label: '+15d' },
                    { sec: 30, label: '+30d' },
                    { sec: 60, label: '+1m' },
                    { sec: 120, label: '+2m' },
                    { sec: 300, label: '+5m' }
                  ].map((opt) => (
                    <button
                      key={opt.sec}
                      type="button"
                      onClick={() => triggerAuctionAction('extratime', { seconds: opt.sec })}
                      className="cursor-pointer rounded-lg border border-orange-400/40 bg-orange-500/15 px-2.5 py-1.5 font-mono text-[11px] font-bold text-orange-200 transition hover:bg-orange-500/30"
                    >
                      {opt.label}
                    </button>
                  ))}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      triggerAuctionAction('extratime', {
                        seconds: Math.max(1, Number(customExtraSec) || 15)
                      });
                    }}
                    className="ml-auto flex items-center gap-1.5"
                  >
                    <input
                      type="number"
                      min={1}
                      max={3600}
                      value={customExtraSec}
                      onChange={(e) =>
                        setCustomExtraSec(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="w-16 rounded-lg border border-white/15 bg-slate-950 px-2 py-1 text-center font-mono text-xs text-white"
                      title="Tambahan Extra Time kustom (detik)"
                    />
                    <span className="text-[11px] text-slate-400">detik</span>
                    <button
                      type="submit"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-r from-orange-400 to-amber-400 px-2.5 py-1.5 text-[11px] font-extrabold text-slate-950 transition hover:brightness-110"
                    >
                      <Plus className="h-3 w-3" /> Extra Time
                    </button>
                  </form>
                </div>

                {/* Quick Bid War Simulation Bar */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3.5">
                  <span className="text-[11px] font-bold text-amber-300">
                    Tes Perang Bid (Simulasi Gift):
                  </span>
                  {[
                    { name: 'Sultan_Rizky', gift: 'Confetti', label: 'Sultan_Rizky +100' },
                    { name: 'NadiaGaming', gift: 'Money Gun', label: 'NadiaGaming +500' },
                    { name: 'BangDimas99', gift: 'Galaxy', label: 'BangDimas +1.000' },
                    { name: 'PutriChan', gift: 'Whale Diving', label: 'PutriChan +2.150' }
                  ].map((b) => (
                    <button
                      key={b.name}
                      type="button"
                      onClick={() =>
                        triggerSimulate({
                          type: 'gift',
                          nickname: b.name,
                          giftName: b.gift,
                          repeatCount: 1
                        })
                      }
                      className="cursor-pointer rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 transition hover:bg-amber-500/25"
                    >
                      {b.label} koin
                    </button>
                  ))}
                </div>
              </div>

              {/* Galeri 6 Tampilan Overlay Lelang */}
              <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      Pilih Gaya Tampilan Overlay Lelang (6 Desain)
                    </h3>
                    <p className="text-xs text-slate-400">
                      Klik salah satu desain di bawah — tampilan di OBS Browser Source langsung
                      berubah otomatis tanpa refresh!
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-400/15 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-300 ring-1 ring-amber-400/30">
                    Aktif:{' '}
                    {AUCTION_THEMES.find(
                      (t) => t.id === normalizeAuctionTheme(room.auction.theme)
                    )?.name || 'Sultan Royal Gold'}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {AUCTION_THEMES.map((style) => {
                    const selected = normalizeAuctionTheme(room.auction.theme) === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => updateAuctionConfig({ theme: style.id })}
                        className={`group flex cursor-pointer flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                          selected
                            ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_24px_rgba(245,158,11,0.2)]'
                            : 'border-white/10 bg-slate-950/60 hover:border-white/25 hover:bg-slate-900/80'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            {style.swatches.map((hex, i) => (
                              <span
                                key={i}
                                className="h-3.5 w-3.5 rounded-full ring-1 ring-white/25"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                              selected
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            {style.layout}
                          </span>
                        </div>
                        <div className="mt-2.5 font-display text-sm font-bold text-white">
                          {style.name}
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-400">
                          {style.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Full-width preview for Horizontal Broadcast Bar */}
              {normalizeAuctionTheme(room.auction.theme) === 'broadcast-ticker' && (
                <div className="checkerboard-preview rounded-2xl border border-white/15 p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="rounded-md bg-black/50 px-2 py-1 font-mono text-[10px] text-cyan-300">
                      PREVIEW HORIZONTAL BAR OBS (LEBAR PENUH)
                    </span>
                    <span className="font-mono text-[10px] text-amber-300">
                      {room.auction.bids.length} penawar
                    </span>
                  </div>
                  <AuctionWidget auction={room.auction} />
                </div>
              )}

              <div
                className={`grid gap-5 ${
                  normalizeAuctionTheme(room.auction.theme) === 'broadcast-ticker'
                    ? 'grid-cols-1'
                    : 'md:grid-cols-2'
                }`}
              >
                {/* Settings */}
                <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                  <h3 className="font-display text-base font-bold text-white">
                    Pengaturan Lelang
                  </h3>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Judul Lelang (Untuk Lelang Apa?)
                    </label>
                    <input
                      type="text"
                      value={room.auction.title}
                      onChange={(e) => updateAuctionConfig({ title: e.target.value })}
                      placeholder="Contoh: Lelang Mabar Rank / Promote Akun"
                      className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-amber-400"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[
                        'Lelang Mabar Rank',
                        'Lelang Promote Akun',
                        'Lelang Request Lagu',
                        'Lelang Hadiah Spesial'
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => updateAuctionConfig({ title: preset })}
                          className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-semibold text-slate-300 transition hover:border-amber-400/50 hover:text-amber-200"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-400">
                        Durasi Utama (detik)
                      </label>
                      <input
                        type="number"
                        min={15}
                        max={3600}
                        value={room.auction.durationSeconds}
                        onChange={(e) =>
                          updateAuctionConfig({
                            durationSeconds: Math.max(15, Number(e.target.value) || 60)
                          })
                        }
                        className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 font-mono text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-orange-300">
                        Extra Time Otomatis (detik, 0 = off)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={300}
                        value={room.auction.extraTimeSeconds ?? 15}
                        onChange={(e) =>
                          updateAuctionConfig({
                            extraTimeSeconds: Math.max(0, Number(e.target.value) || 0)
                          })
                        }
                        className="w-full rounded-xl border border-orange-400/35 bg-slate-950 px-3 py-2 font-mono text-sm text-white focus:border-orange-400"
                      />
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {[
                          { v: 0, label: 'Off' },
                          { v: 10, label: '10d' },
                          { v: 15, label: '15d' },
                          { v: 30, label: '30d' },
                          { v: 60, label: '60d' }
                        ].map((p) => (
                          <button
                            key={p.v}
                            type="button"
                            onClick={() => updateAuctionConfig({ extraTimeSeconds: p.v })}
                            className={`cursor-pointer rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold transition ${
                              (room.auction.extraTimeSeconds ?? 15) === p.v
                                ? 'bg-orange-400 text-slate-950'
                                : 'bg-white/5 text-slate-300 hover:bg-white/15'
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-amber-300">
                        Draw Time (jika Top 1 & 2 seri di 00:00)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={120}
                        value={room.auction.drawSeconds ?? 15}
                        onChange={(e) =>
                          updateAuctionConfig({
                            drawSeconds: Math.max(0, Number(e.target.value) || 0)
                          })
                        }
                        className="w-full rounded-xl border border-amber-400/35 bg-slate-950 px-3 py-2 font-mono text-sm text-white focus:border-amber-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-400">
                        Minimal Bid (koin)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={room.auction.minBidCoins}
                        onChange={(e) =>
                          updateAuctionConfig({
                            minBidCoins: Math.max(1, Number(e.target.value) || 1)
                          })
                        }
                        className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 font-mono text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-400">
                        Tampilkan Top ({room.auction.maxDisplayedBids})
                      </label>
                      <input
                        type="range"
                        min={3}
                        max={10}
                        value={room.auction.maxDisplayedBids}
                        onChange={(e) =>
                          updateAuctionConfig({ maxDisplayedBids: Number(e.target.value) })
                        }
                        className="mt-2 w-full accent-amber-400"
                      />
                    </div>
                  </div>

                  {/* Wallpaper Khusus Kartu Overlay Lelang */}
                  <div className="space-y-3 border-t border-white/10 pt-4">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                        <ImageIcon className="h-4 w-4 text-fuchsia-400" /> Wallpaper Kartu Lelang
                      </span>
                      <span className="rounded-full bg-fuchsia-500/20 px-2 py-0.5 text-[10px] font-bold text-fuchsia-200">
                        REAL-TIME
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {WALLPAPER_PRESETS.map((wp) => {
                        const presetVal = wp.id === 'transparent' ? 'none' : wp.id;
                        const label = wp.id === 'transparent' ? 'Default Tema' : wp.name;
                        const active = (room.auction.wallpaperPreset || 'none') === presetVal;
                        return (
                          <button
                            key={wp.id}
                            type="button"
                            onClick={() => updateAuctionConfig({ wallpaperPreset: presetVal })}
                            className={`cursor-pointer overflow-hidden rounded-xl border p-1.5 text-left transition ${
                              active
                                ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/50'
                                : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                            }`}
                          >
                            <div
                              className="h-8 w-full rounded-lg border border-white/10"
                              style={wp.previewStyle}
                            />
                            <div className="mt-1 truncate text-center text-[10px] font-bold text-white">
                              {label}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-fuchsia-600 px-3 py-2 text-xs font-bold text-white shadow transition hover:brightness-110">
                        <Upload className="h-3.5 w-3.5" />
                        {auctionWpUploading ? 'Mengunggah...' : 'Upload Foto Wallpaper'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="hidden"
                          onChange={(e) =>
                            handleUploadAuctionWallpaper(e.target.files?.[0] || null)
                          }
                        />
                      </label>
                      {room.auction.wallpaperPreset === 'custom' && room.auction.wallpaperUrl && (
                        <span className="rounded-lg bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-300">
                          ✓ Foto Aktif
                        </span>
                      )}
                    </div>

                    <input
                      type="text"
                      value={room.auction.wallpaperUrl || ''}
                      onChange={(e) =>
                        updateAuctionConfig({
                          wallpaperUrl: e.target.value,
                          wallpaperPreset: e.target.value.trim() ? 'custom' : 'none'
                        })
                      }
                      placeholder="Atau tempel URL gambar https://..."
                      className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400"
                    />

                    {auctionWpError && (
                      <div className="text-xs font-semibold text-rose-300">
                        ⚠️ {auctionWpError}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                          Opacity ({room.auction.wallpaperOpacity ?? 85}%)
                        </label>
                        <input
                          type="range"
                          min={15}
                          max={100}
                          value={room.auction.wallpaperOpacity ?? 85}
                          onChange={(e) =>
                            updateAuctionConfig({ wallpaperOpacity: Number(e.target.value) })
                          }
                          className="w-full accent-amber-400"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                          Blur ({room.auction.wallpaperBlur ?? 0}px)
                        </label>
                        <input
                          type="range"
                          min={0}
                          max={16}
                          value={room.auction.wallpaperBlur ?? 0}
                          onChange={(e) =>
                            updateAuctionConfig({ wallpaperBlur: Number(e.target.value) })
                          }
                          className="w-full accent-amber-400"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live OBS Preview for Vertical / Podium layouts */}
                {normalizeAuctionTheme(room.auction.theme) !== 'broadcast-ticker' && (
                  <div className="checkerboard-preview rounded-2xl border border-white/15 p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="rounded-md bg-black/50 px-2 py-1 font-mono text-[10px] text-slate-300">
                        PREVIEW OVERLAY LELANG OBS
                      </span>
                      <span className="font-mono text-[10px] text-amber-300">
                        {room.auction.bids.length} penawar
                      </span>
                    </div>
                    <AuctionWidget auction={room.auction} />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 1.7: GAME ELIMINASI (INDOFINITY STYLE) */}
          {activeTab === 'elimination' && room.elimination && (() => {
            const elim = room.elimination;
            const boxes = elim.boxes || [];
            const aliveBoxes = boxes.filter((b) => !b.eliminated);
            const viewerSummaryMap = new Map<
              string,
              { nickname: string; avatar: string; alive: number; total: number }
            >();
            for (const b of boxes) {
              const cur = viewerSummaryMap.get(b.uniqueId) || {
                nickname: b.nickname,
                avatar: b.avatar,
                alive: 0,
                total: 0
              };
              cur.total += 1;
              if (!b.eliminated) cur.alive += 1;
              viewerSummaryMap.set(b.uniqueId, cur);
            }
            const viewerSummary = Array.from(viewerSummaryMap.entries()).sort(
              (a, b) => b[1].alive - a[1].alive || b[1].total - a[1].total
            );

            return (
              <div className="space-y-5">
                {renderUrlBar('elimination', 'Game Eliminasi (1920x1080)')}

                {/* Control Deck Persis IndoFinity */}
                <div className="rounded-2xl border border-violet-500/35 bg-gradient-to-br from-[#1b1230] via-[#101228] to-[#0b1022] p-5 shadow-xl">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                        <Swords className="h-5 w-5 text-violet-400" /> Game Eliminasi (IndoFinity
                        Style)
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Penonton yang mengirim <strong>Gift Pemicu</strong> otomatis mendapat kotak
                        foto profil (1 gift = 1 kotak, dukung combo). Sistem menggugurkan kotak satu
                        per satu tiap beberapa detik hingga tersisa 1 pemenang terakhir!
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold ring-1 ${
                        elim.status === 'running'
                          ? 'bg-rose-500/20 text-rose-200 ring-rose-400/50'
                          : elim.status === 'registering'
                            ? 'bg-cyan-500/20 text-cyan-200 ring-cyan-400/50'
                            : elim.status === 'ended'
                              ? 'bg-fuchsia-500/20 text-fuchsia-200 ring-fuchsia-400/50'
                              : 'bg-white/10 text-slate-300 ring-white/15'
                      }`}
                    >
                      {elim.status === 'running'
                        ? 'ELIMINASI BERJALAN'
                        : elim.status === 'registering'
                          ? 'PENDAFTARAN DIBUKA'
                          : elim.status === 'paused'
                            ? 'DIHENTIKAN'
                            : elim.status === 'ended'
                              ? 'SELESAI'
                              : 'SIAP'}
                    </span>
                  </div>

                  {/* 6 IndoFinity Action Buttons */}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => triggerEliminationAction('open-registration')}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold shadow transition ${
                        elim.status === 'registering'
                          ? 'bg-cyan-400 text-slate-950 ring-2 ring-cyan-200'
                          : 'bg-cyan-500/25 text-cyan-100 ring-1 ring-cyan-400/45 hover:bg-cyan-500/35'
                      }`}
                    >
                      <UserPlus className="h-4 w-4" /> Buka Pendaftaran
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerEliminationAction('start')}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
                    >
                      <Play className="h-4 w-4 fill-current" /> Mulai Eliminasi
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerEliminationAction('eliminate-now')}
                      disabled={aliveBoxes.length <= 1}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2.5 text-xs font-bold text-white shadow transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Skull className="h-3.5 w-3.5" /> Eliminasi Sekarang
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerEliminationAction('stop')}
                      disabled={elim.status !== 'running' && elim.status !== 'registering'}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500/20 px-3.5 py-2.5 text-xs font-bold text-amber-200 ring-1 ring-amber-400/40 transition hover:bg-amber-500/30 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" /> Hentikan
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerEliminationAction('toggle-visibility')}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold ring-1 transition ${
                        elim.visible
                          ? 'bg-violet-500/25 text-violet-100 ring-violet-400/50 hover:bg-violet-500/35'
                          : 'bg-slate-800 text-slate-400 ring-white/15 hover:text-white'
                      }`}
                    >
                      {elim.visible ? (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Tampil di OBS
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Disembunyikan
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerEliminationAction('reset')}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-white/20"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset
                    </button>
                  </div>

                  {elimMessage && (
                    <div className="mt-3 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-200">
                      ⚠️ {elimMessage}
                    </div>
                  )}

                  {/* Quick Simulator Controls for Instant Testing */}
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3.5">
                    <span className="text-[11px] font-bold text-cyan-300">
                      Uji Coba Cepat (Simulasi Penonton Masuk):
                    </span>
                    <button
                      type="button"
                      onClick={() => triggerEliminationAction('demo-fill', { count: 8 })}
                      className="cursor-pointer rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1.5 text-[11px] font-bold text-cyan-200 transition hover:bg-cyan-500/25"
                    >
                      +8 Peserta Demo
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        triggerEliminationAction('demo-fill', {
                          count: 5,
                          comboViewer: { uniqueId: 'sultan_rizky', nickname: 'Sultan Rizky' }
                        })
                      }
                      className="cursor-pointer rounded-lg border border-amber-400/35 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 transition hover:bg-amber-500/25"
                    >
                      +5 Combo Sultan Rizky
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerEliminationAction('demo-fill', { count: 1 })}
                      className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 transition hover:bg-white/15"
                    >
                      +1 Kotak Acak
                    </button>
                  </div>
                </div>

                {/* Galeri 6 Tampilan Overlay Eliminasi */}
                <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-white">
                        Pilih Tampilan Grid Eliminasi (6 Desain)
                      </h3>
                      <p className="text-xs text-slate-400">
                        Klik gaya di bawah — overlay OBS langsung berubah secara real-time!
                      </p>
                    </div>
                    <span className="rounded-full bg-violet-500/20 px-2.5 py-1 font-mono text-[11px] font-bold text-violet-200 ring-1 ring-violet-400/40">
                      Aktif:{' '}
                      {ELIMINATION_THEMES.find(
                        (t) => t.id === normalizeEliminationTheme(elim.theme)
                      )?.name || 'IndoFinity Classic Grid'}
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {ELIMINATION_THEMES.map((style) => {
                      const selected = normalizeEliminationTheme(elim.theme) === style.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => updateEliminationConfig({ theme: style.id })}
                          className={`flex cursor-pointer flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                            selected
                              ? 'border-violet-400 bg-violet-500/15 shadow-[0_0_24px_rgba(139,92,246,0.25)]'
                              : 'border-white/10 bg-slate-950/60 hover:border-white/25 hover:bg-slate-900/80'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              {style.swatches.map((hex, i) => (
                                <span
                                  key={i}
                                  className="h-3.5 w-3.5 rounded-full ring-1 ring-white/25"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                selected
                                  ? 'bg-violet-500 text-white'
                                  : 'bg-white/10 text-slate-300'
                              }`}
                            >
                              {style.tag}
                            </span>
                          </div>
                          <div className="mt-2.5 font-display text-sm font-bold text-white">
                            {style.name}
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-slate-400">
                            {style.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live OBS Preview */}
                <div className="checkerboard-preview rounded-2xl border border-white/15 p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="rounded-md bg-black/50 px-2 py-1 font-mono text-[10px] text-violet-300">
                      PREVIEW OVERLAY ELIMINASI OBS
                    </span>
                    <div className="flex items-center gap-2">
                      {!elim.visible && (
                        <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                          TERSEMBUNYI DI OBS
                        </span>
                      )}
                      <span className="font-mono text-[10px] text-slate-300">
                        {aliveBoxes.length}/{boxes.length} kotak aktif
                      </span>
                    </div>
                  </div>
                  <div className="mx-auto max-w-2xl">
                    <EliminationWidget elimination={elim} />
                  </div>
                </div>

                {/* Setup & Participant Summary */}
                <div className="grid gap-5 md:grid-cols-2">
                  {/* Setelan & Aturan Main (IndoFinity) */}
                  <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                    <h3 className="font-display text-base font-bold text-white">
                      Pengaturan Game Eliminasi
                    </h3>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-400">
                        1. Gift Pemicu (1 Gift = 1 Kotak, dukung Combo)
                      </label>
                      <select
                        value={elim.triggerGift}
                        onChange={(e) => updateEliminationConfig({ triggerGift: e.target.value })}
                        className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-violet-400"
                      >
                        <option value="">-- Belum Dipilih (Kotak tidak muncul) --</option>
                        <option value="ANY">Semua Gift TikTok (Apa Saja = 1 Kotak)</option>
                        {(gifts.length > 0
                          ? gifts
                          : [
                              { name: 'Rose', coins: 1, icon: '🌹' },
                              { name: 'TikTok', coins: 1, icon: '🎵' },
                              { name: 'Finger Heart', coins: 5, icon: '🫰' },
                              { name: 'Doughnut', coins: 30, icon: '🍩' }
                            ]
                        ).map((g) => (
                          <option key={g.name} value={g.name}>
                            {g.icon} {g.name} ({g.coins.toLocaleString('id-ID')} koin)
                          </option>
                        ))}
                      </select>
                      {!elim.triggerGift && (
                        <p className="mt-1 text-[11px] font-semibold text-amber-300">
                          ⚠️ Pilih gift pemicu agar penonton yang kirim gift otomatis masuk ke grid!
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-400">
                          2. Jeda Antar Eliminasi (detik)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={120}
                          value={elim.intervalSeconds}
                          onChange={(e) =>
                            updateEliminationConfig({
                              intervalSeconds: Math.max(1, Number(e.target.value) || 5)
                            })
                          }
                          className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 font-mono text-sm text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-400">
                          Maksimal Kotak Grid
                        </label>
                        <input
                          type="number"
                          min={8}
                          max={100}
                          value={elim.maxBoxes}
                          onChange={(e) =>
                            updateEliminationConfig({
                              maxBoxes: Math.max(8, Math.min(100, Number(e.target.value) || 64))
                            })
                          }
                          className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 font-mono text-sm text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-400">
                        3. Judul di Atas Grid (Opsional — kosong = ELIMINATION MODE)
                      </label>
                      <input
                        type="text"
                        value={elim.title}
                        onChange={(e) => updateEliminationConfig({ title: e.target.value })}
                        placeholder="ELIMINATION MODE (atau ketik misal: Giveaway 100k)"
                        className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-violet-400"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-400">
                        4. Mode Peserta Susulan (Late Join)
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => updateEliminationConfig({ lateJoinMode: 'freeze' })}
                          className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                            elim.lateJoinMode === 'freeze'
                              ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100'
                              : 'border-white/10 bg-slate-950/60 text-slate-300'
                          }`}
                        >
                          <div className="text-xs font-extrabold">Mode Beku</div>
                          <p className="mt-0.5 text-[10px] leading-snug opacity-80">
                            Grid dikunci saat eliminasi pertama mulai (adil untuk hadiah).
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => updateEliminationConfig({ lateJoinMode: 'allow' })}
                          className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                            elim.lateJoinMode === 'allow'
                              ? 'border-emerald-400 bg-emerald-500/15 text-emerald-100'
                              : 'border-white/10 bg-slate-950/60 text-slate-300'
                          }`}
                        >
                          <div className="text-xs font-extrabold">Boleh Menyusul</div>
                          <p className="mt-0.5 text-[10px] leading-snug opacity-80">
                            Penonton baru atau yang gugur tetap bisa kirim gift masuk lagi.
                          </p>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Daftar Peserta Terdaftar */}
                  <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-white">
                        Peserta di Grid ({viewerSummary.length} Penonton • {boxes.length} Kotak)
                      </h3>
                    </div>

                    {viewerSummary.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-white/10 py-10 text-center text-xs text-slate-400">
                        Belum ada kotak peserta. Klik <strong>Buka Pendaftaran</strong> lalu kirim
                        gift pemicu (atau klik <strong>+8 Peserta Demo</strong> di atas).
                      </div>
                    ) : (
                      <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
                        {viewerSummary.map(([uid, info]) => {
                          const allOut = info.alive === 0;
                          return (
                            <div
                              key={uid}
                              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                                allOut
                                  ? 'border-white/5 bg-slate-950/60 opacity-45'
                                  : 'border-white/10 bg-slate-900/70'
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <UserAvatar
                                  nickname={info.nickname}
                                  avatar={info.avatar}
                                  size="xs"
                                />
                                <div className="min-w-0">
                                  <div className="truncate font-bold text-white">
                                    {info.nickname}
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    Peluang:{' '}
                                    {aliveBoxes.length > 0
                                      ? `${Math.round((info.alive / aliveBoxes.length) * 100)}%`
                                      : '0%'}
                                  </div>
                                </div>
                              </div>
                              <span
                                className={`shrink-0 rounded-lg px-2 py-1 font-mono text-[11px] font-bold ${
                                  allOut
                                    ? 'bg-rose-500/15 text-rose-300'
                                    : 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30'
                                }`}
                              >
                                {allOut ? 'GUGUR' : `${info.alive}/${info.total} kotak`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* TAB 1.75: MODE GACHA (HADIAH & ZONK) */}
          {activeTab === 'gacha' && room.gacha && (() => {
            const gacha = room.gacha;
            const totalWeight = gacha.items.reduce(
              (sum, it) => sum + Math.max(1, Number(it.weight) || 1),
              0
            );

            const updateItem = (idx: number, patch: Partial<GachaItem>) => {
              const next = gacha.items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
              updateGachaConfig({ items: next });
            };

            const removeItem = (idx: number) => {
              if (gacha.items.length <= 2) return;
              const next = gacha.items.filter((_, i) => i !== idx);
              updateGachaConfig({ items: next });
            };

            const addItem = (isZonk: boolean) => {
              if (gacha.items.length >= 16) return;
              const palette = ['#06b6d4', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#38bdf8'];
              const newItem: GachaItem = {
                id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                label: isZonk ? 'ZONK! Coba Lagi' : `Hadiah #${gacha.items.length + 1}`,
                icon: isZonk ? '😭' : '🎁',
                imageUrl: '',
                color: isZonk ? '#475569' : palette[gacha.items.length % palette.length],
                isZonk,
                weight: isZonk ? 20 : 15
              };
              updateGachaConfig({ items: [...gacha.items, newItem] });
            };

            const isAuctionGacha = (gacha.mode || 'auction') === 'auction';
            const gachaTop1 = gacha.bids?.[0];

            return (
              <div className="space-y-5">
                {renderUrlBar('gacha', 'Mode Gacha Hadiah & Zonk')}

                {/* Kontrol Utama Gacha */}
                <div className="rounded-2xl border border-fuchsia-400/35 bg-gradient-to-br from-[#1b102d] via-[#0d1226] to-[#0b1022] p-5 shadow-xl">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="flex flex-wrap items-center gap-2 font-display text-lg font-bold text-white">
                        <Dices className="h-5 w-5 text-fuchsia-400" /> Kontrol Mode Gacha
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-black uppercase ${
                            gacha.status === 'spinning'
                              ? 'bg-amber-400 text-slate-950'
                              : isAuctionGacha && gacha.roundStatus === 'running'
                                ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50'
                                : gacha.enabled
                                  ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40'
                                  : 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/40'
                          }`}
                        >
                          {gacha.status === 'spinning'
                            ? 'TOP 1 SEDANG SPIN...'
                            : isAuctionGacha
                              ? gacha.roundStatus === 'running'
                                ? 'LELANG GACHA BERJALAN'
                                : gacha.roundStatus === 'paused'
                                  ? 'JEDA'
                                  : gacha.roundStatus === 'ended'
                                    ? 'FINISHED'
                                    : 'SIAP MULAI'
                              : gacha.enabled
                                ? 'MODE LANGSUNG: ON'
                                : 'NONAKTIF'}
                        </span>
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {isAuctionGacha
                          ? 'Penonton perang gift koin selama ronde berjalan — saat waktu habis (00:00), Top 1 otomatis memutar roda Gacha!'
                          : 'Setiap gift dengan jumlah koin sesuai aturan langsung memutar roda Gacha otomatis!'}
                      </p>
                    </div>

                    {/* Mode Switcher */}
                    <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-slate-950/80 p-1">
                      <button
                        type="button"
                        onClick={() => updateGachaConfig({ mode: 'auction' })}
                        className={`cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-extrabold transition ${
                          isAuctionGacha
                            ? 'bg-gradient-to-r from-amber-400 to-fuchsia-500 text-slate-950 shadow'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        🏆 Lelang (Top 1 Spin)
                      </button>
                      <button
                        type="button"
                        onClick={() => updateGachaConfig({ mode: 'instant' })}
                        className={`cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-extrabold transition ${
                          !isAuctionGacha
                            ? 'bg-cyan-400 text-slate-950 shadow'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        ⚡ Langsung Spin
                      </button>
                    </div>
                  </div>

                  {/* Action Buttons Row */}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {isAuctionGacha ? (
                      <>
                        {gacha.roundStatus === 'running' ? (
                          <button
                            type="button"
                            onClick={() => triggerGachaAction('pause-round')}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
                          >
                            <Pause className="h-4 w-4" /> Jeda Ronde
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => triggerGachaAction('start-round')}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
                          >
                            <Play className="h-4 w-4 fill-current" />
                            {gacha.roundStatus === 'paused'
                              ? 'Lanjutkan Ronde'
                              : gacha.roundStatus === 'ended'
                                ? 'Mulai Ronde Baru'
                                : 'Mulai Ronde Gacha'}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => triggerGachaAction('finish-round')}
                          disabled={!gachaTop1 && gacha.roundStatus !== 'running'}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-fuchsia-500 via-violet-500 to-amber-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trophy className="h-4 w-4" /> Akhiri &amp; Spin Top 1
                        </button>

                        <button
                          type="button"
                          onClick={() => triggerGachaAction('extend-round', { seconds: 15 })}
                          className="cursor-pointer rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-2.5 font-mono text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
                        >
                          +15d
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerGachaAction('extend-round', { seconds: 30 })}
                          className="cursor-pointer rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-2.5 font-mono text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
                        >
                          +30d
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => triggerGachaAction('toggle-enabled')}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                          gacha.enabled
                            ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/50 hover:bg-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/50 hover:bg-rose-500/30'
                        }`}
                      >
                        <Zap className="h-4 w-4" />
                        {gacha.enabled ? 'Pemicu Gift: ON' : 'Pemicu Gift: OFF'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        triggerGachaAction('spin', {
                          useTop1: Boolean(gachaTop1),
                          nickname: gachaTop1?.nickname || simName || 'Sultan_Rizky',
                          giftName: gachaTop1?.lastGiftName || simGiftName || 'Confetti',
                          coins: gachaTop1?.totalCoins || gacha.minCoins || 100
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-2.5 text-xs font-extrabold text-amber-200 transition hover:bg-amber-500/25"
                    >
                      <Dices className="h-4 w-4" /> Tes Spin{gachaTop1 ? ` (${gachaTop1.nickname})` : ''}
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerGachaAction('toggle-visibility')}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold ring-1 transition ${
                        gacha.visible
                          ? 'bg-cyan-500/15 text-cyan-200 ring-cyan-400/40 hover:bg-cyan-500/25'
                          : 'bg-white/5 text-slate-400 ring-white/15 hover:text-white'
                      }`}
                    >
                      {gacha.visible ? (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Tampil di OBS
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Disembunyikan
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerGachaAction('reset')}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-rose-500/15 px-3 py-2.5 text-xs font-bold text-rose-300 ring-1 ring-rose-400/30 hover:bg-rose-500/25"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset
                    </button>
                  </div>

                  {/* Quick Bid Test Bar for Auction-Gacha */}
                  {isAuctionGacha && (
                    <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                      <span className="text-[11px] font-bold text-amber-300">
                        Tes Bid Lelang Gacha:
                      </span>
                      {[
                        { name: 'Sultan_Rizky', gift: 'Confetti', label: 'Sultan_Rizky +100' },
                        { name: 'NadiaGaming', gift: 'Money Gun', label: 'NadiaGaming +500' },
                        { name: 'BangDimas99', gift: 'Galaxy', label: 'BangDimas +1.000' }
                      ].map((b) => (
                        <button
                          key={b.name}
                          type="button"
                          onClick={() =>
                            triggerSimulate({
                              type: 'gift',
                              nickname: b.name,
                              giftName: b.gift,
                              repeatCount: 1
                            })
                          }
                          className="cursor-pointer rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-200 transition hover:bg-amber-500/25"
                        >
                          {b.label} koin
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Quick Stats Strip */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-3.5 sm:grid-cols-4">
                    <div className="rounded-xl border border-white/10 bg-black/35 px-3 py-2">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Total Spin</div>
                      <div className="font-mono text-lg font-black text-white">
                        {gacha.stats?.totalSpins || 0}
                      </div>
                    </div>
                    <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/25 px-3 py-2">
                      <div className="text-[10px] font-bold text-emerald-300 uppercase">Dapat Hadiah</div>
                      <div className="font-mono text-lg font-black text-emerald-200">
                        {gacha.stats?.totalPrizes || 0}
                      </div>
                    </div>
                    <div className="rounded-xl border border-rose-400/25 bg-rose-950/25 px-3 py-2">
                      <div className="text-[10px] font-bold text-rose-300 uppercase">Kena Zonk</div>
                      <div className="font-mono text-lg font-black text-rose-200">
                        {gacha.stats?.totalZonks || 0}
                      </div>
                    </div>
                    <div className="rounded-xl border border-cyan-400/25 bg-cyan-950/25 px-3 py-2">
                      <div className="text-[10px] font-bold text-cyan-300 uppercase">Antrean Spin</div>
                      <div className="font-mono text-lg font-black text-cyan-200">
                        {gacha.queue.length}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pilih 4 Gaya Overlay Gacha */}
                <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-white">
                        Pilih Tampilan Overlay Gacha (4 Gaya)
                      </h3>
                      <p className="text-xs text-slate-400">
                        Ubah gaya secara real-time antara Roda Putar (Spin Wheel) atau Strip Horizontal (Case Opening).
                      </p>
                    </div>
                    <span className="rounded-full bg-fuchsia-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-fuchsia-200 ring-1 ring-fuchsia-400/30">
                      Aktif: {GACHA_THEMES.find((t) => t.id === normalizeGachaTheme(gacha.theme))?.name}
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {GACHA_THEMES.map((style) => {
                      const selected = normalizeGachaTheme(gacha.theme) === style.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => updateGachaConfig({ theme: style.id })}
                          className={`flex cursor-pointer flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                            selected
                              ? 'border-fuchsia-400 bg-fuchsia-500/15 shadow-[0_0_24px_rgba(217,70,239,0.25)]'
                              : 'border-white/10 bg-slate-950/60 hover:border-white/25 hover:bg-slate-900/80'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              {style.swatches.map((hex, i) => (
                                <span
                                  key={i}
                                  className="h-3.5 w-3.5 rounded-full ring-1 ring-white/25"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                selected ? 'bg-fuchsia-400 text-slate-950' : 'bg-white/10 text-slate-300'
                              }`}
                            >
                              {style.tag}
                            </span>
                          </div>
                          <div className="mt-2 font-display text-sm font-bold text-white">
                            {style.name}
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-slate-400">{style.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Preview + Settings */}
                <div
                  className={`grid gap-5 ${
                    normalizeGachaTheme(gacha.theme) === 'slot-reel'
                      ? 'grid-cols-1'
                      : 'xl:grid-cols-2'
                  }`}
                >
                  {/* Live OBS Preview */}
                  <div className="checkerboard-preview flex flex-col justify-between rounded-2xl border border-white/15 p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="rounded-md bg-black/50 px-2 py-1 font-mono text-[10px] text-fuchsia-300">
                        PREVIEW TRANSPARAN OBS — MODE GACHA
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          triggerSimulate({
                            type: 'gift',
                            nickname: simName || 'Sultan_Rizky',
                            giftName: 'Confetti',
                            repeatCount: Math.max(1, Math.ceil((gacha.minCoins || 100) / 100))
                          })
                        }
                        className="cursor-pointer rounded-lg bg-amber-400/20 px-2.5 py-1 text-[10px] font-bold text-amber-200 ring-1 ring-amber-400/40 hover:bg-amber-400/30"
                      >
                        🎁 Tes Gift Masuk ({Math.max(100, Math.ceil((gacha.minCoins || 100) / 100) * 100)} koin)
                      </button>
                    </div>
                    <div className="mx-auto w-full max-w-2xl">
                      <GachaWidget gacha={gacha} />
                    </div>
                  </div>

                  {/* Pengaturan Pemicu Koin */}
                  <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                    <h3 className="font-display text-base font-bold text-white">
                      Pengaturan Pemicu Koin &amp; Spin
                    </h3>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-400">
                        Judul Overlay Gacha
                      </label>
                      <input
                        type="text"
                        value={gacha.title}
                        onChange={(e) => updateGachaConfig({ title: e.target.value })}
                        placeholder="GACHA HADIAH LIVE"
                        className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-fuchsia-400"
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {isAuctionGacha && (
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-cyan-300">
                            Durasi Ronde Lelang Gacha (detik)
                          </label>
                          <input
                            type="number"
                            min={10}
                            max={3600}
                            value={gacha.durationSeconds ?? 60}
                            onChange={(e) =>
                              updateGachaConfig({
                                durationSeconds: Math.max(10, Number(e.target.value) || 60)
                              })
                            }
                            className="w-full rounded-xl border border-cyan-400/35 bg-slate-950 px-3.5 py-2 font-mono text-sm font-bold text-white"
                          />
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {[30, 60, 120, 180].map((sec) => (
                              <button
                                key={sec}
                                type="button"
                                onClick={() => updateGachaConfig({ durationSeconds: sec })}
                                className={`cursor-pointer rounded-md px-2 py-0.5 font-mono text-[10px] font-bold transition ${
                                  (gacha.durationSeconds ?? 60) === sec
                                    ? 'bg-cyan-400 text-slate-950'
                                    : 'bg-white/5 text-slate-300 hover:bg-white/15'
                                }`}
                              >
                                {sec}d
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-amber-300">
                          {isAuctionGacha ? 'Minimal Koin untuk Ikut Bid' : 'Jumlah Koin untuk 1x Spin'}
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={gacha.minCoins}
                          onChange={(e) =>
                            updateGachaConfig({ minCoins: Math.max(1, Number(e.target.value) || 1) })
                          }
                          className="w-full rounded-xl border border-amber-400/35 bg-slate-950 px-3.5 py-2 font-mono text-sm font-bold text-white"
                        />
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {[1, 10, 50, 100, 500, 1000].map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => updateGachaConfig({ minCoins: val })}
                              className={`cursor-pointer rounded-md px-2 py-0.5 font-mono text-[10px] font-bold transition ${
                                gacha.minCoins === val
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-white/5 text-slate-300 hover:bg-white/15'
                              }`}
                            >
                              {val}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className={isAuctionGacha ? 'sm:col-span-2' : ''}>
                        <label className="mb-1 block text-xs font-semibold text-slate-400">
                          Durasi Putar Roda ({(gacha.spinDurationMs / 1000).toFixed(1)} detik)
                        </label>
                        <input
                          type="range"
                          min={3000}
                          max={8000}
                          step={200}
                          value={gacha.spinDurationMs}
                          onChange={(e) =>
                            updateGachaConfig({ spinDurationMs: Number(e.target.value) })
                          }
                          className="mt-2 w-full accent-fuchsia-400"
                        />
                        <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                          <span>Cepat (3d)</span>
                          <span>Dramatis (8d)</span>
                        </div>
                      </div>
                    </div>

                    {!isAuctionGacha && (
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-400">
                          Aturan Pemicu Jumlah Koin
                        </label>
                        <div className="grid gap-2 sm:grid-cols-3">
                          {[
                            {
                              id: 'at_least' as const,
                              title: 'Minimal Koin (≥)',
                              desc: `Kirim ≥ ${gacha.minCoins} koin = 1x spin`
                            },
                            {
                              id: 'multi' as const,
                              title: 'Kelipatan (Multi)',
                              desc: `Tiap ${gacha.minCoins} koin = +1x spin`
                            },
                            {
                              id: 'exact' as const,
                              title: 'Tepat Sama (=)',
                              desc: `Harus pas ${gacha.minCoins} koin`
                            }
                          ].map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => updateGachaConfig({ triggerMode: m.id })}
                              className={`cursor-pointer rounded-xl border p-2.5 text-left transition ${
                                gacha.triggerMode === m.id
                                  ? 'border-fuchsia-400 bg-fuchsia-500/15 text-white'
                                  : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25'
                              }`}
                            >
                              <div className="text-xs font-extrabold">{m.title}</div>
                              <p className="mt-0.5 text-[10px] text-slate-400">{m.desc}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Editor Daftar Hadiah & Zonk */}
                <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-white">
                        Daftar Slot Hadiah &amp; Zonk ({gacha.items.length}/16 Slot)
                      </h3>
                      <p className="text-xs text-slate-400">
                        Atur nama hadiah/zonk, ikon, warna, dan bobot peluangnya. Persentase otomatis dihitung dari total bobot.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => addItem(false)}
                        disabled={gacha.items.length >= 16}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-500/20 px-3 py-2 text-xs font-bold text-emerald-200 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30 disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" /> Tambah Hadiah
                      </button>
                      <button
                        type="button"
                        onClick={() => addItem(true)}
                        disabled={gacha.items.length >= 16}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200 ring-1 ring-rose-400/40 hover:bg-rose-500/30 disabled:opacity-40"
                      >
                        <Skull className="h-3.5 w-3.5" /> Tambah Zonk
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {gachaUploadError && (
                      <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs font-semibold text-rose-200">
                        {gachaUploadError}
                      </div>
                    )}
                    {gacha.items.map((item, idx) => {
                      const pct =
                        totalWeight > 0
                          ? ((Math.max(1, Number(item.weight) || 1) / totalWeight) * 100).toFixed(1)
                          : '0';
                      const isUploadingThis = gachaUploadingId === item.id;
                      return (
                        <div
                          key={item.id}
                          className={`space-y-2 rounded-xl border p-3 ${
                            item.isZonk
                              ? 'border-rose-500/25 bg-slate-950/75'
                              : 'border-emerald-400/25 bg-slate-900/65'
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            {/* Preview Thumbnail (Custom Image or Emoji) */}
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.label}
                                referrerPolicy="no-referrer"
                                className="h-10 w-10 shrink-0 rounded-lg object-cover ring-2 ring-amber-400/50"
                              />
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-slate-950 text-xl">
                                {item.icon}
                              </div>
                            )}

                            <input
                              type="text"
                              value={item.icon}
                              maxLength={4}
                              onChange={(e) => updateItem(idx, { icon: e.target.value })}
                              className="w-11 rounded-lg border border-white/15 bg-slate-950 py-1.5 text-center text-base"
                              title="Emoji / Ikon cadangan"
                            />
                            <input
                              type="text"
                              value={item.label}
                              maxLength={40}
                              onChange={(e) => updateItem(idx, { label: e.target.value })}
                              className="min-w-[150px] flex-1 rounded-lg border border-white/15 bg-slate-950 px-3 py-1.5 text-xs font-bold text-white"
                              placeholder="Nama Hadiah / Zonk"
                            />

                            <button
                              type="button"
                              onClick={() =>
                                updateItem(idx, {
                                  isZonk: !item.isZonk,
                                  icon: !item.isZonk ? '💀' : '🎁'
                                })
                              }
                              className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-[11px] font-black uppercase transition ${
                                item.isZonk
                                  ? 'bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/45'
                                  : 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/45'
                              }`}
                            >
                              {item.isZonk ? '💀 ZONK' : '🎁 HADIAH'}
                            </button>

                            <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-slate-950 px-2 py-1">
                              <span className="text-[10px] text-slate-400">Bobot:</span>
                              <input
                                type="number"
                                min={1}
                                max={1000}
                                value={item.weight}
                                onChange={(e) =>
                                  updateItem(idx, {
                                    weight: Math.max(1, Number(e.target.value) || 1)
                                  })
                                }
                                className="w-12 bg-transparent text-center font-mono text-xs font-bold text-white outline-none"
                              />
                              <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                                {pct}%
                              </span>
                            </div>

                            <input
                              type="color"
                              value={item.color}
                              onChange={(e) => updateItem(idx, { color: e.target.value })}
                              className="h-8 w-8 cursor-pointer rounded border border-white/15 bg-transparent"
                              title="Warna Slice"
                            />

                            <button
                              type="button"
                              onClick={() => removeItem(idx)}
                              disabled={gacha.items.length <= 2}
                              className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300 disabled:opacity-30"
                              title="Hapus Slot"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          {/* Custom Prize Image Upload & URL Row */}
                          <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-2">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-fuchsia-400/40 bg-fuchsia-500/15 px-2.5 py-1.5 text-[11px] font-bold text-fuchsia-200 transition hover:bg-fuchsia-500/25">
                              <Upload className="h-3.5 w-3.5" />
                              {isUploadingThis ? 'Mengunggah...' : 'Upload Gambar Hadiah'}
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/gif"
                                className="hidden"
                                disabled={isUploadingThis}
                                onChange={(e) => {
                                  const f = e.target.files?.[0] || null;
                                  handleUploadGachaItemImage(item.id, f);
                                  e.target.value = '';
                                }}
                              />
                            </label>

                            <input
                              type="text"
                              value={item.imageUrl || ''}
                              onChange={(e) => updateItem(idx, { imageUrl: e.target.value })}
                              placeholder="Atau tempel URL gambar hadiah (https://...)"
                              className="min-w-[180px] flex-1 rounded-lg border border-white/10 bg-slate-950/90 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 placeholder:text-slate-500 outline-none focus:border-fuchsia-400"
                            />

                            {item.imageUrl && (
                              <button
                                type="button"
                                onClick={() => updateItem(idx, { imageUrl: '' })}
                                className="cursor-pointer rounded-lg bg-white/5 px-2 py-1.5 text-[10px] font-bold text-slate-300 hover:bg-rose-500/20 hover:text-rose-200"
                              >
                                Hapus Gambar
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Riwayat Hasil & Antrean Spin */}
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold text-white">
                        Riwayat Hasil Gacha ({gacha.history.length})
                      </h3>
                      {gacha.history.length > 0 && (
                        <button
                          type="button"
                          onClick={() => triggerGachaAction('clear-history')}
                          className="cursor-pointer text-[11px] font-bold text-rose-300 hover:underline"
                        >
                          Hapus Riwayat
                        </button>
                      )}
                    </div>

                    {gacha.history.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-white/10 py-8 text-center text-xs text-slate-400">
                        Belum ada hasil spin. Klik <strong>Tes Spin Sekarang</strong> atau kirim gift simulasi!
                      </div>
                    ) : (
                      <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                        {gacha.history.map((h) => (
                          <div
                            key={h.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              {h.itemImage ? (
                                <img
                                  src={h.itemImage}
                                  alt={h.itemLabel}
                                  referrerPolicy="no-referrer"
                                  className="h-8 w-8 shrink-0 rounded-lg object-cover ring-1 ring-white/25"
                                />
                              ) : (
                                <span className="text-lg">{h.itemIcon}</span>
                              )}
                              <div className="min-w-0">
                                <div className="truncate font-bold text-white">{h.nickname}</div>
                                <div className="truncate text-[11px] text-slate-300">
                                  {h.itemLabel}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-black uppercase ${
                                h.isZonk
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-emerald-500/20 text-emerald-300'
                              }`}
                            >
                              {h.isZonk ? 'ZONK' : 'HADIAH'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold text-white">
                        Antrean Spin Menunggu ({gacha.queue.length})
                      </h3>
                      {gacha.queue.length > 0 && (
                        <button
                          type="button"
                          onClick={() => triggerGachaAction('clear-queue')}
                          className="cursor-pointer text-[11px] font-bold text-amber-300 hover:underline"
                        >
                          Kosongkan Antrean
                        </button>
                      )}
                    </div>

                    {gacha.queue.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-white/10 py-8 text-center text-xs text-slate-400">
                        Tidak ada antrean. Jika banyak penonton kirim gift sekaligus, spin akan antre otomatis di sini.
                      </div>
                    ) : (
                      <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                        {gacha.queue.map((q, i) => (
                          <div
                            key={q.id}
                            className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] font-bold text-cyan-300">
                                #{i + 1}
                              </span>
                              <UserAvatar nickname={q.nickname} avatar={q.avatar} size="xs" />
                              <span className="font-bold text-white">{q.nickname}</span>
                            </div>
                            <span className="font-mono text-[11px] font-bold text-amber-300">
                              {q.coins.toLocaleString('id-ID')} koin
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* TAB 1.85: TEBAK-TEBAKAN LIVE (QUIZ) */}
          {activeTab === 'quiz' && room.quiz && (() => {
            const quiz = room.quiz;
            const answersDisplay =
              quizAnswersInput !== '' ? quizAnswersInput : (quiz.answers || []).join(', ');
            const bank = quiz.questionBank || [];

            const handleSaveCurrentToBank = () => {
              const qText = (quiz.question || '').trim();
              const ansList = (quiz.answers || []).filter(Boolean);
              if (!qText || ansList.length === 0) return;
              const newItem = {
                id: `qb-${Date.now()}`,
                category: 'Custom',
                question: qText,
                answers: ansList,
                hint: quiz.hint || '',
                imageUrl: quiz.imageUrl || ''
              };
              updateQuizConfig({ questionBank: [newItem, ...bank] });
            };

            return (
              <div className="space-y-5">
                {renderUrlBar('quiz', 'Tebak-Tebakan Live (Quiz)')}

                {/* Kontrol Utama Tebak-Tebakan */}
                <div className="rounded-2xl border border-cyan-400/35 bg-gradient-to-br from-[#101836] via-[#0e1228] to-[#0b1022] p-5 shadow-xl">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="flex flex-wrap items-center gap-2 font-display text-lg font-bold text-white">
                        <HelpCircle className="h-5 w-5 text-cyan-400" /> Kontrol Tebak-Tebakan Live
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-black uppercase ${
                            quiz.status === 'active'
                              ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50'
                              : quiz.status === 'answered'
                                ? 'bg-amber-400 text-slate-950'
                                : quiz.status === 'timeout'
                                  ? 'bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/45'
                                  : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {quiz.status === 'active'
                            ? 'MENUNGGU JAWABAN CHAT'
                            : quiz.status === 'answered'
                              ? `PEMENANG: ${quiz.winner?.nickname || '-'}`
                              : quiz.status === 'timeout'
                                ? 'FINISHED'
                                : 'SIAP MULAI'}
                        </span>
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Begitu ronde dimulai, viewer <strong>pertama</strong> yang mengetik jawaban
                        benar di chat TikTok LIVE langsung muncul <strong>foto profil &amp; namanya</strong> di overlay!
                      </p>
                    </div>
                  </div>

                  {quizMessage && (
                    <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs font-semibold text-rose-200">
                      {quizMessage}
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => triggerQuizAction('start')}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      {quiz.status === 'active' ? 'Mulai Ulang Soal Ini' : 'Mulai Tebak-Tebakan'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setQuizAnswersInput('');
                        triggerQuizAction('next-random', { autoStart: true });
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg transition hover:brightness-110"
                    >
                      <Shuffle className="h-4 w-4" /> Soal Acak &amp; Mulai
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerQuizAction('toggle-hint')}
                      disabled={!quiz.hint}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold ring-1 transition disabled:opacity-40 ${
                        quiz.showHint
                          ? 'bg-amber-400/25 text-amber-200 ring-amber-400/60'
                          : 'bg-white/5 text-slate-200 ring-white/15 hover:bg-white/10'
                      }`}
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      {quiz.showHint ? 'Petunjuk: TAMPIL' : 'Buka Petunjuk'}
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerQuizAction('reveal')}
                      disabled={quiz.status !== 'active'}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-fuchsia-600/80 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-fuchsia-500 disabled:opacity-40"
                    >
                      <Check className="h-3.5 w-3.5" /> Tampilkan Jawaban
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerQuizAction('toggle-visibility')}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold ring-1 transition ${
                        quiz.visible
                          ? 'bg-cyan-500/15 text-cyan-200 ring-cyan-400/40 hover:bg-cyan-500/25'
                          : 'bg-white/5 text-slate-400 ring-white/15 hover:text-white'
                      }`}
                    >
                      {quiz.visible ? (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Tampil di OBS
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Disembunyikan
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerQuizAction('reset')}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-rose-500/15 px-3 py-2.5 text-xs font-bold text-rose-300 ring-1 ring-rose-400/30 hover:bg-rose-500/25"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset
                    </button>
                  </div>

                  {/* Quick Test Bar */}
                  <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                    <span className="text-[11px] font-bold text-cyan-300">
                      Tes Chat Penonton:
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        triggerSimulate({
                          type: 'chat',
                          nickname: 'RafiLive',
                          comment: 'Hmm kayaknya gajah bang?'
                        })
                      }
                      className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-white/15"
                    >
                      💬 Tes Jawaban Salah
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        triggerSimulate({
                          type: 'chat',
                          nickname: simName || 'Sultan_Rizky',
                          comment: `Jawabannya ${quiz.answers?.[0] || 'benar'} bang!`
                        })
                      }
                      className="cursor-pointer rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/30"
                    >
                      ✅ Tes Jawaban Benar (Munculkan Profil Pemenang!)
                    </button>
                  </div>
                </div>

                {/* Pilih 4 Gaya Tampilan Overlay */}
                <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-white">
                        Pilih Desain Overlay Tebak-Tebakan (4 Gaya)
                      </h3>
                      <p className="text-xs text-slate-400">
                        Langsung berubah real-time di OBS &amp; TikTok LIVE Studio tanpa refresh.
                      </p>
                    </div>
                    <span className="rounded-full bg-cyan-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-cyan-200 ring-1 ring-cyan-400/30">
                      Aktif: {QUIZ_THEMES.find((t) => t.id === normalizeQuizTheme(quiz.theme))?.name}
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {QUIZ_THEMES.map((style) => {
                      const selected = normalizeQuizTheme(quiz.theme) === style.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => updateQuizConfig({ theme: style.id })}
                          className={`flex cursor-pointer flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                            selected
                              ? 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_24px_rgba(34,211,238,0.22)]'
                              : 'border-white/10 bg-slate-950/60 hover:border-white/25 hover:bg-slate-900/80'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              {style.swatches.map((hex, i) => (
                                <span
                                  key={i}
                                  className="h-3.5 w-3.5 rounded-full ring-1 ring-white/25"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                selected ? 'bg-cyan-400 text-slate-950' : 'bg-white/10 text-slate-300'
                              }`}
                            >
                              {style.tag}
                            </span>
                          </div>
                          <div className="mt-2 font-display text-sm font-bold text-white">
                            {style.name}
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-slate-400">{style.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Preview + Form Buat Soal */}
                <div className="grid gap-5 xl:grid-cols-2">
                  {/* Live Preview Transparan OBS */}
                  <div className="checkerboard-preview flex flex-col justify-between rounded-2xl border border-white/15 p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="rounded-md bg-black/50 px-2 py-1 font-mono text-[10px] text-cyan-300">
                        PREVIEW TRANSPARAN OBS — TEBAK-TEBAKAN
                      </span>
                      <span className="font-mono text-[10px] text-amber-300">
                        Jawaban rahasia: {(quiz.answers || []).join(' / ')}
                      </span>
                    </div>
                    <div className="mx-auto w-full max-w-xl">
                      <QuizWidget quiz={quiz} />
                    </div>
                  </div>

                  {/* Form Editor Soal */}
                  <div className="space-y-3.5 rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-white">
                        Buat / Edit Soal Tebak-Tebakan
                      </h3>
                      <button
                        type="button"
                        onClick={handleSaveCurrentToBank}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1 text-[11px] font-bold text-cyan-200 ring-1 ring-white/15 hover:bg-white/10"
                      >
                        <Plus className="h-3.5 w-3.5" /> Simpan ke Bank Soal
                      </button>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-400">
                        Judul Overlay
                      </label>
                      <input
                        type="text"
                        value={quiz.title}
                        onChange={(e) => updateQuizConfig({ title: e.target.value })}
                        placeholder="TEBAK-TEBAKAN LIVE"
                        className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2 text-sm font-semibold text-white outline-none focus:border-cyan-400"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-400">
                        Pertanyaan Tebak-Tebakan
                      </label>
                      <textarea
                        rows={2}
                        value={quiz.question}
                        onChange={(e) => updateQuizConfig({ question: e.target.value })}
                        placeholder="Tulis pertanyaan di sini..."
                        className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2 text-sm font-semibold text-white outline-none focus:border-cyan-400"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-emerald-300">
                        Jawaban Benar (pisahkan beberapa variasi dengan koma)
                      </label>
                      <input
                        type="text"
                        value={answersDisplay}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setQuizAnswersInput(raw);
                          const parsed = raw
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean);
                          if (parsed.length > 0) {
                            updateQuizConfig({ answers: parsed });
                          }
                        }}
                        onBlur={() => setQuizAnswersInput('')}
                        placeholder="Contoh: semut, semute"
                        className="w-full rounded-xl border border-emerald-400/40 bg-slate-950 px-3.5 py-2 font-mono text-sm font-bold text-emerald-200 outline-none focus:border-emerald-400"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-400">
                        Petunjuk / Hint (opsional — tidak tampil sampai tombol Buka Petunjuk ditekan)
                      </label>
                      <input
                        type="text"
                        value={quiz.hint}
                        onChange={(e) => updateQuizConfig({ hint: e.target.value })}
                        placeholder="Contoh: Dimulai dari huruf S..."
                        className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white outline-none focus:border-amber-400"
                      />
                    </div>

                    {/* Upload Gambar Soal (Tebak Gambar) */}
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-400">
                        Gambar Soal Opsional (untuk Mode Tebak Gambar / Logo)
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25">
                          <Upload className="h-3.5 w-3.5" />
                          {quizImageUploading ? 'Mengunggah...' : 'Upload Gambar Soal'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            className="hidden"
                            disabled={quizImageUploading}
                            onChange={(e) => {
                              const f = e.target.files?.[0] || null;
                              handleUploadQuizImage(f);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        <input
                          type="text"
                          value={quiz.imageUrl || ''}
                          onChange={(e) => updateQuizConfig({ imageUrl: e.target.value })}
                          placeholder="Atau tempel URL gambar..."
                          className="min-w-[160px] flex-1 rounded-xl border border-white/15 bg-slate-950 px-3 py-2 font-mono text-[11px] text-slate-200"
                        />
                        {quiz.imageUrl && (
                          <button
                            type="button"
                            onClick={() => updateQuizConfig({ imageUrl: '' })}
                            className="cursor-pointer rounded-xl bg-rose-500/15 px-2.5 py-2 text-[11px] font-bold text-rose-300 hover:bg-rose-500/25"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-400">
                          Timer Soal (detik, 0 = tanpa batas)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={600}
                          value={quiz.durationSeconds}
                          onChange={(e) =>
                            updateQuizConfig({
                              durationSeconds: Math.max(0, Number(e.target.value) || 0)
                            })
                          }
                          className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 font-mono text-sm text-white"
                        />
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {[
                            { v: 0, l: 'Off' },
                            { v: 30, l: '30d' },
                            { v: 60, l: '60d' },
                            { v: 90, l: '90d' },
                            { v: 120, l: '2m' }
                          ].map((p) => (
                            <button
                              key={p.v}
                              type="button"
                              onClick={() => updateQuizConfig({ durationSeconds: p.v })}
                              className={`cursor-pointer rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                                quiz.durationSeconds === p.v
                                  ? 'bg-cyan-400 text-slate-950'
                                  : 'bg-white/5 text-slate-300 hover:bg-white/15'
                              }`}
                            >
                              {p.l}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-400">
                          Cara Deteksi Chat Jawaban
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateQuizConfig({ matchMode: 'contains' })}
                            className={`cursor-pointer rounded-xl border p-2 text-left text-[11px] font-bold ${
                              quiz.matchMode === 'contains'
                                ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                                : 'border-white/10 bg-slate-950 text-slate-400'
                            }`}
                          >
                            Mengandung Kata
                            <div className="mt-0.5 text-[9px] font-normal opacity-80">
                              Fleksibel (disarankan)
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => updateQuizConfig({ matchMode: 'exact' })}
                            className={`cursor-pointer rounded-xl border p-2 text-left text-[11px] font-bold ${
                              quiz.matchMode === 'exact'
                                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                                : 'border-white/10 bg-slate-950 text-slate-400'
                            }`}
                          >
                            Persis Sama
                            <div className="mt-0.5 text-[9px] font-normal opacity-80">
                              Harus 100% tepat
                            </div>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bank Soal Siap Pakai & Klasemen Juara */}
                <div className="grid gap-5 lg:grid-cols-12">
                  <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5 lg:col-span-7">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold text-white">
                        Bank Soal Siap Pakai ({bank.length} Soal)
                      </h3>
                      <span className="text-[11px] text-slate-400">
                        Klik soal untuk langsung dimainkan
                      </span>
                    </div>
                    <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                      {bank.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/70 p-2.5 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[9px] font-bold text-cyan-300 uppercase">
                              {item.category}
                            </span>
                            <div className="mt-1 font-bold text-white">{item.question}</div>
                            <div className="mt-0.5 font-mono text-[10px] text-emerald-300">
                              Jawaban: {item.answers.join(', ')}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setQuizAnswersInput('');
                              triggerQuizAction('start', {
                                question: item.question,
                                answers: item.answers,
                                hint: item.hint || '',
                                imageUrl: item.imageUrl || ''
                              });
                            }}
                            className="shrink-0 cursor-pointer rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-200 ring-1 ring-emerald-400/40 hover:bg-emerald-500/35"
                          >
                            ▶ Pakai &amp; Mulai
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5 lg:col-span-5">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold text-white">
                        Klasemen Juara Tebak-Tebakan ({quiz.leaderboard?.length || 0})
                      </h3>
                      {(quiz.leaderboard?.length || 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => triggerQuizAction('reset-leaderboard')}
                          className="cursor-pointer text-[11px] font-bold text-rose-300 hover:underline"
                        >
                          Reset Klasemen
                        </button>
                      )}
                    </div>

                    {!quiz.leaderboard || quiz.leaderboard.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-white/10 py-10 text-center text-xs text-slate-400">
                        Belum ada pemenang. Mulai soal lalu viewer pertama yang jawab benar di chat
                        akan langsung tampil profilnya!
                      </div>
                    ) : (
                      <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                        {quiz.leaderboard.map((entry, idx) => (
                          <div
                            key={entry.uniqueId}
                            className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-display text-xs font-black ${
                                  idx === 0
                                    ? 'bg-amber-400 text-slate-950'
                                    : idx === 1
                                      ? 'bg-slate-200 text-slate-950'
                                      : idx === 2
                                        ? 'bg-orange-400 text-slate-950'
                                        : 'bg-slate-800 text-slate-200'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <UserAvatar nickname={entry.nickname} avatar={entry.avatar} size="xs" />
                              <div className="min-w-0">
                                <div className="truncate font-bold text-white">{entry.nickname}</div>
                                {entry.fastestMs > 0 && (
                                  <div className="font-mono text-[10px] text-slate-400">
                                    Tercepat: {(entry.fastestMs / 1000).toFixed(1)}d
                                  </div>
                                )}
                              </div>
                            </div>
                            <span className="shrink-0 rounded-lg bg-amber-400/20 px-2 py-0.5 font-mono text-xs font-black text-amber-200">
                              {entry.wins} menang
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* TAB 1.9: SONG REQUEST YOUTUBE MUSIC (!play) */}
          {activeTab === 'music' && room.music && (
            <div className="space-y-5">
              {renderUrlBar('music', 'Now Playing YouTube Music (!play)')}

              {/* Request Bar & Player */}
              <div className="rounded-2xl border border-fuchsia-500/35 bg-gradient-to-br from-[#1d0f2e] via-[#111228] to-[#0b1022] p-5 shadow-xl">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                      <Music className="h-5 w-5 text-fuchsia-400" /> Song Request YouTube Music (
                      <code className="text-cyan-300">{room.music.command}</code>)
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Penonton TikTok LIVE cukup mengetik{' '}
                      <code className="rounded bg-white/10 px-1.5 py-0.5 text-cyan-200">
                        {room.music.command} judul lagu
                      </code>{' '}
                      atau menempel link YouTube / YouTube Music di kolom komentar!
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => triggerMusicAction('toggle-play')}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow hover:brightness-110"
                    >
                      {room.music.isPlaying ? (
                        <>
                          <Pause className="h-3.5 w-3.5" /> Jeda
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" /> Putar
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerMusicAction('next')}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-fuchsia-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-fuchsia-500"
                    >
                      <SkipForward className="h-3.5 w-3.5" /> Skip Lagu
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerMusicAction('clear')}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-300 ring-1 ring-rose-400/30 hover:bg-rose-500/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Kosongkan
                    </button>
                  </div>
                </div>

                {/* Manual !play Request Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleMusicRequest(musicQuery, 'Host');
                  }}
                  className="mt-4 flex flex-col gap-2.5 sm:flex-row"
                >
                  <div className="relative flex-1">
                    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono text-xs font-bold text-cyan-400">
                      {room.music.command}
                    </span>
                    <input
                      type="text"
                      value={musicQuery}
                      onChange={(e) => setMusicQuery(e.target.value)}
                      placeholder="Ketik judul lagu atau tempel link YouTube Music..."
                      className="w-full rounded-xl border border-white/15 bg-slate-950/85 py-2.5 pr-4 pl-16 text-sm font-semibold text-white placeholder-slate-500 outline-none focus:border-fuchsia-400"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={musicSearching}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-violet-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
                  >
                    <Music className="h-4 w-4" />
                    {musicSearching ? 'Mencari di YouTube...' : 'Putar / Antrekan'}
                  </button>
                </form>

                {musicMessage && (
                  <div
                    className={`mt-2.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                      musicMessage.type === 'ok'
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                        : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                    }`}
                  >
                    {musicMessage.text}
                  </div>
                )}

                {/* Quick Test !play Buttons */}
                <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                  <span className="text-[11px] font-bold text-fuchsia-300">Tes Cepat !play:</span>
                  {[
                    'Tulus Hati-Hati di Jalan',
                    'Alan Walker Faded',
                    'Mahalini Sial',
                    'Lofi Hip Hop Beats'
                  ].map((song) => (
                    <button
                      key={song}
                      type="button"
                      disabled={musicSearching}
                      onClick={() => handleMusicRequest(song, simName || 'Penonton')}
                      className="cursor-pointer rounded-lg border border-fuchsia-400/30 bg-fuchsia-500/10 px-2.5 py-1 text-[11px] font-bold text-fuchsia-200 transition hover:bg-fuchsia-500/25 disabled:opacity-50"
                    >
                      !play {song}
                    </button>
                  ))}
                </div>
              </div>

              {/* Volume + Queue */}
              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-4">
                  <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                    <h3 className="font-display text-sm font-bold text-white">
                      Kontrol Audio Player
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Video YouTube di atas tetap memutar lagu di latar belakang meskipun Anda
                      pindah ke tab Lelang Koin atau Mode Eliminasi.
                    </p>
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                        <Volume2 className="h-4 w-4 text-fuchsia-400" /> Volume Player (
                        {room.music.volume}%)
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={room.music.volume}
                        onChange={(e) =>
                          updateMusicConfig({ volume: Number(e.target.value) })
                        }
                        className="w-40 accent-fuchsia-400"
                      />
                    </div>
                  </div>
                </div>

                {/* Antrean Lagu */}
                <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                      <ListMusic className="h-4 w-4 text-cyan-400" /> Antrean Lagu (
                      {room.music.queue.length})
                    </h3>
                  </div>

                  {room.music.currentTrack && (
                    <div className="mb-3 rounded-xl border border-fuchsia-400/45 bg-fuchsia-500/15 p-3">
                      <div className="text-[10px] font-black tracking-wider text-fuchsia-300 uppercase">
                        ▶ Sedang Diputar
                      </div>
                      <div className="mt-1.5 flex items-center gap-2.5">
                        <img
                          src={room.music.currentTrack.thumbnail}
                          alt={room.music.currentTrack.title}
                          className="h-10 w-14 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-extrabold text-white">
                            {room.music.currentTrack.title}
                          </div>
                          <div className="truncate text-[10px] text-slate-300">
                            {room.music.currentTrack.artist} • Req:{' '}
                            <strong className="text-cyan-300">
                              {room.music.currentTrack.requestedBy}
                            </strong>
                          </div>
                        </div>
                        <span className="font-mono text-[10px] font-bold text-slate-300">
                          {room.music.currentTrack.durationText}
                        </span>
                      </div>
                    </div>
                  )}

                  {room.music.queue.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/10 py-8 text-center text-xs text-slate-400">
                      Antrean kosong. Penonton bisa ketik{' '}
                      <code className="text-cyan-300">{room.music.command} judul lagu</code> di
                      chat live!
                    </div>
                  ) : (
                    <div className="max-h-[290px] space-y-2 overflow-y-auto pr-1">
                      {room.music.queue.map((trk, idx) => (
                        <div
                          key={trk.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/70 p-2 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="font-mono text-[10px] font-bold text-slate-400">
                              #{idx + 1}
                            </span>
                            <img
                              src={trk.thumbnail}
                              alt={trk.title}
                              className="h-8 w-11 shrink-0 rounded object-cover"
                            />
                            <div className="min-w-0">
                              <div className="truncate font-bold text-white">{trk.title}</div>
                              <div className="truncate text-[10px] text-slate-400">
                                {trk.durationText} • Req: {trk.requestedBy}
                              </div>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            {idx > 0 && (
                              <button
                                type="button"
                                onClick={() => triggerMusicAction('promote', trk.id)}
                                className="cursor-pointer rounded-lg bg-white/5 p-1.5 text-slate-300 hover:bg-cyan-500/20 hover:text-cyan-200"
                                title="Putar berikutnya (#1)"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => triggerMusicAction('remove', trk.id)}
                              className="cursor-pointer rounded-lg bg-white/5 p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                              title="Hapus dari antrean"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Overlay Preview & Settings */}
              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                  <h3 className="font-display text-base font-bold text-white">
                    Pengaturan !play & Gaya Overlay
                  </h3>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                        Perintah Chat
                      </label>
                      <input
                        type="text"
                        value={room.music.command}
                        onChange={(e) => updateMusicConfig({ command: e.target.value })}
                        className="w-full rounded-xl border border-white/15 bg-slate-950 px-2.5 py-2 font-mono text-xs text-cyan-300"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                        Maks Antrean
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={room.music.maxQueueLength}
                        onChange={(e) =>
                          updateMusicConfig({
                            maxQueueLength: Math.max(1, Number(e.target.value) || 25)
                          })
                        }
                        className="w-full rounded-xl border border-white/15 bg-slate-950 px-2.5 py-2 font-mono text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                        Maks / User
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={room.music.maxPerUser}
                        onChange={(e) =>
                          updateMusicConfig({
                            maxPerUser: Math.max(1, Number(e.target.value) || 3)
                          })
                        }
                        className="w-full rounded-xl border border-white/15 bg-slate-950 px-2.5 py-2 font-mono text-xs text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-400">
                      Gaya Overlay Now Playing
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'vinyl', label: 'Vinyl Neon' },
                          { id: 'glass', label: 'Glass Card' },
                          { id: 'compact', label: 'Compact Pill' }
                        ] as const
                      ).map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => updateMusicConfig({ overlayTheme: st.id })}
                          className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold ${
                            room.music?.overlayTheme === st.id
                              ? 'border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-200'
                              : 'border-white/10 bg-slate-950/60 text-slate-300'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-xs font-semibold text-slate-200">
                      <span>Aktifkan !play Chat</span>
                      <input
                        type="checkbox"
                        checked={room.music.allowChatRequest}
                        onChange={(e) =>
                          updateMusicConfig({ allowChatRequest: e.target.checked })
                        }
                        className="h-4 w-4 accent-fuchsia-400"
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-xs font-semibold text-slate-200">
                      <span>Tampilkan Antrean</span>
                      <input
                        type="checkbox"
                        checked={room.music.showQueueCount}
                        onChange={(e) =>
                          updateMusicConfig({ showQueueCount: e.target.checked })
                        }
                        className="h-4 w-4 accent-fuchsia-400"
                      />
                    </label>
                  </div>
                </div>

                <div className="checkerboard-preview flex flex-col justify-between rounded-2xl border border-white/15 p-5">
                  <div className="mb-3 font-mono text-[10px] text-fuchsia-300">
                    PREVIEW OVERLAY NOW PLAYING (OBS / TIKTOK STUDIO)
                  </div>
                  <NowPlayingWidget music={room.music} />
                  <p className="mt-3 text-[11px] text-slate-400">
                    Tip: Audio lagu diputar otomatis dari Dashboard ini agar tidak menggema. Jika
                    ingin audio keluar dari link OBS, tambahkan <code>?audio=1</code> di akhir URL.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CHAT BOX OVERLAY */}
          {activeTab === 'chat' && (
            <div className="space-y-5">
              {renderUrlBar('chat', 'Chat Box')}

              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                  <h3 className="font-display text-base font-bold text-white">
                    Pengaturan Chat Overlay
                  </h3>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-400">
                      Tema Visual
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['cyber', 'neon', 'glass', 'minimal'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => updateOverlay('chat', { theme: t })}
                          className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold capitalize transition ${
                            room.overlays.chat.theme === t
                              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                              : 'border-white/10 bg-slate-900/60 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-400">
                        Ukuran Font ({room.overlays.chat.fontSize}px)
                      </label>
                      <input
                        type="range"
                        min={12}
                        max={24}
                        value={room.overlays.chat.fontSize}
                        onChange={(e) =>
                          updateOverlay('chat', { fontSize: Number(e.target.value) })
                        }
                        className="w-full accent-cyan-400"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-400">
                        Maksimal Pesan ({room.overlays.chat.maxMessages})
                      </label>
                      <input
                        type="range"
                        min={3}
                        max={15}
                        value={room.overlays.chat.maxMessages}
                        onChange={(e) =>
                          updateOverlay('chat', { maxMessages: Number(e.target.value) })
                        }
                        className="w-full accent-cyan-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Warna Aksen Nama
                    </label>
                    <div className="flex items-center gap-2">
                      {['#06b6d4', '#a855f7', '#ec4899', '#10b981', '#f59e0b'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateOverlay('chat', { accentColor: c })}
                          className={`h-7 w-7 cursor-pointer rounded-full ring-2 ${
                            room.overlays.chat.accentColor === c
                              ? 'ring-white scale-110'
                              : 'ring-transparent'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                      <input
                        type="color"
                        value={room.overlays.chat.accentColor}
                        onChange={(e) => updateOverlay('chat', { accentColor: e.target.value })}
                        className="h-7 w-9 cursor-pointer rounded bg-transparent"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    {[
                      { key: 'showAvatar', label: 'Tampilkan Avatar Penonton' },
                      { key: 'showBadges', label: 'Tampilkan Badge MOD & SUB' },
                      { key: 'showTimestamp', label: 'Tampilkan Jam Komentar' }
                    ].map((opt) => (
                      <label
                        key={opt.key}
                        className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-200"
                      >
                        <span>{opt.label}</span>
                        <input
                          type="checkbox"
                          checked={
                            room.overlays.chat[
                              opt.key as 'showAvatar' | 'showBadges' | 'showTimestamp'
                            ]
                          }
                          onChange={(e) =>
                            updateOverlay('chat', { [opt.key]: e.target.checked })
                          }
                          className="h-4 w-4 accent-cyan-400"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Live Checkerboard Preview */}
                <div className="checkerboard-preview flex flex-col justify-between rounded-2xl border border-white/15 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="rounded-md bg-black/50 px-2 py-1 font-mono text-[10px] text-slate-300">
                      PREVIEW TRANSPARAN OBS
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        triggerSimulate({
                          type: 'chat',
                          nickname: simName,
                          comment: simComment,
                          isModerator: simMod,
                          isSubscriber: simSub
                        })
                      }
                      className="cursor-pointer rounded-lg bg-cyan-500/20 px-2.5 py-1 text-[11px] font-bold text-cyan-200 ring-1 ring-cyan-400/40 hover:bg-cyan-500/30"
                    >
                      + Tes Chat
                    </button>
                  </div>
                  <ChatBoxWidget events={room.recentEvents} config={room.overlays.chat} />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: GOAL TRACKER */}
          {activeTab === 'goal' && (
            <div className="space-y-5">
              {renderUrlBar('goal', 'Goal Tracker')}

              <div className="checkerboard-preview rounded-2xl border border-white/15 p-6">
                <div className="mb-3 font-mono text-[10px] text-slate-400">
                  PREVIEW TRANSPARAN OBS (OTOMATIS BERTAMBAH SAAT EVENT MASUK)
                </div>
                <div className="mx-auto max-w-lg">
                  <GoalTrackerWidget config={room.overlays.goal} />
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-white">
                    Konfigurasi Goal Tracker
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleReset('goal')}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-300 ring-1 ring-rose-400/30 hover:bg-rose-500/25"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset ke 0
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Judul Target
                    </label>
                    <input
                      type="text"
                      value={room.overlays.goal.title}
                      onChange={(e) => updateOverlay('goal', { title: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-violet-400"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Sumber Hitungan Otomatis
                    </label>
                    <select
                      value={room.overlays.goal.metric}
                      onChange={(e) =>
                        updateOverlay('goal', {
                          metric: e.target.value as 'coins' | 'followers' | 'likes'
                        })
                      }
                      className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-violet-400"
                    >
                      <option value="coins">Koin Gift TikTok</option>
                      <option value="followers">Followers Baru</option>
                      <option value="likes">Likes Live</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Gaya Bar
                    </label>
                    <select
                      value={room.overlays.goal.theme}
                      onChange={(e) =>
                        updateOverlay('goal', {
                          theme: e.target.value as 'gradient' | 'neon' | 'solid'
                        })
                      }
                      className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-violet-400"
                    >
                      <option value="gradient">Gradient Glow</option>
                      <option value="neon">Neon Border</option>
                      <option value="solid">Solid Minimal</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Nilai Saat Ini
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={room.overlays.goal.current}
                      onChange={(e) =>
                        updateOverlay('goal', { current: Math.max(0, Number(e.target.value)) })
                      }
                      className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2 text-sm font-mono text-white outline-none focus:border-violet-400"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Target Akhir
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={room.overlays.goal.target}
                      onChange={(e) =>
                        updateOverlay('goal', { target: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2 text-sm font-mono text-white outline-none focus:border-violet-400"
                    />
                  </div>

                  <div className="flex items-center gap-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-400">
                        Warna 1
                      </label>
                      <input
                        type="color"
                        value={room.overlays.goal.accentColor}
                        onChange={(e) => updateOverlay('goal', { accentColor: e.target.value })}
                        className="h-9 w-16 cursor-pointer rounded bg-transparent"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-400">
                        Warna 2
                      </label>
                      <input
                        type="color"
                        value={room.overlays.goal.secondaryColor}
                        onChange={(e) => updateOverlay('goal', { secondaryColor: e.target.value })}
                        className="h-9 w-16 cursor-pointer rounded bg-transparent"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: TOP GIFTER LEADERBOARD */}
          {activeTab === 'leaderboard' && (
            <div className="space-y-5">
              {renderUrlBar('leaderboard', 'Top Gifter')}

              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-white">
                      Pengaturan Top Gifter
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleReset('leaderboard')}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-xs font-bold text-rose-300 ring-1 ring-rose-400/30 hover:bg-rose-500/25"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset Papan
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Judul Leaderboard
                    </label>
                    <input
                      type="text"
                      value={room.overlays.leaderboard.title}
                      onChange={(e) => updateOverlay('leaderboard', { title: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-400">
                      Tema Papan Peringkat
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['cyber', 'gold', 'minimal'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => updateOverlay('leaderboard', { theme: t })}
                          className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold capitalize ${
                            room.overlays.leaderboard.theme === t
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-white/10 bg-slate-900/60 text-slate-300'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Jumlah Peringkat Ditampilkan ({room.overlays.leaderboard.maxItems})
                    </label>
                    <input
                      type="range"
                      min={3}
                      max={10}
                      value={room.overlays.leaderboard.maxItems}
                      onChange={(e) =>
                        updateOverlay('leaderboard', { maxItems: Number(e.target.value) })
                      }
                      className="w-full accent-amber-400"
                    />
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2.5 text-xs font-medium text-slate-200">
                    <span>Tampilkan Jumlah Koin</span>
                    <input
                      type="checkbox"
                      checked={room.overlays.leaderboard.showCoins}
                      onChange={(e) =>
                        updateOverlay('leaderboard', { showCoins: e.target.checked })
                      }
                      className="h-4 w-4 accent-amber-400"
                    />
                  </label>
                </div>

                <div className="checkerboard-preview rounded-2xl border border-white/15 p-5">
                  <div className="mb-3 font-mono text-[10px] text-slate-400">
                    PREVIEW TRANSPARAN OBS
                  </div>
                  <TopGifterWidget
                    leaderboard={room.leaderboard}
                    config={room.overlays.leaderboard}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ALERT GIFT, FOLLOW & TTS */}
          {activeTab === 'alert' && (
            <div className="space-y-5">
              {renderUrlBar('alert', 'Alert Gift & Follow')}

              <div className="checkerboard-preview flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-white/15 p-6">
                {previewAlert ? (
                  <AlertPopupWidget event={previewAlert} config={room.overlays.alert} />
                ) : (
                  <div className="text-center">
                    <Sparkles className="mx-auto h-8 w-8 text-fuchsia-400/70" />
                    <p className="mt-2 text-xs font-semibold text-slate-300">
                      Preview Pop-Up Alert Gift & Follow
                    </p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          triggerSimulate({
                            type: 'gift',
                            nickname: simName,
                            giftName: simGiftName,
                            repeatCount: simRepeat
                          });
                        }}
                        className="cursor-pointer rounded-xl bg-gradient-to-r from-amber-500 to-pink-500 px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:brightness-110"
                      >
                        🎁 Tes Alert Gift
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerSimulate({ type: 'follow', nickname: simName });
                        }}
                        className="cursor-pointer rounded-xl bg-pink-500/20 px-4 py-2 text-xs font-bold text-pink-200 ring-1 ring-pink-400/40 hover:bg-pink-500/30"
                      >
                        💖 Tes Alert Follow
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                <h3 className="mb-4 font-display text-base font-bold text-white">
                  Pengaturan Notifikasi Alert Gift & Follow
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Minimal Koin untuk Trigger Alert
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={room.overlays.alert.minCoins}
                      onChange={(e) =>
                        updateOverlay('alert', { minCoins: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2 text-sm font-mono text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Durasi Tampil ({room.overlays.alert.durationSeconds} detik)
                    </label>
                    <input
                      type="range"
                      min={2}
                      max={12}
                      value={room.overlays.alert.durationSeconds}
                      onChange={(e) =>
                        updateOverlay('alert', { durationSeconds: Number(e.target.value) })
                      }
                      className="w-full accent-fuchsia-400"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Warna Border Alert
                    </label>
                    <input
                      type="color"
                      value={room.overlays.alert.accentColor}
                      onChange={(e) => updateOverlay('alert', { accentColor: e.target.value })}
                      className="h-9 w-full cursor-pointer rounded bg-transparent"
                    />
                  </div>

                  <div className="flex items-end">
                    <div className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-[11px] text-slate-400">
                      Audio Alert & TTS dinonaktifkan (mode senyap sesuai pengaturan).
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Template Teks Gift (Variabel: {'{user}'}, {'{count}'}, {'{gift}'}, {'{coins}'})
                    </label>
                    <input
                      type="text"
                      value={room.overlays.alert.giftTemplate}
                      onChange={(e) => updateOverlay('alert', { giftTemplate: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white"
                    />
                  </div>

                  <div className="sm:col-span-2 grid grid-cols-3 gap-2.5">
                    {[
                      { key: 'showGiftAlerts', label: 'Alert Gift' },
                      { key: 'showFollowAlerts', label: 'Alert Follow' },
                      { key: 'showShareAlerts', label: 'Alert Share' }
                    ].map((opt) => (
                      <label
                        key={opt.key}
                        className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-xs font-semibold text-slate-200"
                      >
                        <span>{opt.label}</span>
                        <input
                          type="checkbox"
                          checked={
                            room.overlays.alert[
                              opt.key as
                                | 'showGiftAlerts'
                                | 'showFollowAlerts'
                                | 'showShareAlerts'
                            ]
                          }
                          onChange={(e) =>
                            updateOverlay('alert', { [opt.key]: e.target.checked })
                          }
                          className="h-4 w-4 accent-fuchsia-400"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: ALL OBS URLS */}
          {activeTab === 'obs' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-[#0b1022]/90 p-5">
                <h2 className="font-display text-lg font-bold text-white">
                  Daftar Link Browser Source OBS / TikTok LIVE Studio
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Semua tautan di bawah memiliki latar belakang transparan otomatis dan langsung
                  sinkron secara real-time saat kamu mengubah pengaturan di Dashboard.
                </p>

                <div className="mt-5 space-y-3">
                  {renderUrlBar('tiktok-studio', 'TikTok LIVE Studio 9:16 / 16:9 (1080x1920)')}
                  {renderUrlBar('all', 'Paket All-in-One OBS Lanskap (1920x1080)')}
                  {renderUrlBar('auction', 'Lelang Koin TikTok Overlay (400x480)')}
                  {renderUrlBar('elimination', 'Game Eliminasi IndoFinity Overlay (1920x1080)')}
                  {renderUrlBar('gacha', 'Mode Gacha Hadiah & Zonk Overlay (600x600)')}
                  {renderUrlBar('quiz', 'Tebak-Tebakan Live / Quiz Overlay (640x520)')}
                  {renderUrlBar('music', 'Now Playing YouTube Music (!play) Overlay (440x160)')}
                  {renderUrlBar('chat', 'Chat Box Overlay (420x600)')}
                  {renderUrlBar('goal', 'Goal Tracker Bar (560x140)')}
                  {renderUrlBar('leaderboard', 'Top Gifter Leaderboard (380x420)')}
                  {renderUrlBar('alert', 'Pop-Up Alert Gift & Follow + TTS (640x420)')}
                </div>

                <div className="mt-6 rounded-xl border border-violet-500/30 bg-violet-950/30 p-4 text-xs leading-relaxed text-violet-100">
                  <strong className="font-bold text-white">Tips OBS Studio:</strong> Tambahkan
                  Source baru → pilih <strong>Browser</strong> → tempel URL overlay di atas →
                  centang <em>"Control audio via OBS"</em> bila ingin mengatur volume suara alert &
                  TTS langsung dari Audio Mixer OBS.
                </div>
              </div>
            </div>
          )}
        </main>

        {/* RIGHT COLUMN: PERSISTENT LIVE EVENT SIMULATOR */}
        <aside className="lg:col-span-3">
          <div className="sticky top-20 space-y-4 rounded-2xl border border-fuchsia-500/25 bg-[#0b1022]/90 p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-fuchsia-400" />
                <h3 className="font-display text-sm font-bold text-white">Panel Simulator Live</h3>
              </div>
              <span className="rounded-full bg-fuchsia-500/20 px-2 py-0.5 text-[10px] font-bold text-fuchsia-200">
                REAL-TIME
              </span>
            </div>

            {/* Sender name */}
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                Nama Penonton Simulasi
              </label>
              <input
                type="text"
                value={simName}
                onChange={(e) => setSimName(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs font-semibold text-white outline-none focus:border-fuchsia-400"
              />
            </div>

            {/* Simulate Gift */}
            <div className="rounded-xl border border-amber-400/20 bg-amber-500/5 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Gift className="h-3.5 w-3.5" /> Kirim Simulasi Gift
              </div>
              <div className="flex gap-2">
                <select
                  value={simGiftName}
                  onChange={(e) => setSimGiftName(e.target.value)}
                  className="min-w-0 flex-1 rounded-lg border border-white/15 bg-slate-950 px-2.5 py-2 text-xs font-semibold text-white"
                >
                  {(gifts.length > 0
                    ? gifts
                    : [
                        { id: 1, name: 'Rose', coins: 1, icon: '🌹' },
                        { id: 2, name: 'Galaxy', coins: 1000, icon: '🌌' },
                        { id: 3, name: 'Lion', coins: 29999, icon: '🦁' }
                      ]
                  ).map((g) => (
                    <option key={g.name} value={g.name}>
                      {g.icon} {g.name} ({g.coins.toLocaleString('id-ID')} koin)
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={simRepeat}
                  onChange={(e) => setSimRepeat(Math.max(1, Number(e.target.value)))}
                  className="w-14 rounded-lg border border-white/15 bg-slate-950 px-2 py-2 text-center font-mono text-xs text-white"
                  title="Jumlah combo"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  triggerSimulate({
                    type: 'gift',
                    nickname: simName,
                    giftName: simGiftName,
                    repeatCount: simRepeat
                  })
                }
                className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 py-2 text-xs font-extrabold text-slate-950 transition hover:brightness-110"
              >
                <Sparkles className="h-3.5 w-3.5" /> Kirim Gift Sekarang
              </button>
            </div>

            {/* Simulate Chat */}
            <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/5 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                <MessageSquare className="h-3.5 w-3.5" /> Kirim Simulasi Komentar
              </div>
              <input
                type="text"
                value={simComment}
                onChange={(e) => setSimComment(e.target.value)}
                placeholder="Ketik pesan chat..."
                className="w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-2 text-xs text-white outline-none focus:border-cyan-400"
              />
              <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-300">
                <label className="flex cursor-pointer items-center gap-1">
                  <input
                    type="checkbox"
                    checked={simMod}
                    onChange={(e) => setSimMod(e.target.checked)}
                    className="accent-emerald-400"
                  />
                  MOD
                </label>
                <label className="flex cursor-pointer items-center gap-1">
                  <input
                    type="checkbox"
                    checked={simSub}
                    onChange={(e) => setSimSub(e.target.checked)}
                    className="accent-violet-400"
                  />
                  SUB
                </label>
              </div>
              <button
                type="button"
                onClick={() =>
                  triggerSimulate({
                    type: 'chat',
                    nickname: simName,
                    comment: simComment,
                    isModerator: simMod,
                    isSubscriber: simSub
                  })
                }
                className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-cyan-500/25 py-2 text-xs font-bold text-cyan-100 ring-1 ring-cyan-400/40 transition hover:bg-cyan-500/35"
              >
                <Send className="h-3.5 w-3.5" /> Kirim Chat
              </button>
            </div>

            {/* Quick Social Actions */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => triggerSimulate({ type: 'follow', nickname: simName })}
                className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-pink-400/25 bg-pink-500/10 py-2.5 text-[11px] font-bold text-pink-200 transition hover:bg-pink-500/20"
              >
                <UserPlus className="h-4 w-4" />
                + Follow
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerSimulate({ type: 'like', nickname: simName, likeCount: 25 })
                }
                className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-rose-400/25 bg-rose-500/10 py-2.5 text-[11px] font-bold text-rose-200 transition hover:bg-rose-500/20"
              >
                <Heart className="h-4 w-4" />
                +25 Like
              </button>
              <button
                type="button"
                onClick={() => triggerSimulate({ type: 'share', nickname: simName })}
                className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-indigo-400/25 bg-indigo-500/10 py-2.5 text-[11px] font-bold text-indigo-200 transition hover:bg-indigo-500/20"
              >
                <Share2 className="h-4 w-4" />
                + Share
              </button>
            </div>

            {/* Live mini alert banner if triggered */}
            {previewAlert && activeTab !== 'alert' && (
              <div className="animate-alert-pop rounded-xl border border-fuchsia-400/40 bg-fuchsia-500/15 p-3 text-center text-xs font-semibold text-fuchsia-100">
                🔔 Alert Aktif: {formatAlertMessage(previewAlert, room.overlays.alert)}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
