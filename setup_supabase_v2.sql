-- ═══════════════════════════════════════════════════════════
-- VikDash v2 — Production Database Schema
-- Run this in your Supabase SQL Editor
-- ═══════════════════════════════════════════════════════════

-- 1. Users (Auth + Roles)
CREATE TABLE IF NOT EXISTS public.analyzer_users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    avatar_url TEXT,
    role TEXT DEFAULT 'free' CHECK (role IN ('free', 'pro', 'admin')),
    provider TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. Profiles (Canonical store for tracked profiles)
CREATE TABLE IF NOT EXISTS public.analyzer_profiles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    platform TEXT NOT NULL,
    username TEXT NOT NULL,
    external_id TEXT,
    display_name TEXT,
    avatar_url TEXT,
    profile_url TEXT,
    bio TEXT,
    verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    UNIQUE(platform, username)
);

-- 3. Profile Snapshots (Daily tracking for historical data)
CREATE TABLE IF NOT EXISTS public.analyzer_snapshots (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    profile_id UUID REFERENCES public.analyzer_profiles(id) ON DELETE CASCADE,
    followers BIGINT DEFAULT 0,
    following BIGINT DEFAULT 0,
    total_views BIGINT DEFAULT 0,
    total_posts INTEGER DEFAULT 0,
    engagement_rate DECIMAL(8,4) DEFAULT 0,
    upload_frequency DECIMAL(8,2) DEFAULT 0,
    avg_views BIGINT DEFAULT 0,
    avg_likes BIGINT DEFAULT 0,
    avg_comments BIGINT DEFAULT 0,
    estimated_grade TEXT,
    estimated_rank INTEGER DEFAULT 0,
    data_source TEXT DEFAULT 'scrape',
    raw_json JSONB,
    recent_posts JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 4. Search Logs (Analytics on what people search for)
CREATE TABLE IF NOT EXISTS public.analyzer_search_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID,
    platform TEXT NOT NULL,
    username TEXT NOT NULL,
    ip_address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_snapshots_profile_id ON public.analyzer_snapshots(profile_id);
CREATE INDEX IF NOT EXISTS idx_snapshots_created_at ON public.analyzer_snapshots(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_platform_username ON public.analyzer_profiles(platform, username);
CREATE INDEX IF NOT EXISTS idx_search_logs_created_at ON public.analyzer_search_logs(created_at DESC);

-- RLS Policies (Allow all for server-side API usage)
ALTER TABLE public.analyzer_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analyzer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analyzer_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analyzer_search_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all analyzer_users" ON public.analyzer_users FOR ALL USING (true);
CREATE POLICY "Allow all analyzer_profiles" ON public.analyzer_profiles FOR ALL USING (true);
CREATE POLICY "Allow all analyzer_snapshots" ON public.analyzer_snapshots FOR ALL USING (true);
CREATE POLICY "Allow all analyzer_search_logs" ON public.analyzer_search_logs FOR ALL USING (true);
