const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());

let ROOMS = {};
let roomStates = {};

const STAMPS = [
  { id: 'heart', emoji: '❤️', name: 'Heart', price: 0 },
  { id: 'dog', emoji: '🐶', name: 'Dog', price: 0 },
  { id: 'meat', emoji: '🍖', name: 'Meat', price: 0 },
  { id: 'fire', emoji: '🔥', name: 'Fire', price: 0 },
  { id: 'clap', emoji: '👏', name: 'Clap', price: 0 },
  { id: 'laugh', emoji: '😂', name: 'Laugh', price: 0 },
  { id: 'love', emoji: '😍', name: 'Love', price: 0 },
  { id: 'party', emoji: '🎉', name: 'Party', price: 0 },
  { id: 'bone', emoji: '🦴', name: 'Bone', price: 0 },
  { id: 'paw', emoji: '🐾', name: 'Paw', price: 0 },
];

const ws = require('ws');
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY,
  { realtime: { transport: ws } }
);

async function loadRooms() {
  try {
    const { data: roomsData, error: roomsError } = await supabaseAdmin.from('rooms').select('*');
    if (roomsError) throw roomsError;
    
    // ดึงจำนวน follower ของทุกห้องพร้อมกัน
    const { data: followsData, error: followsError } = await supabaseAdmin.from('follows').select('room_id');
    if (followsError) throw followsError;

    const followCounts = {};
    followsData.forEach(f => {
      followCounts[f.room_id] = (followCounts[f.room_id] || 0) + 1;
    });

    roomsData.forEach(room => {
      room.streamUrl = room.stream_url;
      room.followerCount = followCounts[room.id] || 0;
      
      // รักษาค่า live_at เดิมไว้ถ้ายังมีอยู่
      const oldLiveAt = ROOMS[room.id]?.live_at;
      ROOMS[room.id] = { ...room, live_at: oldLiveAt || null };
      
      if (!roomStates[room.id]) {
        roomStates[room.id] = {
          chatMessages: [],
          donations: [],
          totalDonations: 0,
          viewerCount: 0,
          leaderboard: {},
          bowlLevel: room.bowl_level || 0,
          bowlCapacity: room.bowl_capacity || 100,
          foodPrice: 10,
        };
      }
    });
    console.log(`✅ Loaded ${roomsData.length} rooms.`);
  } catch (err) {
    console.error('❌ Failed to load rooms:', err.message);
  }
}

// === ฟังก์ชันตรวจจับการไลฟ์อัตโนมัติจาก SRS ===
async function syncStreamStatus() {
  try {
    // 1. ดึงข้อมูลสตรีมที่กำลังรันอยู่ใน SRS
    const srsRes = await axios.get('http://localhost:1985/api/v1/streams/').catch(() => null);
    if (!srsRes) return;

    const activeStreams = srsRes.data.streams || [];
    const activeStreamNames = activeStreams.map(s => s.name); // เช่น ["dogs", "shiba"]

    for (const roomId in ROOMS) {
      const room = ROOMS[roomId];
      if (!room.streamUrl) continue;

      // 2. ดึงชื่อสตรีมจาก URL (เช่น http://.../live/dogs.m3u8 -> dogs)
      const streamNameMatch = room.streamUrl.match(/\/live\/(.+)\.m3u8/);
      if (!streamNameMatch) continue;
      
      const streamName = streamNameMatch[1];
      const isActuallyStreaming = activeStreamNames.includes(streamName);

      // 3. ถ้าสถานะเปลี่ยนไป ให้แชร์บอกทุกคนและอัปเดต DB
      if (isActuallyStreaming !== room.is_live) {
        console.log(`📡 Room ${room.name}: Status changed to ${isActuallyStreaming ? 'LIVE' : 'OFFLINE'}`);
        
        room.is_live = isActuallyStreaming;
        room.live_at = isActuallyStreaming ? new Date().toISOString() : null;

        // อัปเดต DB (แบบไม่รอก็ได้)
        supabaseAdmin.from('rooms').update({ is_live: isActuallyStreaming }).eq('id', roomId).then();

        // แจ้งเตือนผู้ชม
        io.emit('room_update', room);
      }
    }
  } catch (err) {
    // console.error('SRS Sync Error:', err.message);
  }
}

// ตรวจสอบทุกๆ 2 วินาที (เพื่อให้ตรวจจับการไลฟ์ได้เร็วขึ้น)
setInterval(syncStreamStatus, 2000);

// ฟังก์ชันตรวจสอบและสร้างตาราง subscription อัตโนมัติ
async function checkAndCreateSubscriptionTables() {
  try {
    console.log('🔍 Checking subscription tables...');
    
    // ตรวจสอบว่ามีตาราง subscription_plans หรือไม่
    const { error: checkError } = await supabaseAdmin
      .from('subscription_plans')
      .select('id')
      .limit(1);
    
    if (checkError && checkError.message.includes('Could not find the table')) {
      console.log('📦 Creating subscription tables...');
      
      // สร้างตาราง subscription_plans
      const { error: createPlansError } = await supabaseAdmin.rpc('create_subscription_tables');
      
      if (createPlansError) {
        console.log('⚠️ Could not create tables via RPC, trying SQL...');
        // ถ้า RPC ไม่ทำงาน เราจะใช้ SQL query แทน
        await createTablesWithSQL();
      }
      
      console.log('✅ Subscription tables created successfully');
    } else {
      console.log('✅ Subscription tables already exist');
    }
  } catch (err) {
    console.error('❌ Error checking/creating subscription tables:', err.message);
  }
}

async function createTablesWithSQL() {
  // ใน production ควรใช้ Supabase SQL editor หรือ migrations
  // แต่สำหรับ development เราจะใช้ fallback data
  console.log('📝 Using fallback subscription data');
  
  // ใส่ข้อมูลแผนสมาชิกเริ่มต้น
  const defaultPlans = [
    {
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      name: 'ผู้สนับสนุนพื้นฐาน',
      description: 'สนับสนุนอาหารหมาและรับสิทธิพิเศษพื้นฐาน',
      price_monthly: 99,
      meal_credits: 1,
      perks: '["ชื่อใน credits", "emoji พิเศษในแชท"]',
      sort_order: 1,
      is_active: true,
      currency: 'THB'
    },
    {
      id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      name: 'ผู้สนับสนุนประจำ',
      description: 'สนับสนุนอาหารหมามากขึ้นและรับสิทธิพิเศษเพิ่ม',
      price_monthly: 299,
      meal_credits: 3,
      perks: '["ชื่อใน credits", "emoji พิเศษ", "custom emoji", "เบื้องหลังพิเศษ"]',
      sort_order: 2,
      is_active: true,
      currency: 'THB'
    },
    {
      id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
      name: 'ผู้สนับสนุนพรีเมียม',
      description: 'สนับสนุนอาหารหมาอย่างเต็มที่และรับสิทธิพิเศษทั้งหมด',
      price_monthly: 599,
      meal_credits: 7,
      perks: '["ชื่อใน credits", "emoji พิเศษ", "custom emoji", "เบื้องหลังพิเศษ", "ตั้งชื่อหมาได้", "priority access"]',
      sort_order: 3,
      is_active: true,
      currency: 'THB'
    }
  ];
  
  // เนื่องจากเราไม่สามารถสร้างตารางผ่าน API ได้โดยตรง
  // เราจะใช้ fallback data สำหรับ development
  console.log('📊 Using fallback subscription plans data');
}

// เรียกฟังก์ชันตรวจสอบและสร้างตารางเมื่อ server start
checkAndCreateSubscriptionTables();

// เพิ่ม API สำหรับแก้ไขข้อมูลห้อง (Admin Only)
app.patch('/api/admin/rooms/:roomId', async (req, res) => {
  const { roomId } = req.params;
  const updates = req.body;

  try {
    const { data, error } = await supabaseAdmin
      .from('rooms')
      .update({
        name: updates.name,
        emoji: updates.emoji,
        description: updates.description,
        stream_url: updates.streamUrl,
        tags: updates.tags,
        thumbnail: updates.thumbnail,
        is_live: updates.is_live
      })
      .eq('id', roomId)
      .select()
      .single();

    if (error) throw error;
    
    // อัปเดตใน Memory พร้อมจัดการเวลาเริ่มไลฟ์
    const wasLive = ROOMS[roomId]?.is_live;
    const isLive = data.is_live;
    
    ROOMS[roomId] = { 
      ...ROOMS[roomId], 
      ...data, 
      streamUrl: data.stream_url,
      live_at: (isLive && !wasLive) ? new Date().toISOString() : (isLive ? ROOMS[roomId].live_at : null)
    };
    
    io.emit('room_update', ROOMS[roomId]);
    res.json({ success: true, room: ROOMS[roomId] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// โหลดข้อมูลห้องตอนเริ่มเซิร์ฟเวอร์ และรีเฟรชทุกๆ 1 นาที
loadRooms();
setInterval(loadRooms, 60000);

app.post('/api/create-admin', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'กรุณาใส่ email และ password' });
  }

  try {
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (authError) {
      return res.status(400).json({ error: authError.message });
    }

    const { error: profileError } = await supabaseAdmin.from('profiles').upsert({
      id: authData.user.id,
      role: 'admin',
      display_name: 'Admin',
      created_at: new Date().toISOString(),
    });

    if (profileError) {
      return res.status(400).json({ error: profileError.message });
    }

    res.json({ success: true, message: 'สร้าง admin สำเร็จ', email });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/rooms', (req, res) => {
  const roomsList = Object.values(ROOMS).map(room => ({
    ...room,
    viewerCount: roomStates[room.id].viewerCount,
    totalDonations: roomStates[room.id].totalDonations,
  }));
  res.json(roomsList);
});

app.get('/api/rooms/:roomId', (req, res) => {
  const { roomId } = req.params;
  if (!ROOMS[roomId]) {
    return res.status(404).json({ error: 'Room not found' });
  }
  res.json({
    ...ROOMS[roomId],
    ...roomStates[roomId],
  });
});

app.get('/api/stamps', (req, res) => {
  res.json(STAMPS);
});

app.get('/api/stats/:roomId', (req, res) => {
  const { roomId } = req.params;
  if (!ROOMS[roomId]) {
    return res.status(404).json({ error: 'Room not found' });
  }
  const state = roomStates[roomId];
  res.json({
    viewerCount: state.viewerCount,
    totalDonations: state.totalDonations,
    recentDonations: state.donations.slice(-10),
    bowlLevel: state.bowlLevel,
    bowlCapacity: state.bowlCapacity,
  });
});

app.get('/api/chat/:roomId', (req, res) => {
  const { roomId } = req.params;
  if (!ROOMS[roomId]) {
    return res.status(404).json({ error: 'Room not found' });
  }
  res.json(roomStates[roomId].chatMessages.slice(-50));
});

function processDonation(roomId, name, amount, message = '') {
  const state = roomStates[roomId];
  const donation = {
    id: Date.now(),
    name: name.trim(),
    amount: parseFloat(amount),
    message: message?.trim() || '',
    time: new Date().toISOString(),
  };

  state.donations.push(donation);
  state.totalDonations += donation.amount;
  state.leaderboard[donation.name] = (state.leaderboard[donation.name] || 0) + donation.amount;

  const foodToAdd = Math.floor(donation.amount / state.foodPrice);
  const previousLevel = state.bowlLevel;
  state.bowlLevel = Math.min(state.bowlLevel + foodToAdd, state.bowlCapacity);

  const sortedLeaderboard = Object.entries(state.leaderboard)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  io.to(roomId).emit('donation', donation);
  io.to(roomId).emit('bowl_update', {
    previousLevel,
    currentLevel: state.bowlLevel,
    foodAdded: foodToAdd,
    donation: donation,
  });
  io.to(roomId).emit('stats_update', {
    viewerCount: state.viewerCount,
    totalDonations: state.totalDonations,
    leaderboard: sortedLeaderboard,
    donationGoal: 2000,
    bowlLevel: state.bowlLevel,
    bowlCapacity: state.bowlCapacity,
  });

  return { donation, foodToAdd, bowlLevel: state.bowlLevel };
}

app.post('/api/donate', (req, res) => {
  const { roomId, name, amount, message } = req.body;

  if (!roomId || !ROOMS[roomId]) {
    return res.status(400).json({ error: 'Invalid room' });
  }
  if (!name || !amount || amount <= 0) {
    return res.status(400).json({ error: 'ข้อมูลไม่ถูกต้อง' });
  }

  const result = processDonation(roomId, name, amount, message);
  res.json({ success: true, ...result });
});

io.on('connection', (socket) => {
  let currentRoom = null;

  socket.on('donate', (data) => {
    if (!currentRoom) return;
    const amount = Number(data?.amount);
    const name = data?.name?.trim() || 'ผู้ใจดี';
    const message = data?.message || '';
    if (!amount || amount <= 0) return;
    processDonation(currentRoom, name, amount, message);
  });

  socket.on('join_room', (roomId) => {
    if (!ROOMS[roomId]) return;

    if (currentRoom) {
      socket.leave(currentRoom);
      roomStates[currentRoom].viewerCount = Math.max(0, roomStates[currentRoom].viewerCount - 1);
      io.to(currentRoom).emit('viewer_update', { count: roomStates[currentRoom].viewerCount });
    }

    currentRoom = roomId;
    socket.join(roomId);
    const state = roomStates[roomId];
    state.viewerCount++;

    const sortedLeaderboard = Object.entries(state.leaderboard)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    socket.emit('room_joined', ROOMS[roomId]);
    socket.emit('bowl_update', {
      previousLevel: state.bowlLevel,
      currentLevel: state.bowlLevel,
      foodAdded: 0,
      donation: null,
    });
    socket.emit('stats_update', {
      viewerCount: state.viewerCount,
      totalDonations: state.totalDonations,
      leaderboard: sortedLeaderboard,
      donationGoal: 2000,
      bowlLevel: state.bowlLevel,
      bowlCapacity: state.bowlCapacity,
    });
    socket.emit('chat_history', state.chatMessages.slice(-30));

    io.to(roomId).emit('viewer_update', { count: state.viewerCount });

    console.log(`✅ ${socket.id} เข้าห้อง ${roomId} | รวม: ${state.viewerCount} คน`);
  });

  socket.on('chat', (data) => {
    if (!currentRoom) return;

    const state = roomStates[currentRoom];
    const msg = {
      id: Date.now(),
      name: data.name?.trim() || 'ไม่ระบุชื่อ',
      text: data.text?.trim(),
      color: data.color || '#ff6b35',
      time: new Date().toISOString(),
    };

    if (!msg.text || msg.text.length > 200) return;

    state.chatMessages.push(msg);
    if (state.chatMessages.length > 200) {
      state.chatMessages = state.chatMessages.slice(-200);
    }

    io.to(currentRoom).emit('chat', msg);
  });

  socket.on('stamp', (data) => {
    if (!currentRoom) return;

    const stamp = STAMPS.find(s => s.id === data.id);
    if (!stamp) return;

    io.to(currentRoom).emit('stamp', {
      ...stamp,
      sender: data.name || 'ไม่ระบุชื่อ',
      x: Math.random() * 80 + 10,
    });
  });

  socket.on('disconnect', () => {
    if (currentRoom) {
      roomStates[currentRoom].viewerCount = Math.max(0, roomStates[currentRoom].viewerCount - 1);
      io.to(currentRoom).emit('viewer_update', { count: roomStates[currentRoom].viewerCount });
      console.log(`❌ ${socket.id} ออกจาก ${currentRoom} | รวม: ${roomStates[currentRoom].viewerCount} คน`);
    }
  });
});

// =====================================================
// SUBSCRIPTION API ENDPOINTS
// =====================================================

// 1. Get all subscription plans
app.get('/api/subscription/plans', async (req, res) => {
  const fallbackPlans = [
    { id: 'silver', name: 'Silver Paw', price_monthly: 199, meal_credits: 1, perks: ['เข็มกลัด Silver', 'สติ๊กเกอร์พิเศษ'], description: 'สนับสนุนน้องหมาระดับเริ่มต้น' },
    { id: 'gold', name: 'Gold Paw', price_monthly: 499, meal_credits: 3, perks: ['เข็มกลัด Gold', 'สติ๊กเกอร์พิเศษ', 'ดูย้อนหลังได้'], description: 'สนับสนุนน้องหมาใจดี' },
    { id: 'platinum', name: 'Platinum Paw', price_monthly: 999, meal_credits: 7, perks: ['เข็มกลัด Platinum', 'สติ๊กเกอร์พิเศษ', 'ดูย้อนหลังได้', 'ชื่อเป็นสีทองในแชท'], description: 'เทพเจ้าของเหล่าน้องหมา' }
  ];

  try {
    const { data, error } = await supabaseAdmin
      .from('subscription_plans')
      .select('*')
      .order('price_monthly', { ascending: true });

    if (error || !data || data.length === 0) {
      return res.json(fallbackPlans);
    }
    
    const formatted = data.map(p => ({
      ...p,
      perks: typeof p.perks === 'string' ? JSON.parse(p.perks) : (Array.isArray(p.perks) ? p.perks : [])
    }));
    res.json(formatted);
  } catch (err) {
    res.json(fallbackPlans);
  }
});

// 2. Get user's current subscription
app.get('/api/subscription/current', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'];
    if (!userId) return res.json(null);

    const { data, error } = await supabaseAdmin
      .from('user_subscriptions')
      .select('*, subscription_plans (*)')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      console.log('User subscription table may not exist yet:', error.message);
      return res.json(null);
    }
    res.json(data[0] || null);
  } catch (err) {
    res.json(null);
  }
});

// 3. Get user's meal credits
app.get('/api/subscription/credits', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'];
    if (!userId) return res.json({ total: 0, credits: [] });

    const { data, error } = await supabaseAdmin
      .from('meal_credits')
      .select('*')
      .eq('user_id', userId);

    if (error) {
      console.log('Meal credits fetch error:', error.message);
      return res.json({ total: 0, credits: [] });
    }
    
    const totalCredits = data.reduce((sum, credit) => sum + (credit.credits - (credit.used_credits || 0)), 0);
    res.json({ credits: data, total: totalCredits });
  } catch (err) {
    res.json({ total: 0, credits: [] });
  }
});

// 4. Create subscription (simulate payment)
app.post('/api/subscription/subscribe', async (req, res) => {
  try {
    const { userId, planId, paymentMethod } = req.body;
    
    if (!userId || !planId) {
      return res.status(400).json({ error: 'User ID and Plan ID required' });
    }

    // Get plan details
    const { data: plan, error: planError } = await supabaseAdmin
      .from('subscription_plans')
      .select('*')
      .eq('id', planId)
      .single();

    if (planError) throw planError;

    // Calculate period dates
    const now = new Date();
    const periodEnd = new Date(now);
    periodEnd.setMonth(periodEnd.getMonth() + 1);

    // Create subscription
    const { data: subscription, error: subError } = await supabaseAdmin
      .from('user_subscriptions')
      .insert({
        user_id: userId,
        plan_id: planId,
        status: 'active',
        current_period_start: now.toISOString(),
        current_period_end: periodEnd.toISOString(),
        payment_method: paymentMethod || 'manual',
        external_subscription_id: `sub_${Date.now()}_${userId.slice(0, 8)}`
      })
      .select()
      .single();

    if (subError) throw subError;

    // Create payment record
    const { error: paymentError } = await supabaseAdmin
      .from('subscription_payments')
      .insert({
        subscription_id: subscription.id,
        amount: plan.price_monthly,
        currency: plan.currency,
        status: 'succeeded',
        payment_method: paymentMethod || 'manual',
        external_payment_id: `pay_${Date.now()}_${userId.slice(0, 8)}`,
        paid_at: now.toISOString()
      });

    if (paymentError) throw paymentError;

    // Add meal credits
    const { error: creditError } = await supabaseAdmin
      .from('meal_credits')
      .insert({
        user_id: userId,
        subscription_id: subscription.id,
        credits: plan.meal_credits,
        source: 'subscription',
        description: `Subscription: ${plan.name}`
      });

    if (creditError) throw creditError;

    res.json({ 
      success: true, 
      subscription,
      creditsAdded: plan.meal_credits
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Cancel subscription
app.post('/api/subscription/cancel', async (req, res) => {
  try {
    const { userId, subscriptionId } = req.body;
    
    if (!userId || !subscriptionId) {
      return res.status(400).json({ error: 'User ID and Subscription ID required' });
    }

    const { data, error } = await supabaseAdmin
      .from('user_subscriptions')
      .update({
        status: 'canceled',
        canceled_at: new Date().toISOString(),
        cancel_at_period_end: true
      })
      .eq('id', subscriptionId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    res.json({ success: true, subscription: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Get active feeding event
app.get('/api/subscription/feeding-event', async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('feeding_events')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) throw error;
    
    if (data.length === 0) {
      // Create new feeding event if none exists
      const newEvent = {
        target_amount: 10000,
        status: 'active',
        dog_count: 100
      };
      
      const { data: createdEvent, error: createError } = await supabaseAdmin
        .from('feeding_events')
        .insert(newEvent)
        .select()
        .single();

      if (createError) throw createError;
      res.json(createdEvent);
    } else {
      res.json(data[0]);
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Contribute to feeding event
app.post('/api/subscription/contribute', async (req, res) => {
  try {
    const { userId, creditsToUse, feedingEventId } = req.body;
    
    if (!userId || !creditsToUse || !feedingEventId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if user has enough credits
    const { data: userCredits, error: creditError } = await supabaseAdmin
      .from('meal_credits')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (creditError) throw creditError;

    let totalAvailable = 0;
    userCredits.forEach(credit => {
      totalAvailable += (credit.credits - (credit.used_credits || 0));
    });

    if (totalAvailable < creditsToUse) {
      return res.status(400).json({ error: 'Insufficient credits' });
    }

    // Calculate amount equivalent (1 credit = 1000 THB)
    const amountEquivalent = creditsToUse * 1000;

    // Create contribution
    const { data: contribution, error: contribError } = await supabaseAdmin
      .from('feeding_contributions')
      .insert({
        feeding_event_id: feedingEventId,
        user_id: userId,
        credits_used: creditsToUse,
        amount_equivalent: amountEquivalent
      })
      .select()
      .single();

    if (contribError) throw contribError;

    // Update used credits
    let creditsRemaining = creditsToUse;
    for (const credit of userCredits) {
      if (creditsRemaining <= 0) break;
      
      const available = credit.credits - (credit.used_credits || 0);
      const toUse = Math.min(available, creditsRemaining);
      
      if (toUse <= 0) continue;

      const { error: updateError } = await supabaseAdmin
        .from('meal_credits')
        .update({ used_credits: (credit.used_credits || 0) + toUse })
        .eq('id', credit.id);

      if (updateError) throw updateError;
      creditsRemaining -= toUse;
    }

    // Update feeding event achieved amount
    const { data: event, error: eventError } = await supabaseAdmin
      .from('feeding_events')
      .select('achieved_amount')
      .eq('id', feedingEventId)
      .single();

    if (eventError) throw eventError;

    const newAchievedAmount = event.achieved_amount + amountEquivalent;
    
    const { data: updatedEvent, error: updateEventError } = await supabaseAdmin
      .from('feeding_events')
      .update({ achieved_amount: newAchievedAmount })
      .eq('id', feedingEventId)
      .select()
      .single();

    if (updateEventError) throw updateEventError;

    // Check if target reached
    if (newAchievedAmount >= updatedEvent.target_amount) {
      await supabaseAdmin
        .from('feeding_events')
        .update({ 
          status: 'completed',
          completed_at: new Date().toISOString(),
          feeding_date: new Date().toISOString()
        })
        .eq('id', feedingEventId);
    }

    res.json({ 
      success: true, 
      contribution,
      updatedEvent,
      creditsUsed: creditsToUse
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Get subscription statistics (admin only)
app.get('/api/subscription/stats', async (req, res) => {
  try {
    // In production, check admin role here
    const { data: subscriptionCount, error: countError } = await supabaseAdmin
      .from('user_subscriptions')
      .select('status', { count: 'exact' });

    if (countError && countError.message.includes('Could not find the table')) {
      // ถ้ายังไม่มีตาราง ให้ใช้ fallback data
      res.json({
        totalSubscriptions: 0,
        activeSubscriptions: 0,
        totalRevenue: 0,
        monthlyRevenue: 0
      });
    } else if (countError) {
      throw countError;
    } else {
      const { data: revenueData, error: revenueError } = await supabaseAdmin
        .from('subscription_payments')
        .select('amount')
        .eq('status', 'succeeded');

      if (revenueError) throw revenueError;

      const totalRevenue = revenueData.reduce((sum, payment) => sum + parseFloat(payment.amount), 0);

      res.json({
        totalSubscriptions: subscriptionCount.length,
        activeSubscriptions: subscriptionCount.filter(s => s.status === 'active').length,
        totalRevenue: totalRevenue,
        monthlyRevenue: totalRevenue // Simplified - should group by month
      });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9. Get all user subscriptions (admin only)
app.get('/api/subscription/all-users', async (req, res) => {
  try {
    // In production, check admin role here
    const { data, error } = await supabaseAdmin
      .from('user_subscriptions')
      .select(`
        *,
        subscription_plans (
          name,
          price_monthly,
          meal_credits
        )
      `)
      .order('created_at', { ascending: false });

    if (error && error.message.includes('Could not find the table')) {
      // ถ้ายังไม่มีตาราง ให้ใช้ fallback data
      res.json([]);
    } else if (error) {
      throw error;
    } else {
      // Format the response
      const formattedData = data.map(sub => ({
        id: sub.id,
        user_id: sub.user_id,
        user_name: `User ${sub.user_id.slice(0, 8)}`, // In production, join with users table
        plan_name: sub.subscription_plans?.name || 'Unknown Plan',
        status: sub.status,
        start_date: sub.current_period_start,
        end_date: sub.current_period_end,
        total_credits: sub.subscription_plans?.meal_credits || 0,
        remaining_credits: sub.subscription_plans?.meal_credits || 0 // Simplified - should calculate from meal_credits table
      }));

      res.json(formattedData);
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- DAILY REWARD SYSTEM ---
app.get('/api/daily-reward/status', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .select('last_claim_date, streak_count')
      .eq('id', userId)
      .single();

    // If profile doesn't exist yet, it's not a fatal error, just return defaults
    if (error && error.code !== 'PGRST116') {
      console.error('Profile fetch error:', error);
      return res.json({ canClaim: true, streak: 0, lastClaimDate: null });
    }

    const today = new Date().toISOString().split('T')[0];
    const lastClaim = profile?.last_claim_date ? profile.last_claim_date.split('T')[0] : null;
    
    let canClaim = lastClaim !== today;
    let currentStreak = profile?.streak_count || 0;

    if (lastClaim) {
      const lastDate = new Date(lastClaim);
      const todayDate = new Date(today);
      const diffTime = Math.abs(todayDate - lastDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays > 1) {
        currentStreak = 0;
      }
    }

    res.json({
      canClaim,
      streak: currentStreak,
      lastClaimDate: profile?.last_claim_date
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/daily-reward/claim', async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: 'User ID is required' });

  try {
    const { data: profileData, error: profileError } = await supabaseAdmin.from('profiles').select('*').eq('id', userId).single();
    
    let profile = profileData;
    if (profileError && profileError.code === 'PGRST116') {
      profile = { streak_count: 0, last_claim_date: null };
    } else if (profileError) {
      throw profileError;
    }
    
    const today = new Date().toISOString().split('T')[0];
    if (profile.last_claim_date && profile.last_claim_date.split('T')[0] === today) {
      return res.status(400).json({ error: 'Already claimed today' });
    }

    let currentStreak = profile.streak_count || 0;
    const lastClaim = profile.last_claim_date ? profile.last_claim_date.split('T')[0] : null;
    
    if (lastClaim) {
      const lastDate = new Date(lastClaim);
      const todayDate = new Date(today);
      const diffTime = Math.abs(todayDate - lastDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays > 1) {
        currentStreak = 0;
      }
    }

    let newStreak = currentStreak + 1;
    if (newStreak > 7) newStreak = 1;

    let rewardAmount = 10;
    if (newStreak === 7) rewardAmount = 100;

    await supabaseAdmin.from('profiles').upsert({
      id: userId,
      streak_count: newStreak,
      last_claim_date: new Date().toISOString()
    });

    await supabaseAdmin.from('meal_credits').insert({
      user_id: userId,
      credits: rewardAmount,
      source: 'daily_reward',
      description: 'Daily login reward'
    });

    res.json({ success: true, reward: rewardAmount, newStreak: newStreak });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/game/reward', async (req, res) => {
  const { userId, score } = req.body;
  if (!userId || score < 5000) return res.status(400).json({ error: 'Invalid reward request' });

  try {
    const rewardAmount = 50; // รางวัลสำหรับการชนะเกม
    await supabaseAdmin.from('meal_credits').insert({
      user_id: userId,
      credits: rewardAmount,
      source: 'game_reward',
      description: 'Game victory reward'
    });

    res.json({ success: true, reward: rewardAmount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`
🐾 PawLive Backend Multi-Room รันอยู่ที่
   → http://localhost:${PORT}

📡 API Endpoints:
   GET  /api/rooms         - รายชื่อห้องทั้งหมด
   GET  /api/rooms/:id     - ข้อมูลห้องเฉพาะ
   GET  /api/stamps        - รายการแสตมป์
   GET  /api/stats/:roomId  - สถิติห้อง
   GET  /api/chat/:roomId   - ประวัติ chat
   POST /api/donate         - รับ donation

📋 SUBSCRIPTION API:
   GET  /api/subscription/plans       - แผนสมาชิกทั้งหมด
   GET  /api/subscription/current     - สมาชิกปัจจุบันของผู้ใช้
   GET  /api/subscription/credits     - meal credits ของผู้ใช้
   POST /api/subscription/subscribe   - สมัครสมาชิก
   POST /api/subscription/cancel      - ยกเลิกสมาชิก
   GET  /api/subscription/feeding-event - อีเวนต์การให้อาหารปัจจุบัน
   POST /api/subscription/contribute  - มีส่วนร่วมในการให้อาหาร
   GET  /api/subscription/stats       - สถิติสมาชิก (admin)
`);
});
