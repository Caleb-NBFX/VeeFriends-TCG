import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE from '../../config';
import {
  getCaptivateScheduler, sendRoundUpdate, sendBothRounds, sendPlayerAndWinner,
  buildRoundVars, buildPlayerVars,
} from '../../utils/captivate/index';
import { getVeeFriendsLogoHeader } from '../../utils/imageUtils';
import { useVeeFriendsTheme } from '../../theme/VeeFriendsTheme';
import GameSetup    from './GameSetup';
import GameStatus   from './GameStatus';
import GameControls from './GameControls';
import AdminEdit    from './AdminEdit';
import WinnerLookup from './WinnerLookup';

const PROD_URL = 'https://veefriends-tgc.onrender.com';

function ProducerDashboard() {
  // --- Eager Captivate connection init ---
  useEffect(() => { getCaptivateScheduler().catch(() => {}); }, []);

  // --- Fetch all cards for character lookup ---
  useEffect(() => {
    axios.get(`${API_BASE}/api/cards`).then(res => setAllCards(res.data)).catch(() => {});
  }, []);

  // --- Page meta ---
  useEffect(() => {
    document.title = 'VeeFriends Producer Dashboard';
    const favicon = document.querySelector('link[rel="icon"]') || document.createElement('link');
    favicon.rel = 'icon';
    favicon.href = 'https://res.cloudinary.com/dfecvzwvg/image/upload/c_scale,w_32,h_32/VeeFriends/assets/logo-cat-purple.png';
    document.head.appendChild(favicon);
  }, []);

  // --- State ---
  const [player1Email, setPlayer1Email] = useState('');
  const [player2Email, setPlayer2Email] = useState('');
  const [player1Decks, setPlayer1Decks] = useState([]);
  const [player2Decks, setPlayer2Decks] = useState([]);
  const [selectedDeck1, setSelectedDeck1] = useState(null);
  const [selectedDeck2, setSelectedDeck2] = useState(null);
  const [allCards, setAllCards] = useState([]);
  const [gameId, setGameId] = useState('');
  const [gameState, setGameState] = useState(null);
  const [loadGameId, setLoadGameId] = useState('');
  const [showAdminEdit, setShowAdminEdit] = useState(false);
  const [showDeckManifest, setShowDeckManifest] = useState(false);
  const [showGameModeSelector, setShowGameModeSelector] = useState(false);

  const lastRoundIdRef = useRef(null);
  const sentWinnersRef = useRef(new Set());
  const navigate = useNavigate();
  const { theme, baseStyles } = useVeeFriendsTheme();

  // --- Styles ---
  const styles = {
    ...baseStyles,
    container: { ...baseStyles.container, padding: '2rem', maxWidth: '1000px', margin: '0 auto' },
    header: { ...baseStyles.header, textAlign: 'center', marginBottom: '2rem' },
    headerLine1: { fontSize: '2.5rem', color: theme.colors.gold, fontWeight: 'bold', marginBottom: '0.25rem' },
    headerLine2: { fontSize: '2.5rem', fontWeight: 'bold', color: theme.colors.gold, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' },
    logo: { height: '60px', width: 'auto' },
    gameModeOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
    gameModeDialog: { backgroundColor: theme.colors.darkPurple, padding: '2rem', borderRadius: theme.borderRadius.lg, border: `3px solid ${theme.colors.gold}`, maxWidth: '500px', width: '90%' },
  };

  // --- Helpers ---
  const fetchDecks = async (email, setDecks) => {
    try {
      const res = await axios.get(`${API_BASE}/api/decks?email=${email}`);
      setDecks(res.data);
    } catch {
      alert('Failed to fetch decks');
    }
  };

  const copyToClipboard = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      alert(`${label} link copied to clipboard!`);
    } catch {
      alert('Failed to copy link to clipboard');
    }
  };

  const loadGameFromId = async (idToLoad) => {
    const res = await axios.get(`${API_BASE}/api/games/${idToLoad}`);
    const game = res.data;
    setGameId(idToLoad);
    setGameState(game);

    if (game.player1) {
      setPlayer1Email(game.player1.email || '');
      const deck1 = { _id: `loaded-p1-${idToLoad}`, ...game.player1, cards: game.player1.deck || [] };
      setSelectedDeck1(deck1);
      setPlayer1Decks([deck1]);
    }
    if (game.player2) {
      setPlayer2Email(game.player2.email || '');
      const deck2 = { _id: `loaded-p2-${idToLoad}`, ...game.player2, cards: game.player2.deck || [] };
      setSelectedDeck2(deck2);
      setPlayer2Decks([deck2]);
    }

    if (game.player1 && game.player2) {
      const lastWinnerRound = [...(game.rounds || [])].reverse().find(r => r?.winner);
      await sendPlayerAndWinner(game, lastWinnerRound || null);
      const roundObj = game.rounds?.[game.currentRound - 1];
      if (roundObj) {
        lastRoundIdRef.current = roundObj._id;
        await sendBothRounds(roundObj, game.rounds?.[game.currentRound], game);
      }
    }
  };

  // --- Handlers ---
  const handleLoadGame = async () => {
    if (!loadGameId) { alert('Please enter a Game ID to load.'); return; }
    try {
      await loadGameFromId(loadGameId);
      navigate(`/producer?gameId=${loadGameId}`);
      alert(`Game loaded! Game ID: ${loadGameId}`);
    } catch {
      alert('Failed to load game. Please check the Game ID.');
    }
  };

  const handleStartGame = () => {
    if (!selectedDeck1 || !selectedDeck2) { alert('Select a deck for both players'); return; }
    if (selectedDeck1.cards.length < 20) { alert(`Player 1's deck "${selectedDeck1.name}" only has ${selectedDeck1.cards.length} cards. 20 required.`); return; }
    if (selectedDeck2.cards.length < 20) { alert(`Player 2's deck "${selectedDeck2.name}" only has ${selectedDeck2.cards.length} cards. 20 required.`); return; }
    setShowGameModeSelector(true);
  };

  const handleStartGameWithMode = async (gameMode) => {
    setShowGameModeSelector(false);

    const buildPlayer = (deck, fallbackEmail) => ({
      name:      `${deck.firstName} ${deck.lastName}`.trim(),
      firstName: deck.firstName,
      lastName:  deck.lastName,
      handle:    deck.handle,
      platform:  deck.platform,
      email:     deck.email || fallbackEmail,
      deck:      deck.cards,
    });

    try {
      const createRes = await axios.post(`${API_BASE}/api/games`, {
        player1: buildPlayer(selectedDeck1, player1Email),
        player2: buildPlayer(selectedDeck2, player2Email),
        gameMode,
      });

      const newGameId = createRes.data._id;
      setGameId(newGameId);

      await new Promise(r => setTimeout(r, 1000));

      const gameRes = await axios.get(`${API_BASE}/api/games/${newGameId}`);
      const game = gameRes.data;
      setGameState(game);

      navigate(`/producer?gameId=${newGameId}`);

      const modeLabel = gameMode === 'official' ? 'TGC Official Rules' : 'Low Score Rules';
      alert(`Game started! ID: ${newGameId}\nMode: ${modeLabel}`);

      await sendPlayerAndWinner(game, null);
      const roundObj = game.rounds?.[game.currentRound - 1];
      if (roundObj) {
        lastRoundIdRef.current = roundObj._id;
        await sendRoundUpdate(roundObj);
      }
    } catch {
      alert('Failed to start game');
    }
  };

  const handleStartRound = async () => {
    try {
      const res = await axios.post(`${API_BASE}/api/games/${gameId}/start-round`);
      setGameState(res.data);
      alert('Round started!');
      const roundObj = res.data.rounds?.[res.data.currentRound - 1];
      if (roundObj) await sendBothRounds(roundObj, res.data.rounds?.[res.data.currentRound], res.data);
    } catch {
      alert('Failed to start round');
    }
  };

  const updateGameData = async (field, value, roundIndex, cardPlayer) => {
    try {
      const res = await axios.put(`${API_BASE}/api/games/${gameId}/edit`, {
        field, value, roundIndex, cardPlayer,
      });
      setGameState(res.data.game);
    } catch {
      alert('Failed to update game data');
    }
  };

  // --- URL param loading ---
  useEffect(() => {
    const gameIdFromUrl = new URLSearchParams(window.location.search).get('gameId');
    if (gameIdFromUrl && !gameId) {
      loadGameFromId(gameIdFromUrl).catch(() => alert('Failed to load game from URL.'));
    }
  }, []); // eslint-disable-line

  // --- Polling (500ms) ---
  useEffect(() => {
    if (!gameId) return;

    const poll = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/games/${gameId}`);
        setGameState(res.data);

        const rounds   = res.data.rounds || [];
        const roundObj = rounds[res.data.currentRound - 1];
        const roundId  = roundObj?._id;

        // Round changed → send current + next round data
        if (roundId && lastRoundIdRef.current !== roundId) {
          lastRoundIdRef.current = roundId;
          const nextRound = rounds[res.data.currentRound]; // next index
          await sendBothRounds(roundObj, nextRound, res.data);
        }

        // New round winner → send player + winner data
        if (roundObj?.winner && !sentWinnersRef.current.has(roundObj._id)) {
          await sendPlayerAndWinner(res.data, roundObj);
          sentWinnersRef.current.add(roundObj._id);
        }
      } catch {
        // swallow polling errors
      }
    };

    poll();
    const interval = setInterval(poll, 500);
    return () => clearInterval(interval);
  }, [gameId]);

  // --- Render ---
  return (
    <div style={styles.container}>
      <div style={{ padding: '2rem' }}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerLine1}>The Official Unofficial</div>
          <div style={styles.headerLine2}>
            <img
              src={getVeeFriendsLogoHeader()}
              alt="VeeFriends"
              style={styles.logo}
              onError={e => { e.target.style.display = 'none'; }}
            />
            TCG Dashboard
          </div>
        </div>

        {/* Character Lookup — always visible, sends winner vars to Captivate */}
        <WinnerLookup allCards={allCards} theme={theme} baseStyles={baseStyles} />

        {/* Game Setup (always visible) */}
        <GameSetup
          player1Email={player1Email} setPlayer1Email={setPlayer1Email}
          player1Decks={player1Decks} selectedDeck1={selectedDeck1} setSelectedDeck1={setSelectedDeck1}
          player2Email={player2Email} setPlayer2Email={setPlayer2Email}
          player2Decks={player2Decks} selectedDeck2={selectedDeck2} setSelectedDeck2={setSelectedDeck2}
          loadGameId={loadGameId} setLoadGameId={setLoadGameId}
          gameId={gameId} gameState={gameState}
          onFetchDecks1={() => fetchDecks(player1Email, setPlayer1Decks)}
          onFetchDecks2={() => fetchDecks(player2Email, setPlayer2Decks)}
          onLoadGame={handleLoadGame}
          onStartGame={handleStartGame}
          onCopyLink={copyToClipboard}
          theme={theme} baseStyles={baseStyles}
        />

        {/* Game Status (when game active) */}
        {gameId && gameState && (
          <GameStatus
            gameId={gameId}
            gameState={gameState}
            showDeckManifest={showDeckManifest}
            onCopyLink={copyToClipboard}
            theme={theme} baseStyles={baseStyles}
          />
        )}

        {/* Game Controls (when game active and not finished) */}
        {gameId && gameState && (
          <GameControls
            gameState={gameState}
            showAdminEdit={showAdminEdit}
            showDeckManifest={showDeckManifest}
            onStartRound={handleStartRound}
            onToggleAdmin={() => setShowAdminEdit(v => !v)}
            onToggleDeckManifest={() => setShowDeckManifest(v => !v)}
            theme={theme} baseStyles={baseStyles}
          />
        )}

        {/* Admin Edit (when toggled) */}
        {gameId && gameState && showAdminEdit && (
          <AdminEdit
            gameState={gameState}
            onUpdate={updateGameData}
            theme={theme} baseStyles={baseStyles}
          />
        )}

        {/* Game Mode Selector Modal */}
        {showGameModeSelector && (
          <div style={styles.gameModeOverlay}>
            <div style={styles.gameModeDialog}>
              <h3 style={{ ...baseStyles.sectionTitle, textAlign: 'center', marginBottom: '1.5rem' }}>
                🎮 Select Game Mode
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <button
                  onClick={() => handleStartGameWithMode('official')}
                  style={{ ...baseStyles.button, backgroundColor: theme.colors.green, borderColor: theme.colors.green, padding: '1rem 2rem', fontSize: '1.1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}
                >
                  <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>🏆 TGC Official Rules</span>
                  <span style={{ fontSize: '0.9rem', color: theme.colors.lightGray, textTransform: 'none' }}>
                    Higher values win • TTT available • Traditional gameplay
                  </span>
                </button>
                <button
                  onClick={() => handleStartGameWithMode('lowscore')}
                  style={{ ...baseStyles.button, backgroundColor: theme.colors.blue, borderColor: theme.colors.blue, padding: '1rem 2rem', fontSize: '1.1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}
                >
                  <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>📉 Low Score Rules</span>
                  <span style={{ fontSize: '0.9rem', color: theme.colors.lightGray, textTransform: 'none' }}>
                    Lower values win • No TTT • Inclusive for all collections
                  </span>
                </button>
                <button
                  onClick={() => setShowGameModeSelector(false)}
                  style={{ ...baseStyles.button, backgroundColor: theme.colors.lightGray, borderColor: theme.colors.lightGray, color: theme.colors.black, padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ProducerDashboard;
