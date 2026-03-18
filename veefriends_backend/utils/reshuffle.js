const shuffle = require('./shuffle');

function reshuffleDecks(game) {
  const playedCards1 = [];
  const playedCards2 = [];

  game.rounds.forEach((round) => {
    if (round.C1) playedCards1.push({ character: round.C1.character, rarity: round.C1.rarity });
    if (round.C2) playedCards2.push({ character: round.C2.character, rarity: round.C2.rarity });
  });

  game.player1.deck = shuffle(playedCards1);
  game.player2.deck = shuffle(playedCards2);
  game.player1.drawnCard = null;
  game.player2.drawnCard = null;

  return game;
}

module.exports = reshuffleDecks;
