const BASE_URL = 'https://decide-nepal.vercel.app';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default async function handler(req, res) {
  const id = typeof req.query?.id === 'string' ? req.query.id.trim() : '';
  const pollUrl = id ? `${BASE_URL}/poll/${encodeURIComponent(id)}` : `${BASE_URL}/`;

  let title = 'Decide Nepal';
  let description = 'Vote on community polls across Nepal.';
  let imageUrl = `${BASE_URL}/og-default.png`;

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (id && supabaseUrl && supabaseAnonKey) {
    try {
      const endpoint =
        `${supabaseUrl.replace(/\/$/, '')}/rest/v1/polls_with_meta` +
        `?id=eq.${encodeURIComponent(id)}&select=id,question,category,city,image_url,vote_count&limit=1`;

      const response = await fetch(endpoint, {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
      });

      if (response.ok) {
        const rows = await response.json();
        const poll = Array.isArray(rows) ? rows[0] : null;
        if (poll) {
          title = poll.question || title;
          const metaParts = [];
          if (poll.category) metaParts.push(poll.category);
          if (poll.city) metaParts.push(poll.city);
          if (typeof poll.vote_count === 'number') {
            metaParts.push(`${poll.vote_count} vote${poll.vote_count === 1 ? '' : 's'}`);
          }
          description = metaParts.length > 0 ? `${metaParts.join(' • ')} — Vote on Decide Nepal` : description;
          if (poll.image_url) {
            imageUrl = poll.image_url.startsWith('http')
              ? poll.image_url
              : `${BASE_URL}${poll.image_url.startsWith('/') ? '' : '/'}${poll.image_url}`;
          }
        }
      }
    } catch {
      // Fall back to default meta tags if Supabase fetch fails
    }
  }

  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  const safeImage = escapeHtml(imageUrl);
  const safeUrl = escapeHtml(pollUrl);

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle} | Decide Nepal</title>
    <meta name="description" content="${safeDescription}" />
    <link rel="canonical" href="${safeUrl}" />

    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Decide Nepal" />
    <meta property="og:url" content="${safeUrl}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDescription}" />
    <meta property="og:image" content="${safeImage}" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:url" content="${safeUrl}" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDescription}" />
    <meta name="twitter:image" content="${safeImage}" />
  </head>
  <body>
    <p><a href="${safeUrl}">${safeTitle}</a></p>
  </body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  return res.status(200).send(html);
}
