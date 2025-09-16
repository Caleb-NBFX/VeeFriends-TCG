// Update the helper functions to include character name fixes
function normalizeCharacterName(characterName) {
  if (!characterName) return '';
  
  // Special case handling for specific characters
  const specialCases = {
    'O.G. OX': 'OG OX',
    'O.G.OX': 'OG OX',
    'GIFT GOAT': 'GIFT GOAT'
  };
  
  const upperName = characterName.toUpperCase();
  return specialCases[upperName] || characterName;
}

function createCharacterSlug(characterName) {
  const normalizedName = normalizeCharacterName(characterName);
  
  return normalizedName
    .toLowerCase()
    .replace(/'/g, '')  // Remove apostrophes first
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

// Update the existing functions to use the new helper
export function getCardImageUrl(card) {
  if (!card || !card.character) return null;
  
  const characterSlug = createCharacterSlug(card.character);
  
  // Fix rarity mapping to match Cloudinary filenames
  const raritySlug = (card.rarity || 'core')
    .toLowerCase()
    .replace(/\s+/g, '') // Remove spaces: "Very Rare" -> "veryrare"
    .replace(/[^a-z0-9]/g, ''); // Remove any special characters
  
  // Clean path structure
  const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME || 'dfecvzwvg';
  return `https://res.cloudinary.com/${cloudName}/image/upload/veefriends/cards/${characterSlug}-${raritySlug}`;
}

// Improved fallback strategy with proper cropping
export function getCardFallbackImage(card, options = {}) {
  const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME || 'dfecvzwvg';
  
  if (!card || !card.character) {
    // Ultimate fallback - known working image with proper cropping
    const { width = 200, height = 280 } = options;
    return `https://res.cloudinary.com/${cloudName}/image/upload/w_${width},h_${height},c_fill,g_center,q_auto,f_auto/veefriends/social/5555-fan`;
  }
  
  // Try character image as first fallback (better quality than social)
  const characterSlug = createCharacterSlug(card.character);
  const { width = 200, height = 280 } = options;
  
  return `https://res.cloudinary.com/${cloudName}/image/upload/w_${width},h_${height},c_fill,g_center,q_auto,f_auto/veefriends/characters/${characterSlug}-classic-shrinkwrapped`;
}

// Improved social fallback for when character fallback also fails
export function getSocialFallbackImage(card, options = {}) {
  const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME || 'dfecvzwvg';
  
  if (!card || !card.character) {
    const { width = 200, height = 280 } = options;
    return `https://res.cloudinary.com/${cloudName}/image/upload/w_${width},h_${height},c_fill,g_center,q_auto,f_auto/veefriends/social/5555-fan`;
  }
  
  const characterSlug = createCharacterSlug(card.character);
  const { width = 200, height = 280 } = options;
  
  return `https://res.cloudinary.com/${cloudName}/image/upload/w_${width},h_${height},c_fill,g_center,q_auto,f_auto/veefriends/social/${characterSlug}`;
}

// Helper to get social image URL with proper cropping
export function getSocialImageUrl(character, options = {}) {
  if (!character) return null;
  
  const characterSlug = createCharacterSlug(character);
  const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME || 'dfecvzwvg';
  
  // Build transformation parameters with cropping
  const transformations = [];
  
  if (options.width) transformations.push(`w_${options.width}`);
  if (options.height) transformations.push(`h_${options.height}`);
  if (options.width && options.height) {
    transformations.push('c_fill', 'g_center'); // Crop to fill dimensions, center gravity
  }
  if (options.quality) transformations.push(`q_${options.quality}`);
  if (options.format) transformations.push(`f_${options.format}`);
  
  // Default optimizations
  if (!options.quality) transformations.push('q_auto');
  if (!options.format) transformations.push('f_auto');
  
  const transformString = transformations.length > 0 ? `${transformations.join(',')}/` : '';
  
  return `https://res.cloudinary.com/${cloudName}/image/upload/${transformString}veefriends/social/${characterSlug}`;
}

// Helper to get optimized image with transformations and proper cropping
export function getOptimizedCardImageUrl(card, options = {}) {
  if (!card || !card.character) return null;
  
  const characterSlug = createCharacterSlug(card.character);
  
  // Fix rarity mapping to match Cloudinary filenames
  const raritySlug = (card.rarity || 'core')
    .toLowerCase()
    .replace(/\s+/g, '') // Remove spaces: "Very Rare" -> "veryrare"
    .replace(/[^a-z0-9]/g, ''); // Remove any special characters
  
  const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME || 'dfecvzwvg';
  
  // Build transformation parameters with cropping
  const transformations = [];
  
  if (options.width) transformations.push(`w_${options.width}`);
  if (options.height) transformations.push(`h_${options.height}`);
  if (options.width && options.height) {
    transformations.push('c_fill', 'g_center'); // Crop to fill dimensions, center gravity
  }
  if (options.quality) transformations.push(`q_${options.quality}`);
  if (options.format) transformations.push(`f_${options.format}`);
  
  // Default optimizations
  if (!options.quality) transformations.push('q_auto');
  if (!options.format) transformations.push('f_auto');
  
  const transformString = transformations.length > 0 ? `${transformations.join(',')}/` : '';
  
  return `https://res.cloudinary.com/${cloudName}/image/upload/${transformString}veefriends/cards/${characterSlug}-${raritySlug}`;
}

// Helper function to get VeeFriends logo with various sizes and optimizations
export function getVeeFriendsLogo(options = {}) {
  const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME || 'dfecvzwvg';
  const publicId = 'VeeFriends/assets/veefriends-logo';
  
  const transformations = [];
  if (options.width) transformations.push(`w_${options.width}`);
  if (options.height) transformations.push(`h_${options.height}`);
  if (options.fit) transformations.push(`c_${options.fit}`);
  
  // Default optimizations
  transformations.push('q_auto', 'f_auto');
  
  const transformString = transformations.length > 0 ? `${transformations.join(',')}/` : '';
  
  return `https://res.cloudinary.com/${cloudName}/image/upload/${transformString}${publicId}`;
}

// Predefined logo sizes for common use cases
export const LOGO_SIZES = {
  small: { width: 150 },
  medium: { width: 300 },
  large: { width: 500 },
  header: { width: 200, height: 60, fit: 'fit' },
  mobile: { width: 250 }
};

// Convenience functions for common logo sizes
export function getVeeFriendsLogoHeader() {
  return getVeeFriendsLogo(LOGO_SIZES.header);
}

// Debug function to test URL generation
export function debugCardImageUrl(card) {
  console.log('Card:', card);
  const url = getOptimizedCardImageUrl(card, { width: 200, height: 280 });
  console.log('Generated URL:', url);
  return url;
}