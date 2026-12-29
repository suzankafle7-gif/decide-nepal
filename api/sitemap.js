const BASE_URL = 'https://decide-nepal.vercel.app';

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildUrlEntry(loc, lastmod, changefreq = 'daily', priority = '0.7') {
  return `  <url>
    <loc>${escapeXml(loc)}</loc>
    ${lastmod ? `<lastmod>${escapeXml(lastmod)}</lastmod>` : ''}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
}

export default async function handler(req, res) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;
  const today = new Date().toISOString().split('T')[0];

  const entries = [
    buildUrlEntry(`${BASE_URL}/`, today, 'hourly', '1.0'),
    buildUrlEntry(`${BASE_URL}/about`, today, 'monthly', '0.5'),
    buildUrlEntry(`${BASE_URL}/privacy`, today, 'monthly', '0.4'),
    buildUrlEntry(`${BASE_URL}/terms`, today, 'monthly', '0.4'),
    buildUrlEntry(`${BASE_URL}/guidelines`, today, 'monthly', '0.5'),
  ];

  if (supabaseUrl && supabaseAnonKey) {
    try {
      const endpoint =
        `${supabaseUrl.replace(/\/$/, '')}/rest/v1/polls_with_meta` +
        `?select=id,created_at&order=created_at.desc&limit=500`;

      const response = await fetch(endpoint, {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
      });

      if (response.ok) {
        const polls = await response.json();
        if (Array.isArray(polls)) {
          for (const poll of polls) {
            if (!poll?.id) continue;
            const lastmod = poll.created_at
              ? new Date(poll.created_at).toISOString().split('T')[0]
              : today;
            entries.push(
              buildUrlEntry(`${BASE_URL}/poll/${poll.id}`, lastmod, 'daily', '0.8')
            );
          }
        }
      }
    } catch {
      // Fall back cleanly to static URLs if Supabase fetch fails
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return res.status(200).send(xml);
}
