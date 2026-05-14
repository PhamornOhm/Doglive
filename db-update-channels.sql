-- =====================================================
-- PAWLIVE - Database Update (Real Channels & Follows)
-- Run this in Supabase Dashboard → SQL Editor
-- =====================================================

-- 1. อัปเดตตาราง rooms (เพื่อทำหน้าที่เป็น "ช่อง" จริงๆ)
ALTER TABLE rooms 
ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS emoji TEXT,
ADD COLUMN IF NOT EXISTS description TEXT,
ADD COLUMN IF NOT EXISTS tags TEXT[],
ADD COLUMN IF NOT EXISTS thumbnail TEXT;

-- 2. สร้างตาราง follows (ระบบติดตาม)
CREATE TABLE IF NOT EXISTS follows (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, room_id) -- ป้องกันการกดติดตามซ้ำ
);

-- Enable RLS for follows
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;

-- นโยบาย (Policies) สำหรับ follows
CREATE POLICY "Public follows read" ON follows FOR SELECT USING (true);
CREATE POLICY "Authenticated users can follow" ON follows FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Authenticated users can unfollow" ON follows FOR DELETE USING (auth.uid() = user_id);

-- 3. เพิ่มข้อมูลจำลอง (Mock Data) เข้าไปในฐานข้อมูล เพื่อให้มีช่องพร้อมใช้งานทันที
-- (ข้อมูลเดิมที่เคยฝังอยู่ใน server.js)
INSERT INTO rooms (id, name, emoji, description, stream_url, tags, thumbnail, is_live)
VALUES 
  ('11111111-1111-1111-1111-111111111111', 'น้องโกลเด้น', '🐕', 'ห้องน้องหมาโกลเด้น สุนัขที่เป็นมิตรและรักเด็ก', 'http://localhost:8080/live/dogs.m3u8', ARRAY['โกลเด้น', 'สุกใส', 'เด็กๆ'], 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=400', true),
  ('22222222-2222-2222-2222-222222222222', 'น้องชิบะ', '🐕‍🦺', 'ห้องน้องชิบะ สุนัขที่มีความเป็นตัวของตัวเองสุดๆ', 'http://localhost:8080/live/shiba.m3u8', ARRAY['ชิบะ', 'ฮาราจิ', 'มิ้นท์'], 'https://images.unsplash.com/photo-1546238232-20216dec9f72?auto=format&fit=crop&q=80&w=400', true),
  ('33333333-3333-3333-3333-333333333333', 'น้องคอร์กี้', '🐶', 'ห้องน้องคอร์กี้ ขาสั้นแต่หัวใจใหญ่มาก', 'http://localhost:8080/live/corgi.m3u8', ARRAY['คอร์กี้', 'ขาสั้น', 'ก้นเยิ้ม'], 'https://images.unsplash.com/photo-1612536057832-2ff7ead58194?auto=format&fit=crop&q=80&w=400', true),
  ('44444444-4444-4444-4444-444444444444', 'น้องฮัสกี้', '🐺', 'ห้องน้องฮัสกี้ หน้าหล่อ เสียงเพราะ แอ็คทีฟมาก', 'http://localhost:8080/live/husky.m3u8', ARRAY['ฮัสกี้', 'ละมุน', 'นักวิ่ง'], 'https://images.unsplash.com/photo-1605568427561-40dd23c2acea?auto=format&fit=crop&q=80&w=400', true)
ON CONFLICT DO NOTHING;
