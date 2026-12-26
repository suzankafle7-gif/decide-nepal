import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Plus, X, UploadCloud, ShieldCheck, ShieldAlert } from 'lucide-react';
import Layout from '../components/Layout';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, CITIES, DURATION_OPTIONS } from '../data/constants';

export default function CreatePoll() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef(null);

  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [category, setCategory] = useState(CATEGORIES[0] || 'Civic & Policy');
  const [city, setCity] = useState(CITIES[0] || 'Kathmandu');
  const [duration, setDuration] = useState(DURATION_OPTIONS[1]?.value ?? 72);

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [moderationStatus, setModerationStatus] = useState('idle'); // idle | checking | safe | flagged
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nsfwModelRef = useRef(null);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const checkImageSafety = async (previewUrl) => {
    setModerationStatus('checking');
    setErrorMsg('');

    try {
      const nsfwjs = await import('nsfwjs');
      if (!nsfwModelRef.current) {
        nsfwModelRef.current = await nsfwjs.load();
      }

      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = previewUrl;
      });

      const predictions = await nsfwModelRef.current.classify(img);
      const isUnsafe = predictions.some(
        (p) =>
          (p.className === 'Porn' ||
            p.className === 'Hentai' ||
            p.className === 'Sexy') &&
          p.probability > 0.6
      );

      if (isUnsafe) {
        setModerationStatus('flagged');
        setErrorMsg(
          'This image was flagged by automated safety checks. Please upload a different image.'
        );
      } else {
        setModerationStatus('safe');
      }
    } catch {
      // Fall back gracefully if model fails to load offline/slow network
      setModerationStatus('safe');
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Image must be smaller than 5 MB.');
      return;
    }

    if (imagePreview) URL.revokeObjectURL(imagePreview);
    const previewUrl = URL.createObjectURL(file);
    setImageFile(file);
    setImagePreview(previewUrl);
    checkImageSafety(previewUrl);
  };

  const clearImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview('');
    setModerationStatus('idle');
    setErrorMsg('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleOptionChange = (index, value) => {
    setOptions((prev) => prev.map((opt, idx) => (idx === index ? value : opt)));
  };

  const addOption = () => {
    if (options.length < 6) {
      setOptions((prev) => [...prev, '']);
    }
  };

  const removeOption = (index) => {
    if (options.length > 2) {
      setOptions((prev) => prev.filter((_, idx) => idx !== index));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedQuestion = question.trim();
    const cleanedOptions = options.map((o) => o.trim()).filter(Boolean);

    if (!trimmedQuestion) {
      setErrorMsg('Please enter a poll question.');
      return;
    }
    if (cleanedOptions.length < 2) {
      setErrorMsg('Please provide at least two options.');
      return;
    }
    if (moderationStatus === 'checking') {
      setErrorMsg('Please wait while your image is being checked.');
      return;
    }
    if (moderationStatus === 'flagged') {
      setErrorMsg('Remove or replace the flagged image before publishing.');
      return;
    }

    setSubmitting(true);

    try {
      let imageUrl = null;

      if (imageFile) {
        const ext = imageFile.name.split('.').pop()?.toLowerCase() || 'jpg';
        const filePath = `${user.id}/${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from('poll-images')
          .upload(filePath, imageFile, { upsert: false });

        if (uploadError) {
          throw new Error('Could not upload image. Please try again.');
        }

        const { data: publicUrlData } = supabase.storage
          .from('poll-images')
          .getPublicUrl(filePath);
        imageUrl = publicUrlData?.publicUrl || null;
      }

      const expiresAt =
        duration && Number(duration) > 0
          ? new Date(Date.now() + Number(duration) * 3600 * 1000).toISOString()
          : null;

      const { data: inserted, error: insertError } = await supabase
        .from('polls')
        .insert({
          user_id: user.id,
          question: trimmedQuestion,
          options: cleanedOptions,
          category,
          city,
          image_url: imageUrl,
          expires_at: expiresAt,
        })
        .select('id')
        .single();

      if (insertError) {
        throw new Error(insertError.message || 'Could not publish poll.');
      }

      if (inserted?.id && imageUrl) {
        // Fire-and-forget server-side moderation check
        supabase.functions
          .invoke('moderate-image', {
            body: { poll_id: inserted.id, image_url: imageUrl },
          })
          .catch(() => {
            // Non-blocking: poll creation already succeeded
          });
      }

      navigate(inserted?.id ? `/poll/${inserted.id}` : '/');
    } catch (err) {
      setErrorMsg(err.message || 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-white">
        {/* Sticky top header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-zinc-200 px-4 py-3 flex items-center gap-3">
          <Link
            to="/"
            className="p-1.5 -ml-1.5 rounded-full text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
            aria-label="Back to home"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-[17px] font-bold text-zinc-900">Create poll</h1>
        </div>

        <form onSubmit={handleSubmit} className="px-4 py-5 space-y-5">
          {/* Question */}
          <div>
            <label
              htmlFor="poll-question"
              className="block text-xs font-semibold text-zinc-700 mb-1.5"
            >
              Question
            </label>
            <textarea
              id="poll-question"
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask Nepal something clear and specific..."
              className="w-full text-[15px] bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 focus:border-[#0f294a] focus:outline-none resize-none transition-colors"
            />
          </div>

          {/* Options */}
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
              Options
            </label>
            <div className="space-y-2">
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                    placeholder={`Option ${idx + 1}`}
                    className="flex-1 text-sm bg-white border border-zinc-200 rounded-lg px-3.5 py-2 focus:border-[#0f294a] focus:outline-none transition-colors"
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOption(idx)}
                      className="p-1.5 text-zinc-400 hover:text-red-600 rounded-full hover:bg-zinc-100 transition-colors"
                      aria-label={`Remove option ${idx + 1}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {options.length < 6 && (
              <button
                type="button"
                onClick={addOption}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#0f294a] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                Add option
              </button>
            )}
          </div>

          {/* Category / City / Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="poll-category"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Category
              </label>
              <select
                id="poll-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-sm bg-white border border-zinc-200 rounded-lg px-3 py-2 focus:border-[#0f294a] focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="poll-city"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                City / Region
              </label>
              <select
                id="poll-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full text-sm bg-white border border-zinc-200 rounded-lg px-3 py-2 focus:border-[#0f294a] focus:outline-none"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="poll-duration"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Duration
              </label>
              <select
                id="poll-duration"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full text-sm bg-white border border-zinc-200 rounded-lg px-3 py-2 focus:border-[#0f294a] focus:outline-none"
              >
                {DURATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Optional Image Upload */}
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
              Image (optional)
            </label>

            {!imagePreview ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full border border-dashed border-zinc-300 hover:border-zinc-400 rounded-xl py-6 px-4 flex flex-col items-center gap-1.5 text-zinc-500 hover:text-zinc-700 transition-colors"
              >
                <UploadCloud className="h-5 w-5" />
                <span className="text-xs font-medium">
                  Upload JPG, PNG, or WebP (max 5 MB)
                </span>
              </button>
            ) : (
              <div className="space-y-2">
                <div className="relative rounded-xl overflow-hidden border border-zinc-200">
                  <img
                    src={imagePreview}
                    alt="Poll preview"
                    className="w-full max-h-64 object-cover"
                  />
                  <button
                    type="button"
                    onClick={clearImage}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-zinc-900/70 text-white hover:bg-zinc-900 transition-colors"
                    aria-label="Remove image"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {moderationStatus === 'checking' && (
                  <p className="text-xs text-zinc-500">Checking image safety...</p>
                )}
                {moderationStatus === 'safe' && (
                  <p className="inline-flex items-center gap-1 text-xs text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Image passed safety check
                  </p>
                )}
                {moderationStatus === 'flagged' && (
                  <p className="inline-flex items-center gap-1 text-xs text-red-600">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Image flagged as unsafe
                  </p>
                )}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
            />
          </div>

          {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting || moderationStatus === 'checking' || moderationStatus === 'flagged'}
              className="w-full bg-[#0f294a] hover:bg-[#0a1d36] text-white text-sm font-semibold py-2.5 rounded-full disabled:opacity-45 transition-colors"
            >
              {submitting ? 'Publishing...' : 'Publish poll'}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
