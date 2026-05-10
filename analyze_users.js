const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function analyzeUsers() {
    const { data: users, error: uError } = await supabase.from('users').select('*');
    const { data: sessions, error: sError } = await supabase.from('sessions').select('*');
    
    if (uError || sError) {
        console.error('Error:', uError || sError);
        return;
    }
    
    console.log(`Total users: ${users.length}`);
    console.log(`Total sessions: ${sessions.length}`);
    
    const userStats = users.map(u => {
        const userSessions = sessions.filter(s => s.user_email === u.email);
        const hasSession = userSessions.length > 0;
        const usedGoogle = userSessions.some(s => s.provider === 'google');
        const usedLocal = userSessions.some(s => s.provider === 'credentials' || s.provider === 'email' || s.provider === 'local');
        
        let actualProvider = 'Manual Email';
        // If they have google sessions and no local sessions, probably Google.
        // Or if users.provider is something else.
        if (u.provider && u.provider !== 'local') {
            actualProvider = u.provider;
        } else if (usedGoogle && !usedLocal) {
            actualProvider = 'Google';
        } else if (usedLocal) {
            actualProvider = 'Manual Email';
        } else if (hasSession) {
             actualProvider = userSessions[0].provider; // just in case
        }
        
        return {
            id: u.id,
            email: u.email,
            signupMethod: actualProvider,
            hasLoggedIn: hasSession
        };
    });
    
    console.table(userStats);
}

analyzeUsers();
