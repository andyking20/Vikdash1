require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function createTable() {
    // Try to insert a test row - if the table doesn't exist, we'll know
    const { error } = await supabase.from('vikdash_provider_tokens').select('id').limit(1);

    if (error && error.message.includes('does not exist')) {
        console.log('Table vikdash_provider_tokens does not exist. Please create it in Supabase SQL editor:');
        console.log(`
CREATE TABLE vikdash_provider_tokens (
    id SERIAL PRIMARY KEY,
    user_email TEXT NOT NULL,
    provider TEXT NOT NULL,
    access_token TEXT NOT NULL DEFAULT '',
    refresh_token TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_email, provider)
);

-- Enable RLS
ALTER TABLE vikdash_provider_tokens ENABLE ROW LEVEL SECURITY;

-- Allow full access (same as other vikdash tables)
CREATE POLICY "Allow all operations" ON vikdash_provider_tokens FOR ALL USING (true) WITH CHECK (true);
        `);
    } else if (error) {
        console.log('Error checking table:', error.message);
    } else {
        console.log('Table vikdash_provider_tokens already exists!');
    }
}

createTable();
