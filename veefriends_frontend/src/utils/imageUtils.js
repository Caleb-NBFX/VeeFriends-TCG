const CLOUD_NAME = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME || 'dfecvzwvg';

const SPECIAL_CASES = {
  'O.G. OX': 'OG OX',
  'O.G.OX':  'OG OX',
};

function createCharacterSlug(name) {
  if (!name) return '';
  const normalized = SPECIAL_CASES[name.toUpperCase()] || name;
  return normalized
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function cloudUrl(path, transforms = '') {
  const t = transforms ? `${transforms}/` : '';
  return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${t}${path}`;
}

function buildTransforms(options = {}) {
  const parts = [];
  if (options.width)  parts.push(`w_${options.width}`);
  if (options.height) parts.push(`h_${options.height}`);
  if (options.width && options.height) parts.push('c_fill', 'g_center');
  parts.push(options.quality ? `q_${options.quality}` : 'q_auto');
  parts.push(options.format  ? `f_${options.format}`  : 'f_auto');
  return parts.join(',');
}

export function getCardImageUrl(card) {
  if (!card?.character) return null;
  const charSlug   = createCharacterSlug(card.character);
  const raritySlug = (card.rarity || 'core').toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9]/g, '');
  return cloudUrl(`veefriends/cards/${charSlug}-${raritySlug}`);
}

export function getOptimizedCardImageUrl(card, options = {}) {
  if (!card?.character) return null;
  const charSlug   = createCharacterSlug(card.character);
  const raritySlug = (card.rarity || 'core').toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9]/g, '');
  return cloudUrl(`veefriends/cards/${charSlug}-${raritySlug}`, buildTransforms(options));
}

export function getCardFallbackImage(card, options = {}) {
  if (!card?.character) {
    return cloudUrl('veefriends/social/5555-fan', buildTransforms({ width: 200, height: 280, ...options }));
  }
  const charSlug = createCharacterSlug(card.character);
  return cloudUrl(`veefriends/characters/${charSlug}-classic-shrinkwrapped`, buildTransforms({ width: 200, height: 280, ...options }));
}

export function getSocialImageUrl(character, options = {}) {
  if (!character) return null;
  return cloudUrl(`veefriends/social/${createCharacterSlug(character)}`, buildTransforms(options));
}

export function getVeeFriendsLogo(options = {}) {
  const parts = [];
  if (options.width)  parts.push(`w_${options.width}`);
  if (options.height) parts.push(`h_${options.height}`);
  if (options.fit)    parts.push(`c_${options.fit}`);
  parts.push('q_auto', 'f_auto');
  return cloudUrl('VeeFriends/assets/veefriends-logo', parts.join(','));
}

export function getVeeFriendsLogoHeader() {
  return getVeeFriendsLogo({ width: 200, height: 60, fit: 'fit' });
}
