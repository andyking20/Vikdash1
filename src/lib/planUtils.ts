export type PlanTier = 'free' | 'basic' | 'pro' | 'max';

export function getUserPlan(email: string | null | undefined): PlanTier {
    if (!email) return 'free';

    const cleanEmail = email.toLowerCase().trim();

    // Specific user requested to be max (enterprise)
    if (cleanEmail === 'aniketdaarde2000@gmail.com' || cleanEmail === 'aniketdarade2000@gmail.com') return 'max';

    // Everyone else is automatically free
    return 'free';
}
