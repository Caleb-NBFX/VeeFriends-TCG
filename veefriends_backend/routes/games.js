const express = require('express');
const router  = express.Router();
const Game    = require('../models/Game');
const Card    = require('../models/Card');
const shuffle = require('../utils/shuffle');
const reshuffleDecks   = require('../utils/reshuffle');
const { RARITY_MULTIPLIERS, RARITY_META } = require('../config/constants');

// ---------------------------------------------------------------------------
// Helper: look up full card metadata for a single deck entry
// ---------------------------------------------------------------------------
async function lookupCard(deckEntry) {
  let cardMeta = await Card.findOne({ character: new RegExp(`^${deckEntry.character.trim()}$`, 'i') });

  if (!cardMeta) {
    const clean = deckEntry.character.replace(/[^\w\s]/g, '').replace(/\s+/g, ' ').trim();
    cardMeta = await Card.findOne({ character: new RegExp(`^${clean}$`, 'i') });

    if (!cardMeta && clean.split(' ')[0].length > 3) {
      cardMeta = await Card.findOne({ character: new RegExp(`^${clean.split(' ')[0]}`, 'i') });
    }

    if (!cardMeta) {
      const variants = [
        clean.replace(/s$/, ''),
        clean + 's',
        clean.replace(/^The\s+/i, ''),
        'The ' + clean,
      ];
      for (const v of variants) {
        cardMeta = await Card.findOne({ character: new RegExp(`^${v}$`, 'i') });
        if (cardMeta) break;
      }
    }
  }

  if (!cardMeta) {
    cardMeta = {
      character: deckEntry.character,
      aura: 50, skill: 50, stamina: 50,
      score: 1.0, tier: 'Unknown',
      quote: `Card data not found for ${deckEntry.character}`,
      image: '',
    };
  }

  const rarity     = deckEntry.rarity;
  const multiplier = RARITY_MULTIPLIERS[rarity] ?? 1;
  const baseScore  = parseFloat((cardMeta.score * multiplier).toFixed(2));
  const charSlug   = cardMeta.character.toLowerCase().replace(/\s+/g, '-');
  const raritySlug = rarity.toLowerCase().replace(/\s+/g, '');

  return {
    character:   cardMeta.character,
    Aura:        cardMeta.aura,
    Skill:       cardMeta.skill,
    Stamina:     cardMeta.stamina,
    Score:       baseScore,
    rarity,
    card:        `${charSlug}-${raritySlug}.png`,
    rarityImage: RARITY_META[rarity]?.icon  || 'core.png',
    color:       RARITY_META[rarity]?.color || '#d3d3d3',
    tier:        cardMeta.tier  || '',
    quote:       cardMeta.quote || '',
    image:       cardMeta.image || '',
    vfc:         `https://veefriends.com/${charSlug}`,
  };
}

// ---------------------------------------------------------------------------
// Helper: draw a card from the deck
// ---------------------------------------------------------------------------
async function drawCard(deck) {
  const [next, ...rest] = deck;
  const card = await lookupCard(next);
  return { card, remaining: rest };
}

// ---------------------------------------------------------------------------
// Helper: peek at the top of both decks and return next-round preview data
// without mutating game state. Returns null if either deck is empty.
// ---------------------------------------------------------------------------
async function computeNextRoundPreview(game) {
  if (!game.player1.deck.length || !game.player2.deck.length) return null;
  const [C1, C2] = await Promise.all([
    lookupCard(game.player1.deck[0]),
    lookupCard(game.player2.deck[0]),
  ]);
  return { C1, C2 };
}

// ---------------------------------------------------------------------------
// Helper: start a round for a game
// ---------------------------------------------------------------------------
async function startRoundForGame(gameId) {
  const game = await Game.findById(gameId);
  if (!game) throw new Error('Game not found');

  if (game.player1.deck.length === 0 && game.player2.deck.length === 0) {
    reshuffleDecks(game);
  }

  const p1 = await drawCard(game.player1.deck);
  const p2 = await drawCard(game.player2.deck);

  game.player1.drawnCard = p1.card;
  game.player2.drawnCard = p2.card;
  game.player1.deck      = p1.remaining;
  game.player2.deck      = p2.remaining;
  game.currentRound     += 1;
  game.turn              = [];

  if (!game.attacker) {
    game.attacker = Math.random() < 0.5 ? 'P1' : 'P2';
  }

  game.rounds.push({
    round:    game.currentRound,
    C1:       p1.card,
    C2:       p2.card,
    winner:   null,
    result:   null,
    attribute: null,
    attacker: game.attacker,
  });

  await game.save();
  return game;
}

// ---------------------------------------------------------------------------
// POST /api/games — create a new game
// ---------------------------------------------------------------------------
router.post('/', async (req, res) => {
  try {
    const { player1, player2, gameMode = 'official' } = req.body;

    if (!player1 || !player2) {
      return res.status(400).json({ error: 'Both players are required' });
    }
    if (!['official', 'lowscore'].includes(gameMode)) {
      return res.status(400).json({ error: 'Invalid game mode. Must be "official" or "lowscore"' });
    }

    const newGame = new Game({
      player1: { ...player1, deck: shuffle(player1.deck), score: { aura: 0, skill: 0, stamina: 0 } },
      player2: { ...player2, deck: shuffle(player2.deck), score: { aura: 0, skill: 0, stamina: 0 } },
      rounds:       [],
      currentRound: 0,
      gameMode,
      createdAt:    new Date(),
    });

    const savedGame = await newGame.save();
    const gameWithFirstRound = await startRoundForGame(savedGame._id);
    const nextRoundPreview = await computeNextRoundPreview(gameWithFirstRound);
    res.status(201).json({ ...gameWithFirstRound.toObject(), nextRoundPreview });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/games/:id/start-round
// ---------------------------------------------------------------------------
router.post('/:id/start-round', async (req, res) => {
  try {
    const updatedGame = await startRoundForGame(req.params.id);
    const nextRoundPreview = await computeNextRoundPreview(updatedGame);
    res.json({ ...updatedGame.toObject(), nextRoundPreview });
  } catch (error) {
    res.status(500).json({ error: 'Failed to start round' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/games/:id
// ---------------------------------------------------------------------------
router.get('/:id', async (req, res) => {
  try {
    const game = await Game.findById(req.params.id);
    if (!game) return res.status(404).json({ error: 'Game not found' });
    const nextRoundPreview = await computeNextRoundPreview(game);
    res.json({ ...game.toObject(), nextRoundPreview });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// PUT /api/games/:id/edit — admin update
// ---------------------------------------------------------------------------
router.put('/:id/edit', async (req, res) => {
  try {
    const { field, value, roundIndex, cardPlayer } = req.body;
    const game = await Game.findById(req.params.id);
    if (!game) return res.status(404).json({ error: 'Game not found' });

    const cardKey = cardPlayer === 'C1' ? 'C1' : 'C2';

    switch (field) {
      case 'player1_handle':        game.player1.handle        = value; break;
      case 'player2_handle':        game.player2.handle        = value; break;
      case 'player1_score_aura':    game.player1.score.aura    = parseInt(value); break;
      case 'player1_score_skill':   game.player1.score.skill   = parseInt(value); break;
      case 'player1_score_stamina': game.player1.score.stamina = parseInt(value); break;
      case 'player2_score_aura':    game.player2.score.aura    = parseInt(value); break;
      case 'player2_score_skill':   game.player2.score.skill   = parseInt(value); break;
      case 'player2_score_stamina': game.player2.score.stamina = parseInt(value); break;
      case 'round_card_character':
        if (roundIndex !== undefined && game.rounds[roundIndex]?.[cardKey])
          game.rounds[roundIndex][cardKey].character = value;
        break;
      case 'round_card_rarity':
        if (roundIndex !== undefined && game.rounds[roundIndex]?.[cardKey])
          game.rounds[roundIndex][cardKey].rarity = value;
        break;
      case 'round_card_aura':
        if (roundIndex !== undefined && game.rounds[roundIndex]?.[cardKey])
          game.rounds[roundIndex][cardKey].Aura = parseInt(value);
        break;
      case 'round_card_skill':
        if (roundIndex !== undefined && game.rounds[roundIndex]?.[cardKey])
          game.rounds[roundIndex][cardKey].Skill = parseInt(value);
        break;
      case 'round_card_stamina':
        if (roundIndex !== undefined && game.rounds[roundIndex]?.[cardKey])
          game.rounds[roundIndex][cardKey].Stamina = parseInt(value);
        break;
      case 'round_card_score':
        if (roundIndex !== undefined && game.rounds[roundIndex]?.[cardKey])
          game.rounds[roundIndex][cardKey].Score = parseFloat(value);
        break;
      default:
        return res.status(400).json({ error: 'Invalid field' });
    }

    await game.save();
    res.json({ success: true, game });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update game' });
  }
});

module.exports = router;
