# Tyche

**If you can disagree about it, you can put it on Tyche.**

Tyche is a mobile-first social challenge app. Create a challenge about anything, pick a side, send it to the group chat, argue it out in the Room, then settle it.

**Live:** [jointyche.app](https://www.jointyche.app)

## Features

- **Four challenge formats:** Over/Under, Yes/No, Pick One and Exact Number, staked with points or for bragging rights
- **Challenge Rooms** with live chat, reactions, image sharing and a positions tab
- **Automatic lifecycle:** challenges lock at start time, creators submit results with evidence, and disputed or overdue results go to a participant vote
- **Arcade:** quick skill games (Juke, Bounce, Hi-Lo, Mines, Cups) with server-side dealing so outcomes can't be tampered with
- **Social layer:** follows, private accounts with follow requests, groups, leaderboard, notifications
- **Tyche+ subscription** through Stripe Checkout and the customer portal
- **Admin panel** for moderation, verified accounts, ad campaigns and invite-only access
- 18+ age gate, account deletion and full Terms, Privacy and Rules pages

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Supabase (Postgres, Auth, Storage, RPC) · Stripe · Vercel

## Run locally

```bash
npm install
npm run dev
```

Copy your Supabase and Stripe keys into `.env.local`. The database schema lives in `supabase/`.
