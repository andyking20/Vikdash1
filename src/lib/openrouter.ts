const OPENROUTER_KEYS = [
    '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', // Primary key (has credits)
    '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'  // Secondary fallback key
];

// In-memory state to track active key index across serverless executions
let activeKeyIndex = 0;

export async function fetchOpenRouterWithKeyFallback(bodyPayload: any): Promise<{ answer: string; llmModel: string; error?: string }> {
    for (let i = 0; i < OPENROUTER_KEYS.length; i++) {
        const currentKey = OPENROUTER_KEYS[activeKeyIndex];
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 second timeout to prevent Vercel 504 limit

        try {
            const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${currentKey}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': 'https://vikdash.vercel.app',
                    'X-Title': 'VikDash Marko AI',
                },
                body: JSON.stringify(bodyPayload),
                signal: controller.signal
            });
            clearTimeout(timeoutId);

            if (res.ok) {
                const data = await res.json();
                const answer = data.choices?.[0]?.message?.content || '';
                if (answer) {
                    return { answer, llmModel: data.model || (bodyPayload.model || bodyPayload.models?.[0] || 'unknown') };
                } else {
                    return { answer: '', llmModel: '', error: 'empty_answer' };
                }
            } else {
                const errText = await res.text();
                // Check if the API request failed due to limits, quota, or credits on the account level
                const isLimitError = res.status === 402 || 
                                     res.status === 429 || 
                                     res.status === 403 || 
                                     errText.toLowerCase().includes('limit') || 
                                     errText.toLowerCase().includes('credit') || 
                                     errText.toLowerCase().includes('quota') || 
                                     errText.toLowerCase().includes('balance') ||
                                     errText.toLowerCase().includes('insufficient');

                console.error(`[OpenRouter Fallback] Key ${activeKeyIndex} failed: HTTP ${res.status} — isLimit: ${isLimitError}`);

                if (isLimitError) {
                    console.log(`[OpenRouter Fallback] Key ${activeKeyIndex} exhausted. Changing API key in background...`);
                    // Update key globally for subsequent requests
                    activeKeyIndex = (activeKeyIndex + 1) % OPENROUTER_KEYS.length;
                    continue; // Loop continues to try the new key
                } else {
                    // Not a key-level limit, maybe a model error, so return the error to let fallback model tiers handle it
                    return { answer: '', llmModel: '', error: errText };
                }
            }
        } catch (e: any) {
            clearTimeout(timeoutId);
            console.error(`[OpenRouter Fallback] Fetch exception: ${e.message}`);
            return { answer: '', llmModel: '', error: e.message }; // Network error, handled by model tier fallback
        }
    }
    
    return { answer: '', llmModel: '', error: 'All API keys exhausted' };
}
