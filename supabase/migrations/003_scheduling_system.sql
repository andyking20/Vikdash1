-- ====================================================================
-- VikDash Database Migration - Scheduling System
-- ====================================================================

-- 1. Channels Table (Saved connected social accounts)
CREATE TABLE IF NOT EXISTS scheduling_channels (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    platform_id TEXT NOT NULL,
    account_name TEXT NOT NULL,
    account_handle TEXT,
    avatar_url TEXT,
    access_token TEXT,
    refresh_token TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT true,
    connected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for fast lookup by user
CREATE INDEX IF NOT EXISTS idx_scheduling_channels_user_id ON scheduling_channels(user_id);


-- 2. Posts Table (The queue and history)
CREATE TABLE IF NOT EXISTS scheduled_posts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT,
    content_text TEXT,
    content_media JSONB DEFAULT '[]'::jsonb,
    content_hashtags JSONB DEFAULT '[]'::jsonb,
    content_mentions JSONB DEFAULT '[]'::jsonb,
    content_first_comment TEXT,
    channel_ids JSONB DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'draft',
    scheduled_at TIMESTAMP WITH TIME ZONE,
    tags JSONB DEFAULT '[]'::jsonb,
    repeat_config JSONB,
    delay_minutes INTEGER,
    error_message TEXT,
    published_urls JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indices for queue processing and fetching
CREATE INDEX IF NOT EXISTS idx_scheduled_posts_user_id ON scheduled_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_scheduled_posts_status ON scheduled_posts(status);
CREATE INDEX IF NOT EXISTS idx_scheduled_posts_scheduled_at ON scheduled_posts(scheduled_at);

-- Trigger to auto-update updated_at on posts
CREATE OR REPLACE FUNCTION update_scheduling_posts_modtime()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_scheduled_posts_modtime
    BEFORE UPDATE ON scheduled_posts
    FOR EACH ROW
    EXECUTE FUNCTION update_scheduling_posts_modtime();
