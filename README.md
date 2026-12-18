# WorldEndurance — Rush

A responsive, cinematic race-discovery frontend with a searchable directory, race details, saved races, comparison and planning screens, animated destinations, and organizer entry points.

## Run locally

No dependencies or API keys are required for the preview.

```bash
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. Rush is the default design. Alternative design previews are available through `compare.html`.

## Deploy on Vercel

Import this GitHub repository. Use the root directory, Framework Preset **Other**, and output directory **dist**. No build or install step is necessary; the included Vercel configuration serves the static frontend.

## Data and functionality

The race catalog is a static snapshot, not a live feed. Each listing includes source attribution where provided, and status is kept separate from race dates. Unknown registration statuses are not presented as open. The source and last-check information may be stale; consult the official organizer before registering.

This version does not contain a live backend, Supabase database integration, production authentication, or organizer submission processing. Browser-local saved races and preview interactions are not shared across devices. These services need to be integrated before a production launch.

## Project structure

- `dist/index.html`: main experience.
- `dist/rush.js`, `dist/rush.css`: Rush design, motion and homepage sections.
- `dist/directory.js`, `dist/directory.css`: discovery and race directory.
- `dist/planning.js`, `dist/organizer.js`: planning and organizer preview screens.
- `dist/races.js`: catalog snapshot.
- `dist/media/`, `dist/fonts/`: local visual assets.
- `dist/credits.txt`: asset attribution and font licenses.

Homepage order: Races around the world → All races → Where to next? → Organizer section → Footer.
