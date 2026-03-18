const express = require('express');
const router  = express.Router();
const Card    = require('../models/Card');

router.get('/', async (req, res) => {
  try {
    const cards = await Card.find({}).select('character tier score aura skill stamina quote image');
    res.json(cards);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load card data' });
  }
});

module.exports = router;
