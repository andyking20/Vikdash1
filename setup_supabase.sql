-- RUN THIS IN YOUR SUPABASE SQL EDITOR --

-- 1. Create the Users Table
CREATE TABLE IF NOT EXISTS public.vikdash_users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    avatar_url TEXT,
    provider TEXT,
    login_count INTEGER DEFAULT 1,
    last_login TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. Create the Sessions Activity Log
CREATE TABLE IF NOT EXISTS public.vikdash_sessions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_email TEXT NOT NULL,
    provider TEXT,
    session_started TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 3. Setup basic security policies (Allow backend API to read/write)
ALTER TABLE public.vikdash_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vikdash_sessions ENABLE ROW LEVEL SECURITY;

-- Create policies so our server (using Service Role) can bypass RLS, 
-- or we can just allow anonymous inserts from the API.
-- (Since the API runs securely on the server, we just allow all for now)
CREATE POLICY "Allow Service Role" ON public.vikdash_users FOR ALL USING (true);
CREATE POLICY "Allow Service Role" ON public.vikdash_sessions FOR ALL USING (true);

-- 4. public_profile_snapshots (Strategy 1: Server Fetched HTML)
CREATE TABLE IF NOT EXISTS public.public_profile_snapshots (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    platform TEXT NOT NULL,
    handle TEXT NOT NULL,
    followers BIGINT DEFAULT 0,
    following INTEGER DEFAULT 0,
    post_count INTEGER DEFAULT 0,
    avg_likes INTEGER DEFAULT 0,
    avg_comments INTEGER DEFAULT 0,
    captured_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 5. manual_submissions (Strategy 2: User Upload/Crowdsource)
CREATE TABLE IF NOT EXISTS public.manual_submissions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    platform TEXT NOT NULL,
    handle TEXT NOT NULL,
    followers BIGINT DEFAULT 0,
    post_count INTEGER DEFAULT 0,
    likes INTEGER DEFAULT 0,
    comments INTEGER DEFAULT 0,
    source_file TEXT,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 6. community_metrics_store (Strategy 3: Fallback Historic Data)
CREATE TABLE IF NOT EXISTS public.community_metrics_store (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    platform TEXT NOT NULL,
    handle TEXT NOT NULL,
    followers BIGINT DEFAULT 0,
    post_count INTEGER DEFAULT 0,
    avg_likes INTEGER DEFAULT 0,
    avg_comments INTEGER DEFAULT 0,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Set dummy RLS policies for local testing
ALTER TABLE public.public_profile_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manual_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_metrics_store ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow Service Role DB" ON public.public_profile_snapshots FOR ALL USING (true);
CREATE POLICY "Allow Service Role DB" ON public.manual_submissions FOR ALL USING (true);
CREATE POLICY "Allow Service Role DB" ON public.community_metrics_store FOR ALL USING (true);

-- 7. social_profiles (Universal caching for the new Playwright scraping engine)
CREATE TABLE IF NOT EXISTS public.social_profiles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    platform TEXT NOT NULL,
    handle TEXT NOT NULL,
    canonical_url TEXT,
    display_name TEXT,
    avatar_url TEXT,
    followers BIGINT DEFAULT 0,
    following BIGINT DEFAULT 0,
    bio TEXT,
    extra_stats JSONB,
    raw_json JSONB,
    last_scraped TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    UNIQUE(platform, handle)
);

ALTER TABLE public.social_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow Service Role DB" ON public.social_profiles FOR ALL USING (true);

