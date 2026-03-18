const WIN_THRESHOLD = 7;

const RARITY_MULTIPLIERS = {
  Core:        1,
  Rare:        1.25,
  'Very Rare': 1.5,
  Epic:        2,
  Hologram:    3,
  Lava:        3,
  Gold:        3,
  Emerald:     3,
  Diamond:     3,
  Bubblegum:   3,
};

const RARITY_META = {
  Core:        { color: '#E4CE13', icon: 'core.png' },
  Rare:        { color: '#783F22', icon: 'rare.png' },
  'Very Rare': { color: '#C05316', icon: 'veryrare.png' },
  Epic:        { color: '#2DAD7C', icon: 'epic.png' },
  Hologram:    { color: '#B1A5D0', icon: 'hologram.png' },
  Lava:        { color: '#FF4500', icon: 'lava.png' },
  Gold:        { color: '#FFD700', icon: 'gold.png' },
  Emerald:     { color: '#50C878', icon: 'emerald.png' },
  Diamond:     { color: '#B9F2FF', icon: 'diamond.png' },
  Bubblegum:   { color: '#FF69B4', icon: 'bubblegum.png' },
};

module.exports = { WIN_THRESHOLD, RARITY_MULTIPLIERS, RARITY_META };
