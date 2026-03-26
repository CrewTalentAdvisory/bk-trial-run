# Buildkite Engineering Trial Run — Prototype

A gamified technical challenge for the Buildkite careers page. This is a prototype for internal review — not production code.

## What it is

A three-tier interactive challenge that tests CI/CD knowledge, systems thinking, and coding ability. Candidates enter an email, work through the tiers at their own pace, and submit when ready. Progress is saved locally.

## Running locally

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Deploying to Vercel

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) and sign in with GitHub
3. Click "Add New Project" and import this repo
4. Click "Deploy" — no configuration needed

## Structure

- `app/page.js` — The entire app (single-page React component)
- `app/layout.js` — Root layout with metadata
- `app/globals.css` — Global styles and fonts

## Notes

- This is a prototype for stakeholder review, not a production deployment
- Save/resume uses browser localStorage (a real version would need server-side persistence)
- No Greenhouse or Slack integration in the prototype
- Scoring is auto-calculated for Tier 1 only; Tier 2 and 3 require human review
