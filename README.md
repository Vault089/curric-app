# Curric.app

ESL teaching job marketplace for non-native English teachers seeking jobs in Asia.

## Tech Stack
- Next.js 14
- Supabase (Auth + Database + Storage)
- Stripe (Payments)
- Tailwind CSS + Shadcn/ui

## Getting Started

1. Clone the repo
2. Install dependencies: `pnpm install`
3. Copy `.env.local.example` to `.env.local` and fill it in. For a local database, run `npx supabase start` and use the keys it prints
4. Run `pnpm dev`

## Features
- Teacher profiles with CV upload
- Job listings with search and filter
- School/employer dashboards
- Application tracking
- Stripe payments
