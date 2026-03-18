const express = require('express');
const router  = express.Router();
const Game    = require('../models/Game');
const Card    = require('../models/Card');
const reshuffleDecks = require('../utils/reshuffle');
const { WIN_THRESHOLD } = require('../config/constants');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function compareValues(a, b, lowScore) {
  if (lowScore) {
    if (a < b) return 'challenger';
    if (a > b) return 'defender';
    return 'push';
  }
  if (a > b) return 'challenger';
  if (a < b) return 'defender';
  return 'push';
}

function awardPoints(winnerScore, pendingPoints, attr, challengeCount) {
  if (attr === 'Aura') {
    winnerScore.aura    += pendingPoints.aura    + challengeCount;
    winnerScore.skill   += pendingPoints.skill;
    winnerScore.stamina += pendingPoints.stamina;
  } else if (attr === 'Skill') {
    winnerScore.skill   += pendingPoints.skill   + challengeCount;
    winnerScore.aura    += pendingPoints.aura;
    winnerScore.stamina += pendingPoints.stamina;
  } else if (attr === 'Stamina') {
    winnerScore.stamina += pendingPoints.stamina + challengeCount;
    winnerScore.aura    += pendingPoints.aura;
    winnerScore.skill   += pendingPoints.skill;
  } else {
    // Total Score / TTT / all-rejected: award all three equally
    winnerScore.aura    += pendingPoints.aura    + challengeCount;
    winnerScore.skill   += pendingPoints.skill   + challengeCount;
    winnerScore.stamina += pendingPoints.stamina + challengeCount;
  }
}

function checkGameWinner(game) {
  const p1 = game.player1.score;
  const p2 = game.player2.score;
  if (p1.aura >= WIN_THRESHOLD || p1.skill >= WIN_THRESHOLD || p1.stamina >= WIN_THRESHOLD) return 'P1';
  if (p2.aura >= WIN_THRESHOLD || p2.skill >= WIN_THRESHOLD || p2.stamina >= WIN_THRESHOLD) return 'P2';
  return null;
}

async function tryPreCreateNextRound(game, Card) {
  const nextRoundNumber = game.currentRound + 1;
  const nextRoundIndex  = nextRoundNumber - 1;
  if (game.rounds[nextRoundIndex]) return; // already exists
  if (!game.player1.deck.length || !game.player2.deck.length) return;

  try {
    const p1Ref = game.player1.deck[0];
    const p2Ref = game.player2.deck[0];
    const p1Next = await Card.findOne({ character: p1Ref.character, rarity: p1Ref.rarity });
    const p2Next = await Card.findOne({ character: p2Ref.character, rarity: p2Ref.rarity });

    if (p1Next && p2Next) {
      game.rounds.push({
        round:    nextRoundNumber,
        C1:       p1Next.toObject(),
        C2:       p2Next.toObject(),
        winner:   null, result: null, attribute: null,
        attacker: game.attacker,
        status:   'prepared',
        challengedAttributes: [],
        rejections: { Aura: false, Skill: false, Stamina: false },
      });
    }
  } catch (err) {
    // Pre-creation failure is non-fatal
  }
}

// ---------------------------------------------------------------------------
// POST /api/games/:gameId/respond-turn
// ---------------------------------------------------------------------------
router.post('/:gameId/respond-turn', async (req, res) => {
  try {
    const { decision, useTTT, counterAttribute } = req.body;
    const game = await Game.findById(req.params.gameId);

    if (!game)        return res.status(404).json({ error: 'Game not found' });
    if (game.winner)  return res.status(400).json({ error: 'Game is already over' });

    if (!game.attacker)    game.attacker     = 'P1';
    if (!game.pendingPoints) game.pendingPoints = { aura: 0, skill: 0, stamina: 0 };
    if (!game.usedTTT)     game.usedTTT      = { P1: false, P2: false };

    const roundIndex = game.currentRound - 1;
    const round = game.rounds[roundIndex];
    if (!round) return res.status(400).json({ error: 'No current round found' });

    const currentChallenger = round.counterChallenger || round.attacker;
    const currentDefender   = currentChallenger === 'P1' ? 'P2' : 'P1';
    const challengerCard    = currentChallenger === 'P1' ? round.C1 : round.C2;
    const defenderCard      = currentChallenger === 'P1' ? round.C2 : round.C1;
    const lowScore          = game.gameMode === 'lowscore';

    // --- TTT ---
    if (useTTT) {
      if (lowScore) return res.status(400).json({ error: 'TTT is not available in Low Score mode' });

      const actualPlayer = req.body.playerRole || currentDefender;
      if (game.usedTTT[actualPlayer]) return res.status(400).json({ error: 'You have already used TTT this game' });

      game.usedTTT[actualPlayer] = true;
      round.attribute = 'Total Score';

      const outcome = compareValues(Math.round(challengerCard.Score), Math.round(defenderCard.Score), false);
      if (outcome === 'push') {
        round.result = 'push';
        game.pendingPoints.aura    += 1;
        game.pendingPoints.skill   += 1;
        game.pendingPoints.stamina += 1;
      } else {
        round.winner = outcome === 'challenger' ? currentChallenger : currentDefender;
        const ws = game[round.winner === 'P1' ? 'player1' : 'player2'].score;
        awardPoints(ws, game.pendingPoints, 'Total Score', 1);
        game.pendingPoints = { aura: 0, skill: 0, stamina: 0 };
      }

    // --- Accept ---
    } else if (decision === 'accept') {
      const attr = round.attribute;
      const outcome = compareValues(challengerCard[attr], defenderCard[attr], lowScore);

      if (!round.challengedAttributes) round.challengedAttributes = [];
      if (!round.challengedAttributes.includes(attr)) round.challengedAttributes.push(attr);

      const rejectionCount  = Object.values(round.rejections || {}).filter(Boolean).length;
      const challengeCount  = rejectionCount + 1;

      if (outcome === 'push') {
        round.result = 'push';
        if (attr === 'Aura')    game.pendingPoints.aura    += challengeCount;
        if (attr === 'Skill')   game.pendingPoints.skill   += challengeCount;
        if (attr === 'Stamina') game.pendingPoints.stamina += challengeCount;
      } else {
        round.winner = outcome === 'challenger' ? currentChallenger : currentDefender;
        const ws = game[round.winner === 'P1' ? 'player1' : 'player2'].score;
        awardPoints(ws, game.pendingPoints, attr, challengeCount);
        game.pendingPoints = { aura: 0, skill: 0, stamina: 0 };
      }

    // --- Reject ---
    } else if (decision === 'reject') {
      if (typeof round.rejections !== 'object' || round.rejections === null) {
        round.rejections = { Aura: false, Skill: false, Stamina: false };
      }
      const rejectedAttr = round.attribute;
      if (!rejectedAttr)                return res.status(400).json({ error: 'No attribute to reject.' });
      if (round.rejections[rejectedAttr]) return res.status(400).json({ error: 'Attribute already rejected this round.' });

      round.rejections[rejectedAttr] = true;

      const rejectedCount = Object.values(round.rejections).filter(Boolean).length;

      if (rejectedCount >= 3) {
        // All three attributes rejected — resolve with Total Score
        round.attribute = 'Total Score';
        const outcome = compareValues(Math.round(challengerCard.Score), Math.round(defenderCard.Score), lowScore);

        if (outcome === 'push') {
          round.result = 'push';
          game.pendingPoints.aura    += 1;
          game.pendingPoints.skill   += 1;
          game.pendingPoints.stamina += 1;
        } else {
          round.winner = outcome === 'challenger' ? currentChallenger : currentDefender;
          const ws = game[round.winner === 'P1' ? 'player1' : 'player2'].score;
          awardPoints(ws, game.pendingPoints, 'Total Score', 1);
          game.pendingPoints = { aura: 0, skill: 0, stamina: 0 };
        }
      } else if (counterAttribute) {
        round.attribute = counterAttribute;
        round.counterChallenger = currentDefender;
        if (!round.challengedAttributes) round.challengedAttributes = [];
        if (!round.challengedAttributes.includes(counterAttribute)) {
          round.challengedAttributes.push(counterAttribute);
        }
      } else {
        round.attribute = null;
        round.winner    = null;
        round.result    = null;
      }

      game.markModified(`rounds.${roundIndex}.rejections`);
      game.markModified(`rounds.${roundIndex}.counterChallenger`);
      game.markModified(`rounds.${roundIndex}.challengedAttributes`);
    }

    // --- Win check ---
    const gameWinner = checkGameWinner(game);
    if (gameWinner) game.winner = gameWinner;

    // --- Attacker alternation ---
    const roundResolved = !!(round.winner || round.result === 'push');
    if (roundResolved) {
      if (round.winner) {
        game.attacker = game.attacker === 'P1' ? 'P2' : 'P1';
      }
      // Push: attacker stays the same

      // Reshuffle if both decks empty and game not over
      if (!game.winner && game.player1.deck.length === 0 && game.player2.deck.length === 0) {
        reshuffleDecks(game);
      }

      // Pre-create next round for Captivate pre-rendering
      await tryPreCreateNextRound(game, Card);
    }

    await game.save();

    res.json({
      success:     true,
      canContinue: !roundResolved,
      isResolved:  roundResolved,
      round,
      gameWinner,
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
