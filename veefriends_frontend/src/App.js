import React from 'react';
import { BrowserRouter as Router, Routes, Route, useSearchParams } from 'react-router-dom';
import ProducerDashboard from './components/ProducerDashboard';
import PlayerPortal      from './components/PlayerPortal';
import DeckBuilder       from './components/DeckBuilder';

function PlayerPortalWithParams() {
  const [params] = useSearchParams();
  return <PlayerPortal gameId={params.get('gameId')} playerEmail={params.get('email')} />;
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/"        element={<ProducerDashboard />} />
        <Route path="/producer" element={<ProducerDashboard />} />
        <Route path="/player"  element={<PlayerPortalWithParams />} />
        <Route path="/deck"    element={<DeckBuilder />} />
      </Routes>
    </Router>
  );
}

export default App;
