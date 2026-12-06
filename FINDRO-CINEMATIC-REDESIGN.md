# Findro cinematic redesign

This update keeps the existing routes, page content, labels, listing data, forms, and application logic. It adds a visual layer for the cinematic Apple-inspired direction.

## What changed
- Refined the global visual system with more whitespace, softer surfaces, premium typography, rounded panels, and restrained shadows.
- Redesigned the homepage hero treatment and content spacing without removing homepage sections or copy.
- Added scroll-triggered reveal transitions with IntersectionObserver.
- Added subtle image zoom, card lift, button feedback, and navigation transitions.
- Improved responsive presentation for mobile and tablet.
- Respects `prefers-reduced-motion`.

## Run locally
1. Extract the ZIP.
2. Open the `findro-frontend` folder in VS Code.
3. In the VS Code terminal run `npm install`.
4. Run `npm run dev`.
5. Open `http://localhost:3000`.

## Notes
- No Supabase credentials or database schema were changed.
- Existing routes and business logic were not intentionally changed.
- The project build has not been run in this environment. After installing dependencies locally, run `npm run typecheck` and `npm run build`; share any error output and it can be fixed against your setup.
