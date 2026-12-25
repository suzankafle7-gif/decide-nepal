import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { supabase } from '../lib/supabaseClient';

export default function EditPoll() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');
  const [category, setCategory] = useState('Fashion');
  const [city, setCity] = useState('');
  const [options, setOptions] = useState([]);
  const [expiry, setExpiry] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  const categories = ['Fashion', 'Food & Hangouts', 'Tech', 'College/Career', 'Everyday'];

  useEffect(() => {
    const loadPoll = async () => {
      const { data, error: fetchError } = await supabase
        .from('polls')
        .select('*')
        .eq('id', id)
        .single();

      if (fetchError || !data) {
        setError(fetchError?.message || 'Poll not found');
        setLoading(false);
        return;
      }

      setQuestion(data.question || '');
      setCategory(data.category || 'Fashion');
      setCity(data.city || '');
      setExpiry(data.expires_at ? data.expires_at.split('T')[0] : '');
      setOptions(
        (data.options || []).map((opt) => ({
          id: opt.id,
          text: opt.text || '',
          votes: opt.votes || 0,
          imageUrl: opt.image_url || null,
          preview: opt.image_url || null,
          uploading: false
        }))
      );
      setLoading(false);
    };
    loadPoll();
  }, [id]);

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

  const handleOptionImageChange = async (index, file) => {
    if (!file) return;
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
        .upload(fileName, blob, { contentType: 'image/jpeg', upsert: false });

      if (uploadError) throw new Error(uploadError.message);

      const { data: urlData } = supabase.storage.from('poll-images').getPublicUrl(data.path);
      setOptions((prev) =>
        prev.map((opt, i) =>
          i === index ? { ...opt, imageUrl: urlData.publicUrl, uploading: false } : opt
        )
      );
    } catch (err) {
      setError(`Upload failed: ${err.message}`);
      setOptions((prev) =>
        prev.map((opt, i) => (i === index ? { ...opt, uploading: false } : opt))
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (options.some((o) => o.uploading)) return;
    setIsSaving(true);
    setError(null);

    const { error: updateError } = await supabase
      .from('polls')
      .update({
        question,
        category,
        city: city || null,
        expires_at: expiry ? new Date(expiry).toISOString() : null,
        options: options.map((opt, idx) => ({
          id: opt.id || `option-${idx}`,
          text: opt.text,
          votes: opt.votes || 0,
          image_url: opt.imageUrl || null
        }))
      })
      .eq('id', id);

    if (updateError) {
      setError(`Failed to update poll: ${updateError.message}`);
      setIsSaving(false);
      return;
    }

    navigate(`/poll/${id}`);
  };

  if (loading) {
    return (
      <Layout>
        <div className="p-6 text-center text-zinc-500">Loading poll...</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-4 max-w-2xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="text-[#E14D2A] hover:text-[#d04526] mb-4 flex items-center"
        >
          ← Back
        </button>
        <h1 className="text-2xl font-bold text-zinc-900 mb-6">Edit Poll</h1>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Question</label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows="3"
              required
              className="w-full p-3 border border-zinc-200 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full p-3 border border-zinc-200 rounded-lg"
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
                className="w-full p-3 border border-zinc-200 rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-zinc-700">Options</label>
            {options.map((opt, index) => (
              <div key={index} className="p-3 bg-white border border-zinc-200 rounded-xl space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={opt.text}
                    onChange={(e) =>
                      setOptions(options.map((o, i) => (i === index ? { ...o, text: e.target.value } : o)))
                    }
                    className="flex-1 p-2.5 border border-zinc-200 rounded-lg"
                    required
                  />
                  <label className="cursor-pointer px-3 py-2.5 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg text-xs font-medium text-zinc-700">
                    {opt.uploading ? 'Uploading...' : opt.imageUrl ? 'Change' : '+ Photo'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleOptionImageChange(index, e.target.files[0])}
                      className="hidden"
                    />
                  </label>
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setOptions(options.filter((_, i) => i !== index))}
                      className="px-2.5 py-2 text-zinc-400 hover:text-red-500"
                    >
                      ✕
                    </button>
                  )}
                </div>
                {opt.preview && (
                  <img
                    src={opt.preview}
                    alt={`Option ${index + 1}`}
                    className="w-28 h-28 object-cover rounded-lg border border-zinc-200"
                  />
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setOptions([
                  ...options,
                  { id: `option-${Date.now()}`, text: '', votes: 0, imageUrl: null, preview: null, uploading: false }
                ])
              }
              className="text-sm text-[#E14D2A] font-medium"
            >
              + Add option
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Expiry Date (optional)</label>
            <input
              type="date"
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
              className="w-full p-3 border border-zinc-200 rounded-lg"
            />
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full bg-[#E14D2A] hover:bg-[#d04526] text-white py-3 rounded-lg font-medium disabled:opacity-75"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </Layout>
  );
}
