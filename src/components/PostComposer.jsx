import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ImagePlus,
  Video,
  BarChart3,
  MessageSquarePlus,
  Plus,
  X,
  AlertCircle,
  Loader2,
  Clock,
  UploadCloud,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';
import { CATEGORIES, CITIES, DURATION_OPTIONS } from '../data/constants';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  validatePollImage,
  compressPollImage,
  MAX_OPTION_IMAGE_BYTES,
  MAX_COVER_IMAGE_BYTES,
} from '../lib/pollHelpers';

const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const MAX_POST_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_POST_VIDEO_BYTES = 20 * 1024 * 1024; // 20 MB

function makeOptionRow(index) {
  return {
    key: `copt-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    text: '',
    imageFile: null,
    imagePreview: '',
    imageError: '',
  };
}

export default function PostComposer({ onPostCreated, onPollCreated }) {
  const { user, profile } = useAuth();
  const [mode, setMode] = useState('post'); // 'post' | 'poll'

  // Shared metadata
  const [topic, setTopic] = useState(CATEGORIES[0] || 'Civic & Policy');
  const [city, setCity] = useState(profile?.city || CITIES[0] || 'Kathmandu');

  // Post state
  const [postContent, setPostContent] = useState('');
  const [postMediaFile, setPostMediaFile] = useState(null);
  const [postMediaPreview, setPostMediaPreview] = useState('');
  const [postMediaType, setPostMediaType] = useState(null); // 'image' | 'video' | null
  const postImageInputRef = useRef(null);
  const postVideoInputRef = useRef(null);

  // Poll state
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(() => [makeOptionRow(0), makeOptionRow(1)]);
  const [duration, setDuration] = useState(DURATION_OPTIONS[1]?.value ?? 72);
  const [pollKind, setPollKind] = useState('community');
  const [voteVisibility, setVoteVisibility] = useState('anonymous');
  const [methodologyNote, setMethodologyNote] = useState('');
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const coverInputRef = useRef(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile?.city && CITIES.includes(profile.city)) {
      setCity(profile.city);
    }
  }, [profile?.city]);

  useEffect(() => {
    return () => {
      if (postMediaPreview) URL.revokeObjectURL(postMediaPreview);
    };
  }, [postMediaPreview]);

  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  useEffect(() => {
    return () => {
      optionsRef.current.forEach((o) => {
        if (o.imagePreview) URL.revokeObjectURL(o.imagePreview);
      });
    };
  }, []);

  if (!user) {
    return (
      <div className="dn-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-zinc-900">Join the conversation across Nepal</p>
          <p className="text-xs text-zinc-500 mt-0.5">
            Sign in to share posts, photos, short videos, or create community polls.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/login"
            className="min-h-[44px] px-4 py-2 rounded-full bg-[#0f294a] hover:bg-[#173b69] text-white text-xs font-semibold inline-flex items-center justify-center dn-tactile-btn dn-focus-ring"
          >
            Sign in
          </Link>
          <Link
            to="/signup"
            className="min-h-[44px] px-4 py-2 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-semibold inline-flex items-center justify-center dn-focus-ring"
          >
            Sign up
          </Link>
        </div>
      </div>
    );
  }

  const clearPostMedia = () => {
    if (postMediaPreview) URL.revokeObjectURL(postMediaPreview);
    setPostMediaFile(null);
    setPostMediaPreview('');
    setPostMediaType(null);
    if (postImageInputRef.current) postImageInputRef.current.value = '';
    if (postVideoInputRef.current) postVideoInputRef.current.value = '';
  };

  const handleSelectPostMedia = (type, e) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (type === 'image') {
      if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
        setError('Please select a JPEG, PNG, or WebP image.');
        e.target.value = '';
        return;
      }
      if (file.size > MAX_POST_IMAGE_BYTES) {
        const mb = (file.size / (1024 * 1024)).toFixed(1);
        setError(`Photo is too large (${mb} MB). Maximum size is 5 MB.`);
        e.target.value = '';
        return;
      }
    } else {
      if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
        setError('Unsupported video format. Please upload MP4, WebM, or MOV.');
        e.target.value = '';
        return;
      }
      if (file.size > MAX_POST_VIDEO_BYTES) {
        const mb = (file.size / (1024 * 1024)).toFixed(1);
        setError(`Video is too large (${mb} MB). Maximum size is 20 MB.`);
        e.target.value = '';
        return;
      }
    }

    if (postMediaPreview) URL.revokeObjectURL(postMediaPreview);
    setPostMediaFile(file);
    setPostMediaPreview(URL.createObjectURL(file));
    setPostMediaType(type);
  };

  const handleSelectCover = (e) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validatePollImage(file, MAX_COVER_IMAGE_BYTES);
    if (err) {
      setError(err);
      e.target.value = '';
      return;
    }
    if (coverPreview) URL.revokeObjectURL(coverPreview);
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const clearCover = () => {
    if (coverPreview) URL.revokeObjectURL(coverPreview);
    setCoverFile(null);
    setCoverPreview('');
    if (coverInputRef.current) coverInputRef.current.value = '';
  };

  const handleOptionImage = (idx, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validatePollImage(file, MAX_OPTION_IMAGE_BYTES);
    if (err) {
      setOptions((prev) =>
        prev.map((opt, i) => (i === idx ? { ...opt, imageError: err } : opt))
      );
      e.target.value = '';
      return;
    }
    const url = URL.createObjectURL(file);
    setOptions((prev) =>
      prev.map((opt, i) => {
        if (i !== idx) return opt;
        if (opt.imagePreview) URL.revokeObjectURL(opt.imagePreview);
        return { ...opt, imageFile: file, imagePreview: url, imageError: '' };
      })
    );
  };

  const clearOptionImage = (idx) => {
    setOptions((prev) =>
      prev.map((opt, i) => {
        if (i !== idx) return opt;
        if (opt.imagePreview) URL.revokeObjectURL(opt.imagePreview);
        return { ...opt, imageFile: null, imagePreview: '', imageError: '' };
      })
    );
  };

  const handlePublishPost = async (e) => {
    e.preventDefault();
    setError('');

    const trimmed = postContent.trim();
    if (!trimmed && !postMediaFile) {
      setError('Write something or attach a photo/video before posting.');
      return;
    }

    setSubmitting(true);
    try {
      let mediaUrl = null;
      let finalMediaType = postMediaType;

      if (postMediaFile) {
        if (postMediaType === 'image') {
          const { blob, mimeType, ext } = await compressPollImage(postMediaFile, 1440);
          const filePath = `${user.id}/post-${Date.now()}.${ext}`;
          const { error: uploadErr } = await supabase.storage
            .from('post-media')
            .upload(filePath, blob, {
              contentType: mimeType,
              cacheControl: '3600',
              upsert: false,
            });
          if (uploadErr) throw uploadErr;
          const { data: urlData } = supabase.storage
            .from('post-media')
            .getPublicUrl(filePath);
          mediaUrl = urlData?.publicUrl || null;
        } else {
          const ext = postMediaFile.name.split('.').pop()?.toLowerCase() || 'mp4';
          const filePath = `${user.id}/video-${Date.now()}.${ext}`;
          const { error: uploadErr } = await supabase.storage
            .from('post-media')
            .upload(filePath, postMediaFile, {
              contentType: postMediaFile.type || 'video/mp4',
              cacheControl: '3600',
              upsert: false,
            });
          if (uploadErr) throw uploadErr;
          const { data: urlData } = supabase.storage
            .from('post-media')
            .getPublicUrl(filePath);
          mediaUrl = urlData?.publicUrl || null;
        }
      } else {
        finalMediaType = null;
      }

      const { data: created, error: insertError } = await supabase
        .from('posts')
        .insert({
          user_id: user.id,
          content: trimmed,
          media_url: mediaUrl,
          media_type: finalMediaType,
          city: city || null,
          topic: topic || null,
        })
        .select('*')
        .single();

      if (insertError) throw insertError;

      setPostContent('');
      clearPostMedia();
      onPostCreated?.({
        ...created,
        author: {
          id: user.id,
          full_name: profile?.full_name || user.user_metadata?.full_name || null,
          username: profile?.username || null,
          avatar_url: profile?.avatar_url || null,
        },
      });
    } catch (err) {
      console.error('Post publish failed:', err);
      setError(err?.message || 'Could not publish post. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const uploadPollMedia = async (file, prefix) => {
    const { blob, mimeType, ext } = await compressPollImage(file, 1280);
    if (blob.size > MAX_OPTION_IMAGE_BYTES) {
      throw new Error('Processed image exceeds 3 MB. Please use a smaller image.');
    }
    const filePath = `${user.id}/${prefix}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from('poll-media')
      .upload(filePath, blob, {
        contentType: mimeType,
        cacheControl: '3600',
        upsert: false,
      });
    if (uploadErr) throw uploadErr;
    const { data: urlData } = supabase.storage.from('poll-media').getPublicUrl(filePath);
    return urlData?.publicUrl || null;
  };

  const handlePublishPoll = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedQuestion = question.trim();
    const filledOptions = options
      .map((o) => ({ ...o, text: o.text.trim() }))
      .filter((o) => o.text.length > 0 || Boolean(o.imageFile));

    if (!trimmedQuestion) {
      setError('Please enter a poll question.');
      return;
    }
    if (filledOptions.length < 2) {
      setError('Please enter at least two poll options.');
      return;
    }
    if (filledOptions.some((o) => !o.text)) {
      setError('Please add a short label for every option.');
      return;
    }

    setSubmitting(true);
    try {
      let coverUrl = null;
      if (coverFile) {
        coverUrl = await uploadPollMedia(coverFile, 'cover');
      }

      const uploadedOptions = await Promise.all(
        filledOptions.map(async (opt, idx) => ({
          id: `option-${idx}`,
          text: opt.text,
          image_url: opt.imageFile ? await uploadPollMedia(opt.imageFile, `opt-${idx}`) : null,
        }))
      );

      const expiresAt =
        duration && Number(duration) > 0
          ? new Date(Date.now() + Number(duration) * 3600 * 1000).toISOString()
          : null;

      const { data: created, error: insertError } = await supabase
        .from('polls')
        .insert({
          user_id: user.id,
          question: trimmedQuestion,
          options: uploadedOptions,
          category: topic,
          city,
          image_url: coverUrl,
          expires_at: expiresAt,
          poll_kind: pollKind,
          vote_visibility: voteVisibility,
          methodology_note:
            pollKind === 'research' && methodologyNote.trim()
              ? methodologyNote.trim()
              : null,
        })
        .select('*')
        .single();

      if (insertError) throw insertError;

      options.forEach((o) => {
        if (o.imagePreview) URL.revokeObjectURL(o.imagePreview);
      });
      setQuestion('');
      setOptions([makeOptionRow(0), makeOptionRow(1)]);
      setPollKind('community');
      setVoteVisibility('anonymous');
      setMethodologyNote('');
      clearCover();
      onPollCreated?.({
        ...created,
        is_expired: false,
        comments_count: 0,
      });
    } catch (err) {
      console.error('Poll publish failed:', err);
      setError(err?.message || 'Could not publish poll. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Create post or poll"
      className="dn-card p-4 space-y-3.5"
    >
      {/* Mode Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Composer mode"
          className="inline-flex items-center gap-1 bg-zinc-100 p-1 rounded-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'post'}
            onClick={() => {
              setMode('post');
              setError('');
            }}
            className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all dn-focus-ring ${
              mode === 'post'
                ? 'bg-white text-[#0f294a] shadow-sm ring-1 ring-zinc-200/80'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span>Post</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'poll'}
            onClick={() => {
              setMode('poll');
              setError('');
            }}
            className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all dn-focus-ring ${
              mode === 'poll'
                ? 'bg-white text-[#0f294a] shadow-sm ring-1 ring-zinc-200/80'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Poll</span>
          </button>
        </div>

        <UserAvatar
          src={profile?.avatar_url}
          name={profile?.full_name || user.user_metadata?.full_name}
          username={profile?.username}
          size="sm"
        />
      </div>

      {mode === 'post' ? (
        <form onSubmit={handlePublishPost} className="space-y-3">
          <textarea
            rows={2}
            value={postContent}
            onChange={(e) => setPostContent(e.target.value)}
            placeholder="Share an update, civic observation, or photo/video with Nepal..."
            aria-label="Write a post"
            className="w-full text-sm bg-zinc-50/70 border border-zinc-200/90 rounded-xl px-3.5 py-2.5 focus:bg-white focus:border-[#0f294a] focus:ring-2 focus:ring-[#0f294a]/15 focus:outline-none resize-none transition-all"
          />

          {postMediaPreview && (
            <div className="relative rounded-xl overflow-hidden border border-zinc-200 bg-zinc-950/5">
              {postMediaType === 'video' ? (
                <video
                  src={postMediaPreview}
                  controls
                  playsInline
                  className="w-full max-h-72 bg-black"
                />
              ) : (
                <img
                  src={postMediaPreview}
                  alt="Post upload preview"
                  className="w-full max-h-72 object-cover"
                />
              )}
              <button
                type="button"
                onClick={clearPostMedia}
                aria-label="Remove attached media"
                className="absolute top-2 right-2 h-11 w-11 rounded-full bg-zinc-900/75 text-white hover:bg-zinc-900 inline-flex items-center justify-center transition-colors dn-focus-ring"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Hidden media inputs */}
          <input
            ref={postImageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => handleSelectPostMedia('image', e)}
            className="sr-only"
            aria-label="Attach photo to post"
          />
          <input
            ref={postVideoInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            onChange={(e) => handleSelectPostMedia('video', e)}
            className="sr-only"
            aria-label="Attach video to post"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-100">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => postImageInputRef.current?.click()}
                disabled={submitting}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-700 hover:text-[#0f294a] inline-flex items-center gap-1.5 transition-colors dn-focus-ring"
              >
                <ImagePlus className="h-4 w-4" />
                <span>Photo</span>
              </button>
              <button
                type="button"
                onClick={() => postVideoInputRef.current?.click()}
                disabled={submitting}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-700 hover:text-[#0f294a] inline-flex items-center gap-1.5 transition-colors dn-focus-ring"
              >
                <Video className="h-4 w-4" />
                <span>Video</span>
              </button>

              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                aria-label="Post topic"
                className="min-h-[44px] max-w-full min-w-0 text-xs font-medium bg-zinc-50 border border-zinc-200 rounded-xl px-2.5 py-2 text-zinc-700 focus:bg-white focus:border-[#0f294a] focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                aria-label="Post city"
                className="min-h-[44px] max-w-full min-w-0 text-xs font-medium bg-zinc-50 border border-zinc-200 rounded-xl px-2.5 py-2 text-zinc-700 focus:bg-white focus:border-[#0f294a] focus:outline-none"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting || (!postContent.trim() && !postMediaFile)}
              className="min-h-[44px] px-5 py-2 rounded-full bg-[#0f294a] hover:bg-[#173b69] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all disabled:opacity-45 dn-tactile-btn dn-focus-ring"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{submitting ? 'Posting...' : 'Post'}</span>
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handlePublishPoll} className="space-y-3">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask Nepal a poll question..."
            aria-label="Poll question"
            className="w-full min-h-[44px] text-sm font-medium bg-zinc-50/70 border border-zinc-200/90 rounded-xl px-3.5 py-2.5 focus:bg-white focus:border-[#0f294a] focus:ring-2 focus:ring-[#0f294a]/15 focus:outline-none"
          />

          <div className="space-y-2">
            {options.map((opt, idx) => (
              <div
                key={opt.key}
                className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-2 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={opt.text}
                    onChange={(e) =>
                      setOptions((prev) =>
                        prev.map((o, i) => (i === idx ? { ...o, text: e.target.value } : o))
                      )
                    }
                    placeholder={`Option ${idx + 1}`}
                    aria-label={`Poll option ${idx + 1}`}
                    className="flex-1 min-h-[44px] text-sm bg-white border border-zinc-200 rounded-xl px-3 py-2 focus:border-[#0f294a] focus:outline-none"
                  />
                  <label
                    className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-700 hover:text-[#0f294a] inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
                    title="Attach photo to option"
                  >
                    <ImagePlus className="h-4 w-4" />
                    <span className="hidden sm:inline">
                      {opt.imagePreview ? 'Change' : 'Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleOptionImage(idx, e)}
                      className="sr-only"
                    />
                  </label>
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        setOptions((prev) => {
                          if (prev[idx]?.imagePreview) URL.revokeObjectURL(prev[idx].imagePreview);
                          return prev.filter((_, i) => i !== idx);
                        })
                      }
                      aria-label={`Remove option ${idx + 1}`}
                      className="h-11 w-11 shrink-0 inline-flex items-center justify-center text-zinc-400 hover:text-red-600 rounded-xl hover:bg-red-50 dn-focus-ring"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {opt.imagePreview && (
                  <div className="flex items-center gap-2.5">
                    <img
                      src={opt.imagePreview}
                      alt={`Option ${idx + 1} preview`}
                      className="w-20 aspect-[4/3] object-cover rounded-lg border border-zinc-200"
                    />
                    <button
                      type="button"
                      onClick={() => clearOptionImage(idx)}
                      className="min-h-[44px] px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-zinc-600 hover:text-red-600 dn-focus-ring"
                    >
                      Remove photo
                    </button>
                  </div>
                )}

                {opt.imageError && (
                  <p role="alert" className="text-xs font-medium text-red-600">
                    {opt.imageError}
                  </p>
                )}
              </div>
            ))}

            <div className="flex flex-wrap items-center gap-2">
              {options.length < 6 && (
                <button
                  type="button"
                  onClick={() => setOptions((prev) => [...prev, makeOptionRow(prev.length)])}
                  className="min-h-[44px] px-3 py-1.5 rounded-xl border border-dashed border-zinc-300 text-xs font-semibold text-[#0f294a] hover:border-[#0f294a] inline-flex items-center gap-1 dn-focus-ring"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add option</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="min-h-[44px] px-3 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-700 inline-flex items-center gap-1.5 dn-focus-ring"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                <span>{coverPreview ? 'Change cover' : 'Cover photo'}</span>
              </button>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleSelectCover}
                className="sr-only"
              />
            </div>

            {coverPreview && (
              <div className="relative rounded-xl overflow-hidden border border-zinc-200">
                <img
                  src={coverPreview}
                  alt="Cover preview"
                  className="w-full max-h-44 object-cover"
                />
                <button
                  type="button"
                  onClick={clearCover}
                  aria-label="Remove cover photo"
                  className="absolute top-2 right-2 h-10 w-10 rounded-full bg-zinc-900/75 text-white inline-flex items-center justify-center dn-focus-ring"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-100">
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                aria-label="Poll category"
                className="min-h-[44px] max-w-full min-w-0 text-xs font-medium bg-zinc-50 border border-zinc-200 rounded-xl px-2.5 py-2 text-zinc-700"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                aria-label="Poll city"
                className="min-h-[44px] max-w-full min-w-0 text-xs font-medium bg-zinc-50 border border-zinc-200 rounded-xl px-2.5 py-2 text-zinc-700"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <label className="inline-flex items-center gap-1 min-h-[44px] bg-zinc-50 border border-zinc-200 rounded-xl px-2.5">
                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  aria-label="Poll duration"
                  className="text-xs font-medium bg-transparent py-2 text-zinc-700 focus:outline-none"
                >
                  {DURATION_OPTIONS.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </label>

              <select
                value={pollKind}
                onChange={(e) => setPollKind(e.target.value)}
                aria-label="Poll type"
                className="min-h-[44px] max-w-full min-w-0 text-xs font-medium bg-zinc-50 border border-zinc-200 rounded-xl px-2.5 py-2 text-zinc-700"
              >
                <option value="community">Community</option>
                <option value="research">Research</option>
              </select>

              <select
                value={voteVisibility}
                onChange={(e) => setVoteVisibility(e.target.value)}
                aria-label="Vote visibility"
                className="min-h-[44px] max-w-full min-w-0 text-xs font-medium bg-zinc-50 border border-zinc-200 rounded-xl px-2.5 py-2 text-zinc-700"
              >
                <option value="anonymous">Anonymous</option>
                <option value="public_voters">Public Voters</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting || !question.trim()}
              className="min-h-[44px] px-5 py-2 rounded-full bg-[#b91c3c] hover:bg-[#9f1733] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all disabled:opacity-45 dn-tactile-btn dn-focus-ring"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{submitting ? 'Publishing...' : 'Publish poll'}</span>
            </button>
          </div>

          {pollKind === 'research' && (
            <input
              type="text"
              maxLength={400}
              value={methodologyNote}
              onChange={(e) => setMethodologyNote(e.target.value)}
              placeholder="Optional methodology note (audience, framing, limitations)..."
              aria-label="Methodology note"
              className="w-full min-h-[44px] text-xs bg-zinc-50/70 border border-zinc-200 rounded-xl px-3.5 py-2 focus:bg-white focus:border-[#0f294a] focus:outline-none"
            />
          )}
        </form>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
    </section>
  );
}
