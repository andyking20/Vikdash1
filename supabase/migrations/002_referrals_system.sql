-- Migration: Referral System
CREATE TABLE IF NOT EXISTS user_referrals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    referrer_email TEXT NOT NULL,
    referred_email TEXT NOT NULL UNIQUE,
    status TEXT DEFAULT 'completed',
    credit_amount NUMERIC DEFAULT 5.0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Alter vikdash_users to add referral fields if they don't exist
ALTER TABLE vikdash_users ADD COLUMN IF NOT EXISTS referral_code TEXT UNIQUE;
ALTER TABLE vikdash_users ADD COLUMN IF NOT EXISTS referral_credits NUMERIC DEFAULT 0;
