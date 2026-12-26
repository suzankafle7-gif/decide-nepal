function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function redirectHtml(targetPath) {
  const safeTarget = escapeHtml(targetPath);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="refresh" content="0;url=${safeTarget}" />
    <title>Decide Nepal</title>
  </head>
  <body>
    <script>window.location.replace(${JSON.stringify(targetPath)});</script>
  </body>
</html>`;
}

export default async function handler(req, res) {
  const id = Array.isArray(req.query?.id) ? req.query.id[0] : req.query?.id;
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');

  if (!id || !supabaseUrl || !supabaseAnonKey) {
    return res.status(200).send(redirectHtml('/'));
  }

  try {
    const endpoint =
      `${supabaseUrl.replace(/\/$/, '')}/rest/v1/polls_with_meta` +
      `?id=eq.${encodeURIComponent(id)}` +
      `&select=id,question,category,city,image_url,vote_count`;

    const response = await fetch(endpoint, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
    });

    if (!response.ok) {
      return res.status(200).send(redirectHtml(`/poll/${encodeURIComponent(id)}`));
    }

    const rows = await response.json();
    const poll = Array.isArray(rows) ? rows[0] : null;

    if (!poll) {
      return res.status(200).send(redirectHtml('/'));
    }

    const targetPath = `/poll/${poll.id}`;
    const title = poll.question || 'Decide Nepal';
    const metaParts = ['Vote now'];
    if (poll.city) metaParts.push(poll.city);
    if (typeof poll.vote_count === 'number') {
      metaParts.push(`${poll.vote_count} ${poll.vote_count === 1 ? 'vote' : 'votes'}`);
    }
    const description = metaParts.join(' · ');

    const safeTitle = escapeHtml(title);
    const safeDescription = escapeHtml(description);
    const safeTarget = escapeHtml(targetPath);
    const safeImage = poll.image_url ? escapeHtml(poll.image_url) : '';
    const twitterCard = poll.image_url ? 'summary_large_image' : 'summary';

    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${safeTitle} | Decide Nepal</title>
    <meta name="description" content="${safeDescription}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Decide Nepal" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDescription}" />
    <meta property="og:url" content="${safeTarget}" />
    ${safeImage ? `<meta property="og:image" content="${safeImage}" />` : ''}
    <meta name="twitter:card" content="${twitterCard}" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDescription}" />
    ${safeImage ? `<meta name="twitter:image" content="${safeImage}" />` : ''}
    <meta http-equiv="refresh" content="0;url=${safeTarget}" />
  </head>
  <body>
    <script>window.location.replace(${JSON.stringify(targetPath)});</script>
  </body>
</html>`;

    return res.status(200).send(html);
  } catch {
    return res.status(200).send(redirectHtml(`/poll/${encodeURIComponent(id)}`));
  }
}
