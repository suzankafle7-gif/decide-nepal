import { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, ImagePlus, X, Plus, Trash2, ShieldCheck } from 'lucide-react';
import Layout from '../components/Layout';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

const CITIES = ['Kathmandu', 'Chitwan', 'Pokhara', 'Lalitpur', 'Bhaktapur', 'Biratnagar', 'Butwal'];
const CATEGORIES = [
  'General',
  'Food & Hangouts',
  'Tech',
  'Fashion',
  'Campus',
  'Lifestyle',
];

const NSFW_BLOCK_THRESHOLD = 0.6;
const BLOCKED_CLASSES = new Set(['Porn', 'Hentai', 'Sexy']);

let cachedNsfwModel = null;

async function checkImageForNsfw(file) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = objectUrl;
    });

    if (!cachedNsfwModel) {
      const nsfwjs = await import('nsfwjs');
      cachedNsfwModel = await nsfwjs.load();
    }

    const predictions = await cachedNsfwModel.classify(img);
    const flagged = predictions.find(
      (p) => BLOCKED_CLASSES.has(p.className) && p.probability >= NSFW_BLOCK_THRESHOLD
    );

    if (flagged) {
      return {
        safe: false,
        reason: `This image appears to contain inappropriate (18+) content and cannot be uploaded.`,
      };
    }

    return { safe: true };
  } catch (err) {
    console.warn('NSFW check skipped or failed:', err);
    return { safe: true, skipped: true };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function CreatePoll() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [question, setQuestion] = useState('');
  const [city, setCity] = useState('Kathmandu');
  const [category, setCategory] = useState('General');
  const [options, setOptions] = useState(['', '']);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [checkingImage, setCheckingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleOptionChange = (index, value) => {
    setOptions((prev) => prev.map((opt, i) => (i === index ? value : opt)));
  };

  const addOption = () => {
    if (options.length < 6) {
      setOptions((prev) => [...prev, '']);
    }
  };

  const removeOption = (index) => {
    if (options.length > 2) {
      setOptions((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const clearImage = () => {
    setImageFile(null);
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
      setImagePreview('');
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Image must be smaller than 5 MB.');
      return;
    }

    setCheckingImage(true);
    const result = await checkImageForNsfw(file);
    setCheckingImage(false);

    if (!result.safe) {
      setErrorMsg(result.reason);
      clearImage();
      return;
    }

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user || submitting || checkingImage) return;

    const cleanQuestion = question.trim();
    const cleanOptions = options.map((o) => o.trim()).filter(Boolean);

    if (!cleanQuestion) {
      setErrorMsg('Please enter a poll question.');
      return;
    }

    if (cleanOptions.length < 2) {
      setErrorMsg('Please provide at least two options.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    let imageUrl = null;

    if (imageFile) {
      const check = await checkImageForNsfw(imageFile);
      if (!check.safe) {
        setErrorMsg(check.reason);
        setSubmitting(false);
        return;
      }

      const ext = imageFile.name.split('.').pop() || 'jpg';
      const filePath = `${user.id}/${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('poll-images')
        .upload(filePath, imageFile, { upsert: false });

      if (uploadError) {
        setErrorMsg('Could not upload image. Please try again.');
        setSubmitting(false);
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from('poll-images')
        .getPublicUrl(filePath);
      imageUrl = publicUrlData?.publicUrl || null;
    }

    const { data, error } = await supabase
      .from('polls')
      .insert({
        user_id: user.id,
        question: cleanQuestion,
        city,
        category,
        options: cleanOptions,
        image_url: imageUrl,
      })
      .select()
      .single();

    if (error) {
      setErrorMsg(error.message || 'Could not create poll. Please try again.');
      setSubmitting(false);
      return;
    }

    navigate(`/poll/${data.id}`);
  };

  return (
    <Layout>
      <div className="min-h-screen bg-white">
        {/* Sticky top header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-zinc-200 px-4 py-3 flex items-center gap-3">
          <Link
            to="/"
            className="p-1.5 -ml-1.5 rounded-full text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
            aria-label="Back to feed"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-[17px] font-bold text-zinc-900">Ask a question</h1>
        </div>

        <form onSubmit={handleSubmit} className="px-4 py-5 space-y-5">
          {/* Question */}
          <div className="space-y-1.5">
            <label htmlFor="question" className="text-xs font-semibold text-zinc-700">
              Question
            </label>
            <textarea
              id="question"
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What do you want to ask people in Nepal?"
              className="w-full px-3.5 py-2.5 text-[15px] bg-white border border-zinc-200 rounded-xl focus:border-[#0f294a] focus:outline-none resize-none"
            />
          </div>

          {/* City & Category */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="city" className="text-xs font-semibold text-zinc-700">
                City
              </label>
              <select
                id="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-xl focus:border-[#0f294a] focus:outline-none"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="category" className="text-xs font-semibold text-zinc-700">
                Topic
              </label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-xl focus:border-[#0f294a] focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Options */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-700">Options</label>
            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => handleOptionChange(idx, e.target.value)}
                  placeholder={`Option ${idx + 1}`}
                  className="flex-1 px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-xl focus:border-[#0f294a] focus:outline-none"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(idx)}
                    className="p-2 text-zinc-400 hover:text-red-600 transition-colors"
                    aria-label={`Remove option ${idx + 1}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}

            {options.length < 6 && (
              <button
                type="button"
                onClick={addOption}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f294a] hover:underline pt-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Add option
              </button>
            )}
          </div>

          {/* Image upload with client-side NSFW check */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-700 flex items-center gap-1.5">
              <span>Image (optional)</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-normal text-zinc-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Auto-checked for 18+ content
              </span>
            </label>

            {imagePreview ? (
              <div className="relative">
                <img
                  src={imagePreview}
                  alt="Poll preview"
                  className="w-full max-h-72 object-cover rounded-xl border border-zinc-200"
                />
                <button
                  type="button"
                  onClick={clearImage}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-zinc-900/75 text-white hover:bg-zinc-900 transition-colors"
                  aria-label="Remove image"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={checkingImage}
                className="w-full py-6 border border-dashed border-zinc-300 rounded-xl text-sm text-zinc-600 hover:border-zinc-400 hover:bg-zinc-50 transition-colors flex flex-col items-center gap-1.5"
              >
                <ImagePlus className="h-5 w-5 text-zinc-400" />
                <span>{checkingImage ? 'Checking image safety...' : 'Upload an image'}</span>
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || checkingImage}
            className="w-full bg-[#b91c3c] hover:bg-[#9f1733] disabled:opacity-50 text-white py-2.5 rounded-full text-[15px] font-semibold transition-colors"
          >
            {submitting
              ? 'Posting...'
              : checkingImage
                ? 'Checking image...'
                : 'Post Poll'}
          </button>
        </form>
      </div>
    </Layout>
  );
}
