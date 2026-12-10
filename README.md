# Doctors template website

> A white-label website for doctors who own a private clinic: brings patients, takes appointment requests, and presents the doctor's bio and credentials.

## Run

```bash
npm run dev
```

Open http://localhost:4321. The bar at the top switches between the four layouts.

How to make a site for a clinic, and the accessibility, advertising and privacy rules it follows: `docs/guide.md`.

## Install

```bash
npm install
```

## Deploy

```bash
npm run deploy
```

It builds for GitHub Pages and publishes with `gh-pages`. For a clinic, `npm run build` writes static files to `dist/` for any static host. Run `npm run check:launch` first.
