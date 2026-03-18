import React, { useState, useEffect } from 'react';
import { getOptimizedCardImageUrl, getCardFallbackImage } from '../utils/imageUtils';

const SIZE_STYLES = {
  small:  { maxWidth: '100px',  width: '100%', height: 'auto' },
  medium: { maxWidth: '200px',  width: '100%', height: 'auto' },
  large:  { maxWidth: '300px',  width: '100%', height: 'auto' },
  xlarge: { maxWidth: '350px',  width: '100%', height: 'auto' },
};

const SIZE_CONFIG = {
  small:  { width: 100,  height: 140 },
  medium: { width: 200,  height: 280 },
  large:  { width: 300,  height: 420 },
  xlarge: { width: 350,  height: 490 },
};

function cleanQuote(quote) {
  if (!quote) return '';
  const cleaned = quote.replace(/^["']|["']$/g, '').replace(/\\"/g, '"').replace(/\\'/g, "'");
  return `"${cleaned}"`;
}

const CardDisplay = ({ card, size = 'medium', showStats = true, layout = 'horizontal', style = {} }) => {
  const [imageError,   setImageError]   = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [isMobile,     setIsMobile]     = useState(window.innerWidth <= 768);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  if (!card) return null;

  const config = SIZE_CONFIG[size] || SIZE_CONFIG.medium;
  const displayStyle = size === 'xlarge'
    ? { maxWidth: isMobile ? '100%' : '350px', width: isMobile ? '100%' : '350px', height: 'auto' }
    : SIZE_STYLES[size] || SIZE_STYLES.medium;

  const imageUrl = imageError
    ? getCardFallbackImage(card)
    : getOptimizedCardImageUrl(card, { width: config.width, height: config.height, quality: 'auto', format: 'auto' });

  const containerStyle = layout === 'vertical'
    ? { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', width: '100%', ...style }
    : { display: 'flex', gap: '1rem', alignItems: 'flex-start', ...style };

  const statsStyle = layout === 'vertical'
    ? { marginTop: '1rem', width: '100%', textAlign: 'left' }
    : { flex: 1, textAlign: 'left' };

  return (
    <div style={containerStyle}>
      {imageUrl && (
        <div style={{ position: 'relative', ...displayStyle }}>
          {imageLoading && (
            <div style={{ ...displayStyle, background: '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '8px', border: '1px solid #ddd', minHeight: '140px' }}>
              <span style={{ fontSize: '0.8em', color: '#666' }}>Loading...</span>
            </div>
          )}
          <img
            src={imageUrl}
            alt={`${card.character} card`}
            style={{ ...displayStyle, borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', display: imageLoading ? 'none' : 'block' }}
            onError={() => { setImageError(true); setImageLoading(false); }}
            onLoad={()  => setImageLoading(false)}
          />
        </div>
      )}
      {showStats && (
        <div style={statsStyle}>
          <h4 style={{ margin: '0 0 0.5rem 0' }}>{card.character}</h4>
          <p><strong>Rarity:</strong> {card.rarity}</p>
          <p><strong>Aura:</strong>    {card.Aura    || card.aura}</p>
          <p><strong>Skill:</strong>   {card.Skill   || card.skill}</p>
          <p><strong>Stamina:</strong> {card.Stamina || card.stamina}</p>
          {card.Score && <p><strong>Total Score:</strong> {Math.round(card.Score)}</p>}
          {(card.quote || card.Quote) && (
            <p style={{ fontStyle: 'italic', fontSize: '0.9em', marginTop: '0.5rem' }}>
              {cleanQuote(card.quote || card.Quote)}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default CardDisplay;
