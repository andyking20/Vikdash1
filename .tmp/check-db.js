const { createClient } = require('@supabase/supabase-js'); 
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY); 
Promise.all([
  supabase.from('scheduling_channels').select('id').limit(1),
  supabase.from('vikdash_provider_tokens').select('provider').limit(1)
]).then(res => console.log(JSON.stringify(res))).catch(err => console.log(err));
