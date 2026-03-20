require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const cardsRouter     = require('./routes/cards');
const decksRouter     = require('./routes/decks');
const gamesRouter     = require('./routes/games');
const challengeRoutes = require('./routes/challenge');
const respondTurnRoutes = require('./routes/respond-turn');

const app = express();

const allowedOrigins = [
  'https://veefriends-tgc.onrender.com',
  'http://localhost:3000',
];

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());

app.use('/api/games', gamesRouter);
app.use('/api/games', challengeRoutes);
app.use('/api/games', respondTurnRoutes);
app.use('/api/decks', decksRouter);
app.use('/api/cards', cardsRouter);

mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('Connected to MongoDB'))
.catch(err => console.error('MongoDB connection error:', err.message));

const PORT = process.env.PORT || 5001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend server running on port ${PORT}`);
});
