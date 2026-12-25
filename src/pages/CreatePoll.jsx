import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { ImageUploader } from '../components/ImageUploader';
import { supabase } from '../lib/supabaseClient';

export default function CreatePoll() {
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');
  const [category, setCategory] = useState('Fashion');
  const [city, setCity] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [expiry, setExpiry] = useState('');
  const [imageUrl, setImageUrl] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const categories = ['Fashion', 'Food & Hangouts', 'Tech', 'College/Career', 'Everyday'];

  const handleAddOption = () => {
    setOptions([...options, '']);
  };

  const handleRemoveOption = (index) => {
    if (options.length > 2) {
      const newOptions = [...options];
      newOptions.splice(index, 1);
      setOptions(newOptions);
    }
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      // Prepare poll data
      const pollData = {
        question,
        category,
        city: city || null,
        options: options.map((option, index) => ({
          id: `option-${index}`,
          text: option,
          votes: 0
        })),
        vote_count: 0,
        image_url: imageUrl || null,
        created_at: new Date().toISOString(),
        expires_at: expiry ? new Date(expiry).toISOString() : null
      };

      // Upload to Supabase
      const { data, error } = await supabase.from('polls').insert([pollData]).select();

      if (error) {
        throw new Error(`Failed to create poll: ${error.message}`);
      }

      // Navigate back to home page on success
      navigate('/');
    } catch (err) {
      console.error('Error creating poll:', err);
      setError(err.message);
      setIsSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="p-4">
        <div className="max-w-2xl mx-auto">
          <div className="mb-6">
            <button
              onClick={() => navigate(-1)}
              className="text-[#E14D2A] hover:text-[#d04526] mb-4 flex items-center"
            >
              ← Back to feed
            </button>
            <h1 className="text-2xl font-bold text-zinc-900">Create Poll</h1>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">
                Question
              </label>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="What would you like to ask the community?"
                className="w-full p-3 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent"
                rows="3"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full p-3 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">
                City (optional)
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Kathmandu, Chitwan, Pokhara..."
                className="w-full p-3 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">
                Options
              </label>
              <div className="space-y-3">
                {options.map((option, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={option}
                      onChange={(e) => handleOptionChange(index, e.target.value)}
                      placeholder={`Option ${index + 1}`}
                      className="flex-1 p-3 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent"
                      required
                    />
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(index)}
                        className="p-3 text-zinc-500 hover:text-zinc-700 rounded-lg hover:bg-zinc-100 transition-colors"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={handleAddOption}
                className="mt-2 text-[#E14D2A] hover:text-[#d04526] font-medium"
              >
                + Add option
              </button>
            </div>

            <ImageUploader onImageUpload={setImageUrl} />

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">
                Expiry Date (optional)
              </label>
              <input
                type="date"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className="w-full p-3 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#E14D2A] hover:bg-[#d04526] text-white py-3 px-4 rounded-lg transition-colors font-medium disabled:opacity-75"
            >
              {isSubmitting ? 'Creating Poll...' : 'Create Poll'}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}