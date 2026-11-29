/**
 * The board's newest-posts list comes from the writing app (private repo lucasflatwhite-writing),
 * which publishes its Korean posts as JSON. A production build stops when the list can't be read,
 * so Vercel keeps the previous home page instead of shipping one without it; development and
 * tests use src/data/writing-fixture.json and run offline.
 */
export type WritingPost = { title: string; url: string; date: string };

export const WRITING_POSTS_URL = 'https://lucasflatwhite-writing.vercel.app/writing/posts.json';

const isPost = (value: unknown): value is WritingPost => {
  const entry = value as WritingPost;
  return (
    typeof entry === 'object' &&
    entry !== null &&
    typeof entry.title === 'string' &&
    entry.title.length > 0 &&
    typeof entry.url === 'string' &&
    entry.url.startsWith('https://lucasflatwhite.com/writing/') &&
    typeof entry.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(entry.date)
  );
};

export function parseWritingPosts(json: unknown): WritingPost[] {
  if (!Array.isArray(json)) throw new Error('Bad writing posts: not a list');
  const bad = json.findIndex((entry) => !isPost(entry));
  if (bad >= 0) throw new Error(`Bad writing posts: entry ${bad} is malformed`);
  return json as WritingPost[];
}

export async function loadWritingPosts(opts: { strict: boolean; fixture: WritingPost[]; fetchImpl?: typeof fetch }): Promise<WritingPost[]> {
  const { strict, fixture, fetchImpl = fetch } = opts;
  try {
    const response = await fetchImpl(WRITING_POSTS_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return parseWritingPosts(await response.json());
  } catch (error) {
    if (strict) throw new Error(`Could not load writing posts from ${WRITING_POSTS_URL}: ${(error as Error).message}`);
    return fixture;
  }
}

export function latestWritingPosts(posts: WritingPost[], n = 3): WritingPost[] {
  return [...posts].sort((left, right) => right.date.localeCompare(left.date)).slice(0, n);
}
