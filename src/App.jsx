import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useState } from 'react';
import Home from './pages/Home';
import CreatePoll from './pages/CreatePoll';
import PollDetail from './pages/PollDetail';
import About from './pages/About';

function App() {
  const [polls, setPolls] = useState([]);

  return (
    <Router>
      <div className="min-h-screen bg-zinc-50">
        <Routes>
          <Route path="/" element={<Home polls={polls} setPolls={setPolls} />} />
          <Route path="/create" element={<CreatePoll />} />
          <Route path="/poll/:id" element={<PollDetail />} />
          <Route path="/about" element={<About />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;