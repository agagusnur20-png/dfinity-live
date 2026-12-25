const TIKTOK_GIFTS = [
  { id: 5655, name: 'Rose', coins: 1, icon: '🌹', tier: 'common', color: '#fb7185' },
  { id: 5269, name: 'TikTok', coins: 1, icon: '🎵', tier: 'common', color: '#22d3ee' },
  { id: 5487, name: 'Finger Heart', coins: 5, icon: '🫰', tier: 'common', color: '#f472b6' },
  { id: 5827, name: 'Ice Cream Cone', coins: 1, icon: '🍦', tier: 'common', color: '#fde047' },
  { id: 5879, name: 'Doughnut', coins: 30, icon: '🍩', tier: 'rare', color: '#fb923c' },
  { id: 6064, name: 'GG', coins: 1, icon: '🎮', tier: 'common', color: '#a78bfa' },
  { id: 5585, name: 'Confetti', coins: 100, icon: '🎉', tier: 'rare', color: '#38bdf8' },
  { id: 6427, name: 'Corgi', coins: 299, icon: '🐕', tier: 'epic', color: '#f59e0b' },
  { id: 6104, name: 'Money Gun', coins: 500, icon: '💸', tier: 'epic', color: '#34d399' },
  { id: 5760, name: 'Galaxy', coins: 1000, icon: '🌌', tier: 'legendary', color: '#818cf8' },
  { id: 6592, name: 'Whale Diving', coins: 2150, icon: '🐋', tier: 'legendary', color: '#06b6d4' },
  { id: 6267, name: 'Sports Car', coins: 7000, icon: '🏎️', tier: 'mythic', color: '#ef4444' },
  { id: 6369, name: 'Lion', coins: 29999, icon: '🦁', tier: 'mythic', color: '#f59e0b' },
  { id: 7168, name: 'TikTok Universe', coins: 44999, icon: '🪐', tier: 'mythic', color: '#c084fc' }
];

function getGiftMeta(nameOrId, fallbackCoins = 1) {
  const found = TIKTOK_GIFTS.find(
    (g) =>
      String(g.id) === String(nameOrId) ||
      g.name.toLowerCase() === String(nameOrId || '').toLowerCase()
  );
  if (found) return found;

  let tier = 'common';
  let color = '#22d3ee';
  if (fallbackCoins >= 5000) {
    tier = 'mythic';
    color = '#c084fc';
  } else if (fallbackCoins >= 1000) {
    tier = 'legendary';
    color = '#818cf8';
  } else if (fallbackCoins >= 200) {
    tier = 'epic';
    color = '#f59e0b';
  } else if (fallbackCoins >= 20) {
    tier = 'rare';
    color = '#38bdf8';
  }

  return {
    id: Number(nameOrId) || 0,
    name: typeof nameOrId === 'string' && nameOrId ? nameOrId : 'Gift',
    coins: fallbackCoins,
    icon: '🎁',
    tier,
    color
  };
}

module.exports = { TIKTOK_GIFTS, getGiftMeta };
