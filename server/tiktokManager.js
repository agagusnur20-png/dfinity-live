const {
  TikTokLiveConnection,
  WebcastEvent,
  ControlEvent
} = require('tiktok-live-connector');
const { getGiftMeta } = require('./gifts');
const { searchTrack } = require('./musicService');

function firstUrl(img) {
  if (!img) return '';
  if (typeof img === 'string') return img;
  return (
    img.urlList?.[0] ||
    img.url_list?.[0] ||
    img.url?.[0] ||
    img.urls?.[0] ||
    ''
  );
}

function extractUser(data) {
  const u = data?.user || data || {};
  const uniqueId =
    u.displayId ||
    u.uniqueId ||
    data?.uniqueId ||
    u.idStr ||
    u.id ||
    (u.nickname ? String(u.nickname).toLowerCase().replace(/\s+/g, '_') : '') ||
    'viewer';
  const nickname = u.nickname || data?.nickname || u.displayId || uniqueId;
  const avatar =
    firstUrl(u.avatarThumb) ||
    firstUrl(u.avatarMedium) ||
    firstUrl(u.avatarLarge) ||
    firstUrl(u.avatarJpg) ||
    firstUrl(u.profilePicture) ||
    firstUrl(u.profilePictureMedium) ||
    data?.profilePictureUrl ||
    '';
  const isModerator = Boolean(
    data?.userIdentity?.isModeratorOfAnchor ||
      u.userAttr?.isAdmin ||
      u.isModerator ||
      data?.isModerator
  );
  const isSubscriber = Boolean(
    data?.userIdentity?.isSubscriberOfAnchor ||
      u.isSubscribe ||
      u.subscribeInfo?.isSubscribed ||
      data?.isSubscriber
  );
  return { uniqueId: String(uniqueId), nickname: String(nickname), avatar, isModerator, isSubscriber };
}

class TikTokManager {
  constructor(io, store) {
    this.io = io;
    this.store = store;
    this.connections = new Map();
    // Track active gift combo streaks per room so we emit instant delta updates with 0 delay & 0 double-counting
    this.giftStreaks = new Map(); // key -> { count, updatedAt }
  }

  getStatus(roomKey) {
    const entry = this.connections.get(roomKey);
    if (!entry) {
      const room = this.store.getRoom(roomKey);
      return {
        status: 'disconnected',
        username: room.tiktokUsername || '',
        roomId: null,
        connectedAt: null,
        error: null
      };
    }
    return {
      status: entry.status,
      username: entry.username,
      roomId: entry.roomId || null,
      connectedAt: entry.connectedAt || null,
      error: entry.error || null
    };
  }

  broadcastStatus(roomKey) {
    this.io.to(roomKey).emit('connection:status', this.getStatus(roomKey));
  }

  async connect(roomKey, rawUsername) {
    const username = String(rawUsername || '')
      .trim()
      .replace(/^https?:\/\/(www\.)?tiktok\.com\/@/i, '')
      .replace(/\/live.*$/i, '')
      .replace(/^@/, '')
      .trim();

    if (!username) {
      throw new Error('Username TikTok tidak boleh kosong.');
    }

    await this.disconnect(roomKey);

    const room = this.store.getRoom(roomKey);
    room.tiktokUsername = username;
    this.store.scheduleSave();

    const connOptions = {
      processInitialData: false,
      enableExtendedGiftInfo: false,
      fetchRoomInfoOnConnect: true
    };
    if (process.env.EULER_API_KEY) {
      connOptions.signApiKey = process.env.EULER_API_KEY;
    }
    const conn = new TikTokLiveConnection(username, connOptions);

    const entry = {
      conn,
      status: 'connecting',
      username,
      roomId: null,
      connectedAt: null,
      error: null
    };
    this.connections.set(roomKey, entry);
    this.broadcastStatus(roomKey);

    conn.on(WebcastEvent.CHAT, (data) => {
      const user = extractUser(data);
      const commentText = String(data?.content ?? data?.comment ?? '').trim();
      if (!commentText) return;
      const event = {
        id: `tt-chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: 'chat',
        source: 'tiktok',
        uniqueId: user.uniqueId,
        nickname: user.nickname,
        avatar: user.avatar,
        comment: commentText,
        isModerator: user.isModerator,
        isSubscriber: user.isSubscriber,
        timestamp: Date.now()
      };
      this.emitRoomEvent(roomKey, event);
    });

    conn.on(WebcastEvent.GIFT, (data) => {
      const g = data?.gift || data?.giftDetails || {};
      const giftType = Number(g.type ?? g.giftType ?? data?.giftType ?? 0);
      const isStreakable = giftType === 1 || Boolean(g.combo);
      const repeatEnd = Boolean(data?.repeatEnd);
      const user = extractUser(data);
      const currentRepeatCount = Math.max(
        1,
        Number(data?.repeatCount || data?.comboCount || 1)
      );

      let deltaCount = currentRepeatCount;
      if (isStreakable) {
        const streakId = data?.groupId && String(data.groupId) !== '0'
          ? String(data.groupId)
          : `${data?.giftId || g.id || 'gift'}`;
        const streakKey = `${roomKey}:${user.uniqueId}:${streakId}`;
        const now = Date.now();
        const prev = this.giftStreaks.get(streakKey);
        const isFreshPrev = prev && now - prev.updatedAt < 25000;

        if (isFreshPrev && currentRepeatCount >= prev.count) {
          deltaCount = currentRepeatCount - prev.count;
        } else {
          deltaCount = currentRepeatCount;
        }

        if (repeatEnd) {
          this.giftStreaks.delete(streakKey);
        } else {
          this.giftStreaks.set(streakKey, { count: currentRepeatCount, updatedAt: now });
        }

        // Prune stale streak entries occasionally
        if (this.giftStreaks.size > 300) {
          for (const [k, v] of this.giftStreaks.entries()) {
            if (now - v.updatedAt > 30000) this.giftStreaks.delete(k);
          }
        }

        // If repeatEnd arrived with no new taps since the last delta, skip to prevent double-counting
        if (deltaCount <= 0) {
          return;
        }
      }

      const rawGiftName =
        g.name ||
        g.giftName ||
        data?.extendedGiftInfo?.name ||
        data?.giftName ||
        data?.giftId;
      const rawDiamonds = Number(
        g.diamondCount ??
          data?.extendedGiftInfo?.diamond_count ??
          data?.diamondCount ??
          0
      );
      const meta = getGiftMeta(rawGiftName, rawDiamonds || 1);
      const unitCoins = rawDiamonds > 0 ? rawDiamonds : meta.coins || 1;
      const totalCoins = unitCoins * deltaCount;
      const giftImage =
        firstUrl(g.image) ||
        firstUrl(g.icon) ||
        firstUrl(g.giftImage) ||
        firstUrl(data?.extendedGiftInfo?.image) ||
        data?.giftPictureUrl ||
        '';

      const event = {
        id: `tt-gift-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: 'gift',
        source: 'tiktok',
        uniqueId: user.uniqueId,
        nickname: user.nickname,
        avatar: user.avatar,
        giftName:
          g.name ||
          g.giftName ||
          data?.extendedGiftInfo?.name ||
          meta.name,
        giftIcon: meta.icon,
        giftImage,
        giftTier: meta.tier,
        giftColor: meta.color,
        repeatCount: deltaCount,
        coins: totalCoins,
        timestamp: Date.now()
      };
      this.emitRoomEvent(roomKey, event);
    });

    conn.on(WebcastEvent.FOLLOW, (data) => {
      const user = extractUser(data);
      const event = {
        id: `tt-follow-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: 'follow',
        source: 'tiktok',
        uniqueId: user.uniqueId,
        nickname: user.nickname,
        avatar: user.avatar,
        timestamp: Date.now()
      };
      this.emitRoomEvent(roomKey, event);
    });

    conn.on(WebcastEvent.SHARE, (data) => {
      const user = extractUser(data);
      const event = {
        id: `tt-share-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: 'share',
        source: 'tiktok',
        uniqueId: user.uniqueId,
        nickname: user.nickname,
        avatar: user.avatar,
        timestamp: Date.now()
      };
      this.emitRoomEvent(roomKey, event);
    });

    conn.on(WebcastEvent.LIKE, (data) => {
      const user = extractUser(data);
      const likeCount = Math.max(1, Number(data?.count ?? data?.likeCount ?? 1));
      const totalLikeCount = Number(data?.total ?? data?.totalLikeCount ?? 0);
      const event = {
        id: `tt-like-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: 'like',
        source: 'tiktok',
        uniqueId: user.uniqueId,
        nickname: user.nickname,
        avatar: user.avatar,
        likeCount,
        totalLikeCount,
        timestamp: Date.now()
      };
      const updatedRoom = this.store.pushEvent(roomKey, event);
      if (totalLikeCount > 0) {
        updatedRoom.stats.likeCount = totalLikeCount;
      }
      this.io.to(roomKey).emit('live:event', event);
      this.io.to(roomKey).emit('room:state', this.serializeRoom(roomKey));
    });

    conn.on(WebcastEvent.ROOM_USER, (data) => {
      const currentRoom = this.store.getRoom(roomKey);
      const viewers = Number(data?.total ?? data?.viewerCount ?? 0);
      if (!Number.isNaN(viewers)) {
        currentRoom.stats.viewerCount = viewers;
        this.io.to(roomKey).emit('room:stats', currentRoom.stats);
      }
    });

    conn.on(WebcastEvent.STREAM_END, () => {
      entry.status = 'disconnected';
      entry.error = 'Siaran TikTok LIVE telah berakhir.';
      this.broadcastStatus(roomKey);
    });

    conn.on(ControlEvent.DISCONNECTED, () => {
      if (this.connections.get(roomKey) === entry && entry.status === 'connected') {
        entry.status = 'disconnected';
        this.broadcastStatus(roomKey);
      }
    });

    conn.on(ControlEvent.ERROR, (err) => {
      console.error(
        `[TikTok:${roomKey}] Stream error:`,
        err?.info || err?.message || err
      );
    });

    try {
      const state = await conn.connect();
      entry.status = 'connected';
      entry.roomId = state?.roomId || null;
      entry.connectedAt = Date.now();
      entry.error = null;
      this.broadcastStatus(roomKey);
      return this.getStatus(roomKey);
    } catch (err) {
      let message =
        err?.message ||
        'Gagal terhubung ke TikTok LIVE. Pastikan akun sedang LIVE dan username benar.';
      if (/offline|not live|UserOfflineError/i.test(message)) {
        message = `Akun @${username} sedang tidak LIVE. Mulai Go LIVE di TikTok dulu lalu klik Hubungkan lagi.`;
      }
      entry.status = 'error';
      entry.error = message;
      this.broadcastStatus(roomKey);
      throw new Error(message);
    }
  }

  async disconnect(roomKey) {
    // Clear active gift combo streaks for this room
    const prefix = `${roomKey}:`;
    for (const k of this.giftStreaks.keys()) {
      if (k.startsWith(prefix)) this.giftStreaks.delete(k);
    }

    const entry = this.connections.get(roomKey);
    if (entry) {
      try {
        await entry.conn.disconnect();
      } catch (_) {
        // ignore disconnect errors
      }
      this.connections.delete(roomKey);
      this.broadcastStatus(roomKey);
    }
    return this.getStatus(roomKey);
  }

  emitRoomEvent(roomKey, event) {
    const beforeRoom = this.store.getRoom(roomKey);
    const prevAuctionStatus = beforeRoom.auction?.status;
    const prevQuizStatus = beforeRoom.quiz?.status;
    this.store.pushEvent(roomKey, event);
    const serialized = this.serializeRoom(roomKey);
    this.io.to(roomKey).emit('live:event', event);
    this.io.to(roomKey).emit('room:state', serialized);

    if (prevAuctionStatus === 'running' && serialized.auction?.status === 'ended') {
      this.io.to(roomKey).emit('auction:ended', serialized.auction);
    }

    if (prevQuizStatus === 'active' && serialized.quiz?.status === 'answered' && serialized.quiz?.winner) {
      this.io.to(roomKey).emit('quiz:winner', {
        winner: serialized.quiz.winner,
        quiz: serialized.quiz
      });
    }

    // Handle !play YouTube Music song requests from TikTok LIVE chat or Simulator
    if (event.type === 'chat' && event.comment) {
      const room = this.store.getRoom(roomKey);
      const music = room.music;
      if (music && music.enabled && music.allowChatRequest) {
        const raw = String(event.comment).trim();
        const cmd = String(music.command || '!play').trim().toLowerCase();
        const lower = raw.toLowerCase();
        let query = '';
        if (lower.startsWith(`${cmd} `)) {
          query = raw.slice(cmd.length).trim();
        } else if (lower.startsWith('!sr ')) {
          query = raw.slice(4).trim();
        }
        if (query) {
          this.handleChatMusicRequest(room.roomKey, query, {
            nickname: event.nickname || 'Penonton',
            uniqueId: event.uniqueId || 'viewer'
          });
        }
      }
    }
  }

  async handleChatMusicRequest(roomKey, query, requester) {
    try {
      const trackInfo = await searchTrack(query);
      const result = this.store.enqueueTrack(roomKey, trackInfo, requester);
      if (result.ok) {
        const state = this.serializeRoom(roomKey);
        this.io.to(roomKey).emit('room:state', state);
        this.io.to(roomKey).emit('music:queued', {
          track: result.track,
          startedImmediately: result.startedImmediately
        });
      }
    } catch (err) {
      console.error(`[Music:${roomKey}] Gagal mencari lagu "${query}":`, err.message);
    }
  }

  serializeRoom(roomKey) {
    const room = this.store.getRoom(roomKey);
    return {
      ...room,
      connection: this.getStatus(roomKey)
    };
  }
}

module.exports = TikTokManager;
