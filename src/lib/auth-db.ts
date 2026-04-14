import { createClient } from '@supabase/supabase-js';

// Use same client as the rest of the app, ensuring environment variables are loaded
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mock.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'mock';
const supabase = createClient(supabaseUrl, supabaseKey);

export type UserDb = {
    id: string; // unique identity ID
    name: string;
    email: string;
    jobRole: string;
    password_hash?: string;
    provider: string; // 'local' | 'google'
    is_verified: boolean;
    created_at: string;
    referral_code: string;
    referral_credits: number;
    plan: string;
    subscription_start?: string | null;
    subscription_end?: string | null;
};

export type SessionDb = {
    session_id: string;
    user_email: string; // Updated from user_id since schema references email
    provider: string;
    ip: string;
    device: string;
    location: string;
    timestamp: string;
};

export type OtpDb = {
    email: string;
    otp: string;
    expires_at: number;
    type: 'register' | 'forgot';
};

export type OtpRequestDb = {
    email: string;
    timestamp: number;
};

// ========================
// USERS
// ========================

export async function getUsers(): Promise<UserDb[]> {
    const { data: users, error } = await supabase.from('users').select('*');
    if (error) {
        console.error('Supabase getUsers error:', error);
        return [];
    }
    // Map to camelCase / original format if needed, but db matches type
    return users.map((u: any) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        jobRole: u.job_role,
        password_hash: u.password_hash,
        provider: u.provider,
        is_verified: u.is_verified,
        created_at: u.created_at,
        referral_code: u.referral_code,
        referral_credits: u.referral_credits,
        plan: u.plan,
        subscription_start: u.plan_started_at || null,
        subscription_end: u.plan_ends_at || null
    })) as UserDb[];
}

export async function getUserByEmail(email: string): Promise<UserDb | null> {
    const { data, error } = await supabase.from('users').select('*').eq('email', email).single();
    if (error || !data) return null;
    return {
        id: data.id,
        name: data.name,
        email: data.email,
        jobRole: data.job_role,
        password_hash: data.password_hash,
        provider: data.provider,
        is_verified: data.is_verified,
        created_at: data.created_at,
        referral_code: data.referral_code,
        referral_credits: data.referral_credits,
        plan: data.plan,
        subscription_start: data.plan_started_at || null,
        subscription_end: data.plan_ends_at || null
    };
}

/**
 * Check BOTH 'users' (manual signup) and 'vikdash_users' (Google OAuth) tables.
 * Returns the user data if found in either table, along with which table it was found in.
 */
export async function getUserByEmailAcrossTables(email: string): Promise<{ user: UserDb | null, source: 'users' | 'vikdash_users' | null }> {
    // First check the 'users' table (manual signups)
    const localUser = await getUserByEmail(email);
    if (localUser) {
        return { user: localUser, source: 'users' };
    }

    // Then check 'vikdash_users' table (Google OAuth signups)
    const { data, error } = await supabase.from('vikdash_users').select('*').eq('email', email).single();
    if (error || !data) {
        return { user: null, source: null };
    }

    // Map vikdash_users row to UserDb format
    return {
        user: {
            id: data.id?.toString() || data.email,
            name: data.name || 'User',
            email: data.email,
            jobRole: data.job_role || '',
            password_hash: data.password_hash || undefined,
            provider: data.provider || 'google',
            is_verified: true, // Google accounts are always verified
            created_at: data.created_at || new Date().toISOString(),
            referral_code: data.referral_code || '',
            referral_credits: data.referral_credits || 0,
            plan: data.plan || 'free',
            subscription_start: data.plan_started_at || null,
            subscription_end: data.plan_ends_at || null,
        },
        source: 'vikdash_users'
    };
}

export async function saveUser(user: UserDb) {
    // Check if user already exists
    const dbCheck = await supabase.from('users').select('id').eq('email', user.email).single();

    const payload: any = {
        id: user.id || user.email, // fallback if ID is missing (can happen on new signups)
        name: user.name,
        email: user.email,
        job_role: user.jobRole,
        password_hash: user.password_hash,
        provider: user.provider,
        is_verified: user.is_verified,
        created_at: user.created_at,
        referral_code: user.referral_code,
        referral_credits: user.referral_credits,
        plan: user.plan
    };

    if (dbCheck.data) {
        // Update existing
        const { error } = await supabase.from('users').update(payload).eq('email', user.email);
        if (error) {
            console.error('Supabase saveUser UPDATE error:', error);
            throw new Error(`Database error updating user: ${error.message}`);
        }
    } else {
        // Insert new
        const { error } = await supabase.from('users').insert([payload]);
        if (error) {
            console.error('Supabase saveUser INSERT error:', error);
            throw new Error(`Database error saving user: ${error.message}`);
        }
    }
}

// ========================
// SESSIONS
// ========================

export async function getSessions(): Promise<SessionDb[]> {
    const { data, error } = await supabase.from('sessions').select('*');
    if (error) return [];
    return data as SessionDb[];
}

export async function saveSession(session: SessionDb & { user_id?: string }) {
    // Graceful wrapper because old code passed `user_id` instead of email potentially. Assumes it's an email string.
    const userEmail = session.user_email || session.user_id;
    const { error } = await supabase.from('sessions').insert([
        {
            session_id: session.session_id,
            user_email: userEmail,
            provider: session.provider,
            ip: session.ip,
            device: session.device,
            location: session.location,
            timestamp: session.timestamp
        }
    ]);
    if (error) console.error('Supabase saveSession error:', error);
}

// ========================
// OTPS
// ========================

export async function getOtps(): Promise<OtpDb[]> {
    const { data, error } = await supabase.from('otps').select('*');
    if (error) return [];
    return data as OtpDb[];
}

export async function saveOtp(email: string, otp: string, type: 'register' | 'forgot') {
    // Clean old ones optionally, but let's just insert
    const { error } = await supabase.from('otps').insert([
        {
            email,
            otp,
            type,
            expires_at: Date.now() + 2 * 60 * 1000 // 2 minutes
        }
    ]);
    if (error) console.error('Supabase saveOtp error:', error);
}

export async function verifyOtp(email: string, otp: string, type: 'register' | 'forgot'): Promise<boolean> {
    const { data, error } = await supabase.from('otps')
        .select('*')
        .eq('email', email)
        .eq('type', type)
        .eq('otp', otp)
        .gte('expires_at', Date.now()) // Not expired
        .order('created_at', { ascending: false })
        .limit(1);

    if (error || !data || data.length === 0) return false;

    // Delete verified OTP to prevent reuse
    await supabase.from('otps').delete().eq('id', data[0].id);

    return true;
}

// ========================
// OTP RATE LIMITING
// ========================

export async function getOtpRequests(): Promise<{ email: string, timestamps: number[] }[]> {
    // This function originally aggregated timestamps by email locally. 
    // Not explicitly needed outside `checkOtpRateLimit` anymore.
    return [];
}

export async function checkOtpRateLimit(email: string): Promise<{ allowed: boolean, waitMinutes: number }> {
    const oneHourAgo = Date.now() - (60 * 60 * 1000);
    const { data, error } = await supabase.from('otp_requests')
        .select('timestamp')
        .eq('email', email)
        .gte('timestamp', oneHourAgo)
        .order('timestamp', { ascending: true });

    if (error || !data) return { allowed: true, waitMinutes: 0 };

    const count = data.length;
    const now = Date.now();

    if (count === 2) {
        const lastRequest = data[1].timestamp;
        const requiredWait = 5 * 60 * 1000;
        const timePassed = now - lastRequest;
        if (timePassed < requiredWait) {
            return { allowed: false, waitMinutes: Math.ceil((requiredWait - timePassed) / 60000) };
        }
    } else if (count >= 3) {
        const lastRequest = data[count - 1].timestamp;
        const requiredWait = 10 * 60 * 1000;
        const timePassed = now - lastRequest;
        if (timePassed < requiredWait) {
            return { allowed: false, waitMinutes: Math.ceil((requiredWait - timePassed) / 60000) };
        }
    }

    return { allowed: true, waitMinutes: 0 };
}

export async function logOtpRequest(email: string) {
    await supabase.from('otp_requests').insert([{ email, timestamp: Date.now() }]);
}

// ========================
// UTILS
// ========================

export function generateVikDashId(email: string) {
    const hash = Array.from(email).reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) | 0, 0);
    return `VD-${Math.abs(hash).toString(16).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
}

