const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, '..', 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

const DEMO_VIEWERS = [
  { uniqueId: 'sultan_rizky', nickname: 'Sultan Rizky' },
  { uniqueId: 'nadia_gaming', nickname: 'Nadia Gaming' },
  { uniqueId: 'bang_dimas99', nickname: 'Bang Dimas' },
  { uniqueId: 'putri_chan', nickname: 'Putri Chan' },
  { uniqueId: 'rafi_live', nickname: 'Rafi Live' },
  { uniqueId: 'alya_stream', nickname: 'Alya Stream' },
  { uniqueId: 'koko_budi', nickname: 'Koko Budi' },
  { uniqueId: 'fajar_id', nickname: 'Fajar ID' },
  { uniqueId: 'sinta_uwu', nickname: 'Sinta Uwu' },
  { uniqueId: 'reza_pro', nickname: 'Reza Pro' }
];

function createDefaultElimination() {
  return {
    title: '', // Empty falls back to "ELIMINATION MODE" in overlay
    status: 'idle', // idle | registering | running | paused | ended
    visible: true,
    triggerGift: 'Rose', // Gift name or 'ANY' (Semua Gift) or '' (none)
    intervalSeconds: 5,
    nextEliminationAt: null,
    lateJoinMode: 'freeze', // 'freeze' (Mode Beku) | 'allow' (Boleh Menyusul)
    theme: 'indofinity-classic', // indofinity-classic | squid-survival | cyber-esports | royal-gold | circle-bubbles | kawaii-pop
    maxBoxes: 64,
    eliminatedCount: 0,
    lastEliminated: null,
    winner: null,
    boxes: []
  };
}

function createDefaultMusic() {
  return {
    enabled: true,
    command: '!play',
    allowChatRequest: true,
    maxQueueLength: 25,
    maxPerUser: 3,
    volume: 75,
    isPlaying: false,
    overlayTheme: 'vinyl', // vinyl | glass | compact
    showQueueCount: true,
    currentTrack: null,
    queue: [],
    history: []
  };
}

function createDefaultGacha() {
  return {
    title: 'GACHA LELANG TOP 1',
    mode: 'auction', // auction (lelang: top 1 otomatis spin saat 00:00) | instant (gift >= minCoins langsung spin)
    enabled: true,
    visible: true,
    minCoins: 1,
    triggerMode: 'at_least', // at_least | exact | multi (for instant mode)
    durationSeconds: 60,
    remainingSeconds: 60,
    endsAt: null,
    roundStatus: 'idle', // idle | running | paused | ended
    bids: [],
    roundWinner: null,
    spinDurationMs: 4800,
    theme: 'neon-wheel', // neon-wheel | slot-reel | cyber-capsule | royal-gold
    status: 'idle', // idle | spinning | result
    currentSpin: null,
    resultUntil: null,
    items: [
      { id: 'g1', label: 'ZONK! Coba Lagi', icon: '😭', imageUrl: '', color: '#475569', isZonk: true, weight: 30 },
      { id: 'g2', label: 'Promote Akun', icon: '📣', imageUrl: '', color: '#06b6d4', isZonk: false, weight: 20 },
      { id: 'g3', label: 'Mabar 1 Match', icon: '🎮', imageUrl: '', color: '#8b5cf6', isZonk: false, weight: 20 },
      { id: 'g4', label: 'ZONK! Kurang Hoki', icon: '😢', imageUrl: '', color: '#334155', isZonk: true, weight: 15 },
      { id: 'g5', label: 'Request Lagu VIP', icon: '🎵', imageUrl: '', color: '#ec4899', isZonk: false, weight: 10 },
      { id: 'g6', label: 'JACKPOT! Spesial', icon: '👑', imageUrl: '', color: '#f59e0b', isZonk: false, weight: 5 }
    ],
    queue: [],
    history: [],
    stats: {
      totalSpins: 0,
      totalPrizes: 0,
      totalZonks: 0
    }
  };
}

const DEFAULT_QUIZ_BANK = [
  {
    id: 'qb1',
    category: 'Tebak-Tebakan',
    question: 'Hewan apa yang paling hening dan tidak pernah berisik?',
    answers: ['semut', 'semute'],
    hint: 'Mirip kata "mute" di bahasa Inggris!'
  },
  {
    id: 'qb2',
    category: 'Tebak-Tebakan',
    question: 'Buah apa yang selalu membawa ponsel ke mana-mana?',
    answers: ['apel', 'apple'],
    hint: 'Merek HP terkenal dari Amerika!'
  },
  {
    id: 'qb3',
    category: 'Pengetahuan Umum',
    question: 'Apa nama ibu kota negara Jepang?',
    answers: ['tokyo'],
    hint: 'Dimulai dari huruf T...'
  },
  {
    id: 'qb4',
    category: 'Kuliner Indonesia',
    question: 'Makanan khas Padang yang dinobatkan sebagai makanan terenak di dunia?',
    answers: ['rendang'],
    hint: 'Terbuat dari daging sapi & santan, warna cokelat tua.'
  },
  {
    id: 'qb5',
    category: 'Tebak-Tebakan',
    question: 'Pintu apa yang didorong 10 orang pun tidak bakal terbuka?',
    answers: ['pintu tarik', 'tarik', 'pintu yang bertuliskan tarik'],
    hint: 'Biasanya ada stiker tulisannya di kaca minimarket!'
  },
  {
    id: 'qb6',
    category: 'Pengetahuan Umum',
    question: 'Planet apa yang terkenal memiliki cincin besar di tata surya kita?',
    answers: ['saturnus', 'saturn'],
    hint: 'Planet ke-6 dari Matahari.'
  },
  {
    id: 'qb7',
    category: 'Tebak-Tebakan',
    question: 'Ikan apa yang paling sering berhenti mendadak?',
    answers: ['ikan paus', 'paus'],
    hint: 'Seperti tombol "Pause" di YouTube!'
  },
  {
    id: 'qb8',
    category: 'Hitung Cepat',
    question: 'Berapa hasil dari 12 x 8 + 4?',
    answers: ['100', 'seratus'],
    hint: 'Kalikan dulu baru tambah!'
  },
  {
    id: 'qb9',
    category: 'Tebak Negara',
    question: 'Negara mana yang dijuluki Negeri Gajah Putih?',
    answers: ['thailand', 'muangthai'],
    hint: 'Negara tetangga di Asia Tenggara, ibu kotanya Bangkok.'
  },
  {
    id: 'qb10',
    category: 'Tebak-Tebakan',
    question: 'Kopi apa yang bisa menggigit?',
    answers: ['kopi lion', 'kopi singa', 'kopiting', 'kepiting'],
    hint: 'Hewan laut bercapit!'
  },
  {
    id: 'qb11',
    category: 'Pengetahuan Umum',
    question: 'Siapa presiden pertama Republik Indonesia?',
    answers: ['soekarno', 'sukarno', 'ir soekarno', 'bung karno'],
    hint: 'Dikenal dengan panggilan Bung Karno.'
  },
  {
    id: 'qb12',
    category: 'Tebak-Tebakan',
    question: 'Benda apa yang semakin dipotong justru semakin tinggi?',
    answers: ['celana', 'celana panjang'],
    hint: 'Dipakai di kaki!'
  },
  {
    id: 'qb13',
    category: 'Game & Pop',
    question: 'Di Mobile Legends, siapa hero marksman pertama yang jadi ikon aplikasi?',
    answers: ['miya'],
    hint: 'Elf pemanah berambut perak!'
  },
  {
    id: 'qb14',
    category: 'Kuliner Indonesia',
    question: 'Pempek adalah makanan khas dari kota mana?',
    answers: ['palembang'],
    hint: 'Ibu kota Provinsi Sumatera Selatan.'
  },
  {
    id: 'qb15',
    category: 'Hitung Cepat',
    question: 'Jika 1 lusin = 12, berapa jumlah 3 lusin + 4?',
    answers: ['40', 'empat puluh'],
    hint: '36 + 4 = ...'
  }
];

function createDefaultQuiz() {
  const first = DEFAULT_QUIZ_BANK[0];
  return {
    title: 'TEBAK-TEBAKAN LIVE',
    visible: true,
    theme: 'neon-quiz', // neon-quiz | game-show | cyber-quiz | royal-gold
    status: 'idle', // idle | active | answered | timeout
    question: first.question,
    imageUrl: '',
    answers: [...first.answers],
    hint: first.hint,
    showHint: false,
    matchMode: 'contains', // contains | exact
    durationSeconds: 60, // 0 = no time limit
    remainingSeconds: 60,
    endsAt: null,
    startedAt: null,
    winner: null, // { uniqueId, nickname, avatar, answerText, answeredAt, reactionMs }
    recentGuesses: [],
    leaderboard: [],
    questionBank: DEFAULT_QUIZ_BANK.map((q) => ({ ...q, answers: [...q.answers] })),
    currentBankIndex: 0
  };
}

function normalizeQuizText(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function createDefaultRoom(roomKey) {
  return {
    roomKey,
    tiktokUsername: '',
    stats: {
      viewerCount: 0,
      likeCount: 0,
      totalCoins: 0,
      followerCount: 0,
      chatCount: 0
    },
    overlays: {
      chat: {
        theme: 'cyber',
        fontSize: 15,
        maxMessages: 8,
        showAvatar: true,
        showBadges: true,
        showTimestamp: false,
        accentColor: '#06b6d4',
        autoFadeSeconds: 0
      },
      goal: {
        title: 'Target Gift Live Hari Ini',
        metric: 'coins',
        current: 450,
        target: 2000,
        theme: 'gradient',
        accentColor: '#8b5cf6',
        secondaryColor: '#ec4899',
        showPercentage: true,
        celebrateOnComplete: true
      },
      leaderboard: {
        title: 'Top Sultan Live',
        maxItems: 5,
        theme: 'cyber',
        showCoins: true,
        accentColor: '#f59e0b'
      },
      alert: {
        enabled: true,
        minCoins: 1,
        durationSeconds: 5,
        showFollowAlerts: true,
        showGiftAlerts: true,
        showShareAlerts: false,
        ttsEnabled: true,
        soundEnabled: true,
        soundPreset: 'levelup',
        giftTemplate: '{user} mengirim {count}x {gift} ({coins} koin)!',
        followTemplate: 'Terima kasih {user} sudah follow!',
        accentColor: '#ec4899'
      },
      tiktokStudio: {
        orientation: 'portrait', // portrait (1080x1920) | landscape (1920x1080)
        respectSafeZone: true,
        showGoal: true,
        showLeaderboard: true,
        showAuction: true,
        showElimination: true,
        showChat: false,
        showAlert: true,
        compactLeaderboard: true,
        wallpaperPreset: 'transparent', // transparent | cyber-neon | galaxy-nebula | inferno-dark | sakura-night | royal-gold | custom
        wallpaperUrl: '',
        wallpaperOpacity: 90,
        wallpaperBlur: 0,
        applyWallpaperToAllOverlays: true
      }
    },
    auction: {
      title: 'Lelang Mabar / Promote Akun',
      status: 'idle',
      durationSeconds: 180,
      remainingSeconds: 180,
      endsAt: null,
      snipeSeconds: 0,
      extraTimeSeconds: 15,
      inExtraTime: false,
      extraTimeUsed: false,
      drawSeconds: 15,
      inDrawTime: false,
      minBidCoins: 1,
      maxDisplayedBids: 5,
      theme: 'royal-gold',
      accentColor: '#f59e0b',
      wallpaperPreset: 'none', // none | cyber-neon | galaxy-nebula | inferno-dark | sakura-night | royal-gold | custom
      wallpaperUrl: '',
      wallpaperOpacity: 85,
      wallpaperBlur: 0,
      muted: false,
      overtimeCount: 0,
      lastSnipeAt: null,
      lastExtraTimeAt: null,
      lastDrawAt: null,
      winner: null,
      bids: []
    },
    elimination: createDefaultElimination(),
    music: createDefaultMusic(),
    gacha: createDefaultGacha(),
    quiz: createDefaultQuiz(),
    leaderboard: [
      { uniqueId: 'sultan_rizky', nickname: 'Sultan Rizky', totalCoins: 1250, giftCount: 4, avatar: '' },
      { uniqueId: 'nadia_gaming', nickname: 'Nadia Gaming', totalCoins: 530, giftCount: 6, avatar: '' },
      { uniqueId: 'bang_dimas99', nickname: 'Bang Dimas', totalCoins: 300, giftCount: 2, avatar: '' }
    ],
    recentEvents: [
      {
        id: 'seed-1',
        type: 'chat',
        uniqueId: 'nadia_gaming',
        nickname: 'Nadia Gaming',
        comment: 'Halo bang! Overlay-nya keren banget mirip IndoFinity 🔥',
        isModerator: false,
        isSubscriber: true,
        timestamp: Date.now() - 45000
      },
      {
        id: 'seed-2',
        type: 'gift',
        uniqueId: 'sultan_rizky',
        nickname: 'Sultan Rizky',
        giftName: 'Galaxy',
        giftIcon: '🌌',
        giftTier: 'legendary',
        giftColor: '#818cf8',
        repeatCount: 1,
        coins: 1000,
        timestamp: Date.now() - 25000
      },
      {
        id: 'seed-3',
        type: 'follow',
        uniqueId: 'budi_santoso',
        nickname: 'Budi Santoso',
        timestamp: Date.now() - 10000
      }
    ]
  };
}

class RoomStore {
  constructor() {
    this.rooms = new Map();
    this.saveTimer = null;
    this.load();
  }

  load() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(STATE_FILE)) {
        const raw = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
        for (const [key, val] of Object.entries(raw.rooms || {})) {
          const def = createDefaultRoom(key);
          const savedElim = val.elimination || {};
          const hasValidBoxes = Array.isArray(savedElim.boxes);
          const mergedAuction = {
            ...def.auction,
            ...(val.auction || {}),
            bids: Array.isArray(val.auction?.bids) ? val.auction.bids : []
          };
          // Recover cleanly if server restarted after an active auction already expired
          if (
            mergedAuction.status === 'running' &&
            mergedAuction.endsAt &&
            mergedAuction.endsAt <= Date.now()
          ) {
            mergedAuction.status = 'ended';
            mergedAuction.inExtraTime = false;
            mergedAuction.inDrawTime = false;
            mergedAuction.remainingSeconds = 0;
            mergedAuction.endsAt = null;
            mergedAuction.winner = mergedAuction.bids[0] || null;
          }

          const mergedElim = hasValidBoxes
            ? {
                ...def.elimination,
                ...savedElim,
                boxes: savedElim.boxes
              }
            : createDefaultElimination();
          if (mergedElim.status === 'running') {
            mergedElim.status = 'paused';
            mergedElim.nextEliminationAt = null;
          }

          this.rooms.set(key, {
            ...def,
            ...val,
            stats: { ...def.stats, ...(val.stats || {}) },
            overlays: {
              chat: { ...def.overlays.chat, ...(val.overlays?.chat || {}) },
              goal: { ...def.overlays.goal, ...(val.overlays?.goal || {}) },
              leaderboard: { ...def.overlays.leaderboard, ...(val.overlays?.leaderboard || {}) },
              alert: { ...def.overlays.alert, ...(val.overlays?.alert || {}) },
              tiktokStudio: { ...def.overlays.tiktokStudio, ...(val.overlays?.tiktokStudio || {}) }
            },
            auction: mergedAuction,
            elimination: mergedElim,
            music: {
              ...def.music,
              ...(val.music || {}),
              queue: Array.isArray(val.music?.queue) ? val.music.queue : [],
              history: Array.isArray(val.music?.history) ? val.music.history : []
            },
            gacha: (() => {
              const defGacha = createDefaultGacha();
              const savedG = val.gacha || {};
              const items =
                Array.isArray(savedG.items) && savedG.items.length > 0
                  ? savedG.items
                  : defGacha.items;
              const merged = {
                ...defGacha,
                ...savedG,
                mode: savedG.mode || 'auction',
                status: 'idle',
                currentSpin: null,
                resultUntil: null,
                items,
                bids: Array.isArray(savedG.bids) ? savedG.bids : [],
                queue: [],
                history: Array.isArray(savedG.history) ? savedG.history.slice(0, 25) : [],
                stats: { ...defGacha.stats, ...(savedG.stats || {}) }
              };
              if (merged.roundStatus === 'running') {
                merged.roundStatus = 'paused';
                merged.endsAt = null;
              }
              return merged;
            })(),
            quiz: (() => {
              const defQuiz = createDefaultQuiz();
              const savedQ = val.quiz || {};
              const merged = {
                ...defQuiz,
                ...savedQ,
                answers: Array.isArray(savedQ.answers) && savedQ.answers.length > 0 ? savedQ.answers : defQuiz.answers,
                recentGuesses: Array.isArray(savedQ.recentGuesses) ? savedQ.recentGuesses.slice(0, 6) : [],
                leaderboard: Array.isArray(savedQ.leaderboard) ? savedQ.leaderboard.slice(0, 25) : [],
                questionBank:
                  Array.isArray(savedQ.questionBank) && savedQ.questionBank.length > 0
                    ? savedQ.questionBank
                    : defQuiz.questionBank
              };
              if (merged.status === 'active' && merged.endsAt && merged.endsAt <= Date.now()) {
                merged.status = 'timeout';
                merged.remainingSeconds = 0;
                merged.endsAt = null;
              }
              return merged;
            })()
          });
        }
      }
    } catch (err) {
      console.error('[Store] Failed to load state:', err.message);
    }
  }

  scheduleSave() {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.saveNow();
    }, 500);
  }

  saveNow() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const obj = { rooms: {} };
      for (const [k, v] of this.rooms.entries()) {
        obj.rooms[k] = v;
      }
      const tmpFile = `${STATE_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(obj, null, 2), 'utf8');
      fs.renameSync(tmpFile, STATE_FILE);
    } catch (err) {
      console.error('[Store] Failed to save state:', err.message);
    }
  }

  getRoom(roomKey = 'demo') {
    const cleanKey =
      String(roomKey || 'demo')
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '')
        .slice(0, 32) || 'demo';

    if (!this.rooms.has(cleanKey)) {
      this.rooms.set(cleanKey, createDefaultRoom(cleanKey));
      this.scheduleSave();
    }
    return this.rooms.get(cleanKey);
  }

  updateOverlayConfig(roomKey, section, patch) {
    const room = this.getRoom(roomKey);
    if (!room.overlays[section]) return room;
    room.overlays[section] = {
      ...room.overlays[section],
      ...patch
    };
    this.scheduleSave();
    return room;
  }

  pushEvent(roomKey, event) {
    const room = this.getRoom(roomKey);
    room.recentEvents.push(event);
    if (room.recentEvents.length > 80) {
      room.recentEvents = room.recentEvents.slice(-80);
    }

    if (event.type === 'chat') {
      room.stats.chatCount += 1;
      // Tebak-Tebakan Live: first viewer who answers correctly immediately wins & pops profile!
      this._handleQuizChat(room, event);
    } else if (event.type === 'follow') {
      room.stats.followerCount += 1;
      if (room.overlays.goal.metric === 'followers') {
        room.overlays.goal.current += 1;
      }
    } else if (event.type === 'like') {
      const inc = Number(event.likeCount) || 1;
      room.stats.likeCount += inc;
      if (room.overlays.goal.metric === 'likes') {
        room.overlays.goal.current += inc;
      }
    } else if (event.type === 'gift') {
      const coins = Number(event.coins) || 0;
      const repeatCount = Math.max(1, Number(event.repeatCount) || 1);
      room.stats.totalCoins += coins;
      if (room.overlays.goal.metric === 'coins') {
        room.overlays.goal.current += coins;
      }

      // Update Top Gifter leaderboard
      const existing = room.leaderboard.find((u) => u.uniqueId === event.uniqueId);
      if (existing) {
        existing.totalCoins += coins;
        existing.giftCount += repeatCount;
        existing.nickname = event.nickname || existing.nickname;
        if (event.avatar) existing.avatar = event.avatar;
      } else {
        room.leaderboard.push({
          uniqueId: event.uniqueId,
          nickname: event.nickname || event.uniqueId,
          totalCoins: coins,
          giftCount: repeatCount,
          avatar: event.avatar || ''
        });
      }
      room.leaderboard.sort((a, b) => b.totalCoins - a.totalCoins);
      room.leaderboard = room.leaderboard.slice(0, 25);

      // Update Auction ONLY while running AND time has NOT expired (exact ms check)
      // Normal gifts NEVER reset or add time during countdown;
      // ONLY when time hits 00:00: first Extra Time (if configured), then Draw Time ONLY if Top 1 & 2 are tied!
      const auction = room.auction;
      if (auction && auction.status === 'running') {
        const now = Date.now();
        let canCountBid = Boolean(auction.endsAt && now < auction.endsAt);

        if (!canCountBid) {
          // 1. Check automatic Extra Time phase at 00:00
          if (this.triggerAuctionExtraTimeIfAvailable(room.roomKey)) {
            canCountBid = true;
          } else if (this.triggerAuctionDrawIfTied(room.roomKey)) {
            // 2. If Top 1 & Top 2 have equal coins right when time runs out, start Draw Time!
            canCountBid = true;
          } else {
            // 3. Otherwise close auction and ignore late gift
            this.endAuction(room.roomKey);
          }
        }

        if (canCountBid && coins >= (Number(auction.minBidCoins) || 1)) {
          const existingBid = auction.bids.find((b) => b.uniqueId === event.uniqueId);
          if (existingBid) {
            existingBid.totalCoins += coins;
            existingBid.bidCount += repeatCount;
            existingBid.nickname = event.nickname || existingBid.nickname;
            existingBid.lastGiftName = event.giftName || existingBid.lastGiftName;
            existingBid.lastBidAt = now;
            if (event.avatar) existingBid.avatar = event.avatar;
          } else {
            auction.bids.push({
              uniqueId: event.uniqueId,
              nickname: event.nickname || event.uniqueId,
              avatar: event.avatar || '',
              totalCoins: coins,
              bidCount: repeatCount,
              lastGiftName: event.giftName || 'Gift',
              lastBidAt: now
            });
          }
          auction.bids.sort((a, b) => b.totalCoins - a.totalCoins || a.lastBidAt - b.lastBidAt);
          auction.bids = auction.bids.slice(0, 30);
        }
      }

      // IndoFinity-style Elimination Game: 1 Trigger Gift = 1 Viewer Box (supports combo!)
      this._handleEliminationGift(room, event, repeatCount);

      // Mode Gacha: trigger spin(s) when coin threshold matches!
      this._handleGachaGift(room, event, coins);
    }

    this.scheduleSave();
    return room;
  }

  _handleEliminationGift(room, event, repeatCount) {
    const elim = room.elimination;
    if (!elim || !elim.triggerGift) return;

    const canJoin =
      elim.status === 'registering' ||
      ((elim.status === 'running' || elim.status === 'paused') &&
        elim.lateJoinMode === 'allow');

    if (!canJoin) return;

    const trigger = String(elim.triggerGift).trim().toLowerCase();
    const incoming = String(event.giftName || '').trim().toLowerCase();
    if (trigger !== 'any' && trigger !== incoming) return;

    const maxBoxes = Math.max(8, Number(elim.maxBoxes) || 64);
    const available = Math.max(0, maxBoxes - elim.boxes.length);
    const countToAdd = Math.min(repeatCount, available);
    if (countToAdd <= 0) return;

    const now = Date.now();
    for (let i = 0; i < countToAdd; i++) {
      const boxNumber = elim.boxes.length + 1;
      elim.boxes.push({
        id: `box-${now}-${boxNumber}-${Math.random().toString(36).slice(2, 6)}`,
        boxNumber,
        uniqueId: event.uniqueId || 'viewer',
        nickname: event.nickname || event.uniqueId || 'Penonton',
        avatar: event.avatar || '',
        giftName: event.giftName || elim.triggerGift,
        eliminated: false,
        eliminatedAt: null,
        joinedAt: now
      });
    }
  }

  resetLeaderboard(roomKey) {
    const room = this.getRoom(roomKey);
    room.leaderboard = [];
    this.scheduleSave();
    return room;
  }

  resetGoal(roomKey) {
    const room = this.getRoom(roomKey);
    room.overlays.goal.current = 0;
    this.scheduleSave();
    return room;
  }

  clearEvents(roomKey) {
    const room = this.getRoom(roomKey);
    room.recentEvents = [];
    this.scheduleSave();
    return room;
  }

  resetStats(roomKey) {
    const room = this.getRoom(roomKey);
    room.stats = {
      viewerCount: 0,
      likeCount: 0,
      totalCoins: 0,
      followerCount: 0,
      chatCount: 0
    };
    this.scheduleSave();
    return room;
  }

  /* =========================================================
   * AUCTION METHODS
   * ========================================================= */
  _isAuctionTiedForFirst(auction) {
    return Boolean(
      auction &&
        Array.isArray(auction.bids) &&
        auction.bids.length >= 2 &&
        auction.bids[0].totalCoins > 0 &&
        auction.bids[0].totalCoins === auction.bids[1].totalCoins
    );
  }

  triggerAuctionExtraTimeIfAvailable(roomKey) {
    const room = this.getRoom(roomKey);
    const a = room.auction;
    const extraSec = Math.max(0, Number(a.extraTimeSeconds ?? 15) || 0);
    if (!a.extraTimeUsed && extraSec > 0) {
      const now = Date.now();
      a.inExtraTime = true;
      a.inDrawTime = false;
      a.extraTimeUsed = true;
      a.endsAt = now + extraSec * 1000;
      a.remainingSeconds = extraSec;
      a.overtimeCount = (a.overtimeCount || 0) + 1;
      a.lastExtraTimeAt = now;
      this.scheduleSave();
      return true;
    }
    return false;
  }

  triggerAuctionDrawIfTied(roomKey) {
    const room = this.getRoom(roomKey);
    const a = room.auction;
    const drawSec = Math.max(0, Number(a.drawSeconds ?? 15) || 0);
    if (drawSec > 0 && this._isAuctionTiedForFirst(a)) {
      const now = Date.now();
      a.inDrawTime = true;
      a.inExtraTime = false;
      a.endsAt = now + drawSec * 1000;
      a.remainingSeconds = drawSec;
      a.overtimeCount = (a.overtimeCount || 0) + 1;
      a.lastDrawAt = now;
      this.scheduleSave();
      return true;
    }
    return false;
  }

  updateAuctionConfig(roomKey, patch) {
    const room = this.getRoom(roomKey);
    const allowed = [
      'title',
      'durationSeconds',
      'snipeSeconds',
      'extraTimeSeconds',
      'drawSeconds',
      'minBidCoins',
      'maxDisplayedBids',
      'theme',
      'accentColor',
      'wallpaperPreset',
      'wallpaperUrl',
      'wallpaperOpacity',
      'wallpaperBlur',
      'muted'
    ];
    for (const k of allowed) {
      if (patch[k] !== undefined) {
        room.auction[k] = patch[k];
      }
    }
    if (patch.durationSeconds !== undefined && room.auction.status === 'idle') {
      room.auction.remainingSeconds = Math.max(10, Number(patch.durationSeconds) || 60);
    }
    this.scheduleSave();
    return room;
  }

  startAuction(roomKey) {
    const room = this.getRoom(roomKey);
    const a = room.auction;
    if (a.status === 'ended') {
      a.bids = [];
      a.winner = null;
      a.overtimeCount = 0;
      a.inExtraTime = false;
      a.inDrawTime = false;
      a.extraTimeUsed = false;
      a.lastSnipeAt = null;
      a.lastExtraTimeAt = null;
      a.lastDrawAt = null;
      a.remainingSeconds = Math.max(10, Number(a.durationSeconds) || 180);
    } else if (a.status === 'idle') {
      a.remainingSeconds = Math.max(10, Number(a.durationSeconds) || 180);
      a.winner = null;
      a.overtimeCount = 0;
      a.inExtraTime = false;
      a.inDrawTime = false;
      a.extraTimeUsed = false;
      a.lastExtraTimeAt = null;
      a.lastDrawAt = null;
    }
    const sec = Math.max(1, Number(a.remainingSeconds) || Number(a.durationSeconds) || 180);
    a.status = 'running';
    a.endsAt = Date.now() + sec * 1000;
    a.remainingSeconds = sec;
    this.scheduleSave();
    return room;
  }

  pauseAuction(roomKey) {
    const room = this.getRoom(roomKey);
    const a = room.auction;
    if (a.status !== 'running') return room;
    const rem = a.endsAt ? Math.max(0, Math.ceil((a.endsAt - Date.now()) / 1000)) : a.remainingSeconds;
    a.status = 'paused';
    a.remainingSeconds = rem;
    a.endsAt = null;
    this.scheduleSave();
    return room;
  }

  extendAuction(roomKey, extraSeconds = 30, asExtraTime = false) {
    const room = this.getRoom(roomKey);
    const a = room.auction;
    const add = Math.max(1, Number(extraSeconds) || 30);
    const now = Date.now();
    if (a.status === 'running' && a.endsAt) {
      a.endsAt += add * 1000;
      a.remainingSeconds = Math.max(0, Math.ceil((a.endsAt - now) / 1000));
      if (asExtraTime) {
        a.inExtraTime = true;
        a.inDrawTime = false;
        a.extraTimeUsed = true;
        a.overtimeCount = (a.overtimeCount || 0) + 1;
        a.lastExtraTimeAt = now;
      }
    } else if (a.status === 'ended') {
      // Allow host to extend/start Extra Time right after auction ends without losing current bids
      a.status = 'running';
      a.winner = null;
      a.inExtraTime = true;
      a.inDrawTime = false;
      a.extraTimeUsed = true;
      a.overtimeCount = (a.overtimeCount || 0) + 1;
      a.lastExtraTimeAt = now;
      a.endsAt = now + add * 1000;
      a.remainingSeconds = add;
    } else if (a.status === 'paused' || a.status === 'idle') {
      a.remainingSeconds = (Number(a.remainingSeconds) || 0) + add;
      if (asExtraTime && a.status === 'paused') {
        a.inExtraTime = true;
        a.inDrawTime = false;
        a.extraTimeUsed = true;
        a.lastExtraTimeAt = now;
      }
    }
    this.scheduleSave();
    return room;
  }

  endAuction(roomKey) {
    const room = this.getRoom(roomKey);
    const a = room.auction;
    a.status = 'ended';
    a.inExtraTime = false;
    a.inDrawTime = false;
    a.remainingSeconds = 0;
    a.endsAt = null;
    a.winner = a.bids[0] || null;
    this.scheduleSave();
    return room;
  }

  resetAuction(roomKey) {
    const room = this.getRoom(roomKey);
    const a = room.auction;
    a.status = 'idle';
    a.remainingSeconds = Math.max(10, Number(a.durationSeconds) || 180);
    a.endsAt = null;
    a.bids = [];
    a.winner = null;
    a.overtimeCount = 0;
    a.inExtraTime = false;
    a.inDrawTime = false;
    a.extraTimeUsed = false;
    a.lastSnipeAt = null;
    a.lastExtraTimeAt = null;
    a.lastDrawAt = null;
    this.scheduleSave();
    return room;
  }

  /* =========================================================
   * INDOFINITY-STYLE ELIMINATION GAME METHODS
   * ========================================================= */
  updateEliminationConfig(roomKey, patch) {
    const room = this.getRoom(roomKey);
    const elim = room.elimination;
    const allowed = [
      'title',
      'visible',
      'triggerGift',
      'intervalSeconds',
      'lateJoinMode',
      'theme',
      'maxBoxes'
    ];
    for (const k of allowed) {
      if (patch[k] !== undefined) {
        elim[k] = patch[k];
      }
    }
    elim.intervalSeconds = Math.max(1, Math.min(120, Number(elim.intervalSeconds) || 5));
    this.scheduleSave();
    return room;
  }

  openEliminationRegistration(roomKey) {
    const room = this.getRoom(roomKey);
    const elim = room.elimination;
    if (elim.status === 'ended') {
      elim.boxes = [];
      elim.eliminatedCount = 0;
      elim.lastEliminated = null;
      elim.winner = null;
    }
    elim.status = 'registering';
    elim.visible = true;
    elim.nextEliminationAt = null;
    this.scheduleSave();
    return room;
  }

  startElimination(roomKey) {
    const room = this.getRoom(roomKey);
    const elim = room.elimination;
    const aliveBoxes = elim.boxes.filter((b) => !b.eliminated);
    const uniqueAlive = new Set(aliveBoxes.map((b) => b.uniqueId));

    if (aliveBoxes.length < 2) {
      return {
        ok: false,
        error: 'Minimal harus ada 2 kotak peserta sebelum eliminasi dimulai!',
        room
      };
    }
    if (uniqueAlive.size < 2) {
      return {
        ok: false,
        error: 'Minimal harus ada 2 penonton berbeda agar permainan tidak langsung selesai!',
        room
      };
    }

    const sec = Math.max(1, Number(elim.intervalSeconds) || 5);
    elim.status = 'running';
    elim.visible = true;
    elim.winner = null;
    elim.nextEliminationAt = Date.now() + sec * 1000;
    this.scheduleSave();
    return { ok: true, room };
  }

  stopElimination(roomKey) {
    const room = this.getRoom(roomKey);
    const elim = room.elimination;
    if (elim.status === 'running') {
      elim.status = 'paused';
      elim.nextEliminationAt = null;
      this.scheduleSave();
    } else if (elim.status === 'registering') {
      elim.status = 'idle';
      this.scheduleSave();
    }
    return room;
  }

  toggleEliminationVisibility(roomKey) {
    const room = this.getRoom(roomKey);
    room.elimination.visible = !room.elimination.visible;
    this.scheduleSave();
    return room;
  }

  resetElimination(roomKey) {
    const room = this.getRoom(roomKey);
    const elim = room.elimination;
    elim.status = 'idle';
    elim.nextEliminationAt = null;
    elim.eliminatedCount = 0;
    elim.lastEliminated = null;
    elim.winner = null;
    elim.boxes = [];
    this.scheduleSave();
    return room;
  }

  addEliminationDemoBoxes(roomKey, count = 8, comboViewer = null) {
    const room = this.getRoom(roomKey);
    const elim = room.elimination;
    if (elim.status === 'idle' || elim.status === 'ended') {
      if (elim.status === 'ended') {
        elim.boxes = [];
        elim.eliminatedCount = 0;
        elim.lastEliminated = null;
        elim.winner = null;
      }
      elim.status = 'registering';
      elim.visible = true;
    }

    const maxBoxes = Math.max(8, Number(elim.maxBoxes) || 64);
    const available = Math.max(0, maxBoxes - elim.boxes.length);
    const toAdd = Math.min(Math.max(1, Number(count) || 1), available);
    const now = Date.now();

    for (let i = 0; i < toAdd; i++) {
      const viewer =
        comboViewer ||
        DEMO_VIEWERS[(elim.boxes.length + i) % DEMO_VIEWERS.length];
      const boxNumber = elim.boxes.length + 1;
      elim.boxes.push({
        id: `box-${now}-${boxNumber}-${Math.random().toString(36).slice(2, 6)}`,
        boxNumber,
        uniqueId: viewer.uniqueId,
        nickname: viewer.nickname,
        avatar: '',
        giftName: elim.triggerGift && elim.triggerGift !== 'ANY' ? elim.triggerGift : 'Rose',
        eliminated: false,
        eliminatedAt: null,
        joinedAt: now
      });
    }

    this.scheduleSave();
    return room;
  }

  eliminateRandomBox(roomKey) {
    const room = this.getRoom(roomKey);
    const elim = room.elimination;
    const aliveBoxes = elim.boxes.filter((b) => !b.eliminated);
    if (aliveBoxes.length <= 1) {
      return { room, eliminatedBox: null, winner: elim.winner };
    }

    const picked = aliveBoxes[Math.floor(Math.random() * aliveBoxes.length)];
    const now = Date.now();
    picked.eliminated = true;
    picked.eliminatedAt = now;
    elim.eliminatedCount = (elim.eliminatedCount || 0) + 1;
    elim.lastEliminated = {
      id: picked.id,
      boxNumber: picked.boxNumber,
      uniqueId: picked.uniqueId,
      nickname: picked.nickname,
      avatar: picked.avatar,
      at: now
    };

    const remainingBoxes = elim.boxes.filter((b) => !b.eliminated);
    const remainingUnique = new Map();
    for (const b of remainingBoxes) {
      remainingUnique.set(b.uniqueId, (remainingUnique.get(b.uniqueId) || 0) + 1);
    }

    let winner = null;
    if (remainingBoxes.length === 1 || remainingUnique.size === 1) {
      const winBox = remainingBoxes[0];
      if (winBox) {
        winner = {
          uniqueId: winBox.uniqueId,
          nickname: winBox.nickname,
          avatar: winBox.avatar,
          survivingBoxes: remainingUnique.get(winBox.uniqueId) || 1
        };
      }
      elim.status = 'ended';
      elim.nextEliminationAt = null;
      elim.winner = winner;
    } else if (elim.status === 'running') {
      const sec = Math.max(1, Number(elim.intervalSeconds) || 5);
      elim.nextEliminationAt = now + sec * 1000;
    }

    this.scheduleSave();
    return { room, eliminatedBox: picked, winner };
  }

  /* =========================================================
   * YOUTUBE MUSIC SONG REQUEST (!play) METHODS
   * ========================================================= */
  updateMusicConfig(roomKey, patch) {
    const room = this.getRoom(roomKey);
    const m = room.music;
    const allowed = [
      'enabled',
      'command',
      'allowChatRequest',
      'maxQueueLength',
      'maxPerUser',
      'volume',
      'isPlaying',
      'overlayTheme',
      'showQueueCount'
    ];
    for (const k of allowed) {
      if (patch[k] !== undefined) {
        m[k] = patch[k];
      }
    }
    if (patch.command !== undefined) {
      const cleaned = String(patch.command || '!play').trim().split(/\s+/)[0] || '!play';
      m.command = cleaned;
    }
    if (patch.volume !== undefined) {
      m.volume = Math.max(0, Math.min(100, Number(patch.volume) || 0));
    }
    this.scheduleSave();
    return room;
  }

  enqueueTrack(roomKey, trackInfo, requester = { nickname: 'Host', uniqueId: 'host' }) {
    const room = this.getRoom(roomKey);
    const m = room.music;
    const maxQ = Math.max(1, Number(m.maxQueueLength) || 25);
    const maxUser = Math.max(1, Number(m.maxPerUser) || 3);

    const isHost = requester.uniqueId === 'host';
    if (!isHost) {
      if (m.queue.length >= maxQ) {
        return { ok: false, error: `Antrean lagu penuh (maks ${maxQ} lagu).`, room };
      }
      const userCount = m.queue.filter((t) => t.requestedById === requester.uniqueId).length;
      if (userCount >= maxUser) {
        return {
          ok: false,
          error: `${requester.nickname} sudah mencapai batas ${maxUser} lagu di antrean.`,
          room
        };
      }
    }

    const track = {
      id: `trk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      videoId: trackInfo.videoId,
      title: trackInfo.title,
      artist: trackInfo.artist,
      durationText: trackInfo.durationText || '0:00',
      durationSeconds: Number(trackInfo.durationSeconds) || 0,
      thumbnail: trackInfo.thumbnail,
      url: trackInfo.url,
      requestedBy: requester.nickname || 'Penonton',
      requestedById: requester.uniqueId || 'viewer',
      requestedAt: Date.now()
    };

    if (!m.currentTrack) {
      m.currentTrack = track;
      m.isPlaying = true;
    } else {
      m.queue.push(track);
    }

    this.scheduleSave();
    return { ok: true, track, startedImmediately: m.currentTrack.id === track.id, room };
  }

  nextTrack(roomKey) {
    const room = this.getRoom(roomKey);
    const m = room.music;
    if (m.currentTrack) {
      m.history.unshift(m.currentTrack);
      m.history = m.history.slice(0, 20);
    }
    if (m.queue.length > 0) {
      m.currentTrack = m.queue.shift();
      m.isPlaying = true;
    } else {
      m.currentTrack = null;
      m.isPlaying = false;
    }
    this.scheduleSave();
    return room;
  }

  toggleMusicPlay(roomKey) {
    const room = this.getRoom(roomKey);
    const m = room.music;
    if (!m.currentTrack && m.queue.length > 0) {
      m.currentTrack = m.queue.shift();
      m.isPlaying = true;
    } else if (m.currentTrack) {
      m.isPlaying = !m.isPlaying;
    }
    this.scheduleSave();
    return room;
  }

  removeQueuedTrack(roomKey, trackId) {
    const room = this.getRoom(roomKey);
    room.music.queue = room.music.queue.filter((t) => t.id !== trackId);
    this.scheduleSave();
    return room;
  }

  promoteQueuedTrack(roomKey, trackId) {
    const room = this.getRoom(roomKey);
    const idx = room.music.queue.findIndex((t) => t.id === trackId);
    if (idx > 0) {
      const [item] = room.music.queue.splice(idx, 1);
      room.music.queue.unshift(item);
      this.scheduleSave();
    }
    return room;
  }

  clearMusicQueue(roomKey) {
    const room = this.getRoom(roomKey);
    room.music.currentTrack = null;
    room.music.queue = [];
    room.music.isPlaying = false;
    this.scheduleSave();
    return room;
  }

  /* =========================================================
   * MODE GACHA (PRIZE & ZONK SPIN WHEEL) METHODS
   * ========================================================= */
  _sanitizeGachaItems(rawItems) {
    if (!Array.isArray(rawItems)) return [];
    const fallbackColors = ['#06b6d4', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#475569'];
    return rawItems
      .map((item, idx) => {
        const rawUrl = typeof item?.imageUrl === 'string' ? item.imageUrl.trim().slice(0, 500) : '';
        const safeImageUrl =
          rawUrl && (/^\/uploads\/[a-zA-Z0-9._-]+$/.test(rawUrl) || /^https?:\/\//i.test(rawUrl))
            ? rawUrl
            : '';
        return {
          id: String(item?.id || `g-${Date.now()}-${idx}`),
          label: String(item?.label || (item?.isZonk ? 'ZONK!' : `Hadiah ${idx + 1}`)).trim().slice(0, 40),
          icon: String(item?.icon || (item?.isZonk ? '😭' : '🎁')).trim().slice(0, 4),
          imageUrl: safeImageUrl,
          color: String(item?.color || fallbackColors[idx % fallbackColors.length]),
          isZonk: Boolean(item?.isZonk),
          weight: Math.max(1, Math.min(1000, Number(item?.weight) || 10))
        };
      })
      .slice(0, 16);
  }

  _pickWeightedGachaIndex(items) {
    const total = items.reduce((sum, it) => sum + Math.max(1, Number(it.weight) || 1), 0);
    let r = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
      r -= Math.max(1, Number(items[i].weight) || 1);
      if (r <= 0) return i;
    }
    return items.length - 1;
  }

  _handleGachaGift(room, event, coins) {
    const g = room.gacha;
    if (!g || !g.enabled || !Array.isArray(g.items) || g.items.length === 0) return;

    const now = Date.now();
    const gachaMode = g.mode || 'auction';

    // MODE 1: LELANG GACHA -> kumpulkan bid saat ronde berjalan, Top 1 otomatis spin saat 00:00!
    if (gachaMode === 'auction') {
      if (g.roundStatus !== 'running') return;
      if (!g.endsAt || now >= g.endsAt) {
        this.finishGachaRoundAndSpin(room.roomKey);
        return;
      }
      const minBid = Math.max(1, Number(g.minCoins) || 1);
      if (coins < minBid) return;

      const repeatCount = Math.max(1, Number(event.repeatCount) || 1);
      if (!Array.isArray(g.bids)) g.bids = [];
      const existing = g.bids.find((b) => b.uniqueId === event.uniqueId);
      if (existing) {
        existing.totalCoins += coins;
        existing.bidCount += repeatCount;
        existing.nickname = event.nickname || existing.nickname;
        existing.lastGiftName = event.giftName || existing.lastGiftName;
        existing.lastBidAt = now;
        if (event.avatar) existing.avatar = event.avatar;
      } else {
        g.bids.push({
          uniqueId: event.uniqueId || 'viewer',
          nickname: event.nickname || event.uniqueId || 'Penonton',
          avatar: event.avatar || '',
          totalCoins: coins,
          bidCount: repeatCount,
          lastGiftName: event.giftName || 'Gift',
          lastBidAt: now
        });
      }
      g.bids.sort((a, b) => b.totalCoins - a.totalCoins || a.lastBidAt - b.lastBidAt);
      g.bids = g.bids.slice(0, 30);
      return;
    }

    // MODE 2: INSTANT -> gift langsung memicu spin sesuai minCoins
    const minCoins = Math.max(1, Number(g.minCoins) || 100);
    const mode = g.triggerMode || 'at_least';
    let spinCount = 0;

    if (mode === 'exact') {
      if (coins === minCoins) spinCount = 1;
    } else if (mode === 'multi') {
      if (coins >= minCoins) {
        spinCount = Math.min(10, Math.floor(coins / minCoins));
      }
    } else {
      if (coins >= minCoins) spinCount = 1;
    }

    if (spinCount <= 0) return;

    for (let i = 0; i < spinCount; i++) {
      if (g.queue.length >= 30) break;
      g.queue.push({
        id: `spin-${now}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        uniqueId: event.uniqueId || 'viewer',
        nickname: event.nickname || event.uniqueId || 'Penonton',
        avatar: event.avatar || '',
        giftName: event.giftName || 'Gift',
        coins,
        queuedAt: now
      });
    }

    this._advanceGachaQueue(room);
  }

  startGachaRound(roomKey) {
    const room = this.getRoom(roomKey);
    const g = room.gacha;
    if (g.roundStatus === 'ended' || g.roundStatus === 'idle') {
      g.bids = [];
      g.roundWinner = null;
      g.status = 'idle';
      g.currentSpin = null;
      g.resultUntil = null;
      g.queue = [];
      g.remainingSeconds = Math.max(10, Number(g.durationSeconds) || 60);
    }
    const sec = Math.max(1, Number(g.remainingSeconds) || Number(g.durationSeconds) || 60);
    g.roundStatus = 'running';
    g.endsAt = Date.now() + sec * 1000;
    g.remainingSeconds = sec;
    this.scheduleSave();
    return room;
  }

  pauseGachaRound(roomKey) {
    const room = this.getRoom(roomKey);
    const g = room.gacha;
    if (g.roundStatus !== 'running') return room;
    const rem = g.endsAt ? Math.max(0, Math.ceil((g.endsAt - Date.now()) / 1000)) : g.remainingSeconds;
    g.roundStatus = 'paused';
    g.remainingSeconds = rem;
    g.endsAt = null;
    this.scheduleSave();
    return room;
  }

  extendGachaRound(roomKey, extraSeconds = 15) {
    const room = this.getRoom(roomKey);
    const g = room.gacha;
    const add = Math.max(1, Number(extraSeconds) || 15);
    const now = Date.now();
    if (g.roundStatus === 'running' && g.endsAt) {
      g.endsAt += add * 1000;
      g.remainingSeconds = Math.max(0, Math.ceil((g.endsAt - now) / 1000));
    } else if (g.roundStatus === 'ended') {
      g.roundStatus = 'running';
      g.roundWinner = null;
      g.endsAt = now + add * 1000;
      g.remainingSeconds = add;
    } else {
      g.remainingSeconds = (Number(g.remainingSeconds) || 0) + add;
    }
    this.scheduleSave();
    return room;
  }

  finishGachaRoundAndSpin(roomKey) {
    const room = this.getRoom(roomKey);
    const g = room.gacha;
    // Prevent duplicate spin queue if host double-clicks Finish while already spinning
    if (g.roundStatus === 'ended' && g.status === 'spinning') {
      return { room, winner: g.roundWinner };
    }
    g.roundStatus = 'ended';
    g.remainingSeconds = 0;
    g.endsAt = null;
    const top1 = Array.isArray(g.bids) && g.bids.length > 0 ? g.bids[0] : null;
    g.roundWinner = top1;

    if (top1 && Array.isArray(g.items) && g.items.length > 0) {
      const now = Date.now();
      g.queue.push({
        id: `spin-top1-${now}-${Math.random().toString(36).slice(2, 6)}`,
        uniqueId: top1.uniqueId,
        nickname: top1.nickname,
        avatar: top1.avatar || '',
        giftName: top1.lastGiftName || 'Top 1 Gacha',
        coins: top1.totalCoins,
        queuedAt: now
      });
      this._advanceGachaQueue(room);
    }
    this.scheduleSave();
    return { room, winner: top1 };
  }

  _advanceGachaQueue(room) {
    const g = room.gacha;
    if (!g || g.status === 'spinning') return false;
    if (!Array.isArray(g.items) || g.items.length === 0) return false;
    if (!Array.isArray(g.queue) || g.queue.length === 0) return false;

    const ticket = g.queue.shift();
    const winnerIndex = this._pickWeightedGachaIndex(g.items);
    const resultItem = g.items[winnerIndex];
    const now = Date.now();
    const durationMs = Math.max(2500, Math.min(9000, Number(g.spinDurationMs) || 4800));

    g.status = 'spinning';
    g.resultUntil = null;
    g.currentSpin = {
      id: ticket.id,
      uniqueId: ticket.uniqueId,
      nickname: ticket.nickname,
      avatar: ticket.avatar || '',
      giftName: ticket.giftName || 'Gift',
      coins: Number(ticket.coins) || Number(g.minCoins) || 100,
      startedAt: now,
      durationMs,
      endsAt: now + durationMs,
      winnerIndex,
      resultItem: { ...resultItem }
    };
    return true;
  }

  triggerManualGachaSpin(roomKey, payload = {}) {
    const room = this.getRoom(roomKey);
    const g = room.gacha;
    if (!Array.isArray(g.items) || g.items.length === 0) {
      return { ok: false, error: 'Tambahkan minimal 1 item hadiah/zonk terlebih dahulu.' };
    }
    const top1 = Array.isArray(g.bids) && g.bids.length > 0 ? g.bids[0] : null;
    const useTop1 = Boolean(payload.useTop1 && top1);
    const now = Date.now();
    g.queue.push({
      id: `spin-${now}-${Math.random().toString(36).slice(2, 6)}`,
      uniqueId: String(useTop1 ? top1.uniqueId : payload.uniqueId || 'host_test'),
      nickname: String(useTop1 ? top1.nickname : payload.nickname || 'Sultan_Rizky'),
      avatar: String(useTop1 ? top1.avatar || '' : payload.avatar || ''),
      giftName: String(useTop1 ? top1.lastGiftName || 'Top 1 Gacha' : payload.giftName || 'Gacha Spin'),
      coins: Math.max(1, Number(useTop1 ? top1.totalCoins : payload.coins) || Number(g.minCoins) || 100),
      queuedAt: now
    });
    this._advanceGachaQueue(room);
    this.scheduleSave();
    return { ok: true, room };
  }

  tickGacha(roomKey, now = Date.now()) {
    const room = this.getRoom(roomKey);
    const g = room.gacha;
    if (!g) return { changed: false, finishedSpin: null };

    // 1. Auction-Gacha countdown -> auto-spin Top 1 at 00:00!
    if ((g.mode || 'auction') === 'auction' && g.roundStatus === 'running' && g.endsAt) {
      const rem = Math.max(0, Math.ceil((g.endsAt - now) / 1000));
      if (rem <= 0) {
        this.finishGachaRoundAndSpin(roomKey);
        return { changed: true, finishedSpin: null };
      } else if (rem !== g.remainingSeconds) {
        g.remainingSeconds = rem;
      }
    }

    // 2. Spin animation completion -> reveal result
    if (g.status === 'spinning' && g.currentSpin && now >= g.currentSpin.endsAt) {
      g.status = 'result';
      g.resultUntil = now + 4200;
      const item = g.currentSpin.resultItem;
      g.stats.totalSpins = (g.stats.totalSpins || 0) + 1;
      if (item.isZonk) {
        g.stats.totalZonks = (g.stats.totalZonks || 0) + 1;
      } else {
        g.stats.totalPrizes = (g.stats.totalPrizes || 0) + 1;
      }
      g.history.unshift({
        id: g.currentSpin.id,
        uniqueId: g.currentSpin.uniqueId,
        nickname: g.currentSpin.nickname,
        avatar: g.currentSpin.avatar || '',
        giftName: g.currentSpin.giftName,
        coins: g.currentSpin.coins,
        itemLabel: item.label,
        itemIcon: item.icon,
        itemImage: item.imageUrl || '',
        itemColor: item.color,
        isZonk: Boolean(item.isZonk),
        at: now
      });
      g.history = g.history.slice(0, 25);
      this.scheduleSave();
      return { changed: true, finishedSpin: g.currentSpin };
    }

    if (g.status === 'result' && g.resultUntil && now >= g.resultUntil) {
      if (g.queue.length > 0) {
        this._advanceGachaQueue(room);
        this.scheduleSave();
        return { changed: true, finishedSpin: null };
      }
      g.resultUntil = null;
    }

    return { changed: false, finishedSpin: null };
  }

  updateGachaConfig(roomKey, patch = {}) {
    const room = this.getRoom(roomKey);
    const g = room.gacha;
    const allowed = [
      'title',
      'mode',
      'enabled',
      'visible',
      'minCoins',
      'triggerMode',
      'durationSeconds',
      'spinDurationMs',
      'theme'
    ];
    for (const k of allowed) {
      if (patch[k] !== undefined) {
        g[k] = patch[k];
      }
    }
    if (patch.minCoins !== undefined) {
      g.minCoins = Math.max(1, Number(patch.minCoins) || 1);
    }
    if (patch.durationSeconds !== undefined) {
      g.durationSeconds = Math.max(10, Math.min(3600, Number(patch.durationSeconds) || 60));
      if (g.roundStatus === 'idle') {
        g.remainingSeconds = g.durationSeconds;
      }
    }
    if (patch.spinDurationMs !== undefined) {
      g.spinDurationMs = Math.max(2500, Math.min(9000, Number(patch.spinDurationMs) || 4800));
    }
    if (Array.isArray(patch.items)) {
      const cleaned = this._sanitizeGachaItems(patch.items);
      if (cleaned.length > 0) {
        g.items = cleaned;
      }
    }
    this.scheduleSave();
    return room;
  }

  toggleGachaEnabled(roomKey) {
    const room = this.getRoom(roomKey);
    room.gacha.enabled = !room.gacha.enabled;
    this.scheduleSave();
    return room;
  }

  toggleGachaVisibility(roomKey) {
    const room = this.getRoom(roomKey);
    room.gacha.visible = !room.gacha.visible;
    this.scheduleSave();
    return room;
  }

  clearGachaQueue(roomKey) {
    const room = this.getRoom(roomKey);
    room.gacha.queue = [];
    this.scheduleSave();
    return room;
  }

  clearGachaHistory(roomKey) {
    const room = this.getRoom(roomKey);
    room.gacha.history = [];
    room.gacha.stats = { totalSpins: 0, totalPrizes: 0, totalZonks: 0 };
    this.scheduleSave();
    return room;
  }

  resetGacha(roomKey) {
    const room = this.getRoom(roomKey);
    room.gacha.status = 'idle';
    room.gacha.currentSpin = null;
    room.gacha.resultUntil = null;
    room.gacha.queue = [];
    room.gacha.roundStatus = 'idle';
    room.gacha.remainingSeconds = Math.max(10, Number(room.gacha.durationSeconds) || 60);
    room.gacha.endsAt = null;
    room.gacha.bids = [];
    room.gacha.roundWinner = null;
    this.scheduleSave();
    return room;
  }

  /* =========================================================
   * TEBAK-TEBAKAN LIVE (QUIZ / FIRST CORRECT VIEWER WINS)
   * ========================================================= */
  _sanitizeQuizAnswers(raw) {
    const arr = Array.isArray(raw) ? raw : String(raw || '').split(',');
    return arr
      .map((s) => String(s || '').trim())
      .filter(Boolean)
      .slice(0, 15);
  }

  _isQuizAnswerMatch(comment, answers, matchMode = 'contains') {
    const normComment = normalizeQuizText(comment);
    if (!normComment) return false;
    const paddedComment = ` ${normComment} `;

    for (const ans of answers || []) {
      const normAns = normalizeQuizText(ans);
      if (!normAns) continue;
      if (matchMode === 'exact') {
        if (normComment === normAns) return true;
      } else {
        // Word-boundary match for short answers (<= 3 chars) to prevent false positives,
        // or phrase/word match for longer answers
        if (normComment === normAns || paddedComment.includes(` ${normAns} `)) {
          return true;
        }
        if (normAns.length >= 4 && normComment.includes(normAns)) {
          return true;
        }
      }
    }
    return false;
  }

  _handleQuizChat(room, event) {
    const q = room.quiz;
    if (!q || q.status !== 'active') return;
    if (!event.comment) return;

    const now = Date.now();
    if (q.endsAt && now >= q.endsAt) {
      q.status = 'timeout';
      q.remainingSeconds = 0;
      q.endsAt = null;
      return;
    }

    const matched = this._isQuizAnswerMatch(event.comment, q.answers, q.matchMode || 'contains');
    if (matched) {
      // FIRST viewer to answer correctly immediately locks the round and wins!
      const reactionMs = q.startedAt ? Math.max(100, now - q.startedAt) : 0;
      q.status = 'answered';
      q.endsAt = null;
      q.remainingSeconds = 0;
      q.winner = {
        uniqueId: event.uniqueId || 'viewer',
        nickname: event.nickname || event.uniqueId || 'Penonton',
        avatar: event.avatar || '',
        answerText: String(event.comment).trim(),
        answeredAt: now,
        reactionMs
      };

      if (!Array.isArray(q.leaderboard)) q.leaderboard = [];
      const existing = q.leaderboard.find((u) => u.uniqueId === q.winner.uniqueId);
      if (existing) {
        existing.wins += 1;
        existing.nickname = q.winner.nickname;
        if (q.winner.avatar) existing.avatar = q.winner.avatar;
        if (reactionMs > 0 && (!existing.fastestMs || reactionMs < existing.fastestMs)) {
          existing.fastestMs = reactionMs;
        }
        existing.lastWinAt = now;
      } else {
        q.leaderboard.push({
          uniqueId: q.winner.uniqueId,
          nickname: q.winner.nickname,
          avatar: q.winner.avatar || '',
          wins: 1,
          fastestMs: reactionMs,
          lastWinAt: now
        });
      }
      q.leaderboard.sort((a, b) => b.wins - a.wins || (a.fastestMs || 999999) - (b.fastestMs || 999999));
      q.leaderboard = q.leaderboard.slice(0, 25);
    } else {
      if (!Array.isArray(q.recentGuesses)) q.recentGuesses = [];
      q.recentGuesses.unshift({
        id: event.id || `guess-${now}-${Math.random().toString(36).slice(2, 6)}`,
        uniqueId: event.uniqueId || 'viewer',
        nickname: event.nickname || event.uniqueId || 'Penonton',
        avatar: event.avatar || '',
        comment: String(event.comment).trim().slice(0, 80),
        at: now
      });
      q.recentGuesses = q.recentGuesses.slice(0, 6);
    }
  }

  updateQuizConfig(roomKey, patch = {}) {
    const room = this.getRoom(roomKey);
    const q = room.quiz;
    const allowed = ['title', 'visible', 'theme', 'question', 'hint', 'showHint', 'matchMode', 'durationSeconds'];
    for (const k of allowed) {
      if (patch[k] !== undefined) {
        q[k] = patch[k];
      }
    }
    if (patch.imageUrl !== undefined) {
      const rawUrl = typeof patch.imageUrl === 'string' ? patch.imageUrl.trim().slice(0, 500) : '';
      q.imageUrl =
        rawUrl && (/^\/uploads\/[a-zA-Z0-9._-]+$/.test(rawUrl) || /^https?:\/\//i.test(rawUrl))
          ? rawUrl
          : '';
    }
    if (patch.answers !== undefined) {
      const cleaned = this._sanitizeQuizAnswers(patch.answers);
      if (cleaned.length > 0) q.answers = cleaned;
    }
    if (patch.durationSeconds !== undefined) {
      q.durationSeconds = Math.max(0, Math.min(600, Number(patch.durationSeconds) || 0));
      if (q.status === 'idle') {
        q.remainingSeconds = q.durationSeconds;
      }
    }
    if (Array.isArray(patch.questionBank)) {
      q.questionBank = patch.questionBank
        .map((item, idx) => ({
          id: String(item?.id || `qb-${Date.now()}-${idx}`),
          category: String(item?.category || 'Custom').slice(0, 30),
          question: String(item?.question || '').trim().slice(0, 220),
          answers: this._sanitizeQuizAnswers(item?.answers),
          hint: String(item?.hint || '').trim().slice(0, 140),
          imageUrl:
            typeof item?.imageUrl === 'string' &&
            (/^\/uploads\/[a-zA-Z0-9._-]+$/.test(item.imageUrl.trim()) ||
              /^https?:\/\//i.test(item.imageUrl.trim()))
              ? item.imageUrl.trim()
              : ''
        }))
        .filter((it) => it.question && it.answers.length > 0)
        .slice(0, 60);
    }
    this.scheduleSave();
    return room;
  }

  startQuiz(roomKey, payload = {}) {
    const room = this.getRoom(roomKey);
    const q = room.quiz;
    if (payload.question !== undefined) q.question = String(payload.question).trim();
    if (payload.answers !== undefined) {
      const cleaned = this._sanitizeQuizAnswers(payload.answers);
      if (cleaned.length > 0) q.answers = cleaned;
    }
    if (payload.hint !== undefined) q.hint = String(payload.hint).trim();
    if (payload.imageUrl !== undefined) {
      const rawUrl = String(payload.imageUrl || '').trim();
      q.imageUrl =
        rawUrl && (/^\/uploads\/[a-zA-Z0-9._-]+$/.test(rawUrl) || /^https?:\/\//i.test(rawUrl))
          ? rawUrl
          : '';
    }

    if (!q.question || !Array.isArray(q.answers) || q.answers.length === 0) {
      return { ok: false, error: 'Isi pertanyaan dan minimal 1 jawaban benar terlebih dahulu.' };
    }

    const now = Date.now();
    const dur = Math.max(0, Number(q.durationSeconds) || 0);
    q.status = 'active';
    q.winner = null;
    q.showHint = false;
    q.recentGuesses = [];
    q.startedAt = now;
    q.remainingSeconds = dur;
    q.endsAt = dur > 0 ? now + dur * 1000 : null;
    this.scheduleSave();
    return { ok: true, room };
  }

  loadRandomQuizQuestion(roomKey, autoStart = true) {
    const room = this.getRoom(roomKey);
    const q = room.quiz;
    const bank = Array.isArray(q.questionBank) && q.questionBank.length > 0 ? q.questionBank : DEFAULT_QUIZ_BANK;
    let nextIdx = Math.floor(Math.random() * bank.length);
    if (bank.length > 1 && nextIdx === q.currentBankIndex) {
      nextIdx = (nextIdx + 1) % bank.length;
    }
    const chosen = bank[nextIdx];
    q.currentBankIndex = nextIdx;
    q.question = chosen.question;
    q.answers = [...chosen.answers];
    q.hint = chosen.hint || '';
    q.imageUrl = chosen.imageUrl || '';
    q.showHint = false;

    if (autoStart) {
      return this.startQuiz(roomKey);
    }
    q.status = 'idle';
    q.winner = null;
    q.recentGuesses = [];
    q.endsAt = null;
    q.remainingSeconds = Math.max(0, Number(q.durationSeconds) || 0);
    this.scheduleSave();
    return { ok: true, room };
  }

  revealQuizAnswer(roomKey) {
    const room = this.getRoom(roomKey);
    const q = room.quiz;
    q.status = 'timeout';
    q.endsAt = null;
    q.remainingSeconds = 0;
    this.scheduleSave();
    return room;
  }

  toggleQuizHint(roomKey) {
    const room = this.getRoom(roomKey);
    room.quiz.showHint = !room.quiz.showHint;
    this.scheduleSave();
    return room;
  }

  toggleQuizVisibility(roomKey) {
    const room = this.getRoom(roomKey);
    room.quiz.visible = !room.quiz.visible;
    this.scheduleSave();
    return room;
  }

  resetQuizRound(roomKey) {
    const room = this.getRoom(roomKey);
    const q = room.quiz;
    q.status = 'idle';
    q.winner = null;
    q.recentGuesses = [];
    q.showHint = false;
    q.endsAt = null;
    q.startedAt = null;
    q.remainingSeconds = Math.max(0, Number(q.durationSeconds) || 0);
    this.scheduleSave();
    return room;
  }

  resetQuizLeaderboard(roomKey) {
    const room = this.getRoom(roomKey);
    room.quiz.leaderboard = [];
    this.scheduleSave();
    return room;
  }

  tickQuiz(roomKey, now = Date.now()) {
    const room = this.getRoom(roomKey);
    const q = room.quiz;
    if (!q || q.status !== 'active' || !q.endsAt) return { changed: false };
    const rem = Math.max(0, Math.ceil((q.endsAt - now) / 1000));
    if (rem <= 0) {
      q.status = 'timeout';
      q.remainingSeconds = 0;
      q.endsAt = null;
      this.scheduleSave();
      return { changed: true };
    } else if (rem !== q.remainingSeconds) {
      q.remainingSeconds = rem;
    }
    return { changed: false };
  }
}

module.exports = new RoomStore();
