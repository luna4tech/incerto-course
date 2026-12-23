import { readFile, mkdir, writeFile } from 'node:fs/promises';

const source = new URL('./tutorial/incerto/', import.meta.url);
const site = new URL('./docs/', import.meta.url);
const lessons = Array.from({ length: 16 }, (_, i) =>
  `lesson-${String(i + 1).padStart(2, '0')}.html`
);
const pages = ['index.html', ...lessons, 'final-task.html'];
const rendered = new Map();

for (const name of pages) {
  const original = await readFile(new URL(name, source), 'utf8');
  // Keep the reading references, but only link the book on the local copy.
  const html = original
    .replace(' · <a href="../../Incerto.pdf#page=2">Open the five-book collection</a>', '')
    .replace(/<a href="\.\.\/\.\.\/Incerto\.pdf#page=\d+">([\s\S]*?)<\/a>/g, '$1')
    .replace('A course in 16 questions · Nassim Nicholas Taleb', 'An independent course on the books of Nassim Nicholas Taleb')
    .replace('Reading links use PDF page numbers in your Random House ebook omnibus.',
      'Optional readings refer to PDF pages in the Random House five-book omnibus. The course works without a copy of the books.');
  if (/\.pdf\b|file:\/\/|localhost|[A-Z]:[\\/]|Open the five-book collection/i.test(html)) {
    throw new Error(`Local reference in ${name}`);
  }
  rendered.set(name, html);
}

for (const [name, html] of rendered) {
  for (const [, href] of html.matchAll(/href="([^"]*)"/g)) {
    const [file, id] = href.split('#');
    const target = rendered.get(file || name);
    if (!target || (id && !target.includes(`id="${id}"`))) {
      throw new Error(`Invalid link from ${name} to ${href}`);
    }
  }
}

await mkdir(site, { recursive: true });
await writeFile(new URL('.nojekyll', site), '');
for (const [name, html] of rendered) {
  await writeFile(new URL(name, site), html);
}
console.log(`Built ${rendered.size} pages in docs/.`);
