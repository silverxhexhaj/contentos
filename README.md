This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

ContentOS deploys as a standard Next.js app on [Vercel](https://vercel.com/new).
Before the first production deploy:

1. **Apply the database migrations** to your Supabase project — run every file in
   `supabase/migrations/` in order (see `supabase/README.md`). `0002_media.sql`
   also provisions the public `media` Storage bucket that uploads depend on.
2. **Set the environment variables** in the Vercel project settings (Production
   and Preview). Mirror `.env.local.example`:
   - `ANTHROPIC_API_KEY`
   - `OPENAI_API_KEY` (optional — GPT text + ChatGPT Image)
   - `GEMINI_API_KEY` (optional — Gemini image generation)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only)
   - `AI_MONTHLY_BUDGET_USD` (optional cost ceiling — see below)
3. **Add the deployed origin** to Supabase Auth → URL Configuration (Site URL +
   redirect URLs) so email auth works from the production domain.
4. Deploy. Verify the core loop: sign up → seed → generate in Create Studio →
   schedule → the post lands on the calendar.

### AI cost guardrails & retries

The AI routes (`generate`, `transform`, `score-idea`, `tag-media`) share
`lib/ai/client.ts`, which:

- retries transient Anthropic errors (429/5xx/network) with exponential backoff
  and bounds each request with a timeout;
- logs per-call token usage and an estimated USD cost;
- enforces `AI_MONTHLY_BUDGET_USD` — once the running spend estimate for a server
  process crosses the ceiling, routes return their canned fallbacks instead of
  spending more. (The estimate is per-process/in-memory; a multi-instance
  deployment would back this with a shared store for a hard global cap.)
