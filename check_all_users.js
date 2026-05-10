const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkAllUsers() {
    const { data: users, error: uError } = await supabase.from('users').select('*');
    const { data: vikdashUsers, error: vuError } = await supabase.from('vikdash_user_registry').select('*');
    const { data: sessions, error: sError } = await supabase.from('sessions').select('*');
    
    if (uError) console.error('Error users:', uError);
    if (vuError) console.error('Error vikdash_user_registry:', vuError);
    if (sError) console.error('Error sessions:', sError);
    
    const allUsersMap = new Map();
    
    if (users) {
        users.forEach(u => {
            allUsersMap.set(u.email, {
                id: u.id,
                email: u.email,
                signupMethod: 'Manual Email',
                isVerified: u.is_verified,
                hasLoggedIn: false
            });
        });
    }
    
    if (vikdashUsers) {
        vikdashUsers.forEach(u => {
            if (!allUsersMap.has(u.email)) {
                allUsersMap.set(u.email, {
                    id: u.id || u.email,
                    email: u.email,
                    signupMethod: 'Google',
                    isVerified: true,
                    hasLoggedIn: false
                });
            } else {
                allUsersMap.get(u.email).signupMethod = 'Google + Manual';
            }
        });
    }
    
    if (sessions) {
        sessions.forEach(s => {
            if (allUsersMap.has(s.user_email)) {
                allUsersMap.get(s.user_email).hasLoggedIn = true;
            } else {
                 allUsersMap.set(s.user_email, {
                    id: 'Unknown',
                    email: s.user_email,
                    signupMethod: s.provider === 'google' ? 'Google' : s.provider,
                    isVerified: true,
                    hasLoggedIn: true
                });
            }
        });
    }
    
    const finalUsers = Array.from(allUsersMap.values());
    console.log(`Total Unique Registered Users: ${finalUsers.length}`);
    console.table(finalUsers);
}

checkAllUsers();
