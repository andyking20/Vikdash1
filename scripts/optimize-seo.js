const fs = require('fs');
const path = require('path');

const PUBLIC_DIR = path.join(__dirname, '../public');

// SEO mapping configs with new keywords
const SEO_CONFIGS = {
  'landing.html': {
    title: 'WeDash (VikDash) | AI Marketing Automation Tool & Intelligence',
    description: 'The ultimate AI marketing automation tool and intelligence platform. Unify your analytics, track real-time social performance, and automate reports with WeDash.',
    canonical: 'https://vikdash.com/'
  },
  'index.html': {
    title: 'WeDash (VikDash) | AI Marketing Automation Tool & Intelligence',
    description: 'The ultimate AI marketing automation tool and intelligence platform. Unify your analytics, track real-time social performance, and automate reports with WeDash.',
    canonical: 'https://vikdash.com/'
  },
  'about.html': {
    title: 'About Us | WeDash (VikDash) Marketing AI',
    description: 'Learn about WeDash (VikDash) — the AI-native marketing intelligence platform built to unify analytics, automate reports, and empower teams with Marko AI.',
    canonical: 'https://vikdash.com/about'
  },
  'features.html': {
    title: 'Features & Capabilities | WeDash (VikDash) Marketing AI',
    description: 'Explore WeDash (VikDash) features. An all-in-one marketing automation tool and social media automation tool that schedules posts and compiles report data.',
    canonical: 'https://vikdash.com/features'
  },
  'pricing.html': {
    title: 'Growth Plans & Pricing | WeDash (VikDash) Marketing AI',
    description: 'Choose the perfect growth plan for your business. Scale your marketing with AI-powered analytics & social media scheduling. Free tier available.',
    canonical: 'https://vikdash.com/pricing'
  },
  'blog.html': {
    title: 'Marketing AI Insights Blog | WeDash (VikDash)',
    description: 'Stay ahead of the curve with expert tips, strategies, and guides on AI marketing, social media analytics, and data-driven marketing automation.',
    canonical: 'https://vikdash.com/blog'
  },
  'marko-ai.html': {
    title: 'Marko AI - Your AI Marketing Co-Pilot | WeDash (VikDash)',
    description: 'Meet Marko AI, your autonomous marketing intelligence assistant. Ask questions in natural language, generate insights, and automate social campaigns.',
    canonical: 'https://vikdash.com/marko-ai'
  },
  'social-score.html': {
    title: 'Social Score - Free Social Media Ranking Calculator | WeDash',
    description: 'Calculate your public social media ranking, check your engagement score, and find growth opportunities using our free AI-powered score analyzer.',
    canonical: 'https://vikdash.com/social-score'
  },
  'social-media-scheduler.html': {
    title: 'Social Media Automation Tool & Scheduler | WeDash (VikDash)',
    description: 'Schedule, automate, and publish content across 7 platforms using WeDash Social Media Automation Tool. Generate captions, edit images, and track performance with AI.',
    canonical: 'https://vikdash.com/social-media-scheduler'
  },
  'public-analyzer.html': {
    title: 'Free Public Analytics Analyzer | WeDash (VikDash)',
    description: 'Analyze any social profile or marketing campaign for free. Get instant AI insights and performance rollups with our public marketing analyzer.',
    canonical: 'https://vikdash.com/public-analyzer'
  },
  'reports.html': {
    title: 'Unified Marketing Reports | WeDash (VikDash) AI',
    description: 'Generate beautiful, consolidated marketing reports in seconds. Export to PDF, CSV, or PPT with custom branding powered by WeDash AI.',
    canonical: 'https://vikdash.com/reports'
  },
  'automated-reports.html': {
    title: 'Automated Reports & Marketing Automation Tool | WeDash',
    description: 'Set up recurring, automated marketing intelligence reports. Save time and scale client management with the WeDash Marketing Automation Tool.',
    canonical: 'https://vikdash.com/automated-reports'
  },
  'workspaces.html': {
    title: 'Collaborative Marketing Workspaces | WeDash (VikDash)',
    description: 'Organize campaigns, clients, and teams with collaborative workspaces. Manage multiple brands and platforms under a single, secure account.',
    canonical: 'https://vikdash.com/workspaces'
  },
  'documentation.html': {
    title: 'Help Center & Documentation | WeDash (VikDash) AI',
    description: 'Read user guides, developer docs, and tutorials on connecting APIs, setting up workspaces, scheduling posts, and utilizing Marko AI.',
    canonical: 'https://vikdash.com/documentation'
  },
  'api-docs.html': {
    title: 'Marketing API Documentation | WeDash (VikDash) AI',
    description: 'Integrate WeDash AI analytics and social scheduling into your own apps. Read our developer API reference and start automating workflows.',
    canonical: 'https://vikdash.com/api-docs'
  },
  'help-center.html': {
    title: 'Customer Help & Support Center | WeDash (VikDash) AI',
    description: 'Get answers to frequently asked questions about billing, integrations, account management, and features on the WeDash Marketing AI platform.',
    canonical: 'https://vikdash.com/help-center'
  },
  'privacy-policy.html': {
    title: 'Privacy Policy | WeDash (VikDash) Marketing AI',
    description: 'Read the privacy policy for WeDash (VikDash). Learn how we handle your Google API, Meta API, and personal data with strict security protocols.',
    canonical: 'https://vikdash.com/privacy-policy'
  },
  'compliance.html': {
    title: 'Compliance & Safety | WeDash (VikDash) Marketing AI',
    description: 'WeDash compliance details including Google API Limited Use policy, data privacy standards, and Razorpay payment safety terms.',
    canonical: 'https://vikdash.com/compliance'
  },
  'cookie-policy.html': {
    title: 'Cookie Policy | WeDash (VikDash) Marketing AI',
    description: 'Read our cookie policy to understand how WeDash (VikDash) uses cookies to personalize your analytics dashboard and improve user experience.',
    canonical: 'https://vikdash.com/cookie-policy'
  },
  'terms.html': {
    title: 'Terms of Service | WeDash (VikDash) Marketing AI',
    description: 'Read the Terms of Service for WeDash (VikDash) Marketing AI platform. Terms of use, billing policies, and platform services guidelines.',
    canonical: 'https://vikdash.com/terms-of-service'
  }
};

// SiteNavigationElement + Website + Organization Graph Schema for landing pages
const STRUCTURED_DATA = `  <!-- JSON-LD Structured Data for Sitelinks & GEO -->
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://vikdash.com/#website",
        "url": "https://vikdash.com/",
        "name": "WeDash Marketing AI",
        "alternateName": "VikDash",
        "description": "AI-native marketing automation tool & social analytics platform",
        "potentialAction": {
          "@type": "SearchAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": "https://vikdash.com/public-analyzer?q={search_term_string}"
          },
          "query-input": "required name=search_term_string"
        },
        "publisher": {
          "@id": "https://vikdash.com/#organization"
        }
      },
      {
        "@type": "Organization",
        "@id": "https://vikdash.com/#organization",
        "name": "WeDash Marketing AI",
        "url": "https://vikdash.com/",
        "logo": {
          "@type": "ImageObject",
          "url": "https://vikdash.com/vikdash-logo.png",
          "width": 512,
          "height": 512
        },
        "sameAs": [
          "https://x.com/vikdash"
        ]
      },
      {
        "@type": "SiteNavigationElement",
        "@id": "https://vikdash.com/#navigation",
        "name": [
          "Features",
          "Marko AI",
          "Pricing",
          "Blog",
          "About Us",
          "Documentation",
          "Social Score",
          "Social Media Scheduler"
        ],
        "url": [
          "https://vikdash.com/features",
          "https://vikdash.com/marko-ai",
          "https://vikdash.com/pricing",
          "https://vikdash.com/blog",
          "https://vikdash.com/about",
          "https://vikdash.com/documentation",
          "https://vikdash.com/social-score",
          "https://vikdash.com/social-media-scheduler"
        ]
      }
    ]
  }
  </script>`;

// Conversational SGE/GEO Marketing AI FAQs to add directly to the home page (landing.html and index.html)
const GEO_FAQ_HTML = `
    <!-- Conversational GEO Marketing AI FAQs -->
    <section class="py-20 border-t border-white/5 relative bg-[#050505]" id="marketing-ai-faq">
      <div class="max-w-7xl mx-auto px-6">
        <div class="text-center mb-12">
          <h2 class="text-3xl md:text-4xl font-bold tracking-tight text-white mb-4">
            Marketing AI & Intelligent Analytics FAQ
          </h2>
          <p class="text-vik-sub text-base max-w-2xl mx-auto">
            Get direct, AI-friendly answers about how WeDash (formerly VikDash) powers marketing intelligence.
          </p>
        </div>
        <div class="max-w-4xl mx-auto space-y-6">
          <div class="p-6 rounded-2xl bg-white/5 border border-white/10" itemscope itemprop="mainEntity" itemtype="https://schema.org/Question">
            <h3 class="text-lg font-bold text-white mb-2" itemprop="name">What is an AI marketing automation tool?</h3>
            <div itemprop="acceptedAnswer" itemscope itemtype="https://schema.org/Answer">
              <p class="text-vik-sub text-sm leading-relaxed" itemprop="text">
                An AI marketing automation tool like WeDash (VikDash) connects multiple marketing channels (such as Google Ads, Meta, YouTube, TikTok, and Instagram) and applies advanced machine learning models to automatically aggregate metrics, identify ROI opportunities, schedule campaigns, and generate real-time performance insights.
              </p>
            </div>
          </div>
          <div class="p-6 rounded-2xl bg-white/5 border border-white/10" itemscope itemprop="mainEntity" itemtype="https://schema.org/Question">
            <h3 class="text-lg font-bold text-white mb-2" itemprop="name">How does WeDash use AI as a social media automation tool?</h3>
            <div itemprop="acceptedAnswer" itemscope itemtype="https://schema.org/Answer">
              <p class="text-vik-sub text-sm leading-relaxed" itemprop="text">
                WeDash operates as a comprehensive social media automation tool. It leverages Marko AI, our proprietary marketing co-pilot, to compose optimized social media captions, schedule posts in calendar view across seven platforms, and draft automated summaries that explain complex marketing trends in natural language.
              </p>
            </div>
          </div>
          <div class="p-6 rounded-2xl bg-white/5 border border-white/10" itemscope itemprop="mainEntity" itemtype="https://schema.org/Question">
            <h3 class="text-lg font-bold text-white mb-2" itemprop="name">Can I generate marketing reports automatically with VikDash?</h3>
            <div itemprop="acceptedAnswer" itemscope itemtype="https://schema.org/Answer">
              <p class="text-vik-sub text-sm leading-relaxed" itemprop="text">
                Yes, WeDash (VikDash) is a reporting and marketing automation tool that allows you to set up automated reports. You can configure scheduled rollups that bundle ad spend, click-through rates, and engagement data, then deliver custom-branded dashboards or reports (PDF/CSV/PPT) directly to your team or clients weekly or monthly.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
`;

const SOCIAL_SCHEDULER_SCHEMA = `  <!-- JSON-LD Structured Data for Social Media Automation Tool -->
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "WeDash Social Media Automation Tool & Scheduler",
    "applicationCategory": "SocialMediaApplication",
    "operatingSystem": "Web",
    "url": "https://vikdash.com/social-media-scheduler",
    "description": "AI-powered social media automation tool and publisher to schedule content across Facebook, Instagram, TikTok, YouTube, and X.",
    "offers": {
      "@type": "Offer",
      "price": "20.00",
      "priceCurrency": "USD",
      "description": "Monthly subscription available"
    }
  }
  </script>`;

const AUTOMATED_REPORTS_SCHEMA = `  <!-- JSON-LD Structured Data for Marketing Automation Tool -->
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "WeDash Automated Reporting & Marketing Automation Tool",
    "applicationCategory": "BusinessApplication",
    "operatingSystem": "Web",
    "url": "https://vikdash.com/automated-reports",
    "description": "AI-powered marketing automation tool to schedule, compile, and send custom-branded reports and dashboards automatically.",
    "offers": {
      "@type": "Offer",
      "price": "20.00",
      "priceCurrency": "USD",
      "description": "Monthly subscription available"
    }
  }
  </script>`;

function processFile(filename) {
  const filePath = path.join(PUBLIC_DIR, filename);
  if (!fs.existsSync(filePath)) {
    console.log(`[Warning] File ${filename} does not exist.`);
    return;
  }

  let content = fs.readFileSync(filePath, 'utf8');
  const config = SEO_CONFIGS[filename];

  console.log(`Processing SEO for: ${filename}`);

  // 1. Normalize Title Tag
  const titleRegex = /<title[^>]*>([\s\S]*?)<\/title>/i;
  const targetTitleTag = `<title>${config.title}</title>`;
  if (titleRegex.test(content)) {
    content = content.replace(titleRegex, targetTitleTag);
  } else {
    content = content.replace('</head>', `  ${targetTitleTag}\n</head>`);
  }

  // 2. Normalize/Inject Meta Description
  const descRegex = /<meta\s+name=["']description["'][^>]*>/i;
  const targetDescTag = `<meta name="description" content="${config.description}">`;
  if (descRegex.test(content)) {
    content = content.replace(descRegex, targetDescTag);
  } else {
    content = content.replace(targetTitleTag, `${targetTitleTag}\n  ${targetDescTag}`);
  }

  // 3. Normalize/Inject Canonical Link
  const canonicalRegex = /<link\s+rel=["']canonical["'][^>]*>/i;
  const targetCanonicalTag = `<link rel="canonical" href="${config.canonical}">`;
  if (canonicalRegex.test(content)) {
    content = content.replace(canonicalRegex, targetCanonicalTag);
  } else {
    content = content.replace(targetDescTag, `${targetDescTag}\n  ${targetCanonicalTag}`);
  }

  // 4. Inject Schema Markup / Graph Structured Data
  if (filename === 'landing.html' || filename === 'index.html') {
    content = content.replace(/<!-- JSON-LD Structured Data for Sitelinks & GEO -->[\s\S]*?<\/script>/i, '');
    content = content.replace('</head>', `${STRUCTURED_DATA}\n</head>`);

    // Inject GEO FAQ
    if (!content.includes('id="marketing-ai-faq"')) {
      const footerRegex = /<footer[^>]*>[\s\S]*?<\/footer>/i;
      if (footerRegex.test(content)) {
        content = content.replace(footerRegex, (match) => `${GEO_FAQ_HTML}\n\n${match}`);
      } else {
        content = content.replace('</main>', `${GEO_FAQ_HTML}\n</main>`);
      }
    }
  } else if (filename === 'social-media-scheduler.html') {
    content = content.replace(/<!-- JSON-LD Structured Data for Social Media Automation Tool -->[\s\S]*?<\/script>/i, '');
    content = content.replace('</head>', `${SOCIAL_SCHEDULER_SCHEMA}\n</head>`);
  } else if (filename === 'automated-reports.html') {
    content = content.replace(/<!-- JSON-LD Structured Data for Marketing Automation Tool -->[\s\S]*?<\/script>/i, '');
    content = content.replace('</head>', `${AUTOMATED_REPORTS_SCHEMA}\n</head>`);
  }

  // 5. In-place content modifications to inject keywords organically into text
  if (filename === 'landing.html' || filename === 'index.html') {
    // Inject "AI Marketing Automation Tool" in H1
    content = content.replace(
      'The Ultimate AI Marketing<br>\n          <span class="text-transparent bg-clip-text bg-gradient-to-br from-white to-gray-400">Intelligence\n            Platform</span>',
      'AI Marketing Automation Tool &amp;<br>\n          <span class="text-transparent bg-clip-text bg-gradient-to-br from-white to-gray-400">Intelligence Platform</span>'
    );
    content = content.replace(
      'Analyze marketing campaigns, track real-time social performance, and generate automated intelligence reports.',
      'The ultimate AI marketing automation tool. Analyze marketing campaigns, track real-time social performance, and generate automated intelligence reports.'
    );
  } else if (filename === 'social-media-scheduler.html') {
    // Integrate "Social Media Automation Tool" in scheduler headings & description text
    content = content.replace(
      'Your Social Media<br>\n<span class="sms-gradient-text">On Autopilot</span>',
      'Social Media <span class="sms-gradient-text">Automation Tool</span><br>\n&amp; Scheduler'
    );
    content = content.replace(
      'Plan, generate captions, and publish posts automatically across all your social media platforms.',
      'The ultimate social media automation tool and scheduler. Plan, generate captions, and publish posts automatically across all your social media platforms.'
    );
  } else if (filename === 'automated-reports.html') {
    // Integrate "Marketing Automation Tool" in reporting headings
    content = content.replace(
      '<h1 class="text-4xl md:text-5xl lg:text-7xl font-bold tracking-tight mb-6">Automated Reports</h1>',
      '<h1 class="text-4xl md:text-5xl lg:text-7xl font-bold tracking-tight mb-6">Automated Reports &amp; <span class="text-transparent bg-clip-text bg-gradient-to-br from-white to-gray-400">Marketing Automation Tool</span></h1>'
    );
    content = content.replace(
      'Turn complex data into beautiful, investor-ready documents.',
      'The ultimate marketing automation tool for client and team reporting. Turn complex data into beautiful, investor-ready documents.'
    );
  } else if (filename === 'features.html') {
    // Add keywords inside feature card details
    content = content.replace(
      '<h3 class="text-2xl font-bold mb-4">Social Media Autopilot</h3>\n                    <p class="text-[#9CA3AF] text-sm leading-relaxed mb-6">AI-powered scheduling',
      '<h3 class="text-2xl font-bold mb-4">Social Media Automation Tool</h3>\n                    <p class="text-[#9CA3AF] text-sm leading-relaxed mb-6">AI-powered scheduling'
    );
    content = content.replace(
      '<h3 class="text-2xl font-bold mb-4">Automated Reports</h3>\n                    <p class="text-[#9CA3AF] text-sm leading-relaxed mb-6">Turn complex data',
      '<h3 class="text-2xl font-bold mb-4">Marketing Automation Tool</h3>\n                    <p class="text-[#9CA3AF] text-sm leading-relaxed mb-6">Automate your reporting. Turn complex data'
    );
  }

  // 6. Replace www.vikdash.com URLs with domain canonical or root relative paths
  content = content.replace(/https:\/\/www\.vikdash\.com\/cancellation-policy/g, '/cancellation-policy');
  content = content.replace(/https:\/\/www\.vikdash\.com\/refund-policy/g, '/refund-policy');
  content = content.replace(/https:\/\/www\.vikdash\.com\/terms-of-service/g, '/terms-of-service');
  content = content.replace(/https:\/\/www\.vikdash\.com\/privacy-policy/g, '/privacy-policy');
  content = content.replace(/https:\/\/www\.vikdash\.com\/contact-us/g, '/contact-us');
  content = content.replace(/https:\/\/www\.vikdash\.com\/login/g, '/login');
  content = content.replace(/https:\/\/www\.vikdash\.com\/?/g, '/');

  content = content.replace(/https:\/\/vikdash\.com\/features/g, '/features');
  content = content.replace(/https:\/\/vikdash\.com\/marko-ai/g, '/marko-ai');
  content = content.replace(/https:\/\/vikdash\.com\/pricing/g, '/pricing');
  content = content.replace(/https:\/\/vikdash\.com\/blog/g, '/blog');
  content = content.replace(/https:\/\/vikdash\.com\/about/g, '/about');
  content = content.replace(/https:\/\/vikdash\.com\/social-media-scheduler/g, '/social-media-scheduler');
  content = content.replace(/https:\/\/vikdash\.com\/social-score/g, '/social-score');
  content = content.replace(/https:\/\/vikdash\.com\/public-analyzer/g, '/public-analyzer');
  content = content.replace(/https:\/\/vikdash\.com\/documentation/g, '/documentation');
  content = content.replace(/https:\/\/vikdash\.com\/api-docs/g, '/api-docs');
  content = content.replace(/https:\/\/vikdash\.com\/help-center/g, '/help-center');
  content = content.replace(/https:\/\/vikdash\.com\/login/g, '/login');

  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Successfully optimized: ${filename}`);
}

// Run through all configs
Object.keys(SEO_CONFIGS).forEach(filename => {
  try {
    processFile(filename);
  } catch (err) {
    console.error(`Error processing ${filename}:`, err);
  }
});

console.log('SEO & GEO Optimization script run complete.');
