export type PlanTier = 'free' | 'basic' | 'pro' | 'max';

export function getUserPlan(email: string | null | undefined, sessionPlan?: string | null): PlanTier {
    // 1. Fully Sync With Database (passed dynamically from NextAuth JWT)
    if (sessionPlan && ['free', 'basic', 'pro', 'max'].includes(sessionPlan.toLowerCase())) {
        return sessionPlan.toLowerCase() as PlanTier;
    }

    // 2. Default Failsafes
    if (!email) return 'free';
    const cleanEmail = email.toLowerCase().trim();

    // Specific user requested to be max (enterprise)
    if (cleanEmail === 'aniketdaarde2000@gmail.com' || cleanEmail === 'aniketdarade2000@gmail.com') return 'max';

    // Everyone else is automatically free
    return 'free';
}
