# Lau Joo Ming, portfolio

A portfolio that plays like one long film. Scrolling moves the day from golden hour, through the
night, to sunrise, and each part of the day holds one section: story, career, projects, skills and
contact.

Built with Next.js (static), TypeScript, Tailwind CSS, Motion, three.js and a few hand-written
WebGL shaders.

## Run it

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command             | What it does                     |
| ------------------- | -------------------------------- |
| `npm run build`     | Makes the production build       |
| `npm start`         | Serves that build                |
| `npm run lint`      | Checks the code with ESLint      |
| `npm run typecheck` | Checks the types                 |
| `npm run format`    | Formats everything with Prettier |

## Change the content

| To change                                 | Edit                                                      |
| ----------------------------------------- | --------------------------------------------------------- |
| Jobs, descriptions and photos             | `src/content/career.ts` and `src/assets/career/`          |
| Projects                                  | `src/content/projects.ts`                                 |
| Skills                                    | `src/content/skills.ts`                                   |
| Job title, links, "last updated", Google  | `src/config/site.ts`                                      |
| Opening and story text                    | `src/components/opening.tsx`                              |
| Resume                                    | Replace `public/Lau-Joo-Ming-Resume.pdf`                  |
| The photo                                 | `portrait.webp`, `-depth` and `-shape` in `public/scene/` |
| The picture shown when the link is shared | `src/app/opengraph-image.jpg`                             |

## How it is put together

```
src/
  app/         page, layout, search settings, icons
  config/      site-wide settings
  content/     the words, as typed data
  components/  the markup (server-rendered, so search engines can read all of it)
  film/        the animation engine
    film.ts      runs every frame and tells each part to draw
    timeline.ts  where each section sits in the film, and the clock
    palette.ts   the colours of the sky at each time of day
    shaders/     sky, light shafts, portrait lighting, career skies
  styles/      one stylesheet per part of the page
```

The components render plain HTML. `FilmRunner` then starts the engine, which finds its elements by
their `data-part` attribute and draws into them.

It lowers its own detail on slow devices, follows the "reduce motion" setting, can be paused, and
falls back to a plain page when JavaScript is off.

## Deploy

Import this repository in Vercel. No settings are needed. Every push to `main` then goes live.

**Being found on Google.** The site starts hidden from search engines, because only one portfolio
should be listed at a time. When you want this one to be the public one:

1. In Vercel, set `NEXT_PUBLIC_SITE_URL` to the final address, such as `https://example.com`.
2. In `src/config/site.ts`, set `indexable` to `true`.
3. Add `<meta name="robots" content="noindex">` to the old site.
4. Submit the address in [Google Search Console](https://search.google.com/search-console).

## Credits

DM Sans is used under the SIL Open Font License. GitHub and LinkedIn icons are from
[Font Awesome Free](https://fontawesome.com/license/free) (CC BY 4.0).
