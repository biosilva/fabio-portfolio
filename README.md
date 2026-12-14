# fabio-portfolio

Source code for **[fabiosilva.design](https://www.fabiosilva.design)**, Fábio Silva’s product design portfolio, rebuilt in code from the Framer site.

Built with [Astro](https://astro.build). Pages are plain HTML and CSS. The only JavaScript is for the animated demos and slideshows in the case studies (small React components that load when they scroll into view). Images are converted to responsive WebP at build time.

## Run it locally

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev
```

Then open <http://localhost:4321>. Edits reload the page instantly.

| Command           | What it does                                  |
| ----------------- | --------------------------------------------- |
| `npm run dev`     | Start the local dev server with live reload   |
| `npm run build`   | Build the production site into `dist/`        |
| `npm run preview` | Serve the production build locally to test it |

## Pages

| URL                           | File                                           |
| ----------------------------- | ---------------------------------------------- |
| `/`                           | `src/pages/index.astro`                        |
| `/work`                       | `src/pages/work.astro`                         |
| `/about`                      | `src/pages/about.astro`                        |
| `/redesign_tw`                | `src/pages/redesign_tw.astro`                  |
| `/trading_workbench`          | `src/pages/trading_workbench.astro`            |
| `/bankingsuite_elounge`       | `src/pages/bankingsuite_elounge.astro`         |
| `/vested_benefits_onboarding` | `src/pages/vested_benefits_onboarding.astro`   |
| `/3a_retirement`              | `src/pages/3a_retirement.astro`                |
| `/pipe_design_system`         | `src/pages/pipe_design_system.astro`           |
| `/migrolino`                  | `src/pages/migrolino.astro`                    |
| `/doorz`                      | `src/pages/doorz.astro`                        |
| 404                           | `src/pages/404.astro`                          |

The URLs match the Framer site, so links already shared keep working. `/cv`, `/portfolio` and `/home-v2` redirect to `/about`, `/work` and `/`.

## Project structure

```
src/
├── assets/images/    Screenshots, one folder per case study (optimised at build time)
├── components/       Building blocks: Figure, DetailRow, StepCard, ProjectCard, Contact…
│   └── demos/        Animated demos and the slideshow (React, ported from Framer)
├── data/             projects.ts (case-study cards) and site.ts (email, LinkedIn, CV link)
├── layouts/          Page shell: <head>, SEO tags, navigation
├── pages/            One file per URL
└── styles/           global.css (fonts, colours, text styles), diagrams.css
public/               Served as-is: fonts, favicon, social image, demo images
netlify.toml          Netlify build settings, caching and redirects
```

### Common edits

- **Change copy:** edit the text in the page file under `src/pages/`.
- **Change your email, LinkedIn or CV link:** `src/data/site.ts`.
- **Change a card on Home/Work:** `src/data/projects.ts`.
- **Replace an image:** drop the new file over the old one in `src/assets/images/…` (same name).
- **Colours and text styles:** the tokens at the top of `src/styles/global.css`. They use the same names as the Framer styles (Display, Title, Heading M, Body, Caption…).
- **Phone-only / wide-only content:** add `class="phone-only"` or `class="wide-only"` (breakpoint 810px, as in Framer).

## Fonts

The site uses **ABC Marist** (headings) and **ABC Diatype** (body) from Dinamo, self-hosted in `public/fonts/`. These are the **trial** versions that were used on Framer. Before relying on them long term, buy web licences at [abcdinamo.com](https://abcdinamo.com) and replace the files in `public/fonts/` with the licensed ones, keeping the same file names.

The True Wealth demos use DIN Next (`public/fonts/din-next-tw-*.woff2`), the font of the True Wealth app.

## Deploying

The site is hosted on [Netlify](https://www.netlify.com), connected to this repo. Settings live in `netlify.toml` (build command `npm run build`, publish folder `dist`), so every push to `main` deploys automatically and every pull request gets a preview link.

GitHub Actions (`.github/workflows/build.yml`) also builds every push, so a broken build shows up right away.
