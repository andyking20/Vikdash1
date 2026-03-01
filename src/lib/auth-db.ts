import fs from 'fs/promises';
import path from 'path';
import bcrypt from 'bcryptjs';

const isVercel = process.env.VERCEL === '1' || process.env.VERCEL === 'true' || process.env.NEXT_PUBLIC_VERCEL_ENV;
const DATA_DIR = isVercel ? '/tmp/.vikdash_data' : path.join(process.cwd(), '.vikdash_data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');
const OTPS_FILE = path.join(DATA_DIR, 'otps.json');

// Ensure data dir exists
async function ensureDb() {
    try {
        await fs.access(DATA_DIR);
    } catch {
        await fs.mkdir(DATA_DIR, { recursive: true });
    }
    try {
        await fs.access(USERS_FILE);
    } catch {
        await fs.writeFile(USERS_FILE, JSON.stringify([]));
    }
    try {
        await fs.access(SESSIONS_FILE);
    } catch {
        await fs.writeFile(SESSIONS_FILE, JSON.stringify([]));
    }
    try {
        await fs.access(OTPS_FILE);
    } catch {
        await fs.writeFile(OTPS_FILE, JSON.stringify([]));
    }
}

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
};

export type SessionDb = {
    session_id: string;
    user_id: string;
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

export async function getUsers(): Promise<UserDb[]> {
    await ensureDb();
    const data = await fs.readFile(USERS_FILE, 'utf-8');
    return JSON.parse(data);
}

export async function getSessions(): Promise<SessionDb[]> {
    await ensureDb();
    const data = await fs.readFile(SESSIONS_FILE, 'utf-8');
    return JSON.parse(data);
}

export async function getOtps(): Promise<OtpDb[]> {
    await ensureDb();
    const data = await fs.readFile(OTPS_FILE, 'utf-8');
    return JSON.parse(data);
}

export async function saveUser(user: UserDb) {
    const users = await getUsers();
    const existingIdx = users.findIndex(u => u.email === user.email);
    if (existingIdx !== -1) {
        users[existingIdx] = user;
    } else {
        users.push(user);
    }
    await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
}

export async function saveSession(session: SessionDb) {
    const sessions = await getSessions();
    sessions.push(session);
    await fs.writeFile(SESSIONS_FILE, JSON.stringify(sessions, null, 2));
}

export async function saveOtp(email: string, otp: string, type: 'register' | 'forgot') {
    const otps = await getOtps();
    // Keep only the latest for an email
    const filtered = otps.filter(o => o.email !== email || o.type !== type);
    filtered.push({ email, otp, type, expires_at: Date.now() + 1 * 60 * 1000 }); // 1 min expiry
    await fs.writeFile(OTPS_FILE, JSON.stringify(filtered, null, 2));
}

export async function verifyOtp(email: string, otp: string, type: 'register' | 'forgot'): Promise<boolean> {
    const otps = await getOtps();
    const match = otps.find(o => o.email === email && o.type === type && o.otp === otp);
    if (!match) return false;
    if (Date.now() > match.expires_at) return false;

    // Once verified, remove it
    const filtered = otps.filter(o => o !== match);
    await fs.writeFile(OTPS_FILE, JSON.stringify(filtered, null, 2));

    return true;
}

export async function getUserByEmail(email: string): Promise<UserDb | null> {
    const users = await getUsers();
    return users.find(u => u.email === email) || null;
}

export function generateVikDashId(email: string) {
    const hash = Array.from(email).reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) | 0, 0);
    return `VD-${Math.abs(hash).toString(16).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
}
