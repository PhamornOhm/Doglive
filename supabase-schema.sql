-- =====================================================
-- PAWLIVE - Supabase Schema
-- Run this in Supabase Dashboard → SQL Editor
-- =====================================================

-- 0. PROFILES (โปรไฟล์ผู้ใช้ - เชื่อมกับ auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name TEXT,
  email TEXT,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Everyone can read profiles
CREATE POLICY "Public profiles read" ON profiles FOR SELECT USING (true);
-- Users can update their own profile
CREATE POLICY "Users update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
-- Authenticated users can insert their own profile
CREATE POLICY "Users insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Auto create profile when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 1. SHELTERS (สถานรับเลี้ยง)
CREATE TABLE IF NOT EXISTS shelters (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  description TEXT,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. DOGS (ข้อมูลหมา)
CREATE TABLE IF NOT EXISTS dogs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shelter_id UUID REFERENCES shelters(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  breed TEXT,
  age TEXT,
  gender TEXT,
  personality TEXT,
  story TEXT,
  image_url TEXT,
  status TEXT DEFAULT 'available' CHECK (status IN ('available', 'adopted')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. ROOMS (ห้องไลฟ์)
CREATE TABLE IF NOT EXISTS rooms (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shelter_id UUID REFERENCES shelters(id) ON DELETE SET NULL,
  dog_id UUID REFERENCES dogs(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  stream_key TEXT,
  stream_url TEXT,
  is_live BOOLEAN DEFAULT FALSE,
  viewer_count INTEGER DEFAULT 0,
  bowl_level INTEGER DEFAULT 0,
  bowl_capacity INTEGER DEFAULT 100,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. DONATIONS (โดเนท)
CREATE TABLE IF NOT EXISTS donations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
  donor_name TEXT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
  message TEXT,
  food_added INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. CHAT_MESSAGES (แชท)
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- Row Level Security (RLS) Policies
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE shelters ENABLE ROW LEVEL SECURITY;
ALTER TABLE dogs ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- SHELTERS: Everyone can read, only authenticated users can insert/update/delete
CREATE POLICY "Public shelters read" ON shelters FOR SELECT USING (true);
CREATE POLICY "Authenticated shelters write" ON shelters FOR ALL USING (auth.role() = 'authenticated');

-- DOGS: Everyone can read, only authenticated users can insert/update/delete
CREATE POLICY "Public dogs read" ON dogs FOR SELECT USING (true);
CREATE POLICY "Authenticated dogs write" ON dogs FOR ALL USING (auth.role() = 'authenticated');

-- ROOMS: Everyone can read, only authenticated users can insert/update/delete
CREATE POLICY "Public rooms read" ON rooms FOR SELECT USING (true);
CREATE POLICY "Authenticated rooms write" ON rooms FOR ALL USING (auth.role() = 'authenticated');

-- DONATIONS: Everyone can read and insert (for guest donations), only authenticated can update/delete
CREATE POLICY "Public donations read" ON donations FOR SELECT USING (true);
CREATE POLICY "Public donations insert" ON donations FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated donations update" ON donations FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated donations delete" ON donations FOR DELETE USING (auth.role() = 'authenticated');

-- CHAT_MESSAGES: Everyone can read and insert, only authenticated can update/delete
CREATE POLICY "Public chat read" ON chat_messages FOR SELECT USING (true);
CREATE POLICY "Public chat insert" ON chat_messages FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated chat update" ON chat_messages FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated chat delete" ON chat_messages FOR DELETE USING (auth.role() = 'authenticated');

-- =====================================================
-- Indexes for better performance
-- =====================================================

CREATE INDEX IF NOT EXISTS dogs_shelter_id_idx ON dogs(shelter_id);
CREATE INDEX IF NOT EXISTS rooms_shelter_id_idx ON rooms(shelter_id);
CREATE INDEX IF NOT EXISTS rooms_dog_id_idx ON rooms(dog_id);
CREATE INDEX IF NOT EXISTS donations_room_id_idx ON donations(room_id);
CREATE INDEX IF NOT EXISTS donations_created_at_idx ON donations(created_at DESC);
CREATE INDEX IF NOT EXISTS chat_messages_room_id_idx ON chat_messages(room_id);
CREATE INDEX IF NOT EXISTS chat_messages_created_at_idx ON chat_messages(created_at DESC);

-- =====================================================
-- Enable Realtime for chat and donations
-- =====================================================

ALTER PUBLICATION supabase_realtime ADD TABLE donations;
ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages;
