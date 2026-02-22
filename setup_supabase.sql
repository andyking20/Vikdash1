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
