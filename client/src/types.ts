export interface GiftMeta {
  id: number;
  name: string;
  coins: number;
  icon: string;
  tier: 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
  color: string;
}

export interface RoomStats {
  viewerCount: number;
  likeCount: number;
  totalCoins: number;
  followerCount: number;
  chatCount: number;
}

export interface ConnectionStatus {
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
  username: string;
  roomId: string | null;
  connectedAt: number | null;
  error: string | null;
}

export interface ChatOverlayConfig {
  theme: 'cyber' | 'neon' | 'glass' | 'minimal';
  fontSize: number;
  maxMessages: number;
  showAvatar: boolean;
  showBadges: boolean;
  showTimestamp: boolean;
  accentColor: string;
  autoFadeSeconds: number;
}

export interface GoalOverlayConfig {
  title: string;
  metric: 'coins' | 'followers' | 'likes';
  current: number;
  target: number;
  theme: 'gradient' | 'neon' | 'solid';
  accentColor: string;
  secondaryColor: string;
  showPercentage: boolean;
  celebrateOnComplete: boolean;
}

export interface LeaderboardOverlayConfig {
  title: string;
  maxItems: number;
  theme: 'cyber' | 'gold' | 'minimal';
  showCoins: boolean;
  accentColor: string;
}

export interface AlertOverlayConfig {
  enabled: boolean;
  minCoins: number;
  durationSeconds: number;
  showFollowAlerts: boolean;
  showGiftAlerts: boolean;
  showShareAlerts: boolean;
  ttsEnabled: boolean;
  soundEnabled: boolean;
  soundPreset: 'levelup' | 'coin' | 'chime' | 'fanfare';
  giftTemplate: string;
  followTemplate: string;
  accentColor: string;
}

export type WallpaperPreset =
  | 'transparent'
  | 'cyber-neon'
  | 'galaxy-nebula'
  | 'inferno-dark'
  | 'sakura-night'
  | 'royal-gold'
  | 'custom';

export interface TikTokStudioOverlayConfig {
  orientation: 'portrait' | 'landscape';
  respectSafeZone: boolean;
  showGoal: boolean;
  showLeaderboard: boolean;
  showAuction: boolean;
  showElimination: boolean;
  showChat: boolean;
  showAlert: boolean;
  compactLeaderboard: boolean;
  wallpaperPreset?: WallpaperPreset;
  wallpaperUrl?: string;
  wallpaperOpacity?: number;
  wallpaperBlur?: number;
  applyWallpaperToAllOverlays?: boolean;
}

export interface LeaderboardEntry {
  uniqueId: string;
  nickname: string;
  totalCoins: number;
  giftCount: number;
  avatar: string;
}

export interface AuctionBid {
  uniqueId: string;
  nickname: string;
  avatar: string;
  totalCoins: number;
  bidCount: number;
  lastGiftName: string;
  lastBidAt: number;
}

export type AuctionTheme =
  | 'royal-gold'
  | 'cyber-esports'
  | 'arcade-fire'
  | 'kawaii-pastel'
  | 'broadcast-ticker'
  | 'podium-stage'
  | 'gold'
  | 'cyber'
  | 'fire';

export interface AuctionState {
  title: string;
  status: 'idle' | 'running' | 'paused' | 'ended';
  durationSeconds: number;
  remainingSeconds: number;
  endsAt: number | null;
  snipeSeconds: number;
  extraTimeSeconds?: number;
  inExtraTime?: boolean;
  extraTimeUsed?: boolean;
  drawSeconds?: number;
  inDrawTime?: boolean;
  minBidCoins: number;
  maxDisplayedBids: number;
  theme: AuctionTheme;
  accentColor: string;
  wallpaperPreset?: 'none' | WallpaperPreset;
  wallpaperUrl?: string;
  wallpaperOpacity?: number;
  wallpaperBlur?: number;
  muted?: boolean;
  overtimeCount: number;
  lastSnipeAt: number | null;
  lastExtraTimeAt?: number | null;
  lastDrawAt?: number | null;
  winner: AuctionBid | null;
  bids: AuctionBid[];
}

export type EliminationTheme =
  | 'indofinity-classic'
  | 'squid-survival'
  | 'cyber-esports'
  | 'royal-gold'
  | 'circle-bubbles'
  | 'kawaii-pop';

export interface EliminationBox {
  id: string;
  boxNumber: number;
  uniqueId: string;
  nickname: string;
  avatar: string;
  giftName: string;
  eliminated: boolean;
  eliminatedAt: number | null;
  joinedAt: number;
}

export interface EliminationLastEliminated {
  id: string;
  boxNumber: number;
  uniqueId: string;
  nickname: string;
  avatar: string;
  at: number;
}

export interface EliminationWinner {
  uniqueId: string;
  nickname: string;
  avatar: string;
  survivingBoxes: number;
}

export interface EliminationState {
  title: string;
  status: 'idle' | 'registering' | 'running' | 'paused' | 'ended';
  visible: boolean;
  triggerGift: string;
  intervalSeconds: number;
  nextEliminationAt: number | null;
  lateJoinMode: 'freeze' | 'allow';
  theme: EliminationTheme;
  maxBoxes: number;
  eliminatedCount: number;
  lastEliminated: EliminationLastEliminated | null;
  winner: EliminationWinner | null;
  boxes: EliminationBox[];
}

export interface MusicTrack {
  id: string;
  videoId: string;
  title: string;
  artist: string;
  durationText: string;
  durationSeconds: number;
  thumbnail: string;
  url: string;
  requestedBy: string;
  requestedById: string;
  requestedAt: number;
}

export interface MusicState {
  enabled: boolean;
  command: string;
  allowChatRequest: boolean;
  maxQueueLength: number;
  maxPerUser: number;
  volume: number;
  isPlaying: boolean;
  overlayTheme: 'vinyl' | 'glass' | 'compact';
  showQueueCount: boolean;
  currentTrack: MusicTrack | null;
  queue: MusicTrack[];
  history: MusicTrack[];
}

export interface LiveEvent {
  id: string;
  type: 'chat' | 'gift' | 'follow' | 'like' | 'share';
  source?: 'tiktok' | 'simulator';
  uniqueId: string;
  nickname: string;
  avatar?: string;
  comment?: string;
  isModerator?: boolean;
  isSubscriber?: boolean;
  giftName?: string;
  giftIcon?: string;
  giftImage?: string;
  giftTier?: 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
  giftColor?: string;
  repeatCount?: number;
  coins?: number;
  likeCount?: number;
  timestamp: number;
}

export type GachaTheme = 'neon-wheel' | 'slot-reel' | 'cyber-capsule' | 'royal-gold';

export interface GachaItem {
  id: string;
  label: string;
  icon: string;
  imageUrl?: string;
  color: string;
  isZonk: boolean;
  weight: number;
}

export interface GachaSpin {
  id: string;
  uniqueId: string;
  nickname: string;
  avatar: string;
  giftName: string;
  coins: number;
  startedAt: number;
  durationMs: number;
  endsAt: number;
  winnerIndex: number;
  resultItem: GachaItem;
}

export interface GachaQueueTicket {
  id: string;
  uniqueId: string;
  nickname: string;
  avatar: string;
  giftName: string;
  coins: number;
  queuedAt: number;
}

export interface GachaHistoryEntry {
  id: string;
  uniqueId: string;
  nickname: string;
  avatar: string;
  giftName: string;
  coins: number;
  itemLabel: string;
  itemIcon: string;
  itemImage?: string;
  itemColor: string;
  isZonk: boolean;
  at: number;
}

export interface GachaState {
  title: string;
  mode?: 'auction' | 'instant';
  enabled: boolean;
  visible: boolean;
  minCoins: number;
  triggerMode: 'at_least' | 'exact' | 'multi';
  durationSeconds?: number;
  remainingSeconds?: number;
  endsAt?: number | null;
  roundStatus?: 'idle' | 'running' | 'paused' | 'ended';
  bids?: AuctionBid[];
  roundWinner?: AuctionBid | null;
  spinDurationMs: number;
  theme: GachaTheme;
  status: 'idle' | 'spinning' | 'result';
  currentSpin: GachaSpin | null;
  resultUntil: number | null;
  items: GachaItem[];
  queue: GachaQueueTicket[];
  history: GachaHistoryEntry[];
  stats: {
    totalSpins: number;
    totalPrizes: number;
    totalZonks: number;
  };
}

export type QuizTheme = 'neon-quiz' | 'game-show' | 'cyber-quiz' | 'royal-gold';

export interface QuizBankItem {
  id: string;
  category: string;
  question: string;
  answers: string[];
  hint?: string;
  imageUrl?: string;
}

export interface QuizWinner {
  uniqueId: string;
  nickname: string;
  avatar: string;
  answerText: string;
  answeredAt: number;
  reactionMs: number;
}

export interface QuizGuess {
  id: string;
  uniqueId: string;
  nickname: string;
  avatar: string;
  comment: string;
  at: number;
}

export interface QuizLeaderboardEntry {
  uniqueId: string;
  nickname: string;
  avatar: string;
  wins: number;
  fastestMs: number;
  lastWinAt: number;
}

export interface QuizState {
  title: string;
  visible: boolean;
  theme: QuizTheme;
  status: 'idle' | 'active' | 'answered' | 'timeout';
  question: string;
  imageUrl?: string;
  answers: string[];
  hint: string;
  showHint: boolean;
  matchMode: 'contains' | 'exact';
  durationSeconds: number;
  remainingSeconds: number;
  endsAt: number | null;
  startedAt: number | null;
  winner: QuizWinner | null;
  recentGuesses: QuizGuess[];
  leaderboard: QuizLeaderboardEntry[];
  questionBank: QuizBankItem[];
  currentBankIndex: number;
}

export interface RoomState {
  roomKey: string;
  tiktokUsername: string;
  stats: RoomStats;
  connection: ConnectionStatus;
  overlays: {
    chat: ChatOverlayConfig;
    goal: GoalOverlayConfig;
    leaderboard: LeaderboardOverlayConfig;
    alert: AlertOverlayConfig;
    tiktokStudio?: TikTokStudioOverlayConfig;
  };
  leaderboard: LeaderboardEntry[];
  auction: AuctionState;
  elimination: EliminationState;
  music?: MusicState;
  gacha?: GachaState;
  quiz?: QuizState;
  recentEvents: LiveEvent[];
}
