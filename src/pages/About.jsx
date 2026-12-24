export default function About() {
  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">About Decide Nepal</h1>

      <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
        <p className="text-gray-700 mb-4">
          Decide Nepal is a mobile-first web app inspired by "Decide With Me" localized for Nepal.
          The app allows users to ask real people for help with everyday decisions and vote on community polls.
        </p>

        <h2 className="text-xl font-semibold text-gray-900 mb-3 mt-6">Features</h2>
        <ul className="list-disc list-inside text-gray-700 space-y-2 mb-4">
          <li>Mobile-first responsive design optimized for smartphones</li>
          <li>No login required to vote - anyone can participate immediately</li>
          <li>Community-driven polls with categories (Fashion, Food & Hangouts, Tech, College/Career, Everyday)</li>
          <li>Polls can include photos with each option</li>
          <li>Demographic tracking (age group and city) after voting</li>
          <li>Public feed with category/city filters</li>
          <li>Pre-seeded sample polls for immediate engagement</li>
          <li>Moderation features with reporting system</li>
        </ul>

        <h2 className="text-xl font-semibold text-gray-900 mb-3 mt-6">How It Works</h2>
        <div className="space-y-4">
          <div>
            <h3 className="font-medium text-gray-900">1. Ask a Question</h3>
            <p className="text-gray-700">Create a poll with your question and options for others to vote on.</p>
          </div>
          <div>
            <h3 className="font-medium text-gray-900">2. Vote & Share</h3>
            <p className="text-gray-700">Vote on polls, share them with friends, and see real-time results.</p>
          </div>
          <div>
            <h3 className="font-medium text-gray-900">3. Community Insights</h3>
            <p className="text-gray-700">See what the community thinks about everyday decisions in Nepal.</p>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">Tech Stack</h2>
          <ul className="list-disc list-inside text-gray-700 space-y-2">
            <li>Frontend: React + Vite + Tailwind CSS + React Router DOM + Lucide Icons</li>
            <li>Backend: Supabase integration (@supabase/supabase-js)</li>
            <li>Data Layer: Hybrid approach using Supabase when available, falling back to localStorage</li>
            <li>Image Processing: Client-side HTML5 Canvas compression</li>
          </ul>
        </div>
      </div>
    </div>
  );
}