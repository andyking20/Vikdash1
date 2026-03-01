-- SUPABASE COMPLETE MIGRATION SCHEMA FOR WE-DASH MARKETING (VIKDASH)
-- Copy and paste this entirely into your Supabase SQL Editor and click RUN.

-- 1. Users Table
CREATE TABLE IF NOT EXISTS public.users (
    id TEXT PRIMARY KEY,
    name TEXT,
    email TEXT UNIQUE NOT NULL,
    vikdash_id TEXT,
    job_role TEXT,
    password_hash TEXT,
    provider TEXT DEFAULT 'local',
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    referral_code TEXT,
    referral_credits INTEGER DEFAULT 0,
    plan TEXT DEFAULT 'free'
);

-- 2. Sessions Table
CREATE TABLE IF NOT EXISTS public.sessions (
    session_id TEXT PRIMARY KEY,
    user_email TEXT REFERENCES public.users(email) ON DELETE CASCADE,
    provider TEXT,
    ip TEXT,
    device TEXT,
    location TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. OTPs Table
CREATE TABLE IF NOT EXISTS public.otps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    otp TEXT NOT NULL,
    type TEXT NOT NULL,
    expires_at BIGINT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. OTP Requests Rate Limiting
CREATE TABLE IF NOT EXISTS public.otp_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    timestamp BIGINT NOT NULL
);

-- 5. Workspaces Table
CREATE TABLE IF NOT EXISTS public.workspaces (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    owner_email TEXT REFERENCES public.users(email) ON DELETE CASCADE,
    members JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_email TEXT REFERENCES public.users(email) ON DELETE CASCADE,
    title TEXT,
    message TEXT,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Reports History (Generated & Uploaded Reports)
CREATE TABLE IF NOT EXISTS public.reports (
    id TEXT PRIMARY KEY,
    user_email TEXT REFERENCES public.users(email) ON DELETE CASCADE,
    title TEXT,
    platform TEXT,
    file_path TEXT, -- Optional, if storing raw file in Supabase Storage bucket
    file_content TEXT, -- For raw CSV/JSON text fallbacks if no bucket
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. User Activity Logs
CREATE TABLE IF NOT EXISTS public.user_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_email TEXT REFERENCES public.users(email) ON DELETE CASCADE,
    activity_type TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Marko AI Chat History Memory
CREATE TABLE IF NOT EXISTS public.marko_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_email TEXT REFERENCES public.users(email) ON DELETE CASCADE,
    role TEXT NOT NULL, -- 'user', 'assistant', 'system'
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. Marko AI Usage Limits
CREATE TABLE IF NOT EXISTS public.marko_limits (
    user_email TEXT PRIMARY KEY REFERENCES public.users(email) ON DELETE CASCADE,
    prompts_used INTEGER DEFAULT 0,
    last_reset TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. Ads/Analytics Cache
CREATE TABLE IF NOT EXISTS public.ads_cache (
    key TEXT PRIMARY KEY,
    data JSONB NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- RLS (Row Level Security) - Explicitly disabling strict RLS so our backend APIs can safely write to it with the anon key without hassle, 
-- or you can use your service_role key. Since we use Server Actions/Edge Routes, security is enforced on the server.
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.otps DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.otp_requests DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activities DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.marko_history DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.marko_limits DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.ads_cache DISABLE ROW LEVEL SECURITY;
