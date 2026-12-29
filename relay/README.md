# The Finder's relay

`finder.html` is public, so it can't hold a Claude API key. This small Cloudflare Worker holds it instead. The page sends the question here, the relay asks Claude using the prompts in `tools/finder/core.js`, and the answer goes back. It stores no questions, only a daily count.

## Set it up once

You need [Node.js](https://nodejs.org), a Cloudflare account and a Claude API account. Merge the pull request first, because the relay reads the catalog from the live site.

1. **Get a Claude API key** in the Claude Console. Buy a small amount of prepaid credit and turn auto-reload off. That credit is the real spending limit.
2. **Open a terminal in the `relay` folder** and sign in: `npx wrangler login`
3. **Make the counter:** `npx wrangler kv namespace create COUNTS`. Paste the id it prints into `wrangler.toml`.
4. **Start the relay:** `npx wrangler deploy`. Note the `https://…workers.dev` address it prints. Until step 5 it refuses everyone.
5. **Add the two secrets.** Each command asks for the value, so it never lands in a file:
   - `npx wrangler secret put ANTHROPIC_API_KEY`
   - `npx wrangler secret put ACCESS_CODE` (a long random code of letters and digits: `openssl rand -hex 16`)
6. **Point the page at it.** Put the address in `tools/finder/config.json`, run `python3 tools/build_finder.py`, and commit.

The link to send people is the Finder's address with the code on the end:

`https://briangoeller.github.io/Framework-Catalog/finder.html#code=YOUR_CODE`

Never commit the code or the key. This repository is public.

## Change things later

- **The link got around:** run the `ACCESS_CODE` command again with a new code. Old links stop working.
- **Daily limit or model:** edit `wrangler.toml`, then `npx wrangler deploy`. The limit counts answers and is approximate.
- **Prompts or rules:** edit `tools/finder/core.js`, run `node tools/finder/test.mjs`, then `npx wrangler deploy`.
- **Turn it off:** `npx wrangler delete`
