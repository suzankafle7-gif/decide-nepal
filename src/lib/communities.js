import { CATEGORIES, CITIES } from '../data/constants';

export function slugifyCommunity(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const TOPIC_DESCRIPTIONS = {
  'Civic & Policy': 'Public infrastructure, local governance, urban planning, and civic priorities.',
  Politics: 'National and provincial debates, policy choices, and democratic dialogue.',
  'Tech & IT': 'Software, startups, AI, connectivity, and digital life across Nepal and beyond.',
  Food: 'Local eateries, street food debates, coffee spots, and culinary favorites.',
  Travel: 'Treks, weekend getaways, highways, and regional travel tips.',
  Education: 'Schools, universities, exams, scholarships, and career readiness.',
  Lifestyle: 'Daily life, culture, habits, and community perspectives.',
  Sports: 'Cricket, football, local tournaments, and national athletics.',
  Entertainment: 'Movies, music, creators, festivals, and pop culture.',
  Business: 'Entrepreneurship, markets, personal finance, and workplace trends.',
  Other: 'Open questions and everyday topics from the community.',
};

export function getTopicCommunities() {
  return CATEGORIES.map((name) => ({
    slug: slugifyCommunity(name),
    name,
    kind: 'topic',
    description:
      TOPIC_DESCRIPTIONS[name] || `Polls and discussions around ${name}.`,
  }));
}

export function getCityCommunities() {
  return CITIES.filter((c) => c !== 'All Nepal').map((name) => ({
    slug: `city-${slugifyCommunity(name)}`,
    name,
    kind: 'city',
    description: `Local polls, neighborhood updates, and civic voices from ${name}.`,
  }));
}

export function findCommunityBySlug(slug) {
  const normalized = String(slug || '').trim().toLowerCase();
  const all = [...getTopicCommunities(), ...getCityCommunities()];
  const exact = all.find((c) => c.slug === normalized);
  if (exact) return exact;

  // Allow matching unprefixed city slugs too
  const cityMatch = getCityCommunities().find(
    (c) => slugifyCommunity(c.name) === normalized
  );
  if (cityMatch) return cityMatch;

  return null;
}
