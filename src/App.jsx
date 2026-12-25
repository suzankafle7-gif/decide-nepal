import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import CreatePoll from './pages/CreatePoll';
import EditPoll from './pages/EditPoll';
import PollDetail from './pages/PollDetail';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/create" element={<CreatePoll />} />
        <Route path="/edit/:id" element={<EditPoll />} />
        <Route path="/poll/:id" element={<PollDetail />} />
      </Routes>
    </BrowserRouter>
  );
}
