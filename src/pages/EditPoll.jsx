import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, ImagePlus, Plus, X, AlertCircle, Loader2, Save } from 'lucide-react';
import Layout from '../components/Layout';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES } from '../data/constants';
import {
  normalizePollOptions,
  validatePollImage,
  compressPollImage,
  MAX_OPTION_IMAGE_BYTES,
} from '../lib/pollHelpers';

export default function EditPoll() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [question, setQuestion] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0] || 'Civic & Policy');
  const [city, setCity] = useState('');
  const [options, setOptions] = useState([]);
  const [expiry, setExpiry] = useState('');
  const [pollKind, setPollKind] = useState('community');
  const [voteVisibility, setVoteVisibility] = useState('anonymous');
  const [methodologyNote, setMethodologyNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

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
      setCategory(data.category || CATEGORIES[0] || 'Civic & Policy');
      setCity(data.city || '');
      setExpiry(data.expires_at ? data.expires_at.split('T')[0] : '');
      setPollKind(data.poll_kind === 'research' ? 'research' : 'community');
      setVoteVisibility(data.vote_visibility === 'public_voters' ? 'public_voters' : 'anonymous');
      setMethodologyNote(data.methodology_note || '');
      setOptions(
        normalizePollOptions(data.options).map((opt) => ({
          id: opt.id,
          text: opt.text,
          imageUrl: opt.image_url,
          preview: opt.image_url,
          uploading: false,
        }))
      );
      setLoading(false);
    };
    loadPoll();
  }, [id]);

  const handleOptionImageChange = async (index, file) => {
    if (!file || !user?.id) return;
    setError(null);

    const validationError = validatePollImage(file, MAX_OPTION_IMAGE_BYTES);
    if (validationError) {
      setError(validationError);
      return;
    }

    const preview = URL.createObjectURL(file);
    setOptions((prev) =>
      prev.map((opt, i) => (i === index ? { ...opt, preview, uploading: true } : opt))
    );

    try {
      const { blob, mimeType, ext } = await compressPollImage(file, 1280);
      if (blob.size > MAX_OPTION_IMAGE_BYTES) {
        throw new Error('Processed image exceeds 3 MB.');
      }

      const filePath = `${user.id}/opt-${index}-${Date.now()}.${ext}`;
      const { data, error: uploadError } = await supabase.storage
        .from('poll-media')
        .upload(filePath, blob, { contentType: mimeType, cacheControl: '3600', upsert: false });

      if (uploadError) throw new Error(uploadError.message);

      const { data: urlData } = supabase.storage.from('poll-media').getPublicUrl(data.path);
      setOptions((prev) =>
        prev.map((opt, i) =>
          i === index
            ? { ...opt, imageUrl: urlData.publicUrl, preview: urlData.publicUrl, uploading: false }
            : opt
        )
      );
    } catch (err) {
      setError(`Upload failed: ${err.message}`);
      setOptions((prev) =>
        prev.map((opt, i) => (i === index ? { ...opt, uploading: false } : opt))
      );
    }
  };

  const handleRemoveOptionImage = (index) => {
    setOptions((prev) =>
      prev.map((opt, i) => (i === index ? { ...opt, imageUrl: null, preview: null } : opt))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (options.some((o) => o.uploading)) return;
    setIsSaving(true);
    setError(null);

    const { error: updateError } = await supabase
      .from('polls')
      .update({
        question: question.trim(),
        category,
        city: city.trim() || null,
        expires_at: expiry ? new Date(`${expiry}T23:59:59Z`).toISOString() : null,
        poll_kind: pollKind,
        vote_visibility: voteVisibility,
        methodology_note:
          pollKind === 'research' && methodologyNote.trim()
            ? methodologyNote.trim()
            : null,
        options: options.map((opt, idx) => ({
          id: opt.id || `option-${idx}`,
          text: opt.text.trim(),
          image_url: opt.imageUrl || null,
        })),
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
        <div className="p-5 max-w-2xl mx-auto space-y-4 animate-pulse" aria-label="Loading poll">
          <div className="h-6 w-32 rounded bg-zinc-200" />
          <div className="dn-card p-5 space-y-3">
            <div className="h-24 w-full rounded-xl bg-zinc-100" />
            <div className="h-11 w-full rounded-xl bg-zinc-100" />
            <div className="h-11 w-full rounded-xl bg-zinc-100" />
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-zinc-50/60">
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-zinc-200/80 px-4 py-2.5 flex items-center gap-2">
          <Link
            to={`/poll/${id}`}
            className="h-11 w-11 -ml-2 rounded-full inline-flex items-center justify-center text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors dn-focus-ring"
            aria-label="Back to poll"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-[17px] font-bold text-zinc-900">Edit Poll</h1>
        </div>

        <div className="p-4 max-w-2xl mx-auto">
          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="dn-card p-4 sm:p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Question
                </label>
                <textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  rows="3"
                  required
                  className="w-full p-3 border border-zinc-200 rounded-xl text-sm focus:border-[#526FF0] focus:ring-2 focus:ring-[#526FF0]/15 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 border border-zinc-200 rounded-xl text-sm bg-white focus:border-[#526FF0] focus:outline-none"
                  >
                    {[...new Set([category, ...CATEGORIES].filter(Boolean))].map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    City (optional)
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 border border-zinc-200 rounded-xl text-sm focus:border-[#526FF0] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="dn-card p-4 sm:p-5 space-y-3">
              <label className="block text-xs font-semibold text-zinc-700">Options</label>
              {options.map((opt, index) => (
                <div
                  key={opt.id || index}
                  className="p-2.5 bg-zinc-50/60 border border-zinc-200 rounded-xl space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={opt.text}
                      onChange={(e) =>
                        setOptions(
                          options.map((o, i) =>
                            i === index ? { ...o, text: e.target.value } : o
                          )
                        )
                      }
                      className="flex-1 min-h-[44px] px-3 py-2 bg-white border border-zinc-200 rounded-xl text-sm focus:border-[#526FF0] focus:outline-none"
                      required
                    />
                    <label className="min-h-[44px] cursor-pointer px-3 py-2 bg-white hover:bg-zinc-50 border border-zinc-200 rounded-xl text-xs font-semibold text-zinc-700 inline-flex items-center gap-1.5 shrink-0">
                      <ImagePlus className="h-4 w-4" />
                      <span>
                        {opt.uploading ? 'Uploading...' : opt.imageUrl ? 'Change' : 'Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleOptionImageChange(index, e.target.files?.[0])}
                        className="sr-only"
                      />
                    </label>
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setOptions(options.filter((_, i) => i !== index))}
                        aria-label={`Remove option ${index + 1}`}
                        className="h-11 w-11 shrink-0 inline-flex items-center justify-center text-zinc-400 hover:text-red-600 rounded-xl hover:bg-red-50 dn-focus-ring"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {opt.preview && (
                    <div className="flex items-center gap-3 pt-1">
                      <img
                        src={opt.preview}
                        alt={`Option ${index + 1}`}
                        className="w-24 aspect-[4/3] object-cover rounded-lg border border-zinc-200"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveOptionImage(index)}
                        className="min-h-[44px] px-3 py-1.5 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-zinc-600 hover:text-red-600 hover:bg-red-50 inline-flex items-center gap-1.5 dn-focus-ring"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Remove photo</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {options.length < 6 && (
                <button
                  type="button"
                  onClick={() =>
                    setOptions([
                      ...options,
                      {
                        id: `option-${Date.now()}`,
                        text: '',
                        imageUrl: null,
                        preview: null,
                        uploading: false,
                      },
                    ])
                  }
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-dashed border-zinc-300 text-xs font-semibold text-[#526FF0] hover:border-[#526FF0] inline-flex items-center gap-1.5 dn-focus-ring"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add option</span>
                </button>
              )}
            </div>

            <div className="dn-card p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Poll Type
                  </label>
                  <select
                    value={pollKind}
                    onChange={(e) => setPollKind(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 border border-zinc-200 rounded-xl text-sm bg-white focus:border-[#526FF0] focus:outline-none"
                  >
                    <option value="community">Community</option>
                    <option value="research">Research</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Vote Visibility
                  </label>
                  <select
                    value={voteVisibility}
                    onChange={(e) => setVoteVisibility(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 border border-zinc-200 rounded-xl text-sm bg-white focus:border-[#526FF0] focus:outline-none"
                  >
                    <option value="anonymous">Anonymous</option>
                    <option value="public_voters">Public Voters</option>
                  </select>
                </div>
              </div>

              {pollKind === 'research' && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Methodology Note (optional)
                  </label>
                  <textarea
                    rows="2"
                    maxLength={400}
                    value={methodologyNote}
                    onChange={(e) => setMethodologyNote(e.target.value)}
                    placeholder="Describe target audience or framing notes..."
                    className="w-full p-3 border border-zinc-200 rounded-xl text-sm focus:border-[#526FF0] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Expiry Date (optional)
                </label>
                <input
                  type="date"
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 border border-zinc-200 rounded-xl text-sm focus:border-[#526FF0] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSaving || options.some((o) => o.uploading)}
              className="w-full min-h-[48px] bg-[#526FF0] hover:bg-[#3F5CE0] text-white py-3 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 dn-tactile-btn dn-focus-ring"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}
