import React from 'react';

const PROD_URL = 'https://veefriends-tgc.onrender.com';

function GameStatus({ gameId, gameState, showDeckManifest, onCopyLink, theme, baseStyles }) {
  const styles = {
    section: {
      ...baseStyles.section, padding: '1.5rem',
      border: `2px solid ${theme.colors.subtleBorder}`,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.darkPurple,
      marginBottom: '2rem',
    },
    gameIdText: { fontSize: '1.1rem', fontWeight: 'bold', color: theme.colors.gold, margin: '0.5rem 0', textTransform: 'none' },
    statusText:  { fontSize: '1.1rem', fontWeight: 'bold', color: theme.colors.white, textTransform: 'none' },
    portalLinkSection: {
      display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem',
      padding: '1rem', backgroundColor: theme.colors.black,
      borderRadius: theme.borderRadius.sm, border: `1px solid ${theme.colors.subtleBorder}`,
    },
    portalLinkRow: { display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' },
    portalLink:    { color: theme.colors.lightGray, fontSize: '0.85rem', fontFamily: 'monospace', wordBreak: 'break-all', flex: 1 },
    copyButton:    { background: 'transparent', border: `1px solid ${theme.colors.subtleBorder}`, color: theme.colors.lightGray, borderRadius: theme.borderRadius.sm, padding: '0.25rem 0.75rem', cursor: 'pointer', whiteSpace: 'nowrap' },
    scoreGrid:     { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' },
    scoreCard:     { backgroundColor: theme.colors.primaryPurple, padding: '1rem', borderRadius: theme.borderRadius.sm, border: `1px solid ${theme.colors.subtleBorder}` },
    scoreLabel:    { color: theme.colors.gold, fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '0.5rem' },
    scoreValue:    { color: theme.colors.white, fontSize: '1.1rem', fontWeight: 'bold' },
    roundSection:  { marginTop: '1.5rem', padding: '1rem', backgroundColor: theme.colors.primaryPurple, borderRadius: theme.borderRadius.sm, border: `1px solid ${theme.colors.subtleBorder}` },
    deckList:      { backgroundColor: theme.colors.primaryPurple, borderRadius: theme.borderRadius.sm, border: `1px solid ${theme.colors.subtleBorder}`, overflow: 'hidden' },
    deckHeader:    { backgroundColor: theme.colors.darkPurple, padding: '0.75rem 1rem', color: theme.colors.gold, fontWeight: 'bold', fontSize: '1rem' },
    cardList:      { padding: '0.5rem' },
    cardItem:      { display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0.5rem', borderBottom: `1px solid ${theme.colors.subtleBorder}`, fontSize: '0.85rem' },
    cardName:      { color: theme.colors.white, fontWeight: 'bold' },
    cardRarity:    { color: theme.colors.gold, fontSize: '0.8rem' },
  };

  const p1 = gameState.player1 || {};
  const p2 = gameState.player2 || {};
  const round = gameState.rounds?.[gameState.currentRound - 1];

  return (
    <div style={styles.section}>
      <h3 style={baseStyles.sectionTitle}>📊 Game Status</h3>

      <p style={styles.gameIdText}><strong>Game ID:</strong> {gameId}</p>
      {gameState.gameMode && (
        <p style={styles.gameIdText}>
          <strong>Mode:</strong> {gameState.gameMode === 'official' ? '🏆 TGC Official Rules' : '📉 Low Score Rules'}
        </p>
      )}
      <p style={styles.gameIdText}><strong>Round:</strong> {gameState.currentRound}</p>

      {/* Producer link */}
      <div style={styles.portalLinkSection}>
        <label style={{ color: theme.colors.white, fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>
          Producer Dashboard Link
        </label>
        <div style={styles.portalLinkRow}>
          <span style={styles.portalLink}>{PROD_URL}/producer?gameId={gameId}</span>
          <button
            onClick={() => onCopyLink(`${PROD_URL}/producer?gameId=${gameId}`, 'Producer')}
            style={styles.copyButton}
            onMouseEnter={e => { e.target.style.backgroundColor = theme.colors.subtleBorder; }}
            onMouseLeave={e => { e.target.style.backgroundColor = 'transparent'; }}
          >
            📋 Copy
          </button>
        </div>
      </div>

      {/* Scores */}
      <div style={styles.scoreGrid}>
        {[p1, p2].map((player, i) => (
          <div key={i} style={styles.scoreCard}>
            <div style={styles.scoreLabel}>{player.name || `Player ${i + 1}`} (@{player.handle})</div>
            <div style={styles.scoreValue}>Aura: {player.score?.aura ?? 0}</div>
            <div style={styles.scoreValue}>Skill: {player.score?.skill ?? 0}</div>
            <div style={styles.scoreValue}>Stamina: {player.score?.stamina ?? 0}</div>
          </div>
        ))}
      </div>

      {/* Current round cards */}
      {round && (
        <div style={styles.roundSection}>
          <div style={{ color: theme.colors.gold, fontWeight: 'bold', marginBottom: '0.5rem' }}>
            Round {round.round} — Attacker: {round.attacker} {round.attribute ? `| Attribute: ${round.attribute}` : ''}
          </div>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            {[{ card: round.C1, label: `P1: ${p1.name || 'Player 1'}` }, { card: round.C2, label: `P2: ${p2.name || 'Player 2'}` }].map(({ card, label }) => (
              card ? (
                <div key={label} style={{ flex: 1, minWidth: '200px' }}>
                  <div style={{ color: theme.colors.lightGray, fontSize: '0.85rem', marginBottom: '0.25rem' }}>{label}</div>
                  <div style={{ color: theme.colors.white, fontWeight: 'bold' }}>{card.character} ({card.rarity})</div>
                  <div style={{ color: theme.colors.lightGray, fontSize: '0.85rem' }}>
                    Aura {card.Aura} | Skill {card.Skill} | Stamina {card.Stamina} | Score {Math.round(card.Score || 0)}
                  </div>
                </div>
              ) : null
            ))}
          </div>
          {round.winner && (
            <div style={{ color: theme.colors.green, fontWeight: 'bold', marginTop: '0.5rem' }}>
              Winner: {round.winner} {round.attribute ? `(${round.attribute})` : ''}
            </div>
          )}
        </div>
      )}

      {/* Game over */}
      {gameState.winner && (
        <p style={{ ...styles.statusText, color: theme.colors.gold, marginTop: '1rem', textAlign: 'center', fontSize: '1.3rem' }}>
          🏆 GAME OVER — {gameState.winner} WINS!
        </p>
      )}

      {/* Deck manifest */}
      {showDeckManifest && (
        <div style={{ marginTop: '2rem' }}>
          <h4 style={baseStyles.sectionTitle}>📋 Full Deck Manifests</h4>
          <p style={{ color: theme.colors.lightGray, fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            Cards listed in draw order. Round {gameState.currentRound} cards already drawn.
          </p>
          <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
            {[
              { player: p1, label: 'Player 1' },
              { player: p2, label: 'Player 2' },
            ].map(({ player, label }) => (
              <div key={label} style={{ flex: 1, minWidth: '300px' }}>
                <div style={styles.deckList}>
                  <div style={styles.deckHeader}>
                    🎴 {label}: {player.name || 'Unknown'}
                    {player.handle && <div style={{ fontSize: '0.9rem', fontWeight: 'normal' }}>@{player.handle}</div>}
                  </div>
                  <div style={styles.cardList}>
                    {player.deck?.length > 0
                      ? player.deck.map((card, idx) => (
                          <div key={idx} style={styles.cardItem}>
                            <div>
                              <div style={styles.cardName}>{card.character}</div>
                              <div style={styles.cardRarity}>{card.rarity}</div>
                            </div>
                            <div style={{ textAlign: 'right', color: theme.colors.lightGray, fontSize: '0.8rem' }}>
                              A:{card.Aura} S:{card.Skill} St:{card.Stamina}
                            </div>
                          </div>
                        ))
                      : <div style={{ color: theme.colors.lightGray, padding: '0.5rem' }}>Deck empty</div>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default GameStatus;
