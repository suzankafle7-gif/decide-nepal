import { useState } from 'react';
import { Link } from 'react-router-dom';
import PollCard from '../components/PollCard';
import Layout from '../components/Layout';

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

  // Filter categories
  const categories = ['All', 'Fashion', 'Food & Hangouts', 'Tech', 'College/Career', 'Everyday'];
  const [activeCategory, setActiveCategory] = useState('All');

  return (
    <Layout>
      <div className="flex-1">
        {/* Desktop Header */}
        <div className="hidden lg:flex sticky top-0 z-10 backdrop-blur-md bg-white/80 border-b border-zinc-200/70 p-4">
          <h1 className="text-xl font-bold text-zinc-900 mr-4">Community Polls</h1>
          <div className="flex space-x-2 overflow-x-auto pb-1 flex-1">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  activeCategory === category
                    ? 'bg-zinc-900 text-white shadow-md'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Header */}
        <div className="lg:hidden p-4">
          <h1 className="text-xl font-bold text-zinc-900 mb-3">Community Polls</h1>
        </div>

        <div className="p-4">
          <div className="space-y-4">
            {samplePolls.map((poll) => (
              <PollCard key={poll.id} poll={poll} />
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}