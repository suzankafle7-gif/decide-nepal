import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import Layout from '../components/Layout';
import PostCard from '../components/PostCard';
import { supabase } from '../lib/supabaseClient';

export default function PostDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadPost = async () => {
      setLoading(true);
      setError('');

      const { data, error: fetchError } = await supabase
        .from('posts')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (cancelled) return;
      if (fetchError || !data) {
        setError(fetchError?.message || 'Post not found.');
        setPost(null);
      } else {
        setPost(data);
      }
      setLoading(false);
    };

    loadPost();
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <Layout>
      <div className="min-h-screen bg-zinc-50/70">
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-zinc-200/80 px-4 py-2.5 flex items-center gap-2">
          <Link
            to="/"
            className="h-11 w-11 -ml-2 rounded-full inline-flex items-center justify-center text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors dn-focus-ring"
            aria-label="Back to feed"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-[17px] font-bold text-zinc-900">Post</h1>
        </div>

        <div className="p-4">
          {loading ? (
            <div className="dn-card p-5 space-y-3 animate-pulse" aria-label="Loading post">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-zinc-200" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-32 rounded bg-zinc-200" />
                  <div className="h-2.5 w-20 rounded bg-zinc-100" />
                </div>
              </div>
              <div className="h-4 w-full rounded bg-zinc-200" />
              <div className="h-4 w-3/4 rounded bg-zinc-100" />
            </div>
          ) : error || !post ? (
            <div
              role="alert"
              className="dn-card p-8 text-center space-y-3"
            >
              <AlertCircle className="h-6 w-6 text-red-500 mx-auto" />
              <p className="text-sm font-medium text-zinc-800">{error || 'Post not found.'}</p>
              <Link
                to="/"
                className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#0f294a] text-white text-xs font-semibold inline-flex items-center dn-focus-ring"
              >
                Back to Feed
              </Link>
            </div>
          ) : (
            <PostCard
              post={post}
              defaultShowComments
              onDelete={() => navigate('/')}
            />
          )}
        </div>
      </div>
    </Layout>
  );
}
