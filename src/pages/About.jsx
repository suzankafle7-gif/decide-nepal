import Layout from '../components/Layout';

export default function About() {
  return (
    <Layout>
      <div className="p-4">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-2xl font-bold text-zinc-900 mb-6">About Decide Nepal</h1>

          <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 mb-6">
            <p className="text-zinc-700 mb-4">
              Decide Nepal is a mobile-first web app inspired by "Decide With Me" localized for Nepal.
              The app allows users to ask real people for help with everyday decisions and vote on community polls.
            </p>

            <p className="text-zinc-700 mb-4">
              Our mission is to create a platform where Nepali communities can make collective decisions
              about everyday life matters, from fashion choices to technology preferences, and everything in between.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 mb-6">
            <h2 className="text-lg font-bold text-zinc-900 mb-3">Features</h2>
            <ul className="list-disc list-inside text-zinc-700 space-y-2">
              <li>Ask questions and get community feedback</li>
              <li>Vote on polls from different categories</li>
              <li>Filter polls by location (Kathmandu, Chitwan, Pokhara)</li>
              <li>Discover trending topics and cities</li>
              <li>Share polls with your friends</li>
            </ul>
          </div>

          <div className="bg-white rounded-2xl border border-zinc-200/80 p-5">
            <h2 className="text-lg font-bold text-zinc-900 mb-3">How It Works</h2>
            <ol className="list-decimal list-inside text-zinc-700 space-y-2">
              <li>Create a poll with your question and multiple options</li>
              <li>Share it with the community</li>
              <li>Watch as people vote and contribute their opinions</li>
              <li>See the results and make informed decisions</li>
            </ol>
          </div>
        </div>
      </div>
    </Layout>
  );
}