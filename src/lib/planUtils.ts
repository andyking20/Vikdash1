export type PlanTier = 'free' | 'basic' | 'pro' | 'max';

export function getUserPlan(email: string | null | undefined, sessionPlan?: string | null, sessionPlanEndsAt?: string | null): PlanTier {
    if (email) {
        const cleanEmail = email.toLowerCase().trim();
        // Specific user requested to be max (enterprise) permanently
        if (cleanEmail === 'vikdashbusiness@gmail.com') return 'max';
    }

    // 1. Fully Sync With Database (passed dynamically from NextAuth JWT)
    if (sessionPlan && ['free', 'basic', 'pro', 'max'].includes(sessionPlan.toLowerCase())) {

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
