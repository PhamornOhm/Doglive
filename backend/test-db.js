require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const ws = require('ws');
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY,
  { realtime: { transport: ws } }
);
async function test() {
  const { data: users, error: usersErr } = await supabaseAdmin.auth.admin.listUsers();
  if (usersErr || !users.users.length) {
    console.log("No users found");
    return;
  }
  const userId = users.users[0].id;
  console.log("Testing with userId:", userId);
  
  const { data: profile, error: profErr } = await supabaseAdmin.from('profiles').select('*').eq('id', userId).single();
  console.log("Profile fetch:", profile, profErr);
  
  const { data: upsertData, error: upsertErr } = await supabaseAdmin.from('profiles').upsert({
    id: userId,
    streak_count: 1,
    last_claim_date: new Date().toISOString()
  });
  console.log("Upsert result:", upsertData, upsertErr);
}
test();
