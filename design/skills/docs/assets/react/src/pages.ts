import { chapters, site } from '../docs.config.ts';

const files = import.meta.glob<string>('../docs/*.md', {
  eager: true,
  import: 'default',
  query: '?raw',
});
const slugs = chapters.flatMap((chapter) => chapter.slugs);
if (slugs[0] !== 'index') {
  throw new Error('Start the first chapter in docs.config.ts with index.');
}

export const siteUrl = site.url.replace(/\/$/, '');
const base = new URL(siteUrl).pathname.replace(/\/$/, '');
const pageHref = (slug: string) => base + (slug === 'index' ? '/' : `/${slug}/`);

export function parsePage(slug: string) {
  const source = files[`../docs/${slug}.md`] ?? '';
  const match = /^---\r?\ndescription: (['"]?)(.+)\1\r?\n---\s+# (.+)\r?\n/.exec(source);
  if (!match) {
    throw new Error(`Start docs/${slug}.md with a description and a title.`);
  }
  const [header, , description, title] = match;
  return { description, markdown: source.slice(header.length).trim(), title };
}

export function resolveLinks(
  markdown: string,
  toPage: (slug: string) => string,
  root: string,
): string {
  return markdown.replaceAll(
    /^(`{3,})[^]*?^\1$|`[^`\n]+`|\]\((?:(?:\.\/)?([^\s#/:)][^\s#:)]*)\.md(?=[\s#)])|\/)/gm,
    (match, _, slug?: string) => {
      if (match.startsWith('`')) {
        return match;
      }
      if (slug && !slugs.includes(slug)) {
        throw new Error(`Link to unknown page ${slug}.md`);
      }
      return '](' + (slug ? toPage(slug) : root + '/');
    },
  );
}

function splitSections(markdown: string) {
  const headings = [...markdown.matchAll(/^(`{3,})[^]*?^\1$|^(#{2,3}) (.+)$/gm)].filter(
    (match) => match[2],
  );
  const seen = new Map<string, number>();
  const sections = headings.map((heading, index) => {
    const label = heading[3].replaceAll('`', '').trim();
    const name = label
      .toLowerCase()
      .replaceAll(/[^\p{L}\p{M}\p{N}_ -]/gu, '')
      .replaceAll(' ', '-');
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    return {
      body: markdown.slice(heading.index + heading[0].length, headings[index + 1]?.index).trim(),
      id: count ? name + '-' + count : name,
      label,
      level: heading[2].length,
    };
  });
  return { intro: markdown.slice(0, headings[0]?.index).trim(), sections };
}

export const pages = slugs.map((slug) => {
  const { description, markdown, title } = parsePage(slug);
  return {
    description,
    href: pageHref(slug),
    slug,
    title,
    ...splitSections(resolveLinks(markdown, pageHref, base)),
  };
});

export type Page = (typeof pages)[number];
