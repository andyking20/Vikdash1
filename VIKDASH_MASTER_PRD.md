# VikDash - Master Product Requirements Document (PRD) & System Reconstruction Blueprint

This document serves as the absolute source of truth and a **Self-Rebuild Blueprint** for VikDash. It contains both human-readable system architecture and AI-specific prompt layers designed to reconstruct the platform from scratch if the codebase is ever lost.

## 1. PRODUCT OVERVIEW
**Product Name:** VikDash
**Product Type:** AI-powered Marketing Intelligence Platform

**What VikDash is:**
VikDash is a centralized, AI-driven marketing analytics and intelligence dashboard. It allows users to connect their social media profiles and ad accounts to aggregate analytics, generate cross-platform reports, and interact with a proprietary AI assistant (Marko AI) to derive actionable marketing insights. 

**Core Value Proposition:**
Instead of logging into YouTube, Instagram, Facebook, TikTok, X, and Google Ads separately, marketers can view all their performance metrics in one unified dashboard. Marko AI acts as an integrated Data Analyst, capable of analyzing owned accounts or spying on public competitor accounts without requiring manual API integrations for the latter.

**Target Users:**
Digital Marketers, Growth Hackers, Social Media Content Creators, Agencies, and Startup Founders.

---

## 2. COMPLETE FEATURE ARCHITECTURE

### Home Dashboard
- **Purpose:** Centralized landing hub showing high-level metric rollups, recent AI insights, and quick navigation.
- **User Actions:** View aggregated stats, click into specific reports, view AI-generated daily tips, and refer friends.
- **Data Flow:** Fetches from `/api/home-insights`, reads `vikdash_accounts_*` from localStorage/DB, and aggregates OAuth data.

### Inside Workplace (Spaces)
- **Purpose:** Collaborative environments where multiple users can share access to unified dashboards and connected social profiles.
- **User Actions:** Create workspaces, invite team members, assign RBAC (Role-Based Access Control).

### Reports & Analytics
- **Purpose:** Detailed, exportable metric breakdowns for specific platforms.
- **User Actions:** View follower growth, engagement rates, video performance, and export to CSV/PPT.

### Public Analyzer
- **Purpose:** Analyzes any public digital creator or brand (e.g., MrBeast, PewDiePie) without needing OAuth access.
- **Data Flow:** Uses external scraping/public API fallback logic to retrieve and display competitor statistics.

### Marko AI
- **Purpose:** A conversational, super-intelligent marketing agent.
- **User Actions:** Ask questions about owned brands, competitor brands, or generic marketing strategies.
- **Dependencies:** OpenRouter API (Stepfun, Solar-Pro, Gemma models), Supabase (`marko_history`).

### Source Connections (Integrations)
- **Purpose:** OAuth linking to Google (YouTube/Ads/Analytics) and Meta (Facebook/Instagram).
- **Data Flow:** Tokens are securely stored in Supabase `vikdash_provider_tokens`.

### Subscription Management
- **Purpose:** Tiered access (Free, Basic, Pro, Enterprise).
- **Dependencies:** Razorpay (India/Yearly), Stripe (International/Monthly).

---

## 3. PAGE BY PAGE UI SPECIFICATION & 19. AI REBUILD PROMPTS (CRITICAL)

### Home Dashboard (`/src/app/page.tsx`)
- **Layout:** Sidebar navigation on the left, top bar with user profile/settings, main content area with aggregated metric cards (Total Reports, Views), and a section for daily Marko AI Insights.
- **AI REBUILD PROMPT:** 
> "Build a Next.js (App Router) marketing analytics dashboard home page. Use Tailwind CSS. It must include a left Sidebar, a TopBar, 4-5 top-level KPI metric cards (Total Reports, Sources, Rollups, Goals), and a 'Daily AI Insights' section that fetches from `/api/home-insights`. Include a Referral Modal triggered by a button."

### Insights / Owned Profiles (`/src/app/insights/page.tsx`)
- **Layout:** A fixed two-panel structure (or responsive grid on mobile) showing connected platform accounts. Must use distinct Lucide-react icons and specific emojis (🔴 for Live Subscribers, 🔄 for Refresh, 📺 for Recent Videos).
- **AI REBUILD PROMPT:** 
> "Build a Next.js Insights page displaying connected social media accounts. Use a responsive grid. Display specific account cards for YouTube, Instagram, Facebook, TikTok, and X. Include 'Fetch' and 'Refresh' buttons. Ensure all UI icons use generic lucide-react instances and specific emojis for Live metrics."

### Marko AI Interface (`/src/app/marko/page.tsx`)
- **Layout:** A full-height chat interface similar to ChatGPT. Left sidebar for chat history, main central chat window, and a bottom input bar with file attachment capabilities.
- **AI REBUILD PROMPT:** 
> "Build a Next.js conversational AI interface page for 'Marko AI'. It needs a message history view (bubbles for user vs assistant), a sticky bottom chat input with a file upload button, and must POST data to `/api/marko/query`. Support Markdown rendering for tables and headers in the assistant's responses."

### Settings & Profile (`/src/app/settings/page.tsx`)
- **Layout:** Left vertical tabs (`User`, `CreditCard`, `Settings`, `Sliders` from `lucide-react`) switching out the right-side forms for Profile updates, Subscription details, Platform configuration, and Personalization.
- **AI REBUILD PROMPT:** 
> "Build a Next.js Settings page with a vertical left sidebar layout. The tabs must be 'Profile', 'Subscription', 'Platform', and 'Personalization' using Lucide-react icons. The right pane should render forms to update user details and display current Razorpay/Stripe subscription status."

### Source Integrations (`/src/app/sources/page.tsx`)
- **Layout:** Grid of OAuth connection cards (Google, Meta, TikTok, etc.). 
- **AI REBUILD PROMPT:** 
> "Build an Integrations page in Next.js displaying cards for Google, Meta, Twitter, and TikTok. Add 'Connect' buttons that trigger standard OAuth redirects. Do NOT include manual username/password inputs, only OAuth."

---

## 4. UI DESIGN SYSTEM
- **Color Palette:** 
  - Background (Dark Mode Default): `#0A0A0A` to `#121212`
  - Elevated Cards: `#1A1A1A` or `#1E1E1E`
  - Primary Accent: Brand specific (e.g., Blue/Purple gradients for AI, standard social colors for platforms).
  - Text: Primary `#FFFFFF`, Muted `#A1A1AA`
  - Borders: `#27272A`
- **Typography:** Inter or standard modern sans-serif.
- **Components:** Glassmorphism accents on modals, rounded corners (`rounded-xl`), flex/grid layouts.

---

## 5. ICONOGRAPHY SYSTEM
- **Library:** `lucide-react`
- **Style:** 2px stroke width, minimalist, 24x24 grid constraint.
- **Icons mapped:** 
  - User profile = `User`
  - Billing = `CreditCard`
  - Config = `Settings`
  - Settings tuning = `Sliders`

---

## 6. FRONTEND ARCHITECTURE
- **Framework:** Next.js (App Router, version 14/15) + React
- **Styling:** Tailwind CSS + standard `globals.css` overrides.
- **Folder Architecture:**
  - `/src/app/`: Core route segments (pages, layouts, api routes)
  - `/src/components/`: Reusable UI elements (Sidebar, Topbar, Modals, Charts)
  - `/src/lib/`: Database clients (Supabase), utils.
- **State Management:** React hooks (`useState`, `useEffect`), localStorage for specific cache arrays, NextAuth `useSession`.

---

## 7. BACKEND ARCHITECTURE
- **Infrastructure:** Vercel serverless edge functions.
- **Database:** Supabase (PostgreSQL).
- **Authentication:** `next-auth` (Credentials provider with OTP verification, Google OAuth provider).
- **Middleware:** Next.js `middleware.ts` running on the Edge to instantly intercept requested routes. Validates `next-auth.session-token` and redirects unauthenticated users to `/login` (except for `/`, `/api/`, and policy pages).

---

## 8. DATABASE ARCHITECTURE (Supabase)

### Table: `users`
- **Purpose:** Core user identity.
- **Columns:** `id` (UUID, PK), `email` (String, Unique), `name`, `password_hash`, `is_verified` (Boolean), `created_at`.

### Table: `vikdash_provider_tokens`
- **Purpose:** Stores OAuth access/refresh tokens.
- **Columns:** `id`, `user_email` (FK), `provider` (google/meta), `access_token`, `refresh_token`, `expires_at`.

### Table: `marko_history`
- **Purpose:** Conversational memory for Marko AI.
- **Columns:** `id`, `user_email`, `role` (user/assistant), `content` (Text), `created_at`.

### Table: `subscriptions`
- **Purpose:** Billing state tracking.
- **Columns:** `id`, `user_id`, `plan_id` (Basic, Pro, Enterprise), `status` (active/canceled), `provider` (stripe/razorpay).

---

## 9. AUTHENTICATION SYSTEM
- **Middleware Logic:** Intercepts all sub-paths (e.g. `/insights`, `/marko`). If no session cookie is found, heavily enforces a redirect to `https://www.vikdash.com/login`. Root `/` remains accessible.
- **Login Flow:** Users enter Email/Password -> hits `/api/auth/[...nextauth]` -> validates against Supabase DB using `bcryptjs`.
- **OAuth:** Google login triggers `next-auth` GoogleProvider.
- **Session Handling:** Server-side sessions maintained with encrypted web cookies.

---

## 10. API ARCHITECTURE

### Internal APIs
- `/api/auth/[...nextauth]`: Handles login/out and sessions.
- `/api/home-insights`: Triggers OpenRouter LLM to return 3 highly tailored dashboard insights.
- `/api/marko/query`: The core AI engine. Parses prompts, loads Db history, injects connected data context, and fetches LLM completions.

### External APIs
- **Socials:** Google YouTube Data API, Meta Graph API.
- **Payments:** Razorpay API, Stripe API.

---

## 11. THIRD PARTY INTEGRATIONS
- **OpenRouter AI:** Gateway for LLM models (Stepfun, Solar-pro, Gemma).
- **Payments:** Razorpay handles Indian specific UI and Yearly payments; Stripe acts as the fallback.
- **SendPulse/Nodemailer:** Handles SMTP transactional emails (OTP codes).

---

## 12. AI SYSTEM (MARKO AI)
- **Engine Logic:** Embedded in `/api/marko/query/route.ts`.
- **Identity:** "Super Intelligent Marketing AI". Strictly forbidden from referencing external tools (SocialBlade, etc). Must output Markdown tables for data.
- **Data Fallback System:** 
  1. Checks if the query references a public brand (e.g. "MrBeast") -> hits Public Analyzer.
  2. If query says "my", "our" -> queries `savedProfiles` from the Frontend Insight state.
- **Model Array Priority:** 
  1. `stepfun/step-3.5-flash:free`
  2. `upstage/solar-pro-3:free`
  3. `google/gemma-3-27b-it:free`

---

## 13. ANALYTICS ENGINE
- **Data Ingestion:** Retrieves user metrics via live OAuth API calls to YouTube/Meta endpoints. Formats raw subscriber and view counts into compact string notations (e.g., 1.2M, 50K).
- **Dashboard Mapping:** Front-end components parse the raw JSON data from integration APIs into standard Recharts graphs and data tables.

---

## 14. SUBSCRIPTION SYSTEM
- **Architecture:** Webhooks monitor the recurring and one-time payment instances. 
- Yearly plans leverage Razorpay 'Orders' to capture full upfront payment (bypassing authorization limits).
- If payment succeeds, backend updates the user's Supabase subscription status, unlocking gated dashboard pages.

---

## 15. SECURITY MODEL
- **Row Level Security (RLS):** Supabase RLS enforces that users can only `SELECT` and `INSERT` rows in `marko_history` or `vikdash_provider_tokens` that match their own `user_email` or UUID.
- **Edge Security:** Next.js Middleware acts as the primary bouncer, preventing unauthenticated clients from even rendering the DOM of secure pages.

---

## 16. DEPLOYMENT ARCHITECTURE
- **Hosting:** Frontend and Serverless APIs hosted on Vercel. Database hosted on managed Supabase infrastructure.
- **Environment Variables Required:**
  - `NEXTAUTH_SECRET`, `NEXTAUTH_URL`
  - `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
  - `OPENROUTER_API_KEY`
  - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`

---

## 17. COMPLETE SYSTEM DATA FLOW
1. **Unauthenticated User Entry:** Hits `vikdash.com/`. Allowed to view hero UI.
2. **Accessing Insights:** User clicks "Go to App" -> Middleware intercepts -> Redirects to `/login`.
3. **Authentication:** User inputs OTP/Password -> Supabase validates -> Session Cookie issued -> Redirected to dashboard.
4. **Integration:** User connects YouTube via OAuth -> Token stored in `vikdash_provider_tokens`.
5. **AI Analysis:** User types "Why are my views down?" in Marko AI -> `/api/marko/query` intercepts -> Reads YouTube token from DB -> Fetches 30-day view data -> Feeds data + prompt to OpenRouter Stepfun Model -> Streams markdown response back to UI.

---

## 18. SYSTEM RECOVERY DESIGN (If code is lost)
1. **Database:** Execute `SUPABASE_SCHEMA_APPLY_ME.sql` to reconstruct core tables and RLS policies.
2. **APIs:** Utilize Section 19 AI Prompts to progressively ask Cursor/AntiGravity to build out the `src/app/api` directory route by route.
3. **Frontend:** Ask the AI agent to generate the specific page layouts in `src/app/`, supplying Sections 3 and 4 as the main context.
4. **Integrations:** Insert env variables back into Vercel and map `/api/auth/[...nextauth]` routes to reinstate login capability.

---

## 20. COMPLETE SYSTEM FOLDER STRUCTURE
```text
/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   ├── marko/query/route.ts
│   │   │   ├── home-insights/route.ts
│   │   │   ├── integrations/
│   │   │   ├── stripe/
│   │   │   └── razorpay/
│   │   ├── (Public Pages)
│   │   │   ├── page.tsx (Home Dashboard/Hero)
│   │   │   ├── login/
│   │   │   ├── terms/
│   │   │   └── default.tsx
│   │   ├── (Secure Dashboard Pages)
│   │   │   ├── insights/
│   │   │   ├── marko/
│   │   │   ├── reports/
│   │   │   ├── settings/
│   │   │   └── sources/
│   │   ├── globals.css
│   │   └── layout.tsx
│   ├── components/
│   │   ├── Sidebar.tsx
│   │   ├── TopBar.tsx
│   │   └── MarkoModal.tsx
│   ├── lib/
│   │   ├── supabase.ts
│   │   ├── auth-db.ts
│   │   └── utils.ts
│   └── middleware.ts
├── public/
├── package.json
├── tailwind.config.js
└── README.md
```

## 21. APPENDIX
- **Core Dependencies:** Next.js (14+), React, TailwindCSS, `next-auth`, `@supabase/supabase-js`, `lucide-react`, `recharts`, `bcryptjs`.
- **OpenRouter Priority:** Ensure `/api/marko/query` uses `fallback` routing with the exact model string `stepfun/step-3.5-flash:free` as index 0.

---
*(End of PRD)*
