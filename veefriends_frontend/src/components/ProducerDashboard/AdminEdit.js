import React from 'react';

function EditRow({ label, type = 'text', defaultValue, onBlur, step, styles }) {
  return (
    <div style={styles.editRow}>
      <span style={styles.editLabel}>{label}:</span>
      <input
        style={styles.editInput}
        type={type}
        defaultValue={defaultValue}
        onBlur={e => onBlur(e.target.value)}
        step={step}
      />
    </div>
  );
}

function AdminEdit({ gameState, onUpdate, theme, baseStyles }) {
  const styles = {
    section: {
      ...baseStyles.section, padding: '1.5rem',
      border: `2px solid ${theme.colors.red}`,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.darkRed,
      marginBottom: '2rem',
    },
    editRow:   { display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem', flexWrap: 'wrap' },
    editLabel: { color: theme.colors.lightGray, fontSize: '0.9rem', fontWeight: 'bold', minWidth: '80px', textTransform: 'uppercase' },
    editInput: { ...baseStyles.input, margin: 0, flex: 1, minWidth: '120px', maxWidth: '200px' },
    groupTitle: { color: theme.colors.gold, fontWeight: 'bold', fontSize: '1rem', margin: '1rem 0 0.5rem' },
    playerTitle: { color: theme.colors.lightGray, fontWeight: 'bold', margin: '0.5rem 0' },
    note:       { color: theme.colors.lightGray, fontSize: '0.9rem', textAlign: 'center', marginTop: '1rem' },
  };

  const roundIndex   = gameState.currentRound - 1;
  const currentRound = gameState.rounds?.[roundIndex];

  const playerFields = (playerNum, player) => (
    <div key={playerNum}>
      <div style={styles.playerTitle}>Player {playerNum}: {player?.name || 'Unknown'}</div>
      <EditRow label="Handle" defaultValue={player?.handle || ''} onBlur={v => onUpdate(`player${playerNum}_handle`, v)} styles={styles} />
      <EditRow label="Aura"    type="number" defaultValue={player?.score?.aura    || 0} onBlur={v => onUpdate(`player${playerNum}_score_aura`,    v)} styles={styles} />
      <EditRow label="Skill"   type="number" defaultValue={player?.score?.skill   || 0} onBlur={v => onUpdate(`player${playerNum}_score_skill`,   v)} styles={styles} />
      <EditRow label="Stamina" type="number" defaultValue={player?.score?.stamina || 0} onBlur={v => onUpdate(`player${playerNum}_score_stamina`, v)} styles={styles} />
    </div>
  );

  const cardFields = (cardKey, label) => {
    const card = currentRound?.[cardKey];
    return (
      <div key={cardKey}>
        <div style={styles.playerTitle}>{label}</div>
        <EditRow label="Character" defaultValue={card?.character || ''} onBlur={v => onUpdate('round_card_character', v, roundIndex, cardKey)} styles={styles} />
        <EditRow label="Rarity"    defaultValue={card?.rarity    || ''} onBlur={v => onUpdate('round_card_rarity',    v, roundIndex, cardKey)} styles={styles} />
        <EditRow label="Aura"    type="number" defaultValue={card?.Aura    || 0} onBlur={v => onUpdate('round_card_aura',    v, roundIndex, cardKey)} styles={styles} />
        <EditRow label="Skill"   type="number" defaultValue={card?.Skill   || 0} onBlur={v => onUpdate('round_card_skill',   v, roundIndex, cardKey)} styles={styles} />
        <EditRow label="Stamina" type="number" defaultValue={card?.Stamina || 0} onBlur={v => onUpdate('round_card_stamina', v, roundIndex, cardKey)} styles={styles} />
        <EditRow label="Score" type="number" step="0.01" defaultValue={card?.Score || 0} onBlur={v => onUpdate('round_card_score', v, roundIndex, cardKey)} styles={styles} />
      </div>
    );
  };

  return (
    <div style={styles.section}>
      <h3 style={baseStyles.sectionTitle}>⚙️ Admin Edit Mode</h3>

      <div style={styles.groupTitle}>Player Scores</div>
      {playerFields(1, gameState.player1)}
      {playerFields(2, gameState.player2)}

      {currentRound && (
        <>
          <div style={styles.groupTitle}>Round {gameState.currentRound} Cards</div>
          {cardFields('C1', 'Player 1 Card')}
          {cardFields('C2', 'Player 2 Card')}
        </>
      )}

      <p style={styles.note}>Changes are saved automatically when you finish editing a field.</p>
    </div>
  );
}

export default AdminEdit;
