import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { supabase } from '../lib/supabaseClient';

export default function CreatePoll() {
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');
  const [category, setCategory] = useState('Fashion');
  const [city, setCity] = useState('');
  const [options, setOptions] = useState([
    { text: '', imageUrl: null, preview: null, uploading: false },
    { text: '', imageUrl: null, preview: null, uploading: false }
  ]);
  const [expiry, setExpiry] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const categories = ['Fashion', 'Food & Hangouts', 'Tech', 'College/Career', 'Everyday'];

  const compressImage = (file) =>
    new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > 1080) {
          height = Math.round((height * 1080) / width);
          width = 1080;
        }
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(resolve, 'image/jpeg', 0.8);
      };
      img.src = URL.createObjectURL(file);
    });

  const handleAddOption = () => {
    setOptions([...options, { text: '', imageUrl: null, preview: null, uploading: false }]);
  };

  const handleRemoveOption = (index) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const handleOptionTextChange = (index, value) => {
    setOptions(options.map((opt, i) => (i === index ? { ...opt, text: value } : opt)));
  };

  const handleOptionImageChange = async (index, file) => {
    if (!file) return;
    if (!file.type.match('image/(jpeg|png|webp)')) {
      setError('Please upload a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be under 10MB.');
      return;
    }

    setError(null);
    const preview = URL.createObjectURL(file);
    setOptions((prev) =>
      prev.map((opt, i) => (i === index ? { ...opt, preview, uploading: true } : opt))
    );

    try {
      const blob = await compressImage(file);
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const fileName = `opt-${Date.now()}-${index}-${safeName}.jpg`;

      const { data, error: uploadError } = await supabase.storage
        .from('poll-images')
        .upload(fileName, blob, { contentType: 'image/jpeg', cacheControl: '3600', upsert: false });

      if (uploadError) throw new Error(uploadError.message);

      const { data: urlData } = supabase.storage.from('poll-images').getPublicUrl(data.path);

      setOptions((prev) =>
        prev.map((opt, i) =>
          i === index ? { ...opt, imageUrl: urlData.publicUrl, uploading: false } : opt
        )
      );
    } catch (err) {
      console.error('Option image upload failed:', err);
      setError(`Image upload failed: ${err.message}`);
      setOptions((prev) =>
        prev.map((opt, i) =>
          i === index ? { ...opt, preview: null, imageUrl: null, uploading: false } : opt
        )
      );
    }
  };

  const handleRemoveOptionImage = (index) => {
    setOptions((prev) =>
      prev.map((opt, i) =>
        i === index ? { ...opt, preview: null, imageUrl: null, uploading: false } : opt
      )
    );
  };

  const anyUploading = options.some((opt) => opt.uploading);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (anyUploading) {
      setError('Please wait for images to finish uploading.');
      return;
    }
    setIsSubmitting(true);
    setError(null);

    try {
      const pollData = {
        question,
        category,
        city: city || null,
        options: options.map((opt, index) => ({
          id: `option-${index}`,
          text: opt.text,
          votes: 0,
          image_url: opt.imageUrl || null
        })),
        vote_count: 0,
        image_url: null,
        created_at: new Date().toISOString(),
        expires_at: expiry ? new Date(expiry).toISOString() : null
      };

      const { error: insertError } = await supabase.from('polls').insert([pollData]);
      if (insertError) throw new Error(`Failed to create poll: ${insertError.message}`);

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
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Question</label>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Which one should I pick?"
                className="w-full p-3 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent"
                rows="3"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">Category</label>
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
                <label className="block text-sm font-medium text-zinc-700 mb-1">City (optional)</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Kathmandu, Chitwan, Pokhara..."
                  className="w-full p-3 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-2">
                Options (add a photo to each option to compare side-by-side)
              </label>
              <div className="space-y-3">
                {options.map((opt, index) => (
                  <div key={index} className="p-3 bg-white border border-zinc-200 rounded-xl space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={opt.text}
                        onChange={(e) => handleOptionTextChange(index, e.target.value)}
                        placeholder={`Option ${index + 1}`}
                        className="flex-1 p-2.5 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent"
                        required
                      />
                      <label className="cursor-pointer px-3 py-2.5 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg text-xs font-medium text-zinc-700 whitespace-nowrap">
                        {opt.uploading ? 'Uploading...' : opt.imageUrl ? 'Change' : '+ Photo'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => handleOptionImageChange(index, e.target.files[0])}
                          disabled={opt.uploading}
                          className="hidden"
                        />
                      </label>
                      {options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveOption(index)}
                          className="px-2.5 py-2 text-zinc-400 hover:text-red-500 rounded-lg hover:bg-zinc-100"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    {opt.preview && (
                      <div className="relative w-32 h-32">
                        <img
                          src={opt.preview}
                          alt={`Option ${index + 1}`}
                          className={`w-full h-full object-cover rounded-lg border border-zinc-200 ${opt.uploading ? 'opacity-60' : ''}`}
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveOptionImage(index)}
                          className="absolute top-1 right-1 bg-black/70 text-white rounded-full w-6 h-6 text-xs flex items-center justify-center hover:bg-black"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={handleAddOption}
                className="mt-3 text-sm text-[#E14D2A] hover:text-[#d04526] font-medium"
              >
                + Add another option
              </button>
            </div>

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
              disabled={isSubmitting || anyUploading}
              className="w-full bg-[#E14D2A] hover:bg-[#d04526] text-white py-3 px-4 rounded-lg transition-colors font-medium disabled:opacity-75"
            >
              {isSubmitting ? 'Creating Poll...' : anyUploading ? 'Uploading images...' : 'Create Poll'}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}
