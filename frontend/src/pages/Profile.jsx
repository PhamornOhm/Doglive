import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Shield, CreditCard, Calendar, Award, Bone, ArrowLeft, LogOut, Heart, Camera, Settings, Layout, Save, Edit3 } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

function Profile() {
  const { user, signOut, subscription, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  
  // State
  const [activeTab, setActiveTab] = useState('overview'); 
  const [credits, setCredits] = useState(0);
  const [streakData, setStreakData] = useState({ streak: 0, canClaim: false });
  const [followedRooms, setFollowedRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Edit Profile State
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

  // Initialize fields when user is loaded
  useEffect(() => {
    if (user) {
      setDisplayName(user?.user_metadata?.full_name || '');
      setBio(user?.user_metadata?.bio || 'ทาสหมาผู้ใจดี 🐾');
      setAvatarUrl(user?.user_metadata?.avatar_url || null);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading && !user) { navigate('/login'); return; }
    if (!user) return; // Wait for user if still loading

    const fetchData = async () => {
      try {
        const [cRes, sRes] = await Promise.all([
          fetch(`${BACKEND_URL}/api/subscription/credits`, { headers: { 'x-user-id': user.id } }),
          fetch(`${BACKEND_URL}/api/daily-reward/status`, { headers: { 'x-user-id': user.id } })
        ]);

        const cData = await cRes.json();
        const sData = await sRes.json();
        setCredits(cData.total || 0);
        setStreakData(sData);

        const { data: follows } = await supabase.from('follows').select('room_id').eq('user_id', user.id);
        if (follows?.length > 0) {
          const { data: rooms } = await supabase.from('rooms').select('*').in('id', follows.map(f => f.room_id));
          setFollowedRooms(rooms || []);
        }

        setLoading(false);
      } catch (err) {
        console.error(err);
        setLoading(false);
      }
    };

    fetchData();
  }, [user, navigate]);

  const handleAvatarUpload = async (e) => {
    try {
      setUploading(true);
      const file = e.target.files[0];
      if (!file) return;

      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Date.now()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, file);
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);
      
      const { error: updateError } = await supabase.auth.updateUser({
        data: { avatar_url: publicUrl }
      });
      if (updateError) throw updateError;

      setAvatarUrl(publicUrl);
      alert('เปลี่ยนรูปโปรไฟล์สำเร็จ! 📸');
    } catch (err) {
      alert('อัปโหลดล้มเหลว: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleUpdateProfile = async () => {
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: displayName, bio: bio }
      });
      if (error) throw error;
      alert('บันทึกข้อมูลเรียบร้อย! ✨');
      setActiveTab('overview');
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  // Helper to check if string is a URL
  const isImageUrl = (str) => {
    if (!str) return false;
    return str.startsWith('http') || str.includes('supabase.co') || str.includes('data:image');
  };

  if (loading) return <div className="p-loading-screen">กำลังเตรียมแดชบอร์ดส่วนตัวของคุณ...</div>;

  return (
    <div className="p-dashboard">
      <div className="p-bg-accent"></div>
      
      <aside className="p-sidebar">
        <Link to="/" className="p-sidebar-logo">🐾 PawLive</Link>
        <div className="p-nav-group">
          <button className={`p-nav-item ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
            <Layout size={20} /> ภาพรวมโปรไฟล์
          </button>
          <button className={`p-nav-item ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => setActiveTab('settings')}>
            <Settings size={20} /> ตั้งค่าบัญชี
          </button>
        </div>
        <div className="p-sidebar-footer">
          <button onClick={handleLogout} className="p-logout-link">
            <LogOut size={18} /> ออกจากระบบ
          </button>
        </div>
      </aside>

      <main className="p-main-content">
        <header className="p-main-header">
          <div className="p-user-summary">
            <div className="p-avatar-box">
              <img src={avatarUrl || '/assets/ui/default-avatar.png'} alt="Avatar" className="p-avatar-img" />
              <label className="p-avatar-upload">
                <Camera size={16} />
                <input type="file" hidden accept="image/*" onChange={handleAvatarUpload} disabled={uploading} />
              </label>
            </div>
            <div className="p-user-text">
              <h2>{displayName || user.email.split('@')[0]}</h2>
              <p className="p-user-email">{user.email}</p>
              <div className="p-user-badges">
                <span className={`p-plan-badge ${subscription?.plan_id || 'free'}`}>
                  {subscription?.plan_id ? subscription.plan_id.toUpperCase() : 'FREE MEMBER'}
                </span>
              </div>
            </div>
          </div>
          <Link to="/" className="p-back-home"><ArrowLeft size={18} /> กลับสู่หน้าหลัก</Link>
        </header>

        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div key="overview" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="p-tab-content">
              <div className="p-stats-row">
                <div className="p-stat-card">
                  <div className="p-stat-icon credits"><Bone size={24} /></div>
                  <div className="p-stat-info">
                    <span className="label">แต้มคงเหลือ</span>
                    <h3 className="value">{credits} แต้ม</h3>
                  </div>
                </div>
                <div className="p-stat-card">
                  <div className="p-stat-icon streak"><Calendar size={24} /></div>
                  <div className="p-stat-info">
                    <span className="label">เช็คอินต่อเนื่อง</span>
                    <h3 className="value">{streakData.streak} วัน</h3>
                  </div>
                </div>
                <div className="p-stat-card">
                  <div className="p-stat-icon charity"><Heart size={24} /></div>
                  <div className="p-stat-info">
                    <span className="label">ติดตามสถานสงเคราะห์</span>
                    <h3 className="value">{followedRooms.length} แห่ง</h3>
                  </div>
                </div>
              </div>

              <div className="p-grid-layout">
                <section className="p-section-box followed-box">
                  <div className="p-section-head">
                    <h3>สถานสงเคราะห์ที่คุณชื่นชอบ</h3>
                  </div>
                  <div className="p-room-list">
                    {followedRooms.map(room => (
                      <Link key={room.id} to={`/live/${room.id}`} className="p-room-card">
                        <div className="p-room-icon">
                          {room.avatar_url || isImageUrl(room.emoji) ? (
                            <img src={room.avatar_url || room.emoji} alt="" />
                          ) : (
                            room.emoji || '🐶'
                          )}
                        </div>
                        <div className="p-room-info">
                          <h4>{room.name}</h4>
                          <span className={room.is_live ? 'live' : ''}>{room.is_live ? '🔴 LIVE' : 'OFFLINE'}</span>
                        </div>
                      </Link>
                    ))}
                    {followedRooms.length === 0 && <div className="p-empty-state">ยังไม่ได้ติดตามสถานสงเคราะห์ใดๆ</div>}
                  </div>
                </section>

                <div className="p-side-column">
                  <section className="p-section-box bio-box">
                    <div className="p-section-head">
                      <h3>เกี่ยวกับคุณ</h3>
                      <button onClick={() => setActiveTab('settings')} className="p-inline-edit"><Edit3 size={14} /> แก้ไข</button>
                    </div>
                    <p className="p-bio-desc">{bio}</p>
                    <div className="p-join-date">
                      <Shield size={14} /> เข้าร่วมเมื่อ: {new Date(user.created_at).toLocaleDateString('th-TH')}
                    </div>
                  </section>
                  
                  <section className="p-section-box benefits-box">
                    <div className="p-section-head">
                      <h3>สิทธิพิเศษสมาชิก</h3>
                    </div>
                    <ul className="p-benefit-list">
                      <li>✅ แชทสดได้ทุกห้อง</li>
                      <li>✅ สะสมแต้มรับรางวัล</li>
                      {subscription?.plan_id && <li>✅ ตราสมาชิกพิเศษ</li>}
                    </ul>
                  </section>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div key="settings" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="p-tab-content">
              <div className="p-settings-card">
                <h3 className="p-settings-title">ข้อมูลส่วนตัว</h3>
                <div className="p-form-group">
                  <label>ชื่อที่แสดง (Display Name)</label>
                  <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="ระบุชื่อของคุณ" />
                </div>
                <div className="p-form-group">
                  <label>เกี่ยวกับคุณ (Bio)</label>
                  <textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="แนะนำตัวเอง..." rows="4" />
                </div>
                <div className="p-form-actions">
                  <button onClick={handleUpdateProfile} className="p-save-btn" disabled={saving}>
                    {saving ? 'กำลังบันทึก...' : <><Save size={18} /> บันทึกการเปลี่ยนแปลง</>}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;700&family=Mitr:wght@400;600&display=swap');
        
        :root {
          --p-bg: #fff5f7;
          --p-card: #ffffff;
          --p-accent: #ff85a2;
          --p-accent-light: #ffcbd1;
          --p-yellow: #fcd34d;
          --p-text: #5c4033;
          --p-subtext: #a88a7d;
          --p-border: #ffe4e6;
          --p-glow: 0 10px 30px rgba(255, 133, 162, 0.15);
        }

        .p-dashboard { display: flex; min-height: 100vh; background: var(--p-bg); color: var(--p-text); font-family: 'Outfit', 'Mitr', sans-serif; position: relative; overflow: hidden; }
        
        /* CUTE BACKGROUND DECO */
        .p-dashboard::before { content: '🐾'; position: absolute; top: 10%; left: 5%; font-size: 5rem; opacity: 0.05; transform: rotate(-15deg); }
        .p-dashboard::after { content: '❤️'; position: absolute; bottom: 10%; right: 5%; font-size: 5rem; opacity: 0.05; transform: rotate(15deg); }
        
        .p-bg-accent { position: absolute; top: -150px; right: -150px; width: 600px; height: 600px; background: radial-gradient(circle, rgba(255,133,162,0.1) 0%, transparent 70%); pointer-events: none; }

        .p-sidebar { width: 280px; background: #ffffff; border-right: 2px dashed var(--p-border); padding: 32px; display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh; z-index: 100; }
        .p-sidebar-logo { font-size: 1.8rem; font-weight: 800; color: var(--p-accent); text-decoration: none; margin-bottom: 48px; display: block; filter: drop-shadow(0 2px 0 #fff); }
        .p-nav-group { display: flex; flex-direction: column; gap: 12px; flex-grow: 1; }
        .p-nav-item { display: flex; align-items: center; gap: 12px; padding: 16px 22px; border-radius: 25px; border: none; background: transparent; color: var(--p-subtext); font-weight: 700; cursor: pointer; transition: 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); text-align: left; }
        .p-nav-item.active { background: var(--p-accent); color: #fff; box-shadow: 0 8px 20px rgba(255,133,162,0.3); transform: scale(1.05); }
        .p-nav-item:hover:not(.active) { background: var(--p-accent-light); color: var(--p-accent); transform: translateX(10px); }
        .p-nav-item:active { transform: scale(0.9); }
        
        .p-sidebar-footer { border-top: 2px dashed var(--p-border); padding-top: 24px; }
        .p-logout-link { display: flex; align-items: center; gap: 10px; color: #ff4d4d; background: #fff5f5; border: 2px solid #fff; font-weight: 800; cursor: pointer; padding: 12px; border-radius: 20px; width: 100%; transition: 0.3s; }
        .p-logout-link:hover { transform: scale(0.95) rotate(-2deg); background: #fee2e2; border-color: #fecaca; }
        .p-logout-link:active { transform: scale(0.85); }

        .p-main-content { flex-grow: 1; padding: 48px; max-width: 1200px; margin: 0 auto; width: 100%; position: relative; z-index: 10; }
        .p-main-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 48px; }
        .p-user-summary { display: flex; align-items: center; gap: 24px; }
        .p-avatar-box { position: relative; width: 120px; height: 120px; }
        .p-avatar-img { width: 100%; height: 100%; border-radius: 50px; object-fit: cover; border: 6px solid #fff; box-shadow: 0 15px 30px rgba(255,133,162,0.15); transition: 0.3s; }
        .p-avatar-img:hover { transform: scale(1.05) rotate(5deg); }
        .p-avatar-upload { position: absolute; bottom: 5px; right: 5px; width: 36px; height: 36px; background: var(--p-yellow); color: #854d0e; border-radius: 15px; display: flex; align-items: center; justify-content: center; cursor: pointer; border: 4px solid #fff; box-shadow: 0 4px 10px rgba(0,0,0,0.1); transition: 0.3s; }
        .p-avatar-upload:hover { transform: rotate(15deg) scale(1.3); background: #fbbf24; }
        
        .p-user-text h2 { font-size: 2.5rem; margin: 0; color: var(--p-text); font-weight: 800; }
        .p-user-email { color: var(--p-subtext); margin: 4px 0 12px 0; font-weight: 600; }
        .p-plan-badge { font-size: 0.8rem; font-weight: 800; padding: 6px 16px; border-radius: 30px; background: #fff; border: 2px solid var(--p-yellow); color: #854d0e; transition: 0.3s; }
        .p-plan-badge:hover { transform: translateY(-3px); box-shadow: 0 5px 15px rgba(251,191,36,0.2); }
        .p-plan-badge.platinum { background: var(--p-accent); color: #fff; border-color: #fff; }
        .p-back-home { display: flex; align-items: center; gap: 8px; text-decoration: none; color: var(--p-accent); font-weight: 800; padding: 12px 20px; background: #fff; border-radius: 20px; box-shadow: 0 8px 20px rgba(0,0,0,0.03); transition: 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
        .p-back-home:hover { transform: translateY(-5px) scale(1.1); box-shadow: 0 12px 25px rgba(255,133,162,0.15); }
        .p-back-home:active { transform: scale(0.9); }

        .p-stats-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-bottom: 40px; }
        .p-stat-card { background: var(--p-card); padding: 32px; border-radius: 40px; display: flex; align-items: center; gap: 20px; border: 2px solid #fff; box-shadow: var(--p-glow); transition: 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
        .p-stat-card:hover { transform: translateY(-10px) rotate(2deg); }
        .p-stat-icon { width: 64px; height: 64px; border-radius: 24px; display: flex; align-items: center; justify-content: center; font-size: 1.8rem; }
        .p-stat-icon.credits { background: #fffbeb; color: #d97706; }
        .p-stat-icon.streak { background: #e0f2fe; color: #0284c7; }
        .p-stat-icon.charity { background: #fff1f2; color: #e11d48; }
        .p-stat-info .label { font-size: 0.8rem; color: var(--p-subtext); font-weight: 800; letter-spacing: 0.5px; }
        .p-stat-info .value { font-size: 1.8rem; margin: 4px 0 0 0; font-weight: 800; color: var(--p-text); }

        .p-grid-layout { display: grid; grid-template-columns: 1fr 360px; gap: 32px; }
        .p-section-box { background: var(--p-card); border-radius: 40px; padding: 36px; border: 2px solid #fff; box-shadow: 0 15px 40px rgba(0,0,0,0.03); }
        .p-section-head { margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
        .p-section-head h3 { font-size: 1.4rem; font-weight: 800; color: var(--p-text); }

        .p-room-list { display: flex; flex-direction: column; gap: 16px; }
        .p-room-card { display: flex; align-items: center; gap: 20px; padding: 18px; background: #fffcfd; border-radius: 30px; text-decoration: none; color: inherit; border: 2px solid #fff; transition: 0.3s; }
        .p-room-card:hover { transform: scale(1.03); border-color: var(--p-accent-light); box-shadow: 0 10px 25px rgba(255,133,162,0.1); }
        .p-room-icon { width: 56px; height: 56px; border-radius: 20px; background: #fff; border: 2px solid var(--p-border); display: flex; align-items: center; justify-content: center; font-size: 1.8rem; overflow: hidden; }
        .p-room-icon img { width: 100%; height: 100%; object-fit: cover; }
        .p-room-info h4 { margin: 0; font-size: 1.2rem; font-weight: 800; }
        .p-room-info span.live { color: #fff; background: #ff4d4d; font-weight: 800; font-size: 0.75rem; padding: 4px 10px; border-radius: 10px; box-shadow: 0 4px 10px rgba(255,77,77,0.3); }

        .p-bio-desc { color: #7c5a4b; line-height: 1.8; font-size: 1.1rem; margin-bottom: 24px; font-weight: 500; }
        .p-benefit-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 14px; }
        .p-benefit-list li { display: flex; align-items: center; gap: 12px; font-weight: 700; color: #5c4033; font-size: 1rem; }

        .p-settings-card { background: var(--p-card); border-radius: 45px; padding: 48px; border: 2px solid #fff; max-width: 700px; box-shadow: 0 20px 60px rgba(255,133,162,0.1); }
        .p-settings-title { margin-top: 0; margin-bottom: 32px; font-size: 2rem; font-weight: 800; text-align: center; color: var(--p-accent); }
        .p-form-group label { display: block; font-size: 1rem; color: var(--p-text); margin-bottom: 12px; font-weight: 800; }
        .p-form-group input, .p-form-group textarea { width: 100%; background: #fff9fa; border: 3px solid var(--p-border); border-radius: 25px; padding: 18px; color: var(--p-text); font-family: inherit; font-size: 1.1rem; transition: 0.3s; }
        .p-form-group input:focus, .p-form-group textarea:focus { border-color: var(--p-accent); background: #fff; outline: none; }
        .p-save-btn { background: var(--p-accent); color: #fff; border: none; padding: 18px 36px; border-radius: 25px; font-weight: 800; font-size: 1.2rem; cursor: pointer; width: 100%; transition: 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); box-shadow: 0 10px 25px rgba(255,133,162,0.3); }
        .p-save-btn:hover { transform: translateY(-8px) scale(1.02); box-shadow: 0 15px 35px rgba(255,133,162,0.5); }
        .p-save-btn:active { transform: scale(0.9); }

        .p-loading-screen { min-height: 100vh; background: var(--p-bg); color: var(--p-accent); display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 1.8rem; font-weight: 800; gap: 20px; }
        .p-loading-screen::before { content: '🐶'; font-size: 4rem; animation: p-bounce 1s infinite; }
        @keyframes p-bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-20px); } }

        @media (max-width: 1000px) { .p-sidebar { display: none; } .p-grid-layout { grid-template-columns: 1fr; } .p-main-content { padding: 24px; } }
      ` }} />
    </div>
  );
}

export default Profile;