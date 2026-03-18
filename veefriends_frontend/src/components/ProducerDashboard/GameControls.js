import React from 'react';

function GameControls({ gameState, showAdminEdit, showDeckManifest, onStartRound, onToggleAdmin, onToggleDeckManifest, theme, baseStyles }) {
  const styles = {
    section: {
      ...baseStyles.section, textAlign: 'center', padding: '1.5rem',
      border: `2px solid ${theme.colors.subtleBorder}`,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.darkPurple,
      marginBottom: '2rem',
    },
    adminToggleButton: {
      ...baseStyles.button,
      backgroundColor: theme.colors.red,
      borderColor: theme.colors.red,
    },
    deckManifestButton: {
      ...baseStyles.button,
      backgroundColor: theme.colors.primaryPurple,
      borderColor: theme.colors.subtleBorder,
      color: theme.colors.white,
    },
  };

  if (!gameState || gameState.winner) return null;

  return (
    <div style={styles.section}>
      <p style={{ fontSize: '1.1rem', fontWeight: 'bold', color: theme.colors.white, textTransform: 'none', marginBottom: '1rem' }}>
        Game In Progress — Round {gameState.currentRound}
      </p>
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        <button
          onClick={onStartRound}
          style={baseStyles.button}
          onMouseEnter={e => Object.assign(e.target.style, baseStyles.buttonHover)}
          onMouseLeave={e => { e.target.style.transform = 'none'; e.target.style.boxShadow = theme.shadows.button; }}
        >
          ▶️ Start Next Round
        </button>

        <button
          onClick={onToggleAdmin}
          style={styles.adminToggleButton}
          onMouseEnter={e => Object.assign(e.target.style, baseStyles.buttonHover)}
          onMouseLeave={e => { e.target.style.transform = 'none'; e.target.style.boxShadow = theme.shadows.button; }}
        >
          {showAdminEdit ? '🔒 Hide Admin Edit' : '⚙️ Show Admin Edit'}
        </button>

        <button
          onClick={onToggleDeckManifest}
          style={styles.deckManifestButton}
          onMouseEnter={e => Object.assign(e.target.style, baseStyles.buttonHover)}
          onMouseLeave={e => { e.target.style.transform = 'none'; e.target.style.boxShadow = theme.shadows.button; }}
        >
          {showDeckManifest ? 'Hide Full Decks' : 'Show Full Decks'}
        </button>
      </div>
    </div>
  );
}

export default GameControls;
