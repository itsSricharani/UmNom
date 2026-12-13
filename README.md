# UmNom

Speak on a random topic. Filler words feed a pixel blob, slouching makes it hungrier, and if it swallows the screen you get a 10 second breather.

## Run locally
1. Install Node.js
2. Put your key in `.dev.vars` (`NVIDIA_API_KEY=...`)
3. In this folder run: `npx wrangler pages dev .`
4. Open the localhost link in Chrome or Edge

## Deploy (free)
Push to a public GitHub repo (`.dev.vars` is gitignored), connect it to Cloudflare Pages with no build command and output directory `/`, then add `NVIDIA_API_KEY` under Settings > Environment variables (as a secret).
Deploy through GitHub, not direct upload, so `.dev.vars` is never published.

## Swap AI provider
Edit `functions/api/feedback.js`, or set `API_URL` and `MODEL` as environment variables.