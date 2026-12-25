import { Link } from 'react-router-dom';
import { Menu, X, Users } from 'lucide-react';
import React from 'react';

export default function Navbar() {
  return (
    <nav className="sticky top-0 z-10 backdrop-blur-md bg-white/80 border-b border-zinc-200/60">
      <div className="container mx-auto px-4 py-3">
        <div className="flex justify-between items-center">
          <Link to="/" className="flex items-center space-x-2">
            <Users className="h-6 w-6 text-indigo-600" />
            <span className="text-xl font-bold text-gray-900">Decide Nepal</span>
          </Link>

          <div className="hidden md:flex space-x-6">
            <Link to="/" className="text-gray-700 hover:text-indigo-600 transition-colors">Home</Link>
            <Link to="/create" className="text-gray-700 hover:text-indigo-600 transition-colors">Create Poll</Link>
            <Link to="/about" className="text-gray-700 hover:text-indigo-600 transition-colors">About</Link>
          </div>

          <button className="md:hidden p-2">
            <Menu className="h-6 w-6 text-gray-700" />
          </button>
        </div>
      </div>
    </nav>
  );
}