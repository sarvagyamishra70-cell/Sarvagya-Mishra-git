# Sarvagya Mishra — Portfolio

Personal portfolio exploring art, creativity, and technology — built with React, Vite, Tailwind CSS, and Motion.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

The production static site is generated in `dist/`.

## Deploy on Cloudflare (via GitHub)

### Option 1: Cloudflare Pages
1. Push this repository to GitHub.
2. In Cloudflare Dashboard, go to **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select this repository and use these settings:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Click **Save and Deploy**.

### Option 2: Cloudflare Workers (Static Assets)
This repo includes `wrangler.jsonc` configured to serve `./dist` as a single-page application. Connect the GitHub repository in **Workers & Pages** → **Create** → **Import a repository**, use `npm run build` as the build command, and deploy.
