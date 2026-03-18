import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import API_BASE from '../config';
import CardDisplay from './CardDisplay';
import { useVeeFriendsTheme } from '../theme/VeeFriendsTheme';

const PlayerPortal = ({ gameId, playerEmail }) => {
  useEffect(() => {
    document.title = 'VeeFriends Player Portal';
    const favicon = document.querySelector('link[rel="icon"]') || document.createElement('link');
    favicon.rel = 'icon';
    favicon.href = 'https://res.cloudinary.com/dfecvzwvg/image/upload/c_scale,w_32,h_32/VeeFriends/assets/logo-cat-purple.png';
    document.head.appendChild(favicon);
  }, []);

  const [game, setGame] = useState(null);
  const [playerRole, setPlayerRole] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  const { theme, baseStyles } = useVeeFriendsTheme();

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const styles = {
    ...baseStyles,
    container: { ...baseStyles.container, padding: '2rem', maxWidth: '800px', margin: '0 auto' },
    mainHeader: { ...baseStyles.sectionTitle, fontSize: '2rem', textAlign: 'left', marginBottom: '0.5rem' },
    subHeader: { color: theme.colors.lightGray, fontSize: '1.2rem', fontWeight: 'normal', marginTop: '0', marginBottom: '1.5rem', textTransform: 'none' },
    actionSection: { marginBottom: '2rem', padding: '1rem', border: `2px solid ${theme.colors.gold}`, borderRadius: theme.borderRadius.lg, backgroundColor: theme.colors.darkPurple },
    challengeSection: { marginBottom: '2rem', padding: '1rem', border: `2px solid ${theme.colors.red}`, borderRadius: theme.borderRadius.lg, backgroundColor: theme.colors.darkPurple },
    waitingSection: { marginBottom: '2rem', padding: '1rem', border: `2px solid ${theme.colors.gold}`, borderRadius: theme.borderRadius.lg, backgroundColor: '#fff9c4', color: theme.colors.black },
    completedSection: { marginBottom: '2rem', padding: '1rem', border: `2px solid ${theme.colors.green}`, borderRadius: theme.borderRadius.lg, backgroundColor: theme.colors.darkGreen },
    cardSection: { marginBottom: '2rem', padding: '0', border: `2px solid ${theme.colors.subtleBorder}`, borderRadius: theme.borderRadius.lg, backgroundColor: theme.colors.darkPurple },
    cardSectionInner: { padding: '2rem' },
    cardsContainer: { display: 'flex', flexDirection: 'column', gap: '2rem', justifyContent: 'center', alignItems: 'center', minHeight: '600px', padding: '0 1rem', width: '100%' },
    cardWrapper: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', width: '100%', maxWidth: '350px', minWidth: 0 },
    scoreSection: { marginTop: '2rem', padding: '1rem', border: `2px solid ${theme.colors.subtleBorder}`, borderRadius: theme.borderRadius.lg, backgroundColor: theme.colors.darkPurple },
    uniformButtonRow: { display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '1rem' },
    uniformButton: { ...baseStyles.button, minWidth: '140px', padding: '0.75rem 1rem', fontSize: '0.9rem', textAlign: 'center' },
    uniformButtonAccept: { ...baseStyles.button, minWidth: '140px', padding: '0.75rem 1rem', fontSize: '0.9rem', textAlign: 'center', backgroundColor: theme.colors.green, color: theme.colors.white, border: `3px solid ${theme.colors.black}` },
    uniformButtonReject: { ...baseStyles.button, minWidth: '140px', padding: '0.75rem 1rem', fontSize: '0.9rem', textAlign: 'center', backgroundColor: theme.colors.red, color: theme.colors.white, border: `3px solid ${theme.colors.black}` },
    disabledButton: { ...baseStyles.button, backgroundColor: theme.colors.lightGray, color: theme.colors.black, cursor: 'not-allowed', opacity: 0.6, minWidth: '140px', padding: '0.75rem 1rem', fontSize: '0.9rem', textAlign: 'center' },
    nextRoundButton: { ...baseStyles.submitButton, fontSize: '1.1rem', padding: '1rem 2rem' },
    centerButton: { textAlign: 'center', marginBottom: '2rem' },
    scoreGrid: { display: 'flex', gap: '2rem', justifyContent: 'center', flexWrap: 'wrap' },
    scorePlayer: { textAlign: 'center' },
    scoreLabel: { fontWeight: 'bold', marginBottom: '0.5rem', color: theme.colors.gold, textTransform: 'uppercase' },
    scoreStat: { margin: '0.25rem 0', color: theme.colors.white, textTransform: 'none' },
    gameOverContainer: { ...baseStyles.container, padding: '2rem', maxWidth: '800px', margin: '0 auto', textAlign: 'center' },
    gameOverHeader: { ...baseStyles.sectionTitle, fontSize: '2.5rem', textAlign: 'center', marginBottom: '1rem' },
    gameOverSubHeader: { ...baseStyles.sectionTitle, fontSize: '2rem', textAlign: 'center', marginBottom: '1rem' },
  };

  const api = API_BASE || 'http://localhost:5001';

  const loadGame = async () => {
    try {
      setIsLoading(true);
      const response = await axios.get(`${api}/api/games/${gameId}`);
      const gameData = response.data;
      setGame(gameData);
      const normalizedEmail = playerEmail?.toLowerCase();
      const role =
        normalizedEmail === gameData.player1?.email?.toLowerCase() ? 'P1'
        : normalizedEmail === gameData.player2?.email?.toLowerCase() ? 'P2'
        : '';
      setPlayerRole(role);
    } catch (error) {
      console.error('Error loading game:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (gameId && playerEmail) {
      loadGame();
      const interval = setInterval(loadGame, 3000);
      return () => clearInterval(interval);
    }
  }, [gameId, playerEmail]); // eslint-disable-line

  const handleStartNextRound = async () => {
    try {
      await axios.post(`${api}/api/games/${gameId}/start-round`);
      await loadGame();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to start next round.');
    }
  };

  const handleChallenge = async (attribute) => {
    try {
      await axios.post(`${api}/api/games/${gameId}/challenge`, { attribute });
      await loadGame();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to challenge attribute.');
    }
  };

  const handleRespond = async (decision, useTTT = false, counterAttribute = null) => {
    try {
      setIsLoading(true);
      await axios.post(`${api}/api/games/${gameId}/respond-turn`, { decision, useTTT, counterAttribute, playerRole });
      await loadGame();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to respond to challenge.');
    } finally {
      setIsLoading(false);
    }
  };

  const roundIndex = game?.currentRound ? game.currentRound - 1 : 0;
  const round = game?.rounds?.[roundIndex];
  const drawnCard = playerRole === 'P1' ? round?.C1 : round?.C2;
  const opponentCard = playerRole === 'P1' ? round?.C2 : round?.C1;

  const isResolved = !!(round?.winner || round?.result === 'push');
  const originalAttacker = round?.attacker;
  const hasChallenged = !!round?.attribute;
  const challengedAttrs = round?.challengedAttributes || [];
  const rejectedAttrs = round?.rejections || {};
  const allRejected = Object.values(rejectedAttrs).filter(Boolean).length >= 3;

  const canUseTTT = !isResolved &&
    !game?.usedTTT?.[playerRole] &&
    drawnCard?.rarity?.toLowerCase() !== 'core' &&
    game?.gameMode === 'official';

  const currentChallenger = round?.counterChallenger || originalAttacker;
  const currentDefender = currentChallenger === 'P1' ? 'P2' : 'P1';
  const isCurrentDefender = playerRole === currentDefender;
  const isCurrentChallenger = playerRole === currentChallenger;

  const availableCounterAttrs = ['Aura', 'Skill', 'Stamina'].filter(attr => !challengedAttrs.includes(attr) && !rejectedAttrs[attr]);
  const canCounter = availableCounterAttrs.length > 0;

  const getExpectedAttacker = () => {
    if (!game?.rounds?.length) return 'P1';
    for (let i = game.rounds.length - 1; i >= 0; i--) {
      const r = game.rounds[i];
      if (r?.winner || r?.result === 'push') {
        return r.winner ? (r.winner === 'P1' ? 'P2' : 'P1') : (i % 2 === 0 ? 'P2' : 'P1');
      }
    }
    return 'P1';
  };

  const canStartNextRound = isResolved && playerRole === getExpectedAttacker();

  const CardBack = () => (
    <img
      src="https://res.cloudinary.com/dfecvzwvg/image/upload/v1/VeeFriends/assets/series-2-card-back.png"
      alt="VeeFriends Card Back"
      style={{ width: isMobile ? '100%' : '350px', maxWidth: isMobile ? '100%' : '350px', height: 'auto', objectFit: 'cover', borderRadius: theme.borderRadius.lg, border: `3px solid ${theme.colors.gold}`, boxShadow: theme.shadows.card }}
    />
  );

  if (!gameId || !playerEmail) return <RedirectForm styles={styles} theme={theme} />;

  if (game?.winner) {
    return (
      <div style={styles.gameOverContainer}>
        <h1 style={styles.gameOverHeader}>🏆 Game Over!</h1>
        <h2 style={styles.gameOverSubHeader}>
          {game.winner === 'Tie' ? "It's a Tie!" : `@${game.winner === 'P1' ? (game?.player1?.handle?.replace(/^@+/, '') || 'Player1') : (game?.player2?.handle?.replace(/^@+/, '') || 'Player2')} Wins!`}
        </h2>
        <p style={{ color: theme.colors.white, textTransform: 'none' }}>The game has ended. No more rounds can be played.</p>
        <div style={styles.scoreSection}>
          <h4 style={styles.sectionTitle}>📊 Final Scores</h4>
          <div style={styles.scoreGrid}>
            <div style={styles.scorePlayer}>
              <div style={styles.scoreLabel}>Player 1</div>
              <p style={styles.scoreStat}>Aura: {game.player1?.score?.aura ?? 0}</p>
              <p style={styles.scoreStat}>Skill: {game.player1?.score?.skill ?? 0}</p>
              <p style={styles.scoreStat}>Stamina: {game.player1?.score?.stamina ?? 0}</p>
            </div>
            <div style={styles.scorePlayer}>
              <div style={styles.scoreLabel}>Player 2</div>
              <p style={styles.scoreStat}>Aura: {game.player2?.score?.aura ?? 0}</p>
              <p style={styles.scoreStat}>Skill: {game.player2?.score?.skill ?? 0}</p>
              <p style={styles.scoreStat}>Stamina: {game.player2?.score?.stamina ?? 0}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const playerInfo = playerRole === 'P1' ? game?.player1 : game?.player2;
  const cleanHandle = playerInfo?.handle ? playerInfo.handle.replace(/^@+/, '') : 'Unknown';

  return (
    <div style={styles.container}>
      <h2 style={styles.mainHeader}>Welcome @{cleanHandle}</h2>
      <h3 style={styles.subHeader}>
        {playerRole === 'P1' ? 'Player 1' : playerRole === 'P2' ? 'Player 2' : 'Unknown'}
        {game && (
          <>
            <span> - {isCurrentChallenger ? 'Challenging' : 'Defending'}</span>
            {game.gameMode && (
              <span style={{ fontSize: '0.9rem', color: theme.colors.lightGray, display: 'block', marginTop: '0.25rem' }}>
                {game.gameMode === 'official' ? '🏆 TGC Official Rules' : '📉 Low Score Rules'}
              </span>
            )}
          </>
        )}
      </h3>

      {canStartNextRound && (
        <div style={styles.centerButton}>
          <button onClick={handleStartNextRound} style={styles.nextRoundButton}>
            ▶️ Start Next Round
          </button>
        </div>
      )}

      {!isResolved && originalAttacker === playerRole && !hasChallenged && (
        <div style={styles.actionSection}>
          <h3 style={styles.sectionTitle}>🗡️ Choose your challenge:</h3>
          <div style={styles.uniformButtonRow}>
            {['Aura', 'Skill', 'Stamina'].map(attr => (
              <button
                key={attr}
                onClick={() => handleChallenge(attr)}
                disabled={rejectedAttrs[attr] || challengedAttrs.includes(attr) || isLoading}
                style={rejectedAttrs[attr] || challengedAttrs.includes(attr) ? styles.disabledButton : styles.uniformButton}
              >
                {attr} {(rejectedAttrs[attr] || challengedAttrs.includes(attr)) && '(Used)'}
              </button>
            ))}
            {canUseTTT && (
              <button onClick={() => handleRespond('accept', true)} disabled={isLoading} style={styles.uniformButton}>
                🪙 Use TTT
              </button>
            )}
          </div>
        </div>
      )}

      {!isResolved && isCurrentDefender && hasChallenged && !allRejected && (
        <div style={styles.challengeSection}>
          <h3 style={styles.sectionTitle}>🛡️ Accept/Reject Challenge</h3>
          <p style={{ color: theme.colors.white, textTransform: 'none', marginBottom: '1rem' }}>
            You've been challenged on: <strong>{round.attribute}</strong>
          </p>
          <div style={styles.uniformButtonRow}>
            <button onClick={() => handleRespond('accept')} disabled={isLoading} style={styles.uniformButtonAccept}>
              ✅ Accept Challenge
            </button>
            {canCounter ? (
              availableCounterAttrs.map(attr => (
                <button key={attr} onClick={() => handleRespond('reject', false, attr)} disabled={isLoading} style={styles.uniformButton}>
                  🔄 Counter with {attr}
                </button>
              ))
            ) : (
              <button onClick={() => handleRespond('reject')} disabled={isLoading} style={styles.uniformButtonReject}>
                ❌ Reject Challenge
              </button>
            )}
            {canUseTTT && (
              <button onClick={() => handleRespond('accept', true)} disabled={isLoading} style={styles.uniformButton}>
                🪙 Use TTT
              </button>
            )}
          </div>
        </div>
      )}

      {!isResolved && isCurrentChallenger && hasChallenged && (
        <div style={styles.waitingSection}>
          <h3 style={{ color: theme.colors.black, textTransform: 'uppercase' }}>⏳ Waiting for opponent to respond to challenge on: <strong>{round.attribute}</strong></h3>
          <p style={{ color: theme.colors.black, textTransform: 'none' }}>The other player needs to accept or counter your challenge.</p>
        </div>
      )}

      {isResolved && (
        <div style={{
          ...styles.completedSection,
          backgroundColor: round.result === 'push' ? '#B8860B' : round.winner === playerRole ? theme.colors.darkGreen : '#8B0000',
          borderColor: round.result === 'push' ? '#DAA520' : round.winner === playerRole ? theme.colors.green : theme.colors.red
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
            <div style={{ flex: 1 }}>
              <h3 style={styles.sectionTitle}>🏆 Round {roundIndex + 1} Complete!</h3>
              {round.winner && (
                <p style={{ color: theme.colors.white, textTransform: 'none' }}>
                  <strong>Winner: @{round.winner === 'P1' ? (game?.player1?.handle?.replace(/^@+/, '') || 'Player1') : (game?.player2?.handle?.replace(/^@+/, '') || 'Player2')}</strong>
                </p>
              )}
              {round.result === 'push' && <p style={{ color: theme.colors.white, textTransform: 'none' }}><strong>Result: Push (Tie)</strong></p>}
              <p style={{ color: theme.colors.white, textTransform: 'none' }}><strong>Attribute:</strong> {round.attribute}</p>
            </div>
            {opponentCard && (
              <div style={{ flex: '0 0 auto' }}>
                <CardDisplay card={opponentCard} size="small" showStats={false} />
              </div>
            )}
          </div>
        </div>
      )}

      {(drawnCard || opponentCard) && (
        <div style={styles.cardSection}>
          <div style={styles.cardSectionInner}>
            <h3 style={styles.sectionTitle}>🃏 Cards This Round</h3>
            <div style={styles.cardsContainer}>
              <div style={styles.cardWrapper}>
                <div style={{ textAlign: 'left', marginBottom: '0.5rem', color: theme.colors.gold, fontWeight: 'bold', textTransform: 'uppercase', width: '100%' }}>
                  @{cleanHandle}
                </div>
                {drawnCard ? <CardDisplay card={drawnCard} size="xlarge" layout="vertical" /> : <div style={{ color: theme.colors.white, textTransform: 'none' }}>No card drawn yet</div>}
              </div>

              <div style={styles.cardWrapper}>
                <div style={{ textAlign: 'left', marginBottom: '0.5rem', color: theme.colors.gold, fontWeight: 'bold', textTransform: 'uppercase', width: '100%' }}>
                  @{playerRole === 'P1' ? (game?.player2?.handle?.replace(/^@+/, '') || 'Opponent') : (game?.player1?.handle?.replace(/^@+/, '') || 'Opponent')}
                </div>
                {opponentCard ? (
                  isResolved ? <CardDisplay card={opponentCard} size="xlarge" layout="vertical" /> : <CardBack />
                ) : (
                  <div style={{ color: theme.colors.white, textTransform: 'none' }}>No card drawn yet</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {game && (
        <div style={styles.scoreSection}>
          <h4 style={styles.sectionTitle}>📊 Current Scores</h4>
          <div style={styles.scoreGrid}>
            <div style={styles.scorePlayer}>
              <div style={styles.scoreLabel}>Player 1</div>
              <p style={styles.scoreStat}>Aura: {game.player1?.score?.aura ?? 0}</p>
              <p style={styles.scoreStat}>Skill: {game.player1?.score?.skill ?? 0}</p>
              <p style={styles.scoreStat}>Stamina: {game.player1?.score?.stamina ?? 0}</p>
            </div>
            <div style={styles.scorePlayer}>
              <div style={styles.scoreLabel}>Player 2</div>
              <p style={styles.scoreStat}>Aura: {game.player2?.score?.aura ?? 0}</p>
              <p style={styles.scoreStat}>Skill: {game.player2?.score?.skill ?? 0}</p>
              <p style={styles.scoreStat}>Stamina: {game.player2?.score?.stamina ?? 0}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const RedirectForm = ({ styles, theme }) => {
  const navigate = useNavigate();
  const [gameId, setGameId] = useState('');
  const [email, setEmail] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (gameId && email) {
      navigate(`/player?gameId=${encodeURIComponent(gameId)}&email=${encodeURIComponent(email)}`);
    }
  };

  return (
    <div style={{ ...styles.container, maxWidth: '400px' }}>
      <h2 style={styles.mainHeader}>Enter Game Info</h2>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <input type="text" placeholder="Game ID" value={gameId} onChange={e => setGameId(e.target.value)} style={{ ...styles.input, width: '100%', marginRight: 0, marginBottom: 0 }} />
        <input type="email" placeholder="Your Email" value={email} onChange={e => setEmail(e.target.value)} style={{ ...styles.input, width: '100%', marginRight: 0, marginBottom: 0 }} />
        <button type="submit" style={{ ...styles.submitButton, width: '100%', padding: '0.75rem' }}>
          Enter Player Portal
        </button>
      </form>
    </div>
  );
};

export default PlayerPortal;
