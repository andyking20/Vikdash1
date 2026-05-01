export type PlanTier = 'free' | 'starter' | 'basic' | 'pro' | 'max';

// Scheduler plan limits
export const SCHEDULER_LIMITS: Record<PlanTier, {
    platforms: number;
    postsPerMonth: number | 'unlimited';
    teamMembers: number | 'unlimited';
    imageGeneration: number | 'unlimited';
    webhook: boolean;
    api: boolean;
}> = {
    free: { platforms: 0, postsPerMonth: 0, teamMembers: 0, imageGeneration: 0, webhook: false, api: false },
    starter: { platforms: 4, postsPerMonth: 500, teamMembers: 1, imageGeneration: 50, webhook: false, api: false },
    basic: { platforms: 8, postsPerMonth: 'unlimited', teamMembers: 'unlimited', imageGeneration: 100, webhook: false, api: false },
    pro: { platforms: 'unlimited' as any, postsPerMonth: 'unlimited', teamMembers: 'unlimited', imageGeneration: 'unlimited', webhook: false, api: false },
    max: { platforms: 'unlimited' as any, postsPerMonth: 'unlimited', teamMembers: 'unlimited', imageGeneration: 'unlimited', webhook: true, api: true },
};

// Data limits per plan tier
export const DATA_LIMITS: Record<PlanTier, {
    publicAnalyzerPerMonth: number;
    connectedPlatforms: number | 'unlimited';
    dataRangeDays: number;
    markoQueries: number | 'unlimited';
}> = {
    free: { publicAnalyzerPerMonth: 20, connectedPlatforms: 0, dataRangeDays: 30, markoQueries: 10 },
    starter: { publicAnalyzerPerMonth: 40, connectedPlatforms: 4, dataRangeDays: 60, markoQueries: 50 },
    basic: { publicAnalyzerPerMonth: 999999, connectedPlatforms: 8, dataRangeDays: 30, markoQueries: 50 },
    pro: { publicAnalyzerPerMonth: 999999, connectedPlatforms: 'unlimited', dataRangeDays: 730, markoQueries: 'unlimited' },
    max: { publicAnalyzerPerMonth: 999999, connectedPlatforms: 'unlimited', dataRangeDays: 1095, markoQueries: 'unlimited' },
};

export function getUserPlan(email: string | null | undefined, sessionPlan?: string | null, sessionPlanEndsAt?: string | null): PlanTier {
    if (email) {
        const cleanEmail = email.toLowerCase().trim();
        // Specific user requested to be max (enterprise) permanently
        if (cleanEmail === 'vikdashbusiness@gmail.com') return 'max';
    }

    // 1. Fully Sync With Database (passed dynamically from NextAuth JWT)
    if (sessionPlan && ['free', 'starter', 'basic', 'pro', 'max'].includes(sessionPlan.toLowerCase())) {

        let validPlan = sessionPlan.toLowerCase() as PlanTier;

        // Auto-Downgrade System for 30-Day Cycles
        if (validPlan !== 'free' && sessionPlanEndsAt) {
            const endDate = new Date(sessionPlanEndsAt);
            const now = new Date();
            if (now > endDate) {
                validPlan = 'free'; // Expired, forcefully revert to free
            }
        }

        return validPlan;
    }

    // 2. Default Failsafes
    if (!email) return 'free';
    
    // Everyone else is automatically free
    return 'free';
}

// Check if user can access scheduler features
export function canUseScheduler(plan: PlanTier): boolean {
    return plan !== 'free';
}
