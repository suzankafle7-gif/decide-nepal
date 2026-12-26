export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return res.status(500).json({ error: 'Supabase environment variables are missing' });
  }

  const rawLimit = Number.parseInt(String(req.query?.limit ?? '20'), 10);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 20;
  const category = typeof req.query?.category === 'string' ? req.query.category.trim() : '';
  const city = typeof req.query?.city === 'string' ? req.query.city.trim() : '';

  const params = new URLSearchParams({
    select: 'id,question,category,city,options,image_url,vote_count,likes,share_count,created_at,expires_at,is_closed,is_expired',
    order: 'created_at.desc',
    limit: String(limit),
  });

  if (category && category.toLowerCase() !== 'all') {
    params.set('category', `eq.${category}`);
  }
  if (city && city.toLowerCase() !== 'all') {
    params.set('city', `eq.${city}`);
  }

  try {
    const endpoint = `${supabaseUrl.replace(/\/$/, '')}/rest/v1/polls_with_meta?${params.toString()}`;
    const response = await fetch(endpoint, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: 'Failed to fetch polls' });
    }

    const polls = await response.json();

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');

    return res.status(200).json({
      count: Array.isArray(polls) ? polls.length : 0,
      polls: Array.isArray(polls) ? polls : [],
    });
  } catch {
    return res.status(500).json({ error: 'Unexpected server error' });
  }
}
