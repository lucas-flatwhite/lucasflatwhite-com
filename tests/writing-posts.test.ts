import { describe, expect, it } from 'vitest';
import { latestWritingPosts, loadWritingPosts, parseWritingPosts, WRITING_POSTS_URL, type WritingPost } from '../src/lib/writing-posts';

const post = (date: string, slug = date): WritingPost => ({ title: `Post ${slug}`, url: `https://lucasflatwhite.com/writing/${slug}/`, date });
const fixture = [post('2026-01-01', 'fixture')];
const respond = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;

describe('parseWritingPosts', () => {
  it('accepts the writing app posts.json shape', () => {
    expect(parseWritingPosts([post('2026-12-03')])).toEqual([post('2026-12-03')]);
    expect(parseWritingPosts([])).toEqual([]);
  });

  it('rejects anything else', () => {
    expect(() => parseWritingPosts({ posts: [] })).toThrow('Bad writing posts');
    expect(() => parseWritingPosts([{ ...post('2026-12-03'), title: '' }])).toThrow('Bad writing posts');
    expect(() => parseWritingPosts([{ ...post('2026-12-03'), url: 'https://lucasflatwhite-writing.vercel.app/writing/a/' }])).toThrow('Bad writing posts');
    expect(() => parseWritingPosts([{ ...post('2026-12-03'), date: '2026-1-3' }])).toThrow('Bad writing posts');
  });
});

describe('loadWritingPosts', () => {
  it('reads the live list', async () => {
    await expect(loadWritingPosts({ strict: true, fixture, fetchImpl: respond(200, [post('2026-12-03')]) })).resolves.toEqual([post('2026-12-03')]);
  });

  it('stops a production build when the list cannot be read', async () => {
    await expect(loadWritingPosts({ strict: true, fixture, fetchImpl: respond(500, 'down') })).rejects.toThrow(WRITING_POSTS_URL);
    const offline = (async () => { throw new Error('getaddrinfo ENOTFOUND'); }) as typeof fetch;
    await expect(loadWritingPosts({ strict: true, fixture, fetchImpl: offline })).rejects.toThrow('ENOTFOUND');
    await expect(loadWritingPosts({ strict: true, fixture, fetchImpl: respond(200, { nope: true }) })).rejects.toThrow('Could not load writing posts');
  });

  it('falls back to the fixture in development and tests', async () => {
    await expect(loadWritingPosts({ strict: false, fixture, fetchImpl: respond(500, 'down') })).resolves.toEqual(fixture);
    const offline = (async () => { throw new Error('offline'); }) as typeof fetch;
    await expect(loadWritingPosts({ strict: false, fixture, fetchImpl: offline })).resolves.toEqual(fixture);
  });
});

describe('latestWritingPosts', () => {
  it('keeps the three newest, newest first', () => {
    const posts = [post('2026-11-08'), post('2026-12-03'), post('2026-10-24'), post('2026-11-21')];
    expect(latestWritingPosts(posts).map((entry) => entry.date)).toEqual(['2026-12-03', '2026-11-21', '2026-11-08']);
  });
});
