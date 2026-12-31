import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Stack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import Layout from '../components/Layout';
import PostCard from '../components/PostCard';
import { supabase } from '../lib/supabaseClient';

function RouterLink({ href, ...props }) {
  return <Link to={href} {...props} />;
}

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
      <div className="min-h-screen bg-white dark:bg-[#0B1120]">
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-slate-200/85 dark:border-slate-800/90 px-4 py-2.5 flex items-center gap-2">
          <Link
            to="/"
            className="h-11 w-11 -ml-2 rounded-full inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#1E293B] dark:hover:text-white transition-colors dn-focus-ring"
            aria-label="Back to feed"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="font-display text-[17px] font-extrabold text-[#1E293B] dark:text-white">
            Post
          </h1>
        </div>

        <div className="p-4">
          {loading ? (
            <div className="dn-card p-5 space-y-3" aria-label="Loading post">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full dn-skeleton" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-32 dn-skeleton" />
                  <div className="h-2.5 w-20 dn-skeleton" />
                </div>
              </div>
              <div className="h-4 w-full dn-skeleton" />
              <div className="h-4 w-3/4 dn-skeleton" />
            </div>
          ) : error || !post ? (
            <div role="alert">
              <Card padding={8}>
                <Stack gap={4} align="center">
                  <AlertCircle className="h-6 w-6 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                  <Text color="primary" justify="center">
                    {error || 'Post not found'}
                  </Text>
                  <Button as={RouterLink} href="/" label="Back to feed" variant="primary" />
                </Stack>
              </Card>
            </div>
          ) : (
            <PostCard
              post={post}
              variant="card"
              defaultShowComments
              onDelete={() => navigate('/')}
            />
          )}
        </div>
      </div>
    </Layout>
  );
}
