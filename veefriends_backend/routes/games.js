const express = require('express');
const router = express.Router();
const Game = require('../models/Game');
const Card = require('../models/Card');
const shuffle = require('../utils/shuffle');
const reshuffleDecks = require('../utils/reshuffle'); // ADD THIS LINE

// POST /api/games — create new game
router.post('/', async (req, res) => {
  try {
    const { player1, player2, gameMode = 'official' } = req.body; // Add gameMode parameter

    if (!player1 || !player2) {
      return res.status(400).json({ error: 'Both players are required' });
    }

    // Validate gameMode
    if (!['official', 'lowscore'].includes(gameMode)) {
      return res.status(400).json({ error: 'Invalid game mode. Must be "official" or "lowscore"' });
    }

    const shuffledP1 = shuffle(player1.deck);
    const shuffledP2 = shuffle(player2.deck);

    const newGame = new Game({
      player1: {
        ...player1,
        deck: shuffledP1,
        score: { aura: 0, skill: 0, stamina: 0 }
      },
      player2: {
        ...player2,
        deck: shuffledP2,
        score: { aura: 0, skill: 0, stamina: 0 }
      },
      rounds: [],
      currentRound: 0,
      gameMode, // Add gameMode to the game object
      createdAt: new Date()
    });

    // Pre-create one extra round for pre-rendering (don't increment currentRound)
    if (newGame.player1.deck.length > 1 && newGame.player2.deck.length > 1) {
      // Don't just peek - we need to get the actual card data from the database
      const p1NextCardRef = newGame.player1.deck[1]; // Reference to next card
      const p2NextCardRef = newGame.player2.deck[1]; // Reference to next card
      
      // Get full card data from database
      const p1NextCard = await Card.findOne({ 
        character: p1NextCardRef.character, 
        rarity: p1NextCardRef.rarity 
      });
      const p2NextCard = await Card.findOne({ 
        character: p2NextCardRef.character, 
        rarity: p2NextCardRef.rarity 
      });
      
      if (p1NextCard && p2NextCard) {
        const nextRound = {
          round: 1,
          C1: p1NextCard.toObject(),
          C2: p2NextCard.toObject(),
          winner: null,
          result: null,
          attribute: null,
          attacker: newGame.attacker, // This should be set by the first round creation
          status: 'prepared',
          challengedAttributes: [],
          rejections: { Aura: false, Skill: false, Stamina: false }
        };
        
        newGame.rounds.push(nextRound);
        console.log(`📦 Pre-created round 1 for pre-rendering with full card data (${gameMode} mode)`);
      }
    }

    const savedGame = await newGame.save();
    
    // Auto-start first round
    const gameWithFirstRound = await startRoundForGame(savedGame._id);
    
    res.status(201).json(gameWithFirstRound);
  } catch (error) {
    console.error('Error creating game:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Helper function to start a round
async function startRoundForGame(gameId) {
  console.log(`⚡ Starting round for game ${gameId}`);
  const game = await Game.findById(gameId);
  if (!game) throw new Error('Game not found');

  // ADD THIS SECTION: Check if both decks are empty and need reshuffling
  if (game.player1.deck.length === 0 && game.player2.deck.length === 0) {
    console.log('🔄 Both decks empty, reshuffling...');
    reshuffleDecks(game);
  }

  const getRarityMultiplier = (rarity) => {
    switch (rarity) {
      case 'Rare': return 1.25;
      case 'Very Rare': return 1.5;
      case 'Epic': return 2;
      case 'Hologram':
      case 'Lava':
      case 'Gold':
      case 'Emerald':
      case 'Diamond':
      case 'Bubblegum':
        return 3;
      default: return 1;
    }
  };

  console.log("🧪 ROUND START: currentRound =", game.currentRound);
  console.log("🔁 game.attacker BEFORE:", game.attacker);

  const drawCard = async (deck) => {
    const [next, ...rest] = deck;
    
    // First try exact match
    let cardMeta = await Card.findOne({
      character: new RegExp(`^${next.character.trim()}$`, 'i')
    });

    // If no exact match, try fuzzy matching
    if (!cardMeta) {
      console.log(`⚠️ Exact match failed for "${next.character}", trying fuzzy match...`);
      
      // Try without special characters and extra spaces
      const cleanCharacter = next.character.replace(/[^\w\s]/g, '').replace(/\s+/g, ' ').trim();
      cardMeta = await Card.findOne({
        character: new RegExp(`^${cleanCharacter}$`, 'i')
      });
      
      // Try partial match on first word
      if (!cardMeta) {
        const firstWord = cleanCharacter.split(' ')[0];
        if (firstWord.length > 3) { // Only try if first word is substantial
          cardMeta = await Card.findOne({
            character: new RegExp(`^${firstWord}`, 'i')
          });
        }
      }
      
      // Try removing common suffixes/prefixes that might have changed
      if (!cardMeta) {
        const variations = [
          cleanCharacter.replace(/s$/, ''), // Remove trailing 's'
          cleanCharacter + 's',            // Add trailing 's'
          cleanCharacter.replace(/^The\s+/i, ''), // Remove 'The' prefix
          'The ' + cleanCharacter          // Add 'The' prefix
        ];
        
        for (const variation of variations) {
          cardMeta = await Card.findOne({
            character: new RegExp(`^${variation}$`, 'i')
          });
          if (cardMeta) break;
        }
      }
      
      if (cardMeta) {
        console.log(`✅ Fuzzy match found: "${next.character}" -> "${cardMeta.character}"`);
      }
    }

    // Fallback: create default card data if still no match
    if (!cardMeta) {
      console.log(`❌ No match found for "${next.character}", using fallback data`);
      cardMeta = {
        character: next.character, // Keep original name from deck
        aura: 50,      // Default stats
        skill: 50,
        stamina: 50,
        score: 1.0,
        tier: 'Unknown',
        quote: `Card data not found for ${next.character}`,
        image: ''
      };
    }

    const rarity = next.rarity;
    const multiplier = getRarityMultiplier(rarity);
    const baseScore = parseFloat((cardMeta.score * multiplier).toFixed(2));
    const characterSlug = cardMeta.character.toLowerCase().replace(/\s+/g, '-');
    const raritySlug = rarity.toLowerCase().replace(/\s+/g, '');

    const rarityMeta = {
      Core:          { color: '#E4CE13', icon: 'core.png' },
      Rare:          { color: '#783F22', icon: 'rare.png' },
      'Very Rare':   { color: '#C05316', icon: 'veryrare.png' },
      Epic:          { color: '#2DAD7C', icon: 'epic.png' },
      Hologram:      { color: '#B1A5D0', icon: 'hologram.png' },
      Lava:          { color: '#FF4500', icon: 'lava.png' },
      Gold:          { color: '#FFD700', icon: 'gold.png' },
      Emerald:       { color: '#50C878', icon: 'emerald.png' },
      Diamond:       { color: '#B9F2FF', icon: 'diamond.png' },
      Bubblegum:     { color: '#FF69B4', icon: 'bubblegum.png' }
    };

    // Add all extra fields for Captivate
    return {
      card: {
        character: cardMeta.character,
        Aura: cardMeta.aura,
        Skill: cardMeta.skill,
        Stamina: cardMeta.stamina,
        Score: baseScore,
        rarity,
        card: `${characterSlug}-${raritySlug}.png`,
        rarityImage: rarityMeta[rarity]?.icon || 'core.png',
        color: rarityMeta[rarity]?.color || '#d3d3d3',
        tier: cardMeta.tier || '',
        quote: cardMeta.quote || '',
        image: cardMeta.image || '',
        vfc: `https://veefriends.com/${characterSlug}`,
      },
      remaining: rest
    };
  };

  const p1 = await drawCard(game.player1.deck);
  const p2 = await drawCard(game.player2.deck);

  game.player1.drawnCard = p1.card;
  game.player2.drawnCard = p2.card;
  game.player1.deck = p1.remaining;
  game.player2.deck = p2.remaining;
  game.currentRound += 1;
  game.turn = [];

  // Only set attacker if not set (first round)
  if (!game.attacker) {
    game.attacker = Math.random() < 0.5 ? 'P1' : 'P2';
  }
  console.log('DEBUG: Setting round.attacker to', game.attacker);

  game.rounds.push({
    round: game.currentRound,
    C1: p1.card,
    C2: p2.card,
    winner: null,
    result: null,
    attribute: null,
    attacker: game.attacker // Store attacker for this round
  });
  console.log('DEBUG: Round created with attacker', game.rounds[game.rounds.length - 1].attacker);

  await game.save();
  console.log(`✅ Round ${game.currentRound} saved with drawn cards.`);
  return game;
}

// POST /api/games/:id/start-round
router.post('/:id/start-round', async (req, res) => {
  try {
    const gameId = req.params.id;
    console.log('⚡ Starting round for game', gameId);
    
    const updatedGame = await startRoundForGame(gameId);
    
    res.json(updatedGame);

  } catch (error) {
    console.error('Error starting round:', error);
    res.status(500).json({ error: 'Failed to start round' });
  }
});

// GET /api/games/:id
router.get('/:id', async (req, res) => {
  try {
    const game = await Game.findById(req.params.id);
    if (!game) return res.status(404).json({ error: 'Game not found' });
    res.json(game);
  } catch (err) {
    console.error('❌ Error fetching game:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/games/:id/edit - Update game data (ADMIN ONLY)
router.put('/:id/edit', async (req, res) => {
  try {
    const gameId = req.params.id;
    const { field, value, roundIndex, cardPlayer } = req.body;

    const game = await Game.findById(gameId);
    if (!game) return res.status(404).json({ error: 'Game not found' });

    // Handle different types of updates
    switch (field) {
      case 'player1_handle':
        game.player1.handle = value;
        break;
      case 'player2_handle':
        game.player2.handle = value;
        break;
      case 'player1_score_aura':
        game.player1.score.aura = parseInt(value);
        break;
      case 'player1_score_skill':
        game.player1.score.skill = parseInt(value);
        break;
      case 'player1_score_stamina':
        game.player1.score.stamina = parseInt(value);
        break;
      case 'player2_score_aura':
        game.player2.score.aura = parseInt(value);
        break;
      case 'player2_score_skill':
        game.player2.score.skill = parseInt(value);
        break;
      case 'player2_score_stamina':
        game.player2.score.stamina = parseInt(value);
        break;
      case 'round_card_character':
        if (roundIndex !== undefined && cardPlayer) {
          const cardKey = cardPlayer === 'C1' ? 'C1' : 'C2';
          if (game.rounds[roundIndex] && game.rounds[roundIndex][cardKey]) {
            game.rounds[roundIndex][cardKey].character = value;
          }
        }
        break;
      case 'round_card_rarity':
        if (roundIndex !== undefined && cardPlayer) {
          const cardKey = cardPlayer === 'C1' ? 'C1' : 'C2';
          if (game.rounds[roundIndex] && game.rounds[roundIndex][cardKey]) {
            game.rounds[roundIndex][cardKey].rarity = value;
          }
        }
        break;
      case 'round_card_aura':
        if (roundIndex !== undefined && cardPlayer) {
          const cardKey = cardPlayer === 'C1' ? 'C1' : 'C2';
          if (game.rounds[roundIndex] && game.rounds[roundIndex][cardKey]) {
            game.rounds[roundIndex][cardKey].Aura = parseInt(value);
          }
        }
        break;
      case 'round_card_skill':
        if (roundIndex !== undefined && cardPlayer) {
          const cardKey = cardPlayer === 'C1' ? 'C1' : 'C2';
          if (game.rounds[roundIndex] && game.rounds[roundIndex][cardKey]) {
            game.rounds[roundIndex][cardKey].Skill = parseInt(value);
          }
        }
        break;
      case 'round_card_stamina':
        if (roundIndex !== undefined && cardPlayer) {
          const cardKey = cardPlayer === 'C1' ? 'C1' : 'C2';
          if (game.rounds[roundIndex] && game.rounds[roundIndex][cardKey]) {
            game.rounds[roundIndex][cardKey].Stamina = parseInt(value);
          }
        }
        break;
      case 'round_card_score':
        if (roundIndex !== undefined && cardPlayer) {
          const cardKey = cardPlayer === 'C1' ? 'C1' : 'C2';
          if (game.rounds[roundIndex] && game.rounds[roundIndex][cardKey]) {
            game.rounds[roundIndex][cardKey].Score = parseFloat(value);
          }
        }
        break;
      default:
        return res.status(400).json({ error: 'Invalid field' });
    }

    await game.save();
    console.log(`✅ Updated game ${gameId} - ${field}: ${value}`);
    res.json({ success: true, game });

  } catch (error) {
    console.error('Error updating game:', error);
    res.status(500).json({ error: 'Failed to update game' });
  }
});

module.exports = router;