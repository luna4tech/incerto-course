# Incerto in 16 questions

An independent, beginner-friendly course on Nassim Nicholas Taleb’s five *Incerto* books. Follow a baker deciding whether to expand her shop. Try the interactive examples and compare your reasoning with the worked solutions.

[Open the course](https://luna4tech.github.io/incerto-course/) · [Start Lesson 1](https://luna4tech.github.io/incerto-course/lesson-01.html) · [Try the final case](https://luna4tech.github.io/incerto-course/final-task.html)

All 16 lessons include narrated videos, English captions and expandable transcripts. Use the **Watch** link next to any video on the [course index](https://luna4tech.github.io/incerto-course/) to jump straight to the player.

## Read offline

Open `docs/index.html` directly in a browser. No server or installation is required. The books are not included. Page references use the Random House five-book ebook omnibus and may vary between editions.

## Update the course

Edit the HTML files in `tutorial/incerto/`. This source version supports an optional local copy of `Incerto.pdf` at the project root. The book stays outside version control.

Run `node build-pages.mjs` to regenerate `docs/` and check the internal links. The script converts local book links to plain reading references. Commit both the source and the updated pages. GitHub Pages publishes `docs/` from the `main` branch.

For a video update, replace the matching MP4, WebVTT captions and WebP poster in `docs/video/`, then check the duration in `build-pages.mjs`. The build adds the player and generates the transcript from the captions. Keep production files local.
