import React, { useState } from 'react';
import { sendWinnerCard, normalizeCardForCaptivate } from '../../utils/captivate/index';

const RARITIES = ['Core', 'Rare', 'Very Rare', 'Epic', 'Bubblegum', 'Diamond', 'Emerald', 'Gold', 'Hologram', 'Lava'];

function WinnerLookup({ allCards, theme, baseStyles }) {
  const [character, setCharacter] = useState('');
  const [filteredChars, setFilteredChars] = useState([]);
  const [rarity, setRarity] = useState('Core');
  const [status, setStatus] = useState(null); // null | 'sending' | 'sent' | 'error'

  const allCharNames = allCards.map(c => c.character.toUpperCase());

  const handleInput = e => {
    const input = e.target.value.toUpperCase();
    setCharacter(input);
    setFilteredChars(input ? allCharNames.filter(n => n.includes(input)).slice(0, 10) : []);
  };

  const handleSelect = name => {
    setCharacter(name);
    setFilteredChars([]);
  };

  const handleSend = async () => {
    const cardData = allCards.find(c => c.character.toUpperCase() === character.toUpperCase());
    if (!cardData) { setStatus('error'); return; }
    setStatus('sending');
    try {
      await sendWinnerCard(normalizeCardForCaptivate(cardData, rarity));
      setStatus('sent');
      setTimeout(() => setStatus(null), 3000);
    } catch {
      setStatus('error');
    }
  };

  const styles = {
    section: { ...baseStyles.section },
    row: { display: 'flex', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap' },
    searchContainer: { position: 'relative' },
    sendButton: {
      ...baseStyles.button,
      backgroundColor: theme.colors.green,
      borderColor: theme.colors.black,
      color: theme.colors.white,
      opacity: !character || status === 'sending' ? 0.5 : 1,
      cursor: !character || status === 'sending' ? 'not-allowed' : 'pointer',
    },
  };

  return (
    <div style={styles.section}>
      <h3 style={{ ...baseStyles.sectionTitle, marginBottom: '1rem' }}>🔍 Character Lookup</h3>
      <div style={styles.row}>
        <div style={styles.searchContainer}>
          <input
            type="text"
            placeholder="Character name"
            value={character}
            onChange={handleInput}
            autoComplete="off"
            style={{ ...baseStyles.input, marginBottom: 0 }}
          />
          {filteredChars.length > 0 && (
            <div style={baseStyles.autocomplete}>
              {filteredChars.map((name, idx) => (
                <div
                  key={idx}
                  onClick={() => handleSelect(name)}
                  style={{ ...baseStyles.autocompleteItem, backgroundColor: idx % 2 === 0 ? '#F9FAFB' : '#FFFFFF' }}
                  onMouseEnter={e => { e.target.style.backgroundColor = theme.colors.gold; }}
                  onMouseLeave={e => { e.target.style.backgroundColor = idx % 2 === 0 ? '#F9FAFB' : '#FFFFFF'; }}
                >
                  {name}
                </div>
              ))}
            </div>
          )}
        </div>
        <select value={rarity} onChange={e => setRarity(e.target.value)} style={baseStyles.select}>
          {RARITIES.map(r => <option key={r}>{r}</option>)}
        </select>
        <button
          onClick={handleSend}
          disabled={!character || status === 'sending'}
          style={styles.sendButton}
          onMouseEnter={e => { if (character && status !== 'sending') Object.assign(e.target.style, baseStyles.buttonHover); }}
          onMouseLeave={e => { e.target.style.transform = 'none'; e.target.style.boxShadow = theme.shadows.button; }}
        >
          {status === 'sending' ? 'Sending...' : 'Send to Captivate'}
        </button>
      </div>
      {status === 'sent'  && <p style={{ color: theme.colors.green, marginTop: '0.75rem', fontWeight: 'bold', textTransform: 'none' }}>✅ Sent to Captivate as winner</p>}
      {status === 'error' && <p style={{ color: theme.colors.red,   marginTop: '0.75rem', fontWeight: 'bold', textTransform: 'none' }}>❌ Character not found or Captivate not connected</p>}
    </div>
  );
}

export default WinnerLookup;
