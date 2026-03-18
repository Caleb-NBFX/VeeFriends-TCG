import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE from '../config';
import CardDisplay from './CardDisplay';
import { getOptimizedCardImageUrl, getCardFallbackImage, getVeeFriendsLogoHeader } from '../utils/imageUtils';
import { useVeeFriendsTheme, createGridStyles, createHoverTransform, createFlexContainer } from '../theme/VeeFriendsTheme';

const SPECIAL_CHARACTERS = {
  'GIFT GOAT': { fixedRarity: 'giftgoat', disableRaritySelection: true },
};

const RARITY_POINTS = {
  Core: 0, Rare: 2, 'Very Rare': 3, Epic: 4,
  Hologram: 5, Lava: 5, Gold: 5, Emerald: 5, Diamond: 5, Bubblegum: 5,
  giftgoat: 0,
};

const PLATFORMS = ['Whatnot', 'X', 'LinkedIn', 'YouTube', 'Instagram', 'TikTok', 'Other'];

function DeckBuilder() {
  useEffect(() => {
    document.title = 'VeeFriends Deck Builder';
    const favicon = document.querySelector('link[rel="icon"]') || document.createElement('link');
    favicon.rel = 'icon';
    favicon.href = 'https://res.cloudinary.com/dfecvzwvg/image/upload/c_scale,w_32,h_32/VeeFriends/assets/logo-cat-purple.png';
    document.head.appendChild(favicon);
  }, []);

  const [firstName, setFirstName] = useState('');
  const [lastName,  setLastName]  = useState('');
  const [handle,    setHandle]    = useState('');
  const [platform,  setPlatform]  = useState('Whatnot');
  const [email,     setEmail]     = useState('');
  const [deckName,  setDeckName]  = useState('');
  const [character, setCharacter] = useState('');
  const [rarity,    setRarity]    = useState('Core');
  const [deck,      setDeck]      = useState([]);
  const [savedDecks,    setSavedDecks]    = useState([]);
  const [allCharacters, setAllCharacters] = useState([]);
  const [filteredChars, setFilteredChars] = useState([]);
  const [previewCard,   setPreviewCard]   = useState(null);
  const [hoveredIdx,    setHoveredIdx]    = useState(null);
  const [showFillDialog,  setShowFillDialog]  = useState(false);
  const [hoveredOption,   setHoveredOption]   = useState(null);

  const { theme, baseStyles } = useVeeFriendsTheme();

  const styles = {
    ...baseStyles,
    container: { ...baseStyles.container, padding: '2rem', maxWidth: '800px', margin: '0 auto' },
    deckGrid:  createGridStyles('120px', '1rem'),
    cardContainer:       { position: 'relative', ...createHoverTransform(1), borderRadius: theme.borderRadius.sm, overflow: 'hidden' },
    cardContainerHovered: { ...createHoverTransform(1.05) },
    addCardContainer:    createFlexContainer('row', '10px', 'wrap'),
    searchContainer:     { position: 'relative', minWidth: '200px' },
    responsiveInput:     { ...baseStyles.input, width: '100%', maxWidth: '300px', boxSizing: 'border-box' },
    dialogOverlay: { position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
    dialog: { backgroundColor: 'white', borderRadius: theme.borderRadius.md, padding: '2rem', maxWidth: '500px', width: '90%', boxShadow: theme.shadows.card },
    dialogTitle:    { fontSize: '1.5rem', fontWeight: 'bold', color: theme.colors.blue, marginBottom: '1.5rem', textAlign: 'center' },
    optionButton:   { width: '100%', padding: '1rem', margin: '0.5rem 0', backgroundColor: theme.colors.lightBlue, border: `2px solid ${theme.colors.blue}`, borderRadius: theme.borderRadius.sm, cursor: 'pointer', transition: 'all 0.3s ease', textAlign: 'left' },
    optionButtonH:  { width: '100%', padding: '1rem', margin: '0.5rem 0', backgroundColor: theme.colors.blue,      border: `2px solid ${theme.colors.blue}`, borderRadius: theme.borderRadius.sm, cursor: 'pointer', transition: 'all 0.3s ease', textAlign: 'left' },
    optionTitle:    { fontWeight: 'bold', color: theme.colors.blue,  fontSize: '1.1rem', marginBottom: '0.5rem' },
    optionTitleH:   { fontWeight: 'bold', color: 'white',             fontSize: '1.1rem', marginBottom: '0.5rem' },
    optionDesc:     { color: theme.colors.darkGray, fontSize: '0.9rem' },
    optionDescH:    { color: 'white',                fontSize: '0.9rem' },
    removeAllButton: { ...baseStyles.button, backgroundColor: theme.colors.red, color: 'white', fontSize: '0.9rem', padding: '0.5rem 1rem' },
  };

  const totalRarityPoints = deck.reduce((sum, card) => sum + (RARITY_POINTS[card.rarity] || 0), 0);

  useEffect(() => {
    axios.get(`${API_BASE}/api/cards`)
      .then(res => setAllCharacters(res.data.map(c => c.character.toUpperCase())))
      .catch(() => {});
  }, []);

  const handleCharacterInput = e => {
    const input = e.target.value.toUpperCase();
    setCharacter(input);
    setFilteredChars(allCharacters.filter(n => n.includes(input)).slice(0, 10));
  };

  const handleCharacterSelect = name => {
    setCharacter(name);
    setFilteredChars([]);
  };

  const addCard = async () => {
    if (deck.length >= 20) return alert('Deck is full');
    if (deck.some(c => c.character === character)) return alert('Character already in deck');

    let cardRarity = SPECIAL_CHARACTERS[character]?.fixedRarity || rarity;
    if (totalRarityPoints + (RARITY_POINTS[cardRarity] || 0) > 15) return alert('Not enough rarity points');
    if (!allCharacters.includes(character)) return alert('Invalid character name');

    try {
      const res = await axios.get(`${API_BASE}/api/cards`);
      const cardData = res.data.find(c => c.character.toUpperCase() === character);
      const newCard = { character, rarity: cardRarity, ...cardData };
      setDeck(prev => [...prev, newCard]);
      setPreviewCard(newCard);
      setCharacter('');
      setFilteredChars([]);
      setTimeout(() => setPreviewCard(null), 5000);
    } catch {
      setDeck(prev => [...prev, { character, rarity: cardRarity }]);
      setCharacter('');
      setFilteredChars([]);
    }
  };

  const removeCard = idx => setDeck(prev => prev.filter((_, i) => i !== idx));

  const removeAllCards = () => {
    if (deck.length === 0) return alert('Deck is already empty!');
    if (window.confirm(`Remove all ${deck.length} cards? This cannot be undone.`)) setDeck([]);
  };

  const submitDeck = async (forceOverwrite = false) => {
    if (!firstName.trim() || !handle.trim() || !email.trim() || !deckName.trim() || !deck.length) {
      alert('Please fill all required fields (First Name, Handle, Email, Deck Name) and add at least one card.');
      return;
    }
    if (deck.length < 20 && !forceOverwrite) {
      if (!window.confirm(`Your deck only has ${deck.length} cards. Incomplete decks cannot be used to start games. Save anyway?`)) return;
    }

    const payload = {
      firstName: firstName.trim(), lastName: lastName.trim(), handle: handle.trim(),
      platform, email: email.trim().toLowerCase(),
      name: deckName.trim(), cards: deck, overwrite: forceOverwrite,
    };

    try {
      const res = await axios.post(`${API_BASE}/api/decks`, payload);
      const action = res.data.action || 'saved';
      alert(deck.length < 20 ? `Incomplete deck ${action}! (${deck.length}/20 cards)` : `Complete deck ${action} successfully!`);
      if (email.trim()) await loadDecks();
    } catch (err) {
      if (err.response?.status === 409 && err.response.data.error === 'DECK_EXISTS') {
        const existing = err.response.data.existingDeck;
        if (window.confirm(`A deck named "${deckName.trim()}" already exists (${existing.cardCount}/20 cards). Overwrite?`)) {
          await submitDeck(true);
        }
      } else {
        alert('Failed to submit deck');
      }
    }
  };

  const loadDecks = async () => {
    if (!email.trim()) { alert('Please enter your email to load saved decks.'); return; }
    try {
      const res = await axios.get(`${API_BASE}/api/decks?email=${email.trim().toLowerCase()}`);
      setSavedDecks(res.data);
    } catch {
      alert('Failed to load saved decks');
    }
  };

  const loadSelectedDeck = deckData => {
    setDeck(deckData.cards || []);
    if (deckData.firstName) setFirstName(deckData.firstName);
    if (deckData.lastName)  setLastName(deckData.lastName);
    if (deckData.handle)    setHandle(deckData.handle);
    if (deckData.platform)  setPlatform(deckData.platform);
    if (deckData.email)     setEmail(deckData.email);
    if (deckData.name)      setDeckName(deckData.name);
  };

  const fillOutDeck = async (gameplayType = 'complete') => {
    if (deck.length >= 20) { alert('Deck is already full!'); return; }
    try {
      const res = await axios.get(`${API_BASE}/api/cards`);
      let available = res.data;
      if (gameplayType === 'fantasy')   available = available.filter(c => c.score >= 71);
      if (gameplayType === 'lowscore')  available = available.filter(c => c.score <= 65);

      const usedChars  = deck.map(c => c.character.toUpperCase());
      const unused     = available.filter(c => !usedChars.includes(c.character.toUpperCase()));
      if (unused.length === 0) { alert('No more unique characters available!'); return; }

      const currentDeck = [...deck];
      let currentPoints = totalRarityPoints;
      const remaining   = 20 - currentDeck.length;
      const allowed     = ['Core', 'Rare', 'Very Rare', 'Epic'];
      const shuffled    = [...unused].sort(() => Math.random() - 0.5);

      for (let i = 0; i < remaining && shuffled.length > 0; i++) {
        const cardIndex    = Math.floor(Math.random() * shuffled.length);
        const selectedCard = shuffled.splice(cardIndex, 1)[0];

        let selectedRarity;
        if (SPECIAL_CHARACTERS[selectedCard.character.toUpperCase()]) {
          selectedRarity = SPECIAL_CHARACTERS[selectedCard.character.toUpperCase()].fixedRarity;
        } else {
          const budget    = 15 - currentPoints;
          const feasible  = allowed.filter(r => (RARITY_POINTS[r] || 0) <= budget);
          if (feasible.length === 0) feasible.push('Core');

          if (budget >= 4 && feasible.includes('Epic')) {
            const weights = { Core: 1, Rare: 2, 'Very Rare': 3, Epic: 4 };
            const weighted = feasible.flatMap(r => Array(weights[r] || 1).fill(r));
            selectedRarity = weighted[Math.floor(Math.random() * weighted.length)];
          } else {
            selectedRarity = feasible[Math.floor(Math.random() * feasible.length)];
          }
        }

        currentDeck.push({ character: selectedCard.character, rarity: selectedRarity, ...selectedCard });
        currentPoints += RARITY_POINTS[selectedRarity] || 0;
      }

      setDeck(currentDeck);
      setShowFillDialog(false);
      const finalPoints = currentDeck.reduce((s, c) => s + (RARITY_POINTS[c.rarity] || 0), 0);
      alert(`Deck filled!\nTotal: ${currentDeck.length}/20 cards\nRarity points: ${finalPoints}/15`);
    } catch {
      alert('Failed to fill out deck. Please try again.');
    }
  };

  const btnHover = e => Object.assign(e.target.style, baseStyles.buttonHover);
  const btnLeave = (e, bg) => { e.target.style.transform = 'none'; e.target.style.boxShadow = theme.shadows.button; if (bg) e.target.style.backgroundColor = bg; };

  return (
    <div style={styles.container}>
      <div style={styles.content}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerLine1}>Build Your Official Unofficial</div>
          <div style={styles.headerLine2}>
            <img src={getVeeFriendsLogoHeader()} alt="VeeFriends" style={styles.logo} onError={e => { e.target.style.display = 'none'; }} />
            TCG Deck
          </div>
        </div>

        {/* User Info */}
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>👤 User Information</h3>
          {[
            { placeholder: 'First Name *', value: firstName, onChange: setFirstName },
            { placeholder: 'Last Name',    value: lastName,  onChange: setLastName },
            { placeholder: 'Whatnot Username (Display Name) *', value: handle,   onChange: setHandle },
            { placeholder: 'Email *',       value: email,    onChange: setEmail,    type: 'email' },
            { placeholder: 'Deck Name *',   value: deckName, onChange: setDeckName },
          ].map(({ placeholder, value, onChange, type = 'text' }) => (
            <React.Fragment key={placeholder}>
              <input type={type} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} style={styles.responsiveInput} />
              <br />
            </React.Fragment>
          ))}
          <small style={styles.requiredText}>* Required fields</small>

          {/* Load saved decks */}
          <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: `1px solid ${theme.colors.subtleBorder}` }}>
            <h4 style={{ ...styles.sectionTitle, fontSize: '1.1rem', marginBottom: '1rem' }}>💾 Load Saved Decks</h4>
            <button onClick={loadDecks} style={styles.button} onMouseEnter={btnHover} onMouseLeave={e => btnLeave(e)}>
              Load Saved Decks
            </button>
            {savedDecks.length > 0 && (
              <ul style={{ marginTop: '1rem', listStyle: 'none', padding: 0 }}>
                {savedDecks.map((d, i) => (
                  <li key={i} style={styles.savedDeckItem}>
                    <span style={styles.savedDeckText}>
                      {d.name} ({d.cards.length}/20 cards)
                      {d.cards.length === 20
                        ? <span style={{ color: theme.colors.green }}> - Complete</span>
                        : <span style={{ color: theme.colors.orange }}> - Incomplete</span>}
                      <br />
                      <small style={{ color: theme.colors.lightGray }}>{new Date(d.createdAt).toLocaleString()}</small>
                    </span>
                    <button onClick={() => loadSelectedDeck(d)} style={{ ...styles.button, padding: '5px 10px', fontSize: '14px' }} onMouseEnter={btnHover} onMouseLeave={e => btnLeave(e)}>
                      Load
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Preview Card */}
        {previewCard && (
          <div style={styles.previewCard}>
            <h3 style={styles.previewTitle}>✅ Card Added to Deck!</h3>
            <CardDisplay card={previewCard} size="medium" />
          </div>
        )}

        {/* Add Cards */}
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>🃏 Add Cards to Deck</h3>
          <div style={styles.addCardContainer}>
            <div style={styles.searchContainer}>
              <input
                type="text"
                placeholder="Character name"
                value={character}
                onChange={handleCharacterInput}
                autoComplete="off"
                style={{ ...baseStyles.input, width: '100%', maxWidth: '200px', marginRight: 0, marginBottom: 0, boxSizing: 'border-box' }}
              />
              {filteredChars.length > 0 && (
                <div style={styles.autocomplete}>
                  {filteredChars.map((name, idx) => (
                    <div
                      key={idx}
                      onClick={() => handleCharacterSelect(name)}
                      style={{ ...styles.autocompleteItem, backgroundColor: idx % 2 === 0 ? '#F9FAFB' : '#FFFFFF' }}
                      onMouseEnter={e => { e.target.style.backgroundColor = theme.colors.gold; }}
                      onMouseLeave={e => { e.target.style.backgroundColor = idx % 2 === 0 ? '#F9FAFB' : '#FFFFFF'; }}
                    >
                      {name}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <select
              value={rarity}
              onChange={e => setRarity(e.target.value)}
              disabled={!!SPECIAL_CHARACTERS[character]?.disableRaritySelection}
              style={{ ...styles.select, boxSizing: 'border-box', opacity: SPECIAL_CHARACTERS[character]?.disableRaritySelection ? 0.5 : 1, cursor: SPECIAL_CHARACTERS[character]?.disableRaritySelection ? 'not-allowed' : 'pointer' }}
            >
              {['Core','Rare','Very Rare','Epic','Bubblegum','Diamond','Emerald','Gold','Hologram','Lava'].map(r => <option key={r}>{r}</option>)}
            </select>
            {SPECIAL_CHARACTERS[character]?.disableRaritySelection && (
              <div style={{ fontSize: '0.8rem', color: theme.colors.gold, marginTop: '0.25rem', fontStyle: 'italic' }}>
                ⭐ {character} has a fixed rarity
              </div>
            )}
            <button onClick={addCard} style={styles.button} onMouseEnter={btnHover} onMouseLeave={e => btnLeave(e)}>Add Card</button>
          </div>
        </div>

        {/* Deck Display */}
        <div style={styles.section}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
            <h3 style={{ ...styles.sectionTitle, margin: 0 }}>
              🎯 Current Deck ({deck.length}/20) | Rarity Points: {totalRarityPoints}/15
            </h3>
            {deck.length > 0 && (
              <button
                onClick={removeAllCards}
                style={styles.removeAllButton}
                onMouseEnter={btnHover}
                onMouseLeave={e => btnLeave(e, theme.colors.red)}
              >
                🗑️ Remove All
              </button>
            )}
          </div>

          <div style={styles.deckGrid}>
            {deck.map((card, idx) => (
              <div
                key={`${card.character}-${card.rarity}-${idx}`}
                style={{ ...styles.cardContainer, ...(hoveredIdx === idx ? styles.cardContainerHovered : {}) }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <img
                  src={getOptimizedCardImageUrl(card, { width: 200, height: 280 })}
                  style={styles.cardImage}
                  alt={card.character}
                  onError={e => { e.target.src = getCardFallbackImage(card, { width: 200, height: 280 }); }}
                />
                <div style={styles.cardName}>{card.character}</div>
                <button
                  onClick={() => removeCard(idx)}
                  style={{ ...styles.trashIcon, opacity: hoveredIdx === idx ? 1 : 0 }}
                  title="Remove card"
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Submit / Fill */}
        <div style={{ textAlign: 'center', marginTop: '2rem' }}>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => submitDeck(false)}
              style={{ ...styles.submitButton, backgroundColor: deck.length < 20 ? theme.colors.orange : undefined }}
              onMouseEnter={btnHover}
              onMouseLeave={e => btnLeave(e, deck.length < 20 ? theme.colors.orange : undefined)}
            >
              {deck.length < 20 ? '💾 Save Incomplete Deck' : '🚀 Submit Complete Deck'}
            </button>
            {deck.length < 20 && (
              <button
                onClick={() => setShowFillDialog(true)}
                style={{ ...styles.button, backgroundColor: theme.colors.green, color: 'white' }}
                onMouseEnter={btnHover}
                onMouseLeave={e => btnLeave(e, theme.colors.green)}
              >
                🎲 Fill Out Deck
              </button>
            )}
          </div>
          {deck.length < 20 && (
            <p style={{ color: theme.colors.orange, fontSize: '0.9rem', marginTop: '0.5rem' }}>
              ⚠️ Incomplete decks can be saved but cannot be used to start games
            </p>
          )}
        </div>

        {/* Fill Out Dialog */}
        {showFillDialog && (
          <div style={styles.dialogOverlay} onClick={() => setShowFillDialog(false)}>
            <div style={styles.dialog} onClick={e => e.stopPropagation()}>
              <div style={styles.dialogTitle}>Build out deck for:</div>
              {[
                { key: 'complete', title: '1. Complete and Collect', desc: 'Uses all available cards with random selection for a balanced collection experience.' },
                { key: 'fantasy',  title: '2. TCG Fantasy Gameplay', desc: 'Only includes high-powered cards with total scores of 71 or higher for competitive play.' },
                { key: 'lowscore', title: '3. Low Score Gameplay',  desc: 'Only includes lower-powered cards with total scores of 65 or lower for casual play.' },
              ].map(({ key, title, desc }) => (
                <button
                  key={key}
                  style={hoveredOption === key ? styles.optionButtonH : styles.optionButton}
                  onClick={() => fillOutDeck(key)}
                  onMouseEnter={() => setHoveredOption(key)}
                  onMouseLeave={() => setHoveredOption(null)}
                >
                  <div style={hoveredOption === key ? styles.optionTitleH : styles.optionTitle}>{title}</div>
                  <div style={hoveredOption === key ? styles.optionDescH  : styles.optionDesc}>{desc}</div>
                </button>
              ))}
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1.5rem' }}>
                <button
                  style={{ ...baseStyles.button, backgroundColor: theme.colors.lightBlue, color: theme.colors.blue, border: `2px solid ${theme.colors.blue}` }}
                  onClick={() => setShowFillDialog(false)}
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

export default DeckBuilder;
