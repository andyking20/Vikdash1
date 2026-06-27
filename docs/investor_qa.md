# VikDash — Investor Q&A Master Prep Document
**Last Updated:** May 29, 2026  
**Target:** Pre-Seed / Seed Round Interviews  
**Key Integrations:** Google Ads, Meta Ads, Conversions API (CAPI), AI Autopilot Scheduler, Social Media Score

---

## 🚀 Part 1: Core Elevator Pitches

### 1. Tell Us About Your Product (Max 100 Words)
> **VikDash** is an AI-native marketing operating system that converges paid ads, organic social metrics, and bank revenues into a unified workspace. By replacing passive dashboards with an active AI Autopilot, VikDash helps performance marketers and agencies auto-schedule multi-channel campaigns, track brand health via our proprietary Social Media Score, and optimize budgets based on real-time profit (POAS), not vanity metrics (ROAS). Powered by Marco AI, our conversational engine automates content generation, scheduling, and competitor auditing without manual complexity, resolving signal loss and wasted ad spend.
> 
> *Word count check: 84 words.*

---

### 2. Who Are Your Competitors?
We categorize our competitors into three distinct blocks and explain our unfair advantage over each:

| Competitor Category | Key Players | Their Focus | The VikDash Edge |
| :--- | :--- | :--- | :--- |
| **Social Publishing** | Hootsuite, Sprout Social, Buffer, Later | Passive calendars and manual scheduling workflows. | **Conversational Autopilot:** We automate content creation and publishing via natural chat inputs (Marco AI). |
| **Organic Stats** | Social Blade, VidIQ, Brand24, Rival IQ | Read-only rankings, subscriber metrics, and trend monitoring. | **Financial Loop & Action:** We sync metrics directly with paid channels and bank data to execute actual campaigns. |
| **Attribution & tracking** | Triple Whale, AppsFlyer | Read-only e-commerce dashboards mapping clicks to sales. | **Active Optimizations:** We are not just a dashboard; we use server-side profit signals to scale or pause ad spend automatically. |

---

### 3. What is Your Go-To-Market (GTM) Strategy?
We utilize a multi-channel acquisition loop centered around Product-Led Growth (PLG):
*   **The Freemium Wedge:** We offer our public competitor auditing tools (the *Public Analyzer* and *Social Media Score* generator) for free. Content creators and agencies use these as lead magnets to run instant brand audits.
*   **Viral Report Cards:** Every audit generates a high-fidelity PDF report card containing a "Powered by VikDash" watermark. Agencies share these with clients, creating a viral loop.
*   **SEO & Content Engine:** We capture high-intent search traffic targeting platform algorithm updates, scheduling automation, and Google/Meta ad tracking issues (iOS 14 signal loss).
*   **Agency Partnerships & Outbound Sales:** We pilot white-labeled dashboards with mid-sized agencies. Once validated, we land enterprise contracts to manage multiple client workspaces from a single dashboard.

---

## 🛠️ Part 2: Product & Feature Deep-Dive

### Q: You recently launched an AI-powered Social Media Scheduler. How does it work?
**A:** Traditional schedulers require users to spend hours uploading media, drafting captions, entering hashtags, selecting times, and toggling between profiles. VikDash replaces this manual friction with **conversational scheduling**.
Users interact naturally with **Marco AI** (our proprietary marketing copilot) via chat or voice. For example, a user says: *"Hey Marco, take this product launch video and schedule it to Instagram, TikTok, and Facebook tomorrow at 10 AM. Make the caption engaging for our B2B audience."* 
Our AI engine automatically formats the video, writes platform-specific captions with trending hashtags, selects the optimal time based on active audience charts, and schedules publishing via official Meta and TikTok APIs. No manual buttons or calendar drag-and-drops required.

### Q: What is the "Social Media Score" and how does it benefit users?
**A:** The **Social Media Score** is a proprietary diagnostic index that grades a brand’s organic and paid performance from A+ to F. Instead of looking at a wall of disconnected charts, marketers get a single, consolidated health grade. 
It analyzes:
1.  **Audience Engagement Rate:** Comment-to-follower ratios compared to industry benchmarks.
2.  **Follower Velocity:** Real-time subscriber growth and Views Per Hour (VPH) trends.
3.  **Creative Resonance:** Sentiment analysis of comments.
4.  **Paid Alignment:** How well organic views are translating into ad-retargeting opportunities.
It doesn't just show a score; it outputs an optimization checklist (e.g., *"Your YouTube VPH is up 40% but you lack cards. Add them to capture leads"*).

### Q: Who is "Marco AI" and how does it differentiate from a generic ChatGPT wrapper?
**A:** Marco AI is a specialized, context-aware marketing analyst embedded directly inside the VikDash environment. It is powered by a custom routing layer prioritizing advanced models (like Stepfun, Upstage, and Google Gemma) via OpenRouter.
Unlike generic LLMs, Marco AI has **direct database access** to the user’s connected ad accounts, social metrics, and workspace analytics (protected by strict Supabase RLS). When a user asks: *"Why is my Meta ROAS down this week?"* Marco queries live ad-set data, compares it to organic engagement rates, identifies creative fatigue, and recommends a budget reallocation—all in seconds.

### Q: What ad integrations are currently live, and what is on your immediate roadmap?
**A:** We currently have robust API integrations with **Google Ads** (including YouTube analytics) and **Meta Ads** (Facebook and Instagram). This allows users to view paid search, display, and social campaigns alongside their organic channels.
**Immediate Roadmap:**
*   **LinkedIn Ads & Automation:** Currently in development, enabling B2B SaaS companies to sync high-ticket ad data.
*   **Full Marketing Automation:** Introducing automated rule sets (e.g., *"If Meta ad set profit drops below 15% contribution margin, automatically pause it and notify the team on Slack"*).

### Q: How does your "Public Analyzer" work without requiring login credentials?
**A:** The Public Analyzer is our main lead-generation tool. It enables users to look up public creators, influencers, or competitors (e.g., auditing a competitor’s YouTube or Instagram metrics). 
It relies on a hybrid scraping and public API fallback pipeline that safely extracts high-level analytics, view velocity, and engagement rates, providing valuable competitor benchmarking data without violating platform developer terms.

---

## 📈 Part 3: Business Model & Traction

### Q: What are your pricing plans, and how do they adapt to different segments?
**A:** We operate a tiered SaaS subscription model with flexible options integrated via Stripe and Razorpay:
*   **Starter ($20/mo):** Ideal for solo creators. Includes 4 connected platforms, 60-day data range, 500 posts/month, and access to Marco Co-Pilot.
*   **Basic ($49/mo):** For early-stage brands. Includes 8 connected platforms, 30-day data range, unlimited posts, and team workspaces for up to 3 members.
*   **Pro ($199/mo):** For growing marketing teams. Includes unlimited platforms, 2-year data retention, unlimited team members, and unlimited AI image generation.
*   **Enterprise (Custom):** For digital marketing agencies. Includes custom data retention, API access, and white-labeled report card generation.

### Q: What is your current customer traction and revenue run rate?
**A:** We launched our beta in early 2025 and quickly validated demand by scaling to **1,000+ active users** (marketers, agency founders, and D2C brand owners). 
Following our transition to paid subscription plans and agency pilots, our revenue grew rapidly:
*   **May 2025:** $0 (Beta phase)
*   **June 2025:** $1,200
*   **August 2025:** $5,100
*   **September 2025:** **$10,000 MRR** ($120K ARR run rate).
This 800%+ traction in 5 months validates that users are willing to pay for actionable marketing decisions over static data dashboards.

### Q: What are you raising, and what is your valuation?
**A:** We are raising a **$500,000 Pre-Seed round** at a **$5 Million valuation** (10% equity dilution). 
We plan to allocate these funds over the next 18 months:
*   **Product & Engineering (40%):** Deepening our automated scheduling workflows and building out full-scale CRM integrations.
*   **AI Infrastructure (25%):** Optimizing LLM routing pipelines and training custom fine-tuned models on direct-response copywriting.
*   **Growth & Marketing (20%):** Scaling our organic SEO content loops and targeting agency decision-makers.
*   **Hiring & Operations (15%):** Onboarding key sales and customer success personnel to expand our presence in the US and international markets.

---

## 🔒 Part 4: Technical Defensibility & Data Moat

### Q: How do you solve the data signal loss (iOS 14.5 / cookie deprecation) that plagues digital marketers?
**A:** This is our core technical moat. Legacy tracking relies on client-side browser cookies (Facebook Pixel), which are blocked by iOS and ad blockers. 
VikDash implements a **Server-to-Server Conversions API (CAPI) loop**, which we call the **Shadow Pixel**:
1.  We sync directly with the store's bank/processor (Stripe).
2.  When a transaction succeeds, our backend calculates the **true Net Profit** (Sale Value minus Cost of Goods Sold).
3.  We send this profit signal server-to-server directly back to Meta and Google Ads, bypassing the browser entirely.
4.  This forces Meta and Google's machine learning ad algorithms to optimize for **POAS (Profit on Ad Spend)** rather than vanity revenue (ROAS), saving brands up to 20-30% in wasted ad budget.

### Q: How do you handle API limits and data synchronization overhead?
**A:** We utilize a robust developer stack:
*   **Queue Management:** A Redis and BullMQ broker controls periodic polling of social APIs to strictly comply with developer quota guidelines and prevent rate-limiting.
*   **Database Partitioning:** PostgreSQL holds core transaction and user details, while high-velocity social stats are stored using time-series database models to allow instant loading of historical competitor trends.
*   **Edge Security:** Strict Supabase Row Level Security (RLS) guarantees client tokens and analytics histories are never exposed cross-workspace.
