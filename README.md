# Ninja: hidden-bid fair launches on BNB Chain

Product name: Ninja (formerly "Sealed"; site copy now says "hidden" where it used to say "sealed"). Development preview of the frontend. No contracts exist yet and nothing here moves funds.

## Run it

    npm install
    npm run dev

Then open http://localhost:3000

## What is here

- `app/` pages: home, launches (empty state), a demonstration launch, create (draft wizard), verify, portfolio, how it works, security, developers, docs
- `components/` interactive parts: `Race`, `Lab`, `Privacy`, `Instrument` (demonstration launch), `Wizard`, `Verifier`
- `lib/settlement.ts` BigInt reference maths (uniform price, pro rata above the cap), tested in `test/`
- `lib/kit.ts` local recovery kit for the demonstration. Its hash layout is a stand-in, not the protocol's
- `lib/site.ts` project name and the build-status facts shown on the site
- `design/` artwork sources, logo candidates and social graphics

## Documents and languages

- `lib/docs.ts` holds the litepaper, whitepaper, FAQ, glossary and roadmap as plain data. They render at `/docs`.
- Pages are written once, in English. `lib/zh.ts` maps each piece of English text to Chinese, and `components/Translator.tsx` swaps the text on the page when a visitor picks 中文.
- When you change or add copy, add the matching entry to `lib/zh.ts`. Text without an entry stays in English.
- The Chinese was machine-written and has not been reviewed by a native speaker.

## Checks

    npm run lint
    npm test
    npm run build

## Deploying

Set `NEXT_PUBLIC_SITE_URL` to the site's public address (for example `https://example.com`) before building. Link previews on X, Telegram and Discord need it to find `app/opengraph-image.jpg`.

## Notes

- Styling is plain CSS in `app/globals.css`.
- Demonstration data is invented and labelled as such.
- Update `lib/site.ts` when a status fact really changes. Do not add invented metrics.
