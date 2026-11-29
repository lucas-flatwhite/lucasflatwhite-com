import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const board = read('src/components/HomeBoard.astro');
const css = read('src/styles/landing.css');
const block = (selector: string) => {
  const start = css.indexOf(selector);
  return start < 0 ? '' : css.slice(start, css.indexOf('}', start) + 1);
};

describe('the newest posts on the board', () => {
  it('reads three posts, strictly only in production builds', () => {
    expect(board).toMatch(/latestWritingPosts\(\s*await loadWritingPosts\(\{ strict: import\.meta\.env\.PROD, fixture: writingFixture \}\),\s*3,?\s*\)/);
  });

  it('sits under the profile links, before the photos, and only when there are posts', () => {
    const links = board.indexOf('class="name-links"');
    const section = board.indexOf('<section class="board-writing"');
    expect(section).toBeGreaterThan(links);
    expect(section).toBeLessThan(board.indexOf('<BoardPhotos'));
    expect(board.slice(section - 60, section)).toContain('{writing.length > 0 && (');
  });

  it('lists each title with its date and links to all writing', () => {
    expect(board).toMatch(/<h2[^>]*>Writing<\/h2>/);
    expect(board).toContain('<a href={post.url}><span class="hl">{post.title}</span></a>');
    expect(board).toContain('<time datetime={post.date}>');
    expect(board).toMatch(/<a class="board-writing-all" href=\{withBase\('writing\/'\)\}>All writing →<\/a>/);
  });

  it('sets the dates in the dim ink token, which holds AA contrast on paper', () => {
    expect(block('.board-writing-list time {')).toContain('color: var(--ink-dim);');
  });

  it('only draws the crema highlighter on hover and focus, instantly with reduced motion', () => {
    expect(block('.board-writing .hl {')).toContain('transition: background-size var(--dur-long) var(--ease-out);');
    expect(css).toMatch(/\.board-writing a:hover \.hl,\s*\.board-writing a:focus-visible \.hl \{\s*background-size: 100% 0\.5em;/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.board-writing \.hl \{\s*transition: none;/);
    const rules = css.match(/\.board-writing[^{]*\{[^}]*\}/g) ?? [];
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) expect(rule).not.toMatch(/transform|box-shadow/);
  });
});
