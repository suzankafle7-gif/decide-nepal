import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  X,
  UploadCloud,
  ShieldCheck,
  ImagePlus,
  AlertCircle,
  Loader2,
  Clock,
  FlaskConical,
  Users,
  EyeOff,
  Eye,
} from 'lucide-react';
import Layout from '../components/Layout';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, CITIES, DURATION_OPTIONS } from '../data/constants';
import {
  validatePollImage,
  compressPollImage,
  MAX_COVER_IMAGE_BYTES,
  MAX_OPTION_IMAGE_BYTES,
} from '../lib/pollHelpers';

function createEmptyOption(index) {
  return {
    key: `opt-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    text: '',
    imageFile: null,
    imagePreview: '',
    imageError: '',
  };
}

export default function CreatePoll() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const coverInputRef = useRef(null);
  const optionsRef = useRef([]);

  const initialCategory = searchParams.get('category');
  const initialCity = searchParams.get('city');

  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(() => [createEmptyOption(0), createEmptyOption(1)]);
  const [category, setCategory] = useState(
    initialCategory && CATEGORIES.includes(initialCategory)
      ? initialCategory
      : CATEGORIES[0] || 'Civic & Policy'
  );
  const [city, setCity] = useState(
    initialCity && CITIES.includes(initialCity)
      ? initialCity
      : CITIES[0] || 'Kathmandu'
  );
  const [duration, setDuration] = useState(DURATION_OPTIONS[1]?.value ?? 72);
  const [pollKind, setPollKind] = useState('community'); // 'community' | 'research'
  const [voteVisibility, setVoteVisibility] = useState('anonymous'); // 'anonymous' | 'public_voters'
  const [methodologyNote, setMethodologyNote] = useState('');

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  optionsRef.current = options;

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  useEffect(() => {
    return () => {
      optionsRef.current.forEach((opt) => {
        if (opt.imagePreview) URL.revokeObjectURL(opt.imagePreview);
      });
    };
  }, []);

  const handleCoverImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validatePollImage(file, MAX_COVER_IMAGE_BYTES);
    if (validationError) {
      setErrorMsg(validationError);
      e.target.value = '';
      return;
    }

    if (imagePreview) URL.revokeObjectURL(imagePreview);
    const previewUrl = URL.createObjectURL(file);
    setImageFile(file);
    setImagePreview(previewUrl);
    setErrorMsg('');
  };

  const clearCoverImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview('');
    setErrorMsg('');
    if (coverInputRef.current) coverInputRef.current.value = '';
  };

  const handleOptionTextChange = (index, value) => {
    setOptions((prev) =>
      prev.map((opt, idx) => (idx === index ? { ...opt, text: value } : opt))
    );
  };

  const handleOptionImageChange = (index, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validatePollImage(file, MAX_OPTION_IMAGE_BYTES);
    if (validationError) {
      setOptions((prev) =>
        prev.map((opt, idx) =>
          idx === index ? { ...opt, imageError: validationError } : opt
        )
      );
      e.target.value = '';
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setOptions((prev) =>
      prev.map((opt, idx) => {
        if (idx !== index) return opt;
        if (opt.imagePreview) URL.revokeObjectURL(opt.imagePreview);
        return {
          ...opt,
          imageFile: file,
          imagePreview: previewUrl,
          imageError: '',
        };
      })
    );
    setErrorMsg('');
  };

  const clearOptionImage = (index) => {
    setOptions((prev) =>
      prev.map((opt, idx) => {
        if (idx !== index) return opt;
        if (opt.imagePreview) URL.revokeObjectURL(opt.imagePreview);
        return {
          ...opt,
          imageFile: null,
          imagePreview: '',
          imageError: '',
        };
      })
    );
  };

  const addOption = () => {
    if (options.length < 6) {
      setOptions((prev) => [...prev, createEmptyOption(prev.length)]);
    }
  };

  const removeOption = (index) => {
    if (options.length > 2) {
      setOptions((prev) => {
        const target = prev[index];
        if (target?.imagePreview) URL.revokeObjectURL(target.imagePreview);
        return prev.filter((_, idx) => idx !== index);
      });
    }
  };

  const uploadMediaFile = async (file, prefix) => {
    const { blob, mimeType, ext } = await compressPollImage(file, 1280);
    if (blob.size > MAX_OPTION_IMAGE_BYTES) {
      throw new Error('Processed image still exceeds 3 MB. Please use a smaller image.');
    }

    const filePath = `${user.id}/${prefix}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('poll-media')
      .upload(filePath, blob, {
        contentType: mimeType,
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      throw new Error(uploadError.message || 'Could not upload image. Please try again.');
    }

    const { data: publicUrlData } = supabase.storage
      .from('poll-media')
      .getPublicUrl(filePath);

    return publicUrlData?.publicUrl || null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedQuestion = question.trim();
    const validOptions = options
      .map((opt) => ({
        ...opt,
        text: opt.text.trim(),
      }))
      .filter((opt) => opt.text.length > 0 || Boolean(opt.imageFile));

    if (!trimmedQuestion) {
      setErrorMsg('Please enter a poll question.');
      return;
    }
    if (validOptions.length < 2) {
      setErrorMsg('Please provide at least two options.');
      return;
    }
    if (validOptions.some((opt) => !opt.text)) {
      setErrorMsg('Please add a short label for every option (including photo options).');
      return;
    }

    setSubmitting(true);

    try {
      let coverImageUrl = null;
      if (imageFile) {
        coverImageUrl = await uploadMediaFile(imageFile, 'cover');
      }

      const uploadedOptions = await Promise.all(
        validOptions.map(async (opt, idx) => {
          let optionImageUrl = null;
          if (opt.imageFile) {
            optionImageUrl = await uploadMediaFile(opt.imageFile, `opt-${idx}`);
          }
          return {
            id: `option-${idx}`,
            text: opt.text,
            image_url: optionImageUrl,
          };
        })
      );

      const expiresAt =
        duration && Number(duration) > 0
          ? new Date(Date.now() + Number(duration) * 3600 * 1000).toISOString()
          : null;

      const { data: inserted, error: insertError } = await supabase
        .from('polls')
        .insert({
          user_id: user.id,
          question: trimmedQuestion,
          options: uploadedOptions,
          category,
          city,
          image_url: coverImageUrl,
          expires_at: expiresAt,
          poll_kind: pollKind,
          vote_visibility: voteVisibility,
          methodology_note:
            pollKind === 'research' && methodologyNote.trim()
              ? methodologyNote.trim()
              : null,
        })
        .select('id')
        .single();

      if (insertError) {
        throw new Error(insertError.message || 'Could not publish poll.');
      }

      if (inserted?.id && coverImageUrl) {
        supabase.functions
          .invoke('moderate-image', {
            body: { poll_id: inserted.id, image_url: coverImageUrl },
          })
          .catch(() => {
            // Non-blocking moderation hook
          });
      }

      navigate(inserted?.id ? `/poll/${inserted.id}` : '/');
    } catch (err) {
      setErrorMsg(err.message || 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  };

  const attachedOptionImagesCount = options.filter((o) => Boolean(o.imagePreview)).length;

  return (
    <Layout>
      <div className="min-h-screen bg-zinc-50/60">
        {/* Sticky top header */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-zinc-200/80 px-4 py-2.5 flex items-center gap-2">
          <Link
            to="/"
            className="h-11 w-11 -ml-2 rounded-full inline-flex items-center justify-center text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors dn-focus-ring"
            aria-label="Back to feed"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-[17px] font-bold text-zinc-900 leading-tight">Create poll</h1>
            <p className="text-xs text-zinc-500">
              Text or visual photo-as-option polls for Nepal
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="px-4 py-5 space-y-5 max-w-2xl mx-auto">
          {/* Question */}
          <div className="dn-card p-4 sm:p-5 space-y-2">
            <label
              htmlFor="poll-question"
              className="block text-xs font-semibold text-zinc-700"
            >
              Question
            </label>
            <textarea
              id="poll-question"
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask Nepal something clear and specific..."
              className="w-full text-[15px] bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 focus:border-[#526FF0] focus:ring-2 focus:ring-[#526FF0]/15 focus:outline-none resize-none transition-all"
            />
          </div>

          {/* Options with optional photo-per-option */}
          <div className="dn-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Options (2–6)
                </label>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Optionally attach a photo to each option for visual A/B or multi-image polls (JPEG, PNG, WebP, max 3 MB).
                </p>
              </div>
              {attachedOptionImagesCount > 0 && (
                <span className="shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#526FF0]/10 text-[#526FF0] tabular-nums">
                  {attachedOptionImagesCount} photo{attachedOptionImagesCount === 1 ? '' : 's'}
                </span>
              )}
            </div>

            <div className="space-y-2.5">
              {options.map((opt, idx) => (
                <div
                  key={opt.key}
                  className="rounded-xl border border-zinc-200/90 bg-zinc-50/50 p-2.5 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={opt.text}
                      onChange={(e) => handleOptionTextChange(idx, e.target.value)}
                      placeholder={`Option ${idx + 1}`}
                      aria-label={`Option ${idx + 1} label`}
                      className="flex-1 min-h-[44px] text-sm bg-white border border-zinc-200 rounded-xl px-3.5 py-2 focus:border-[#526FF0] focus:ring-2 focus:ring-[#526FF0]/15 focus:outline-none transition-all"
                    />

                    <label
                      className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-700 hover:text-[#526FF0] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0"
                      title={opt.imagePreview ? 'Replace option photo' : 'Attach option photo'}
                    >
                      <ImagePlus className="h-4 w-4 shrink-0" />
                      <span className="hidden sm:inline">
                        {opt.imagePreview ? 'Change' : 'Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleOptionImageChange(idx, e)}
                        className="sr-only"
                        aria-label={`Attach photo for option ${idx + 1}`}
                      />
                    </label>

                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeOption(idx)}
                        className="h-11 w-11 shrink-0 inline-flex items-center justify-center text-zinc-400 hover:text-red-600 rounded-xl hover:bg-red-50 transition-colors dn-focus-ring"
                        aria-label={`Remove option ${idx + 1}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {opt.imagePreview && (
                    <div className="flex items-center gap-3 pt-1">
                      <div className="relative w-24 aspect-[4/3] rounded-lg overflow-hidden border border-zinc-200 bg-zinc-100 shrink-0">
                        <img
                          src={opt.imagePreview}
                          alt={`Option ${idx + 1} preview`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => clearOptionImage(idx)}
                        className="min-h-[44px] px-3 py-1.5 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-zinc-600 hover:text-red-600 hover:border-red-200 hover:bg-red-50 inline-flex items-center gap-1.5 transition-colors dn-focus-ring"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Remove photo</span>
                      </button>
                    </div>
                  )}

                  {opt.imageError && (
                    <p
                      role="alert"
                      className="flex items-center gap-1.5 text-xs font-medium text-red-600 pt-0.5"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{opt.imageError}</span>
                    </p>
                  )}
                </div>
              ))}
            </div>

            {options.length < 6 && (
              <button
                type="button"
                onClick={addOption}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-dashed border-zinc-300 hover:border-[#526FF0] hover:bg-[#526FF0]/[0.03] inline-flex items-center gap-1.5 text-xs font-semibold text-[#526FF0] transition-colors dn-focus-ring"
              >
                <Plus className="h-4 w-4" />
                <span>Add option</span>
              </button>
            )}
          </div>

          {/* Category / City / Duration */}
          <div className="dn-card p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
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
                className="w-full min-h-[44px] text-sm bg-white border border-zinc-200 rounded-xl px-3 py-2 focus:border-[#526FF0] focus:ring-2 focus:ring-[#526FF0]/15 focus:outline-none"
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
                className="w-full min-h-[44px] text-sm bg-white border border-zinc-200 rounded-xl px-3 py-2 focus:border-[#526FF0] focus:ring-2 focus:ring-[#526FF0]/15 focus:outline-none"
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
                className="flex items-center gap-1 text-xs font-semibold text-zinc-700 mb-1.5"
              >
                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                <span>Poll Duration</span>
              </label>
              <select
                id="poll-duration"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full min-h-[44px] text-sm bg-white border border-zinc-200 rounded-xl px-3 py-2 focus:border-[#526FF0] focus:ring-2 focus:ring-[#526FF0]/15 focus:outline-none"
              >
                {DURATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Poll Type & Voter Privacy (Phase 1 Trustworthy Polling) */}
          <div className="dn-card p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-zinc-700">
                  Poll Type
                </span>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Poll type">
                  {[
                    { id: 'community', label: 'Community', desc: 'Casual local poll', icon: Users },
                    { id: 'research', label: 'Research', desc: 'Structured study', icon: FlaskConical },
                  ].map((item) => {
                    const active = pollKind === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setPollKind(item.id)}
                        className={`min-h-[52px] px-3 py-2 rounded-xl border text-left transition-all dn-focus-ring ${
                          active
                            ? 'border-[#526FF0] bg-[#526FF0]/[0.06] ring-1 ring-[#526FF0]/25'
                            : 'border-zinc-200 bg-white hover:bg-zinc-50'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900">
                          <item.icon className="h-3.5 w-3.5 text-[#526FF0]" />
                          {item.label}
                        </span>
                        <span className="block text-[11px] text-zinc-500 mt-0.5">
                          {item.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-zinc-700">
                  Vote Visibility
                </span>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Vote visibility">
                  {[
                    { id: 'anonymous', label: 'Anonymous', desc: 'Voter identities hidden', icon: EyeOff },
                    { id: 'public_voters', label: 'Public Voters', desc: 'Voters visible to all', icon: Eye },
                  ].map((item) => {
                    const active = voteVisibility === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setVoteVisibility(item.id)}
                        className={`min-h-[52px] px-3 py-2 rounded-xl border text-left transition-all dn-focus-ring ${
                          active
                            ? 'border-[#526FF0] bg-[#526FF0]/[0.06] ring-1 ring-[#526FF0]/25'
                            : 'border-zinc-200 bg-white hover:bg-zinc-50'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900">
                          <item.icon className="h-3.5 w-3.5 text-[#526FF0]" />
                          {item.label}
                        </span>
                        <span className="block text-[11px] text-zinc-500 mt-0.5">
                          {item.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {pollKind === 'research' && (
              <div>
                <label
                  htmlFor="poll-methodology-note"
                  className="block text-xs font-semibold text-zinc-700 mb-1.5"
                >
                  Methodology Note (optional)
                </label>
                <textarea
                  id="poll-methodology-note"
                  rows={2}
                  maxLength={400}
                  value={methodologyNote}
                  onChange={(e) => setMethodologyNote(e.target.value)}
                  placeholder="Describe target audience, question framing, or limitations (e.g., Kathmandu valley residents surveyed online)..."
                  className="w-full text-sm bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 focus:border-[#526FF0] focus:ring-2 focus:ring-[#526FF0]/15 focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-zinc-400 text-right tabular-nums">
                  {methodologyNote.length}/400
                </p>
              </div>
            )}
          </div>

          {/* Optional Single Cover Photo */}
          <div className="dn-card p-4 sm:p-5 space-y-2.5">
            <div>
              <label className="block text-xs font-semibold text-zinc-700">
                Cover Photo (optional)
              </label>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Add a single header photo for context above your poll options.
              </p>
            </div>

            {!imagePreview ? (
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="w-full min-h-[88px] border border-dashed border-zinc-300 hover:border-[#526FF0]/50 hover:bg-zinc-50/70 rounded-xl py-5 px-4 flex flex-col items-center justify-center gap-1.5 text-zinc-500 hover:text-zinc-800 transition-colors dn-focus-ring"
              >
                <UploadCloud className="h-5 w-5" />
                <span className="text-xs font-medium">
                  Upload JPEG, PNG, or WebP (max 3 MB)
                </span>
              </button>
            ) : (
              <div className="space-y-2">
                <div className="relative rounded-xl overflow-hidden border border-zinc-200">
                  <img
                    src={imagePreview}
                    alt="Poll cover preview"
                    className="w-full max-h-64 object-cover"
                  />
                  <button
                    type="button"
                    onClick={clearCoverImage}
                    className="absolute top-2 right-2 h-11 w-11 rounded-full bg-zinc-900/75 text-white hover:bg-zinc-900 inline-flex items-center justify-center transition-colors dn-focus-ring"
                    aria-label="Remove cover photo"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="inline-flex items-center gap-1 text-xs text-zinc-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Images are automatically checked after posting
                </p>
              </div>
            )}

            <input
              ref={coverInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleCoverImageChange}
              className="sr-only"
              aria-label="Upload cover photo"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] bg-[#526FF0] hover:bg-[#3F5CE0] text-white text-sm font-semibold py-3 rounded-full disabled:opacity-50 transition-all inline-flex items-center justify-center gap-2 shadow-sm dn-tactile-btn dn-focus-ring"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Publishing poll...</span>
                </>
              ) : (
                <span>Publish poll</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
