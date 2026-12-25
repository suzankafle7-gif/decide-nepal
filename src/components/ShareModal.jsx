import { useState } from 'react';
import { Copy, Share2, X } from 'lucide-react';
import React from 'react';

export default function ShareModal({ poll, onClose }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold text-gray-900">Share Poll</h3>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-gray-600 mb-4">
          Share this poll with others to get their opinions.
        </p>

        <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg mb-4">
          <span className="text-sm text-gray-700 truncate">{window.location.href}</span>
          <button
            onClick={handleCopy}
            className="ml-2 flex items-center px-3 py-1 text-sm text-blue-600 hover:text-blue-800"
          >
            <Copy className="h-4 w-4 mr-1" />
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>

        <div className="flex justify-center space-x-4">
          <button className="p-3 bg-blue-600 text-white rounded-full hover:bg-blue-700">
            <Share2 className="h-5 w-5" />
          </button>
          <button className="p-3 bg-green-600 text-white rounded-full hover:bg-green-700">
            <Share2 className="h-5 w-5" />
          </button>
          <button className="p-3 bg-red-600 text-white rounded-full hover:bg-red-700">
            <Share2 className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}