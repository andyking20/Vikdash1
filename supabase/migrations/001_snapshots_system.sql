-- ═══════════════════════════════════════════════════════════════
-- CloudOPS 4.6 — Social Media Snapshot & Report System
-- Database Migration: Profiles, Snapshots, Metrics Index, Logs
-- ═══════════════════════════════════════════════════════════════

-- 1) PROFILES — tracked social media accounts
CREATE TABLE IF NOT EXISTS sm_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    platform TEXT NOT NULL CHECK (platform IN ('youtube', 'instagram', 'facebook', 'x', 'tiktok')),
    handle TEXT NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    bio TEXT,
    profile_url TEXT,
    verified BOOLEAN DEFAULT FALSE,
    last_snapshot_at TIMESTAMPTZ,
    snapshot_count INTEGER DEFAULT 0,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'paused', 'requires_oauth', 'error')),
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(platform, handle)
);

-- 2) SNAPSHOTS — daily metric captures with delta compression
CREATE TABLE IF NOT EXISTS sm_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES sm_profiles(id) ON DELETE CASCADE,
    snapshot_at TIMESTAMPTZ DEFAULT NOW(),
    metrics_json JSONB NOT NULL,          -- full normalized metrics
    delta_json JSONB,                      -- only changed fields vs previous
    summary_text TEXT,                     -- <=1024 char human-readable summary
    data_source TEXT DEFAULT 'public' CHECK (data_source IN ('official_api', 'public', 'oauth', 'estimated')),
    size_bytes INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3) METRICS INDEX — flattened time-series for fast range queries
CREATE TABLE IF NOT EXISTS sm_metrics_index (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES sm_profiles(id) ON DELETE CASCADE,
    metric_name TEXT NOT NULL,
    metric_value NUMERIC NOT NULL,
    metric_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4) REQUEST LOG — audit trail for all fetch operations
CREATE TABLE IF NOT EXISTS sm_request_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID REFERENCES sm_profiles(id) ON DELETE SET NULL,
    platform TEXT NOT NULL,
    handle TEXT NOT NULL,
    requestor_user_id TEXT,
    status TEXT NOT NULL CHECK (status IN ('success', 'cached', 'blocked', 'error', 'rate_limited')),
    error_message TEXT,
    response_time_ms INTEGER,
    attempted_at TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════════════
-- INDEXES for performance
-- ═══════════════════════════════════════════════════════════════
CREATE INDEX IF NOT EXISTS idx_profiles_platform_handle ON sm_profiles(platform, handle);
CREATE INDEX IF NOT EXISTS idx_snapshots_profile_date ON sm_snapshots(profile_id, snapshot_at DESC);
CREATE INDEX IF NOT EXISTS idx_metrics_profile_name_date ON sm_metrics_index(profile_id, metric_name, metric_date DESC);
CREATE INDEX IF NOT EXISTS idx_request_log_attempted ON sm_request_log(attempted_at DESC);

-- ═══════════════════════════════════════════════════════════════
-- FUNCTIONS
-- ═══════════════════════════════════════════════════════════════

-- Auto-update updated_at on profiles
CREATE OR REPLACE FUNCTION update_sm_profiles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_sm_profiles_updated_at
    BEFORE UPDATE ON sm_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_sm_profiles_updated_at();

-- Retention policy: purge snapshots older than 90 days (run via cron)
-- SELECT delete_old_sm_snapshots(90);
CREATE OR REPLACE FUNCTION delete_old_sm_snapshots(retention_days INTEGER DEFAULT 90)
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM sm_snapshots
    WHERE snapshot_at < NOW() - (retention_days || ' days')::INTERVAL;
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;
