import { Link } from 'react-router-dom';
import PollCard from '../components/PollCard';

export default function Home({ polls, setPolls }) {
  // Sample data for initial polls
  const samplePolls = [
    {
      id: 1,
      question: "Which outfit is best for Dashain celebration?",
      category: "Fashion",
      city: "Kathmandu",
      options: [
        { id: 1, text: "Traditional Dhoti and Kurta", votes: 45 },
        { id: 2, text: "Modern Designer Dress", votes: 32 }
      ],
      voteCount: 77,
      createdAt: new Date().toISOString(),
      expiresAt: null
    },
    {
      id: 2,
      question: "Best coffee shop in Chitwan?",
      category: "Food & Hangouts",
      city: "Chitwan",
      options: [
        { id: 1, text: "Coffee Corner", votes: 28 },
        { id: 2, text: "The Roastery", votes: 35 }
      ],
      voteCount: 63,
      createdAt: new Date().toISOString(),
      expiresAt: null
    },
    {
      id: 3,
      question: "Which phone to buy under NPR 50,000?",
      category: "Tech",
      city: "Pokhara",
      options: [
        { id: 1, text: "Samsung Galaxy A54", votes: 22 },
        { id: 2, text: "iPhone 14", votes: 18 }
      ],
      voteCount: 40,
      createdAt: new Date().toISOString(),
      expiresAt: null
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Community Polls</h1>
        <Link
          to="/create"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
        >
          Ask a Question
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        <button className="px-3 py-1 bg-gray-200 rounded-full text-sm">All</button>
        <button className="px-3 py-1 bg-gray-200 rounded-full text-sm">Fashion</button>
        <button className="px-3 py-1 bg-gray-200 rounded-full text-sm">Food & Hangouts</button>
        <button className="px-3 py-1 bg-gray-200 rounded-full text-sm">Tech</button>
        <button className="px-3 py-1 bg-gray-200 rounded-full text-sm">College/Career</button>
        <button className="px-3 py-1 bg-gray-200 rounded-full text-sm">Everyday</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {samplePolls.map((poll) => (
          <PollCard key={poll.id} poll={poll} />
        ))}
      </div>
    </div>
  );
}