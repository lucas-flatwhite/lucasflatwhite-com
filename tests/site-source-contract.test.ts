import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const siteLibSource = readFileSync(
  resolve(process.cwd(), 'src/lib/site.ts'),
  'utf8',
);

describe('site library source contract', () => {
  it('derives homepage sections from the canonical site data', () => {
    expect(siteLibSource).toContain('homepageSections');
    expect(siteLibSource).toContain("from '../data/site';");
    expect(siteLibSource).not.toContain("id: 'hero'");
    expect(siteLibSource).not.toContain("id: 'projects'");
    expect(siteLibSource).not.toContain("id: 'links'");
  });
  it('leaves nothing of the retired GitHub Pages mirror', () => {
    expect(existsSync(resolve(process.cwd(), '.github/workflows/deploy-pages.yml'))).toBe(false);
    const config = readFileSync(resolve(process.cwd(), 'astro.config.mjs'), 'utf8');
    expect(config).not.toMatch(/GITHUB_PAGES|github\.io|base:/);
    expect(readFileSync(resolve(process.cwd(), 'src/lib/paths.ts'), 'utf8')).not.toContain('GitHub Pages');
  });
});
