import React from 'react';

const PROD_URL = 'https://veefriends-tgc.onrender.com';

function PlayerSection({ number, email, setEmail, decks, selectedDeck, setSelectedDeck, onFetchDecks, gameId, playerData, onCopyLink, theme, styles }) {
  return (
    <div style={styles.playerSection}>
      <h3 style={styles.playerHeader}>👤 Player {number} Setup</h3>
      <div style={styles.inputRow}>
        <div style={styles.inputGroup}>
          <label style={styles.label}>Email Address</label>
          <input
            type="email"
            placeholder={`Enter Player ${number} Email`}
            value={email}
            onChange={e => setEmail(e.target.value)}
            style={styles.input}
          />
        </div>
        <button
          onClick={onFetchDecks}
          style={styles.button}
          onMouseEnter={e => Object.assign(e.target.style, styles.buttonHover)}
          onMouseLeave={e => { e.target.style.transform = 'none'; e.target.style.boxShadow = theme.shadows.button; }}
        >
          Load Decks
        </button>
      </div>

      <div style={styles.inputGroup}>
        <label style={styles.label}>Select Deck</label>
        <select
          onChange={e => setSelectedDeck(decks[e.target.value])}
          style={styles.deckSelect}
        >
          <option value="">Select Deck</option>
          {decks.map((deck, i) => (
            <option key={deck._id} value={i}>
              {deck.name} ({deck.cards.length}/20 cards){deck.cards.length < 20 ? ' - INCOMPLETE' : ' - Complete'}
            </option>
          ))}
        </select>
        {selectedDeck && selectedDeck.cards.length < 20 && (
          <p style={{ color: theme.colors.red, fontSize: '0.8rem', marginTop: '0.25rem' }}>
            ⚠️ This deck is incomplete and cannot be used to start a game
          </p>
        )}
      </div>

      {gameId && playerData && (
        <div style={styles.portalLinkSection}>
          <label style={styles.label}>Player Portal Link</label>
          <div style={styles.portalLinkRow}>
            <span style={styles.portalLink}>
              {PROD_URL}/player?gameId={gameId}&email={playerData.email}
            </span>
            <button
              onClick={() => onCopyLink(`${PROD_URL}/player?gameId=${gameId}&email=${playerData.email}`, `Player ${number}`)}
              style={styles.copyButton}
              onMouseEnter={e => { e.target.style.backgroundColor = theme.colors.subtleBorder; }}
              onMouseLeave={e => { e.target.style.backgroundColor = 'transparent'; }}
            >
              📋 Copy
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function GameSetup({
  player1Email, setPlayer1Email, player1Decks, selectedDeck1, setSelectedDeck1,
  player2Email, setPlayer2Email, player2Decks, selectedDeck2, setSelectedDeck2,
  loadGameId, setLoadGameId,
  gameId, gameState,
  onFetchDecks1, onFetchDecks2, onLoadGame, onStartGame, onCopyLink,
  theme, baseStyles,
}) {
  const canStart = selectedDeck1?.cards.length >= 20 && selectedDeck2?.cards.length >= 20;

  const styles = {
    ...baseStyles,
    playerSection: {
      ...baseStyles.section,
      display: 'flex', flexDirection: 'column', gap: '1rem',
      marginBottom: '2rem', padding: '1.5rem',
      border: `2px solid ${theme.colors.subtleBorder}`,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.darkPurple,
    },
    playerHeader: { ...baseStyles.sectionTitle, fontSize: '1.3rem', marginBottom: '1rem', color: theme.colors.gold, display: 'flex', alignItems: 'center', gap: '0.5rem' },
    inputRow:  { display: 'flex', gap: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' },
    inputGroup: { display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: '1', minWidth: '200px' },
    label:     { color: theme.colors.white, fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' },
    deckSelect: { ...baseStyles.select, minWidth: '200px' },
    gameControlSection: {
      ...baseStyles.section, textAlign: 'center', padding: '2rem',
      border: `2px solid ${theme.colors.green}`, borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.darkGreen, marginBottom: '2rem',
    },
    loadGameSection: {
      ...baseStyles.section, padding: '1.5rem',
      border: `2px solid ${theme.colors.subtleBorder}`, borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.darkPurple, marginBottom: '2rem',
    },
    startGameButton: { ...baseStyles.submitButton, fontSize: '1.2rem', padding: '1rem 2rem', margin: '1rem' },
    portalLinkSection: {
      display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem',
      padding: '1rem', backgroundColor: theme.colors.black,
      borderRadius: theme.borderRadius.sm, border: `1px solid ${theme.colors.subtleBorder}`,
    },
    portalLinkRow: { display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' },
    portalLink:    { color: theme.colors.lightGray, fontSize: '0.85rem', fontFamily: 'monospace', wordBreak: 'break-all', flex: 1 },
    copyButton:    { background: 'transparent', border: `1px solid ${theme.colors.subtleBorder}`, color: theme.colors.lightGray, borderRadius: theme.borderRadius.sm, padding: '0.25rem 0.75rem', cursor: 'pointer', whiteSpace: 'nowrap' },
  };

  return (
    <>
      <PlayerSection
        number={1}
        email={player1Email} setEmail={setPlayer1Email}
        decks={player1Decks} selectedDeck={selectedDeck1} setSelectedDeck={setSelectedDeck1}
        onFetchDecks={onFetchDecks1}
        gameId={gameId} playerData={gameState?.player1}
        onCopyLink={onCopyLink}
        theme={theme} styles={styles}
      />

      <PlayerSection
        number={2}
        email={player2Email} setEmail={setPlayer2Email}
        decks={player2Decks} selectedDeck={selectedDeck2} setSelectedDeck={setSelectedDeck2}
        onFetchDecks={onFetchDecks2}
        gameId={gameId} playerData={gameState?.player2}
        onCopyLink={onCopyLink}
        theme={theme} styles={styles}
      />

      {!gameId && (
        <>
          <div style={styles.gameControlSection}>
            <h3 style={baseStyles.sectionTitle}>🎮 Game Control</h3>
            <button
              onClick={onStartGame}
              style={{ ...styles.startGameButton, opacity: canStart ? 1 : 0.5, cursor: canStart ? 'pointer' : 'not-allowed' }}
              onMouseEnter={e => { if (canStart) Object.assign(e.target.style, baseStyles.buttonHover); }}
              onMouseLeave={e => { if (canStart) { e.target.style.transform = 'none'; e.target.style.boxShadow = theme.shadows.button; } }}
            >
              🚀 Start Game
            </button>
            {!canStart && (
              <p style={{ color: theme.colors.orange, fontSize: '0.9rem', marginTop: '0.5rem' }}>
                ⚠️ Both players need complete decks (20 cards) to start a game
              </p>
            )}
          </div>

          <div style={styles.loadGameSection}>
            <h3 style={baseStyles.sectionTitle}>📥 Load Existing Game</h3>
            <div style={styles.inputRow}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Game ID</label>
                <input
                  type="text"
                  placeholder="Enter Game ID to load"
                  value={loadGameId}
                  onChange={e => setLoadGameId(e.target.value)}
                  style={baseStyles.input}
                />
              </div>
              <button
                onClick={onLoadGame}
                style={baseStyles.button}
                onMouseEnter={e => Object.assign(e.target.style, baseStyles.buttonHover)}
                onMouseLeave={e => { e.target.style.transform = 'none'; e.target.style.boxShadow = theme.shadows.button; }}
              >
                📂 Load Game
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}

export default GameSetup;
