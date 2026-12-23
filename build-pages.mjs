import { readFile, mkdir, writeFile, stat } from 'node:fs/promises';

const source = new URL('./tutorial/incerto/', import.meta.url);
const site = new URL('./docs/', import.meta.url);
const lessons = Array.from({ length: 16 }, (_, i) =>
  `lesson-${String(i + 1).padStart(2, '0')}.html`
);
const pages = ['index.html', ...lessons, 'final-task.html'];
const rendered = new Map();
const videos = new Map([
  ['lesson-01', '2:01'],
  ['lesson-02', '2:12'],
  ['lesson-03', '2:09'],
  ['lesson-04', '2:10'],
  ['lesson-05', '1:26'],
  ['lesson-06', '1:29'],
  ['lesson-07', '1:22'],
  ['lesson-08', '1:30'],
  ['lesson-09', '1:26'],
  ['lesson-10', '1:29'],
  ['lesson-11', '1:33'],
  ['lesson-12', '1:33'],
  ['lesson-13', '1:25'],
  ['lesson-14', '1:16'],
  ['lesson-15', '1:32'],
  ['lesson-16', '1:46'],
]);

// Only published exports live in docs/video. Rebuilding needs no local production files.
async function addVideos(name, html) {
  if (name === 'index.html') {
    for (const [slug, duration] of videos) {
      const entry = new RegExp(`(<li [^>]*id="${slug}"><span class="topic">[^<]+)</span>`);
      if (!entry.test(html)) throw new Error(`Missing course entry for ${slug}`);
      html = html.replace(entry, `$1<a href="${slug}.html#video" class="watch" aria-label="Watch lesson ${Number(slug.slice(-2))}, ${duration}"><span aria-hidden="true">▶</span> Watch · ${duration}</a></span>`);
    }
    return html.replace('</style>', `  section li .topic{display:flex;align-items:center;flex-wrap:wrap;gap:.25rem 1rem;justify-content:space-between}
  .watch{font-size:.9rem;text-decoration:none;font-variant-numeric:tabular-nums}
  .watch span{font-size:.75em}.watch:hover{text-decoration:underline}
  @media print{.watch{display:none}}
</style>`);
  }

  const slug = name.replace(/\.html$/, '');
  if (!videos.has(slug)) return html;
  const base = `video/${slug}`;
  for (const ext of ['mp4', 'webp', 'vtt']) {
    const file = await stat(new URL(`${base}.${ext}`, site));
    if (!file.isFile() || !file.size) throw new Error(`Missing video asset for ${slug}`);
  }
  const vtt = (await readFile(new URL(`${base}.vtt`, site), 'utf8')).replaceAll('\r', '');
  const cues = vtt.trim().split(/\n\n+/).slice(1);
  if (!cues.length) throw new Error(`Missing captions for ${slug}`);
  const transcript = cues.map(cue => {
    const [time, ...lines] = cue.split('\n');
    if (!time.includes(' --> ') || !lines.length) throw new Error(`Invalid caption in ${slug}`);
    return lines.join(' ').replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  });
  const title = html.match(/<div class="label">([^<]+)<\/div>/)[1];
  const player = `<figure id="video">
  <figcaption><strong>${title}</strong> · Video · ${videos.get(slug)}</figcaption>
  <video controls playsinline preload="none" width="1920" height="1080" aria-label="${title}" poster="${base}.webp" src="${base}.mp4">
    <track kind="captions" label="English" srclang="en" src="${base}.vtt" default>
  </video>
  <details><summary>Video transcript</summary>
    ${transcript.map(line => `<p>${line}</p>`).join('\n    ')}
  </details>
</figure>`;
  if (!html.includes('<p class="lead">')) throw new Error(`Missing introduction in ${name}`);
  return html.replace('</style>', `  #video{margin:1.3rem 0 1.6rem;scroll-margin-top:1rem}
  #video figcaption{font-size:.93rem;color:var(--soft);margin-bottom:.55rem}
  #video strong{color:var(--accent)}
  video{display:block;width:100%;height:auto;aspect-ratio:16/9;border-radius:.5rem;outline:1px solid var(--rule)}
  /* Leave room for native controls so captions stay below the diagrams. */
  @supports (height:1cqw){
    #video{container-type:inline-size}
    video:not(:fullscreen){height:calc(56.25cqw + 80px);object-position:center top;background:#102421}
  }
  video:focus-visible{outline:3px solid var(--rust)}
  video::cue{font-size:78%;background:rgba(10,35,30,.94);color:white}
  #video details{border-top:0;border-bottom:1px solid var(--rule)}
  #video summary{font-size:.93rem}
  @media print{#video{display:none}}
</style>`).replace('<p class="lead">', `${player}\n<p class="lead">`);
}

for (const name of pages) {
  const original = await addVideos(name, await readFile(new URL(name, source), 'utf8'));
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
