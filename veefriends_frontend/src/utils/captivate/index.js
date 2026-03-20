// Consolidated Captivate integration module.
// Replaces useCaptivate.js + sendRoundDataToCaptivate.js from the original.

import { ServiceHandler } from './servicehandler.mjs';

// ---------------------------------------------------------------------------
// Connection management
// ---------------------------------------------------------------------------
let scheduler = null;

export async function getCaptivateScheduler() {
  if (scheduler) return true;
  if (!ServiceHandler) return null;

  console.log('[Captivate] getCaptivateScheduler: calling ServiceHandler.init()');

  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      console.error('[Captivate] getCaptivateScheduler: timed out after 5s — onready never fired. Check that Captivate is running and listening on port 9023.');
      resolve(null);
    }, 5000);

    ServiceHandler.onready = () => {
      console.log('[Captivate] ServiceHandler.onready fired — scheduler ready');
      clearTimeout(timeout);
      scheduler = ServiceHandler.scheduler;
      resolve(true); // resolve with true, NOT the scheduler — the scheduler Proxy is a thenable,
                     // so resolving with it causes await to hang waiting for scheduler.then()
    };
    ServiceHandler.onclose = () => {
      console.warn('[Captivate] ServiceHandler.onclose fired — connection lost');
      scheduler = null;
    };
    ServiceHandler.onerror = (err) => {
      console.error('[Captivate] ServiceHandler.onerror:', err);
    };
    ServiceHandler.init();
  });
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const TEMPLATES = ['Card L', 'Card R', 'Character L', 'Character R'];

const RARITY_COLORS = {
  'core':       '#E4CE13',
  'rare':       '#783F22',
  'very rare':  '#C05316',
  'epic':       '#2DAD7C',
  'spectacular': '#B1A5D0',
};

const RARITY_MULTIPLIERS = {
  Core: 1, Rare: 1.25, 'Very Rare': 1.5, Epic: 2,
  Hologram: 3, Lava: 3, Gold: 3, Emerald: 3, Diamond: 3, Bubblegum: 3,
};

const RARITY_ICONS = {
  Core: 'core.png', Rare: 'rare.png', 'Very Rare': 'veryrare.png', Epic: 'epic.png',
  Hologram: 'hologram.png', Lava: 'lava.png', Gold: 'gold.png',
  Emerald: 'emerald.png', Diamond: 'diamond.png', Bubblegum: 'bubblegum.png',
};

// ---------------------------------------------------------------------------
// Data transformation helpers (exported for UI display use)
// ---------------------------------------------------------------------------
export function getColorForRarity(rarity) {
  return rarity ? (RARITY_COLORS[rarity.toLowerCase()] || '') : '';
}

function toSlug(str) {
  if (!str) return '';
  const specials = { 'O.G. OX': 'OG OX', 'O.G.OX': 'OG OX' };
  const normalized = specials[str.toUpperCase()] || str;
  return normalized
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function getImageUrls(card) {
  const charSlug   = toSlug(card.character);
  const raritySlug = (card.rarity || '').toLowerCase().replace(/\s+/g, '');
  return {
    imageUrl:      charSlug && raritySlug ? `${charSlug}-${raritySlug}.png` : '',
    socialImageUrl: charSlug ? `${charSlug}.png` : '',
    characterUrl:  charSlug ? `${charSlug}-classic-shrinkwrapped.png` : '',
  };
}

// Normalize a raw DB card (lowercase fields, no rarityImage) into the drawn-card
// format expected by buildCardVars. Pass the user-selected rarity separately since
// WinnerLookup allows choosing a rarity that may differ from the card's DB entry.
export function normalizeCardForCaptivate(rawCard, rarity) {
  const baseScore  = rawCard.score ?? rawCard.Score ?? 0;
  const multiplier = RARITY_MULTIPLIERS[rarity] ?? 1;
  return {
    character:   rawCard.character,
    rarity,
    Aura:        rawCard.aura     ?? rawCard.Aura     ?? 0,
    Skill:       rawCard.skill    ?? rawCard.Skill    ?? 0,
    Stamina:     rawCard.stamina  ?? rawCard.Stamina  ?? 0,
    Score:       parseFloat((baseScore * multiplier).toFixed(2)),
    rarityImage: RARITY_ICONS[rarity] ?? 'core.png',
    tier:        rawCard.tier  ?? '',
    quote:       rawCard.quote ?? '',
    vfc:         rawCard.vfc   ?? '',
  };
}

// Build Captivate variables for a single card using a given prefix (e.g. 'card1', 'card2', 'winner')
export function buildCardVars(card, prefix) {
  card = card || {};
  const urls = getImageUrls(card);
  return {
    [`${prefix}_aura`]:           card.Aura  ?? 0,
    [`${prefix}_skill`]:          card.Skill ?? 0,
    [`${prefix}_stamina`]:        card.Stamina ?? 0,
    [`${prefix}_character`]:      card.character ?? '',
    [`${prefix}_rarity`]:         card.rarity ?? '',
    [`${prefix}_score`]:          card.Score !== undefined ? Math.round(card.Score) : 0,
    [`${prefix}_color`]:          getColorForRarity(card.rarity),
    [`${prefix}_imageUrl`]:       urls.imageUrl,
    [`${prefix}_socialImageUrl`]: urls.socialImageUrl,
    [`${prefix}_characterUrl`]:   urls.characterUrl,
    [`${prefix}_rarityImageUrl`]: card.rarityImage ?? '',
    [`${prefix}_tier`]:           card.tier  ?? '',
    [`${prefix}_quote`]:          card.quote ?? '',
    [`${prefix}_vfc`]:            card.vfc   ?? '',
  };
}

// Build variables for a complete round (both cards)
export function buildRoundVars(roundData) {
  return {
    ...buildCardVars(roundData.C1, 'card1'),
    ...buildCardVars(roundData.C2, 'card2'),
  };
}

// Build variables for both players
export function buildPlayerVars(player1, player2) {
  player1 = player1 || {};
  player2 = player2 || {};
  return {
    player1_name:      player1.name      ?? '',
    player1_handle:    player1.handle    ?? '',
    player1_avatarUrl: player1.avatarUrl ?? '',
    player1_aura:      player1.score?.aura    ?? 0,
    player1_skill:     player1.score?.skill   ?? 0,
    player1_stamina:   player1.score?.stamina ?? 0,
    player2_name:      player2.name      ?? '',
    player2_handle:    player2.handle    ?? '',
    player2_avatarUrl: player2.avatarUrl ?? '',
    player2_aura:      player2.score?.aura    ?? 0,
    player2_skill:     player2.score?.skill   ?? 0,
    player2_stamina:   player2.score?.stamina ?? 0,
  };
}

// ---------------------------------------------------------------------------
// Low-level send
// ---------------------------------------------------------------------------
async function scheduleOnTemplates(action, variables) {
  await getCaptivateScheduler();
  if (!ServiceHandler.scheduler) return null;
  return Promise.all(
    TEMPLATES.map((t) =>
      ServiceHandler.scheduler.scheduleAction(action, ServiceHandler.inputName, t, variables)
    )
  );
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

// Send current round variables as 'update' to all templates
export async function sendRoundUpdate(roundData) {
  return scheduleOnTemplates('update', buildRoundVars(roundData));
}

// Pre-render next-round variables into Captivate's cache.
// Uses 'render' action with empty title name — Captivate caches the render at the
// input level so any template playing this input gets an instant transition.
export async function sendRoundPrepare(roundData) {
  await getCaptivateScheduler();
  if (!ServiceHandler.scheduler) return null;
  return ServiceHandler.scheduler.scheduleAction('render', ServiceHandler.inputName, '', buildRoundVars(roundData));
}

// Send player scores + winner card as 'update' (uses scheduler directly, not per-template)
export async function sendPlayerAndWinner(gameState, roundData) {
  const winnerCard =
    roundData?.winner === 'P1' ? roundData?.C1
    : roundData?.winner === 'P2' ? roundData?.C2
    : null;

  const variables = {
    ...buildPlayerVars(gameState.player1, gameState.player2),
    ...buildCardVars(winnerCard, 'winner'),
  };

  await getCaptivateScheduler();
  if (!ServiceHandler.scheduler) return null;
  return ServiceHandler.scheduler.scheduleAction('update', ServiceHandler.inputName, '', variables);
}

// Send a single card's variables to Captivate as the winner (manual lookup override)
export async function sendWinnerCard(card) {
  const variables = buildCardVars(card, 'winner');
  await getCaptivateScheduler();
  if (!ServiceHandler.scheduler) return null;
  return ServiceHandler.scheduler.scheduleAction('update', ServiceHandler.inputName, '', variables);
}

// Send current round as 'update' to all templates, and pre-render next round into cache.
export async function sendBothRounds(currentRound, nextRound, gameState = null) {
  if (currentRound) sendRoundUpdate(currentRound).catch(() => {});
  if (nextRound)    sendRoundPrepare(nextRound).catch(() => {});
}
