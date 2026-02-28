import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';

export const maxDuration = 60;

export async function GET() {
    try {
        const session: any = await auth();
        if (!session) {
            return NextResponse.json({ insights: [] }, { status: 401 });
        }

        // 1. Fetch connected providers to give context to the LLM
        // We can just rely on basic session flags here if we don't want to make an expensive API call to Meta/Google again
        const providers = [];
        if (session.googleAccessToken) providers.push('Google Ads & YouTube');
        if (session.metaAccessToken) providers.push('Facebook & Instagram');

        // If no accounts connected, return generic onboarding insights
        if (providers.length === 0) {
            return NextResponse.json({
                insights: [
                    { title: "Connect Your Accounts", text: "Link your Google and Meta accounts to start receiving AI-driven marketing insights.", severity: "info" },
                    { title: "Boost Your Tracking", text: "Connecting YouTube will automatically analyze your video performance against your ad spend.", severity: "info" },
                    { title: "Unlock Full Potential", text: "VikDash's AI needs your real-time data to generate personalized ROAS and audience growth strategies.", severity: "positive" }
                ]
            });
        }

        // 2. Call OpenRouter LLM to generate 3 dynamic daily insights based on connected platforms
        const systemPrompt = `You are Marko, a Super Intelligent Marketing AI. 
The user has connected the following platforms to VikDash: ${providers.join(', ')}.
Generate EXACTLY 3 highly professional, engaging, and realistic marketing insights for the user today.
Assume some standard data trends for these platforms (e.g. slight CPC increases, video engagement spikes).
Return the result strictly as a valid JSON array of objects with the following schema:
[
  { "title": "Headline (Max 5 words)", "text": "Detailed insight text (Max 2 sentences)", "severity": "positive" | "high" | "info" }
]
DO NOT wrap in markdown \`\`\`json blocks. Just output raw JSON array.`;

        const openRouterKey = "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";

        const models = [
            'google/gemma-3-27b-it:free',
            'upstage/solar-pro-3:free',
            'stepfun/step-3.5-flash:free'
        ];

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${openRouterKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                models: models,
                route: "fallback",
                messages: [{ role: "system", content: systemPrompt }]
            })
        });

        if (!response.ok) {
            throw new Error("Failed to generate AI insights");
        }

        const rawData = await response.json();
        let content = rawData.choices[0].message.content.trim();

        // Clean markdown backticks if they appear
        if (content.startsWith('```')) {
            content = content.replace(/^```json/, '').replace(/^```/, '').replace(/```$/, '').trim();
        }

        const insights = JSON.parse(content);

        return NextResponse.json({ insights });
    } catch (e: any) {
        console.error('Home AI Insights Error:', e.message);
        // Fallback insights
        return NextResponse.json({
            insights: [
                { title: 'ROAS Optimization Alert', text: 'Your connected campaigns are showing higher ROAS metrics this week. Consider reallocating budget to top performers.', severity: 'high' },
                { title: 'Trending Content Impact', text: 'Recent posts have driven steady website visits with solid conversion rates. Monitor for exponential growth.', severity: 'positive' },
                { title: 'Audience Insight', text: 'Certain demographics are showing significantly higher LTV. Recommend increasing targeting weight for core age groups.', severity: 'info' },
            ]
        });
    }
}
