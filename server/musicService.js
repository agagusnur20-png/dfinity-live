const yts = require('yt-search');

function extractYouTubeVideoId(input) {
  const str = String(input || '').trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|music\.youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/
  ];
  for (const re of patterns) {
    const m = str.match(re);
    if (m) return m[1];
  }
  return null;
}

async function searchTrack(rawQuery) {
  const query = String(rawQuery || '').trim();
  if (!query) {
    throw new Error('Judul lagu atau link YouTube tidak boleh kosong.');
  }

  const directId = extractYouTubeVideoId(query);
  if (directId) {
    try {
      const info = await yts({ videoId: directId });
      if (info && info.videoId) {
        return {
          videoId: info.videoId,
          title: info.title || 'YouTube Track',
          artist: info.author?.name || 'YouTube Music',
          durationText: info.timestamp || '0:00',
          durationSeconds: Number(info.seconds) || 0,
          thumbnail:
            info.thumbnail ||
            info.image ||
            `https://i.ytimg.com/vi/${info.videoId}/hqdefault.jpg`,
          url: `https://music.youtube.com/watch?v=${info.videoId}`
        };
      }
    } catch (_) {
      // Fallback to direct videoId metadata
    }
    return {
      videoId: directId,
      title: `YouTube Track (${directId})`,
      artist: 'YouTube Music',
      durationText: '--:--',
      durationSeconds: 0,
      thumbnail: `https://i.ytimg.com/vi/${directId}/hqdefault.jpg`,
      url: `https://music.youtube.com/watch?v=${directId}`
    };
  }

  // Prefer official audio / music results when searching by song title
  const res = await yts(query);
  const videos = (res?.videos || []).filter(
    (v) => v && v.videoId && (!v.seconds || v.seconds <= 900) // skip >15min full albums/livestreams
  );
  const best = videos[0] || res?.videos?.[0];

  if (!best || !best.videoId) {
    throw new Error(`Lagu "${query}" tidak ditemukan di YouTube.`);
  }

  return {
    videoId: best.videoId,
    title: best.title || query,
    artist: best.author?.name || 'YouTube Music',
    durationText: best.timestamp || '0:00',
    durationSeconds: Number(best.seconds) || 0,
    thumbnail:
      best.thumbnail ||
      best.image ||
      `https://i.ytimg.com/vi/${best.videoId}/hqdefault.jpg`,
    url: `https://music.youtube.com/watch?v=${best.videoId}`
  };
}

module.exports = { searchTrack, extractYouTubeVideoId };
