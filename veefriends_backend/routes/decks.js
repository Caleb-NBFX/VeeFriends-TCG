const express = require('express');
const router  = express.Router();
const Deck    = require('../models/Deck');
const Player  = require('../models/Player');

// POST /api/decks
router.post('/', async (req, res) => {
  const { firstName, lastName, handle, platform, email, name, cards, overwrite } = req.body;

  if (!firstName || !handle || !email || !name || !cards || cards.length === 0) {
    return res.status(400).json({ error: 'Missing required fields: firstName, handle, email, name, and cards' });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    let player = await Player.findOne({ email: normalizedEmail });

    if (!player) {
      player = new Player({
        firstName: firstName.trim(),
        lastName:  lastName ? lastName.trim() : '',
        handle:    handle.trim(),
        platform:  platform || 'Whatnot',
        email:     normalizedEmail,
      });
      await player.save();
    } else {
      let updated = false;
      if (player.firstName !== firstName.trim())                    { player.firstName = firstName.trim(); updated = true; }
      if (player.lastName  !== (lastName ? lastName.trim() : ''))  { player.lastName  = lastName ? lastName.trim() : ''; updated = true; }
      if (player.handle    !== handle.trim())                       { player.handle    = handle.trim(); updated = true; }
      if (player.platform  !== (platform || 'Whatnot'))            { player.platform  = platform || 'Whatnot'; updated = true; }
      if (updated) await player.save();
    }

    const existingDeck = await Deck.findOne({ playerId: player._id, name: name.trim() });

    if (existingDeck && !overwrite) {
      return res.status(409).json({
        error: 'DECK_EXISTS',
        message: `A deck named "${name.trim()}" already exists. Do you want to overwrite it?`,
        existingDeck: {
          name:       existingDeck.name,
          cardCount:  existingDeck.cards.length,
          isComplete: existingDeck.isComplete,
          createdAt:  existingDeck.createdAt,
        },
      });
    }

    let savedDeck;
    let action = 'created';

    if (existingDeck && overwrite) {
      existingDeck.cards      = cards;
      existingDeck.isComplete = cards.length === 20;
      existingDeck.updatedAt  = new Date();
      savedDeck = await existingDeck.save();
      action = 'updated';
    } else {
      savedDeck = new Deck({ name: name.trim(), playerId: player._id, cards });
      await savedDeck.save();
    }

    await savedDeck.populate('playerId');

    res.status(existingDeck && overwrite ? 200 : 201).json({
      message: `Deck ${action} with ${cards.length} cards${cards.length < 20 ? ' (incomplete)' : ''}`,
      deck: savedDeck,
      action,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save deck' });
  }
});

// GET /api/decks?email=...
router.get('/', async (req, res) => {
  const { email } = req.query;
  if (!email) return res.status(400).json({ error: 'Email parameter is required' });

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const player = await Player.findOne({ email: normalizedEmail });
    if (!player) return res.json([]);

    const decks = await Deck.find({ playerId: player._id }).populate('playerId');

    const transformedDecks = decks.map((deck) => ({
      _id:       deck._id,
      name:      deck.name,
      firstName: deck.playerId.firstName,
      lastName:  deck.playerId.lastName,
      handle:    deck.playerId.handle,
      platform:  deck.playerId.platform,
      email:     deck.playerId.email,
      cards:     deck.cards,
      isComplete: deck.isComplete,
      createdAt: deck.createdAt,
      updatedAt: deck.updatedAt,
    }));

    res.json(transformedDecks);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch decks' });
  }
});

module.exports = router;
