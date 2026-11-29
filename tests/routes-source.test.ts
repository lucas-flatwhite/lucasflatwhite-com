import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const landing = read('src/components/HomeBoard.astro');
const page = read('src/pages/index.astro');
const vercel = JSON.parse(read('vercel.json'));

// Resolve this config's literal and :path* rules in declaration order.
function destinationFor(path: string): string | undefined {
  for (const rule of vercel.rewrites) {
    const match = path.match(new RegExp(`^${rule.source.replace(':path*', '(.*)')}$`));
    if (match) return rule.destination.replace(':path*', match[1] ?? '');
  }
}

describe('route source contract', () => {
  it('inherits the upstream release cache policy instead of caching every response', () => {
    expect((vercel.headers ?? []).filter((rule: { source: string }) => rule.source.startsWith('/arcade/suika/releases'))).toEqual([]);
    expect((vercel.headers ?? []).filter((rule: { source: string }) => rule.source.startsWith('/terrarium'))).toEqual([]);
  });
  it('lets the arcade read the command menu from its own deployment too', () => {
    expect(vercel.headers).toContainEqual({
      source: '/commands.json',
      headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }],
    });
    expect(existsSync(resolve(process.cwd(), 'src/pages/commands.json.ts'))).toBe(true);
  });
  it('normalizes the Suika entry to a directory so Godot asset URLs resolve below it', () => {
    expect(vercel.redirects).toContainEqual({source: '/arcade/suika', destination: '/arcade/suika/', permanent: true});
  });

  it.each(['', 'index.js', 'index.wasm', 'index.pck', 'loader-duck.webp', 'mushies.webmanifest', 'assets/share/og.png'])(
    'sends Suika %s to its own deployment before any Arcade wildcard', (asset) => {
      expect(destinationFor(`/arcade/suika/${asset}`)).toBe(`https://suika-balls.vercel.app/${asset || 'index.html'}`);
    },
  );

  it('normalizes the terrarium entry to a directory so Vite relative asset URLs resolve below it', () => {
    expect(vercel.redirects).toContainEqual({ source: '/terrarium', destination: '/terrarium/', permanent: true });
  });

  it.each(['', 'assets/index.js', 'manifest.webmanifest', 'og.png'])(
    'sends terrarium %s to its own deployment', (asset) => {
      expect(destinationFor(`/terrarium/${asset}`)).toBe(`https://terrarium-umber-alpha.vercel.app/${asset || 'index.html'}`);
    },
  );

  it('preserves the existing lobby, Snake and timeline destinations', () => {
    expect(destinationFor('/arcade/')).toBe('https://flatwhite-arcade.vercel.app/arcade/index.html');
    expect(destinationFor('/arcade/snake/')).toBe('https://flatwhite-arcade.vercel.app/arcade/snake/index.html');
    expect(destinationFor('/arcade/assets/snake.js')).toBe('https://flatwhite-arcade.vercel.app/arcade/assets/snake.js');
    expect(destinationFor('/ai-timeline-log/')).toBe('https://ai-timeline-log.vercel.app/ai-timeline-log/index.html');
  });
  it('sends the old English timeline addresses to the timeline base, where English now lives', () => {
    // Redirects run before rewrites, so /en/ links never reach the timeline project as /en/index.html.
    // /en/:path* does not match an empty path, so the bare /en/ needs its own rule, first.
    expect(vercel.redirects[0]).toEqual({source: '/ai-timeline-log/en/', destination: '/ai-timeline-log/', permanent: true});
    expect(vercel.redirects).toContainEqual({source: '/ai-timeline-log/en', destination: '/ai-timeline-log/', permanent: true});
    expect(vercel.redirects).toContainEqual({source: '/ai-timeline-log/en/:path*', destination: '/ai-timeline-log/:path*', permanent: true});
    expect(destinationFor('/ai-timeline-log/ko/')).toBe('https://ai-timeline-log.vercel.app/ai-timeline-log/ko/index.html');
    expect(destinationFor('/ai-timeline-log/ko/feed.xml')).toBe('https://ai-timeline-log.vercel.app/ai-timeline-log/ko/feed.xml');
  });
  it('gives the timeline pages one address each, with the trailing slash their canonical uses', () => {
    // Without these, /ai-timeline-log and /ai-timeline-log/ko also answer 200 through the :path* rewrite
    expect(vercel.redirects).toContainEqual({source: '/ai-timeline-log', destination: '/ai-timeline-log/', permanent: true});
    expect(vercel.redirects).toContainEqual({source: '/ai-timeline-log/ko', destination: '/ai-timeline-log/ko/', permanent: true});
  });
  it('draws the arcade card without model codes, as the lobby does', () => {
    expect(read('src/components/ArcadeHandheld.astro')).not.toMatch(/FA-\d/);
  });
  it('sends the board to the arcade lobby and leaves /play behind', () => {
    expect(existsSync(resolve(process.cwd(), 'src/pages/play'))).toBe(false);
    expect(landing).toContain("const arcadeHref = withBase('arcade/');");
    expect(vercel.redirects.filter((redirect: { source: string }) => redirect.source.startsWith('/play'))).toEqual([]);
    expect(vercel.rewrites).toEqual(
      expect.arrayContaining([
        { source: '/arcade/', destination: 'https://flatwhite-arcade.vercel.app/arcade/index.html' },
        { source: '/arcade/:path*', destination: 'https://flatwhite-arcade.vercel.app/arcade/:path*' },
      ]),
    );
  });

  it('builds the landing as the paper board', () => {
    expect(landing).not.toContain('SnakeExperience');
    expect(landing).not.toContain('mountSpecimen');
    expect(landing).not.toContain('mountPlayBand');
    expect(landing).not.toContain('type-case');
    expect(landing).not.toContain('id="play"');
    expect(landing).not.toContain('field-canvas');
    expect(landing).not.toContain('Every line of moving text is laid out with pretext.');
    expect(landing).toContain('id="top"');
    expect(landing).toContain('id="work"');
    expect(landing).toContain('class="colophon"');
    expect(landing).toContain('<SiteHeader');
    expect(landing).toContain('<CommandPalette />');
    expect(page).toContain('themeColor="#fafafa"');
    expect(page).toContain('<HomeBoard />');
    expect(landing).toContain('<ArcadeHandheld />');
    expect(landing).not.toContain('view-transition-name');
    expect(page).not.toContain('view-transition-name');
  });

  it('keeps the name as real text', () => {
    expect(landing).toContain('<h1 id="name"');
    expect(landing).toContain('lang="ko"');
    expect(landing).toContain('data-name-letter');
  });

  it('sends the QR on my card, /HI, and the bare /hi to the /hi/ page', () => {
    expect(vercel.redirects).toContainEqual({ source: '/HI', destination: '/hi/', permanent: true });
    expect(vercel.redirects).toContainEqual({ source: '/hi', destination: '/hi/', permanent: true });
    // A permanent redirect away from /hi/ would be remembered, and the intro never seen.
    expect(vercel.redirects.filter((redirect: { source: string }) => redirect.source === '/hi/')).toEqual([]);
  });

  it('draws the board at /hi/, kept out of search, with the homepage as its canonical', () => {
    const hi = read('src/pages/hi/index.astro');
    const layout = read('src/layouts/BaseLayout.astro');

    expect(hi).toContain('<HomeBoard />');
    expect(hi).toContain('noindex');
    expect(hi).toContain('canonicalPath={withBase()}');
    expect(layout).toContain('<meta name="robots" content="noindex" />');
    expect(layout).toMatch(/new URL\(canonicalPath, Astro\.site\)/);
  });
  it('serves the writing app at /writing/ from its public production domain', () => {
    expect(vercel.redirects).toContainEqual({ source: '/writing', destination: '/writing/', permanent: true });
    expect(destinationFor('/writing/')).toBe('https://lucasflatwhite-writing.vercel.app/writing/index.html');
    expect(destinationFor('/writing/some-post/')).toBe('https://lucasflatwhite-writing.vercel.app/writing/some-post/index.html');
    expect(destinationFor('/writing/og/some-post.png')).toBe('https://lucasflatwhite-writing.vercel.app/writing/og/some-post.png');
    expect(destinationFor('/writing/posts.json')).toBe('https://lucasflatwhite-writing.vercel.app/writing/posts.json');
  });

  it('points crawlers at the writing sitemap', () => {
    const robots = read('public/robots.txt');
    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).toMatch(/^Allow: \/$/m);
    expect(robots).toMatch(/^Sitemap: https:\/\/lucasflatwhite\.com\/writing\/sitemap-index\.xml$/m);
  });
});
