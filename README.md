# Doctors template website

> A white-label website for doctors who own a private clinic: brings patients, takes appointment requests, and presents the doctor's bio and credentials.

## Run

```bash
npm run dev
```

Open http://localhost:4321.

How to make a site for a clinic, and the accessibility, advertising and privacy rules it follows: `docs/guide.md`.

## Install

```bash
npm install
```

## Deploy

Push to `main`. Cloudflare builds the site and publishes it, so only approved changes go to `main`; unfinished work stays on a branch. Run `npm run check:launch` first. Settings are in `wrangler.jsonc`.

The demo on GitHub Pages is separate:

```bash
npm run deploy
```
