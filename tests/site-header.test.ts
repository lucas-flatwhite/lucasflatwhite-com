import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const header = read('src/components/SiteHeader.astro');

describe('the top bar', () => {
  it('ships the Phosphor article glyph for the Writing button', () => {
    expect(read('src/lib/icons.ts')).toContain('article: { regular: articleRegular, bold: articleBold }');
  });

  it('puts Writing before Card', () => {
    const writing = header.indexOf(`<a class="card-trigger glyph-host" href={withBase('writing/')}>`);
    expect(writing).toBeGreaterThan(-1);
    expect(header.slice(writing, writing + 160)).toContain('<Glyph icon="article" />Writing');
    expect(writing).toBeLessThan(header.indexOf('data-card-open'));
  });

  it('hides the handle from sight on phones but keeps it as the home link name for screen readers', () => {
    expect(header).toContain('<span class="topbar-handle">{siteProfile.handle}</span>');
    const phone = header.slice(header.indexOf('@media (max-width: 480px)'));
    const rule = phone.slice(phone.indexOf('.topbar-handle'), phone.indexOf('}', phone.indexOf('.topbar-handle')) + 1);
    expect(rule).not.toContain('display: none');
    expect(rule).toContain('clip: rect(0, 0, 0, 0)');
    expect(rule).toContain('position: absolute');
  });
});
