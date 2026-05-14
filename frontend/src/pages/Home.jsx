import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import io from 'socket.io-client';
import { Star, Sparkles, Heart, Bone, Play, Users, MessageCircle, Gamepad2, X, Trophy, Radio, LogOut, User, Gift } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import SubscriptionModal from '../components/SubscriptionModal.jsx';
import DailyRewardModal from '../components/DailyRewardModal.jsx';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

function PuppyGame({ onClose, onReward, userId }) {
  const [gameState, setGameState] = useState('START');
  const [score, setScore] = useState(0);
  const [dogPos, setDogPos] = useState(0);
  const [jumpCount, setJumpCount] = useState(0);
  const [obstacles, setObstacles] = useState([]);
  const [scenery, setScenery] = useState([]); // แถบฉากหลัง
  const [speed, setSpeed] = useState(7);
  const [fever, setFever] = useState(0);
  const [isFever, setIsFever] = useState(false);
  const [particles, setParticles] = useState([]);
  const [shake, setShake] = useState(false);

  const REWARD_SCORE = 5000;
  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    const gameLoop = setInterval(() => {
      setObstacles(prev => {
        const moved = prev.map(o => {
          let newY = o.y;
          if (isFever && o.type === 'BONE' && o.x < 400) {
            newY += (dogPos - o.y) * 0.15;
          }
          return { ...o, x: o.x - speed, y: newY };
        });
        const filtered = moved.filter(o => o.x > -50);

        if (Math.random() < 0.04 && (filtered.length === 0 || filtered[filtered.length - 1].x < 220)) {
          const rand = Math.random();
          let type = 'FENCE', emoji = '🚧', y = 0;
          if (rand > 0.8) { type = 'BIRD'; emoji = '🦅'; y = 130; }
          else if (rand > 0.45) { type = 'BONE'; emoji = '🦴'; y = Math.random() > 0.5 ? 140 : 0; }
          filtered.push({ id: Math.random(), x: 850, y, type, emoji });
        }
        return filtered;
      });

      // 2. Move Scenery (Parallax)
      setScenery(prev => {
        const moved = prev.map(s => ({ ...s, x: s.x - (speed * s.p) }));
        const filtered = moved.filter(s => s.x > -150);

        if (Math.random() < 0.03) {
          const isCloud = Math.random() > 0.7;
          filtered.push({
            id: Math.random(),
            x: 900,
            y: isCloud ? 250 + Math.random() * 80 : 0,
            emoji: isCloud ? '☁️' : '🌳',
            p: isCloud ? 0.3 : 0.6,
            s: isCloud ? 1.5 : 1.2
          });
        }
        return filtered;
      });

      setSpeed(s => Math.min(s + 0.002, 16));
      setScore(s => s + (isFever ? 2 : 1));
      setParticles(prev => prev.map(p => ({ ...p, y: p.y + p.vy, opacity: p.opacity - 0.03 })).filter(p => p.opacity > 0));
    }, 20);

    return () => clearInterval(gameLoop);
  }, [gameState, speed, isFever, dogPos]);

  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    obstacles.forEach(o => {
      if (o.x > 50 && o.x < 130) {
        if (o.type === 'FENCE' && dogPos < 50) triggerGameOver();
        else if (o.type === 'BIRD' && dogPos > 80) triggerGameOver();
        else if (o.type === 'BONE' && Math.abs(dogPos - o.y) < 70) collectBone(o);
      }
    });

    if (score >= REWARD_SCORE && gameState === 'PLAYING') handleWin();
  }, [obstacles, dogPos, score]);

  const collectBone = (bone) => {
    setScore(s => s + 50);
    setObstacles(prev => prev.filter(o => o.id !== bone.id));
    setParticles(prev => [...prev, { id: Date.now(), x: 100, y: dogPos + 60, vy: 2, opacity: 1, text: '✨ +50' }]);
    
    if (!isFever) {
      const newFever = fever + 1;
      if (newFever >= 3) {
        setIsFever(true); setFever(0);
        setTimeout(() => setIsFever(false), 5000);
      } else setFever(newFever);
    }
  };

  const triggerGameOver = () => {
    setShake(true); setTimeout(() => setShake(false), 300);
    setGameState('GAMEOVER');
  };

  const handleWin = async () => {
    setGameState('WIN');
    if (userId) {
      await fetch(`${BACKEND_URL}/api/game/reward`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, score: 5000 })
      });
      onReward();
    }
  };

  const jump = () => {
    if (gameState !== 'PLAYING') {
      setGameState('PLAYING'); setScore(0); setObstacles([]); setDogPos(0); setSpeed(7); setIsFever(false); setFever(0);
      return;
    }
    if (jumpCount >= 2) return;
    setJumpCount(prev => prev + 1);
    setDogPos(160);
    setTimeout(() => {
      if (jumpCount === 0) setDogPos(0);
      setJumpCount(0);
    }, 600);
  };

  useEffect(() => {
    const handleKey = (e) => { if (e.code === 'Space') jump(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [gameState, jumpCount]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="game-overlay">
      <motion.div className={`game-modal-v4 ${shake ? 'shake' : ''} ${isFever ? 'fever-mode' : ''}`}>
        <button className="game-close-v4" onClick={onClose}><X /></button>

        <div className="game-stage-v4" onClick={jump}>
          {isFever && <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity }} className="fever-banner">🔥 FEVER MODE! ✨</motion.div>}
          
          <div className="game-header-v4">
            <div className="v4-score">SCORE: {score}</div>
            <div className="v4-fever-bar">
              {[1, 2, 3].map(i => <div key={i} className={`f-dot ${fever >= i ? 'active' : ''}`} />)}
            </div>
          </div>

          <div className="v4-view-v4">
            <div className="v4-bg-forest"></div>
            {scenery.map(s => (
              <div key={s.id} className="v4-scenery" style={{ left: s.x, bottom: s.y, fontSize: `${s.s}rem` }}>
                {s.emoji}
              </div>
            ))}

            <motion.div 
              className="v4-puppy" 
              animate={{ 
                bottom: dogPos, 
                rotate: dogPos > 0 ? -10 : [0, 5, -5, 0],
              }}
              transition={{ rotate: { repeat: dogPos === 0 ? Infinity : 0, duration: 0.2 } }}
            >
              <img src="/assets/game/puppy.png" className="puppy-model-img" />
              {isFever && <div className="v4-aura-v5">✨</div>}
              {dogPos === 0 && gameState === 'PLAYING' && <motion.div animate={{ x: [-10, -30], opacity: [0.8, 0] }} transition={{ repeat: Infinity, duration: 0.3 }} className="v4-dust">💨</motion.div>}
            </motion.div>

            {obstacles.map(o => <div key={o.id} className="v4-item" style={{ left: o.x, bottom: o.y }}>{o.emoji}</div>)}
            {particles.map(p => <motion.div key={p.id} className="v4-part" style={{ left: p.x, bottom: p.y, opacity: p.opacity }}>{p.text}</motion.div>)}
            
            <div className="v4-ground">
              <motion.div animate={{ x: [-100, 0] }} transition={{ repeat: Infinity, duration: 0.5, ease: "linear" }} className="v4-grass" />
            </div>
          </div>

          <AnimatePresence>
            {gameState !== 'PLAYING' && (
              <motion.div className="v4-menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="v4-menu-content">
                  <h1>{gameState === 'START' ? 'PUPPY UNSTOPPABLE' : gameState === 'WIN' ? 'LEGENDARY!' : 'GAMEOVER'}</h1>
                  <p>{gameState === 'START' ? 'กระโดดหลบสิ่งกีดขวาง! (กระโดด 2 ชั้นได้)' : `ทำได้ ${score} แต้ม`}</p>
                  <button className="v4-start-btn" onClick={jump}>
                    {gameState === 'START' ? 'เริ่มเล่น' : 'ลองใหม่'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <style dangerouslySetInnerHTML={{ __html: `
        .game-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.95); z-index: 20000; display: flex; align-items: center; justify-content: center; }
        .game-modal-v4 { background: #111; width: 900px; border-radius: 40px; padding: 10px; border: 4px solid #222; position: relative; transition: 0.3s; }
        .game-modal-v4.fever-mode { border-color: #fbbf24; box-shadow: 0 0 50px rgba(251, 191, 36, 0.3); }
        .game-close-v4 { position: absolute; top: 20px; right: 25px; background: rgba(255,255,255,0.1); color: #fff; border: none; padding: 8px; border-radius: 50%; cursor: pointer; z-index: 500; }

        .game-stage-v4 { height: 450px; background: linear-gradient(to bottom, #0f172a, #1e1b4b); border-radius: 32px; position: relative; overflow: hidden; cursor: pointer; }
        .game-header-v4 { position: absolute; top: 25px; left: 30px; right: 30px; display: flex; justify-content: space-between; align-items: center; z-index: 100; }
        .v4-score { color: #fff; font-size: 2rem; font-weight: 900; text-shadow: 0 4px 10px rgba(0,0,0,0.5); }
        .v4-fever-bar { display: flex; gap: 8px; }
        .f-dot { width: 12px; height: 12px; background: rgba(255,255,255,0.2); border-radius: 50%; }
        .f-dot.active { background: #fbbf24; box-shadow: 0 0 10px #fbbf24; }

        .v4-view-v4 { height: 100%; position: relative; }
        .v4-puppy { position: absolute; left: 80px; z-index: 100; }
        
        /* PUPPY NEW MODEL CSS */
        .puppy-model-img { width: 100px; height: auto; display: block; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.3)); }
        .v4-aura-v5 { position: absolute; inset: -10px; font-size: 5rem; display: flex; align-items: center; justify-content: center; animation: pulse-sparkle 0.5s infinite; }
        @keyframes pulse-sparkle { from { transform: scale(1); opacity: 0.5; } to { transform: scale(1.2); opacity: 1; } }

        /* SCENERY & BACKGROUND */
        .v4-bg-forest { position: absolute; inset: 0; background: url('/assets/game/forest.png'); background-size: cover; background-repeat: repeat-x; animation: bg-scroll 20s linear infinite; z-index: 10; opacity: 0.8; }
        @keyframes bg-scroll { from { background-position: 0 0; } to { background-position: -2000px 0; } }

        .v4-scenery { position: absolute; z-index: 50; }
        .v4-view-v4 { height: 100%; position: relative; background: #cffafe; overflow: hidden; }

        /* RUNNING ANIMATION */
        .is-running .front-left, .is-running .back-right { animation: run-front 0.15s infinite alternate; }
        .is-running .front-right, .is-running .back-left { animation: run-back 0.15s infinite alternate; }

        @keyframes run-front { from { transform: rotate(-25deg); } to { transform: rotate(25deg); } }
        @keyframes run-back { from { transform: rotate(25deg); } to { transform: rotate(-25deg); } }

        .v4-dust { position: absolute; bottom: 0; left: -20px; font-size: 1.5rem; }
        @keyframes rotate { from { transform: rotate(0); } to { transform: rotate(360deg); } }

        .v4-item { position: absolute; font-size: 3rem; z-index: 80; }
        .v4-part { position: absolute; color: #fbbf24; font-weight: 900; font-size: 1.5rem; z-index: 150; }

        .v4-ground { position: absolute; bottom: 0; left: 0; right: 0; height: 60px; background: #334155; border-top: 4px solid #475569; overflow: hidden; }
        .v4-grass { width: 200%; height: 100%; background-image: linear-gradient(90deg, transparent 45%, rgba(255,255,255,0.05) 50%, transparent 55%); background-size: 100px 100%; }

        .fever-banner { position: absolute; top: 80px; left: 50%; transform: translateX(-50%); background: #fbbf24; color: #000; padding: 6px 20px; border-radius: 20px; font-weight: 900; z-index: 100; }

        .v4-menu { position: absolute; inset: 0; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 400; text-align: center; color: #fff; }
        .v4-menu-content h1 { font-size: 3.5rem; color: #fbbf24; margin-bottom: 10px; }
        .v4-start-btn { background: #fbbf24; color: #000; border: none; padding: 15px 50px; border-radius: 15px; font-weight: 900; font-size: 1.2rem; cursor: pointer; }

        .shake { animation: shake 0.3s cubic-bezier(.36,.07,.19,.97) both; }
        @keyframes shake { 10%, 90% { transform: translate3d(-1px, 0, 0); } 20%, 80% { transform: translate3d(2px, 0, 0); } 30%, 50%, 70% { transform: translate3d(-4px, 0, 0); } 40%, 60% { transform: translate3d(4px, 0, 0); } }
      ` }} />
    </motion.div>
  );
}

function Home() {
  const navigate = useNavigate();
  const { user, signOut, isAdmin, loading } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [stats, setStats] = useState({ viewerCount: 0, totalDonations: 0 });
  const [effects, setEffects] = useState([]);
  const [bowlLevel, setBowlLevel] = useState(20);
  const [recentChat, setRecentChat] = useState("โฮ่ง! ยินดีต้อนรับครับ");
  const [showGame, setShowGame] = useState(false);
  const [isFull, setIsFull] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [showDailyModal, setShowDailyModal] = useState(false);
  const [credits, setCredits] = useState(0);

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const fetchCredits = () => {
    if (user) {
      fetch(`${BACKEND_URL}/api/subscription/credits`, {
        headers: { 'x-user-id': user.id }
      })
      .then(res => res.json())
      .then(data => setCredits(data.total || 0));
    }
  };

  useEffect(() => {
    // 1. Fetch Rooms
    fetch(`${BACKEND_URL}/api/rooms`)
      .then(res => res.json())
      .then(data => {
        setRooms(data);
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));

    // 2. Socket Connection
    const socket = io(BACKEND_URL);
    socket.on('stats_update', (data) => setStats(data));
    socket.on('chat', (msg) => setRecentChat(msg.text));
    socket.on('room_update', (updatedRoom) => {
      setRooms(prev => prev.map(r => r.id === updatedRoom.id ? { ...r, ...updatedRoom } : r));
    });

    // 3. User Specific Logic
    if (user) {
      // Check daily reward status
      fetch(`${BACKEND_URL}/api/daily-reward/status`, {
        headers: { 'x-user-id': user.id }
      })
      .then(res => res.json())
      .then(data => {
        if (data.canClaim) setShowDailyModal(true);
      });
      
      fetchCredits();
    }

    return () => socket.close();
  }, [user]);

  const addEffect = (type, x, y) => {
    const id = Date.now() + Math.random();
    setEffects(prev => [...prev, { id, type, x, y }]);
    setTimeout(() => setEffects(prev => prev.filter(e => e.id !== id)), 2000);
  };

  const handleReward = () => {
    setBowlLevel(prev => Math.min(prev + 60, 100));
    setIsFull(true);
    setTimeout(() => setIsFull(false), 5000);
  };

  const refillBowl = (e) => {
    if (bowlLevel >= 100) {
      setIsFull(true);
      addEffect('heart', e.clientX, e.clientY);
      setTimeout(() => setIsFull(false), 3000);
      return;
    }
    setBowlLevel(prev => Math.min(prev + 10, 100));
    addEffect('bone', e.clientX, e.clientY);
  };

  const getEvo = () => {
    if (bowlLevel < 40) return { emoji: "🐶", label: "ลูกหมาจอมซน", scale: 0.8 };
    if (bowlLevel < 85) return { emoji: "🐕", label: "พี่หมาวัยรุ่น", scale: 1.1 };
    return { emoji: "🦮", label: "พี่ใหญ่ใจดี!", scale: 1.3 };
  };

  const evo = getEvo();

  return (
    <div className="home-playground">
      <div className="bg-blobs">
        <div className="blob-yellow"></div>
        <div className="blob-pink"></div>
      </div>

      <nav className="home-nav">
        <div className="logo">🐾 PawLive</div>
        <div className="nav-actions">
          {!loading && (
            user ? (
              <>
                {isAdmin && (
                  <button onClick={() => navigate('/dashboard')} className="nav-admin-btn">
                    จัดการระบบ
                  </button>
                )}
                <button onClick={() => setIsSubModalOpen(true)} className="nav-sub-btn">
                  <Bone size={16} /> <span>{credits}</span> สนับสนุน
                </button>
                <button onClick={() => setShowDailyModal(true)} className="nav-gift-btn">
                  <Gift size={16} />
                </button>
                <Link to="/profile" className="nav-profile-btn">
                  <User size={16} /> {user.email.split('@')[0]}
                </Link>
                <button onClick={handleLogout} className="nav-logout-btn">
                  <LogOut size={16} />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="nav-login-btn">เข้าสู่ระบบ</Link>
                <Link to="/register" className="nav-register-btn">สมัครสมาชิก</Link>
              </>
            )
          )}
        </div>
      </nav>

      <main className="hero-container">
        <div className="hero-left">
          <div className="hero-tag">✨ แพลตฟอร์มช่วยเหลือน้องหมา</div>
          <h1>เลือกห้องที่<br/>คุณชอบ 🐾</h1>
          <p>เข้าชมห้องไลฟ์สดน้องหมาหลายสายพันธุ์ ทุกห้องมีความเป็นเอกลักษณ์ไม่เหมือนกัน!</p>
          
          <div className="hero-stats">
            <div className="h-stat"><Users size={18} /> <span>{rooms.reduce((sum, r) => sum + r.viewerCount, 0)} คนกำลังดู</span></div>
            <div className="h-stat highlight"><Heart size={18} /> <span>บริจาคแล้ว ฿{rooms.reduce((sum, r) => sum + r.totalDonations, 0)}</span></div>
          </div>
        </div>

        <div className="hero-right">
          <div className="evo-card-v4">
            <div className="v4-badge">LIVE</div>
            <div className="v4-dog-visual">
              <span className="v4-emoji">{evo.emoji}</span>
              <AnimatePresence>
                <motion.div key={recentChat} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: -80 }} className="v4-chat">
                  {recentChat}
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="v4-controls">
              <div className="v4-label">{evo.label}</div>
              <div className="v4-bowl" onClick={refillBowl}>
                <div className="v4-fill" style={{ height: `${bowlLevel}%` }}></div>
                <span className="v4-bowl-emoji">🥣</span>
              </div>
              <div className="v4-status">ความอิ่ม: {bowlLevel}%</div>
              <button className="v4-play-btn" onClick={() => setShowGame(true)}>
                <Gamepad2 size={16} /> เล่นมินิเกม
              </button>
            </div>
          </div>
        </div>
      </main>

      <AnimatePresence>
        {showGame && (
          <PuppyGame 
            onClose={() => setShowGame(false)} 
            onReward={fetchCredits} 
            userId={user?.id} 
          />
        )}
      </AnimatePresence>

      <section className="rooms-section">
        <div className="section-head">
          <h2><Radio size={24} /> เลือกห้องที่คุณชอบ</h2>
          <p>แต่ละห้องเป็นน้องหมาคนละสายพันธุ์กัน</p>
        </div>

        {isLoading ? (
          <div className="rooms-grid">
            {[1, 2, 3, 4].map(i => <div key={i} className="skeleton-card"></div>)}
          </div>
        ) : (
          <div className="rooms-grid">
            {rooms.map(room => (
              <div key={room.id} className="room-card-v4" onClick={() => navigate(`/live/${room.id}`)}>
                <div className="rv4-thumb">
                  <img src={room.thumbnail} alt={room.name} />
                  <div className="rv4-badge">LIVE</div>
                  <div className="rv4-viewers"><Users size={12} /> {room.viewerCount}</div>
                </div>
                <div className="rv4-info">
                  <div className="rv4-title">
                    <span className="rv4-emoji">
                      {room.emoji?.includes('/') ? <img src={room.emoji} alt="" /> : room.emoji}
                    </span>
                    <h3>{room.name}</h3>
                  </div>
                  <p>{room.description}</p>
                  <div className="rv4-tags">
                    {room.tags.map(t => <span key={t}>{t}</span>)}
                  </div>
                  <button className="rv4-btn"><Play size={16} fill="currentColor" /> เข้าชมไลฟ์</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <SubscriptionModal 
        isOpen={isSubModalOpen} 
        onClose={() => setIsSubModalOpen(false)} 
        onUpdate={fetchCredits}
      />

      <DailyRewardModal 
        isOpen={showDailyModal} 
        onClose={() => setShowDailyModal(false)} 
        userId={user?.id}
        onClaimSuccess={fetchCredits}
      />

      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;800&family=Mitr:wght@400;600&display=swap');
        
        :root {
          --primary: #ff85a2;
          --primary-dark: #e11d48;
          --bg: #fff5f7;
          --text: #5c4033;
          --text-light: #a88a7d;
        }

        .home-playground { 
          min-height: 100vh; 
          background: var(--bg); 
          color: var(--text); 
          font-family: 'Outfit', 'Mitr', sans-serif; 
          margin: 0; padding: 0;
          position: relative;
          overflow-x: hidden;
        }

        /* FLOATING DECO TRICKS */
        .home-playground::before { content: '🐾'; position: absolute; top: 15%; left: 2%; font-size: 4rem; opacity: 0.07; animation: h-float 6s infinite ease-in-out; }
        .home-playground::after { content: '🦴'; position: absolute; bottom: 15%; right: 2%; font-size: 4rem; opacity: 0.07; animation: h-float 8s infinite ease-in-out reverse; }
        
        @keyframes h-float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-30px) rotate(20deg); }
        }
        
        /* NAVBAR */
        .home-nav { 
          height: 80px; 
          display: flex; 
          align-items: center; 
          justify-content: space-between; 
          padding: 0 5%; 
          background: rgba(255, 255, 255, 0.8);
          backdrop-filter: blur(10px);
          border-bottom: 2px dashed #ffe4e6;
          position: sticky; top: 0; z-index: 1000;
        }
        .logo { font-size: 1.8rem; font-weight: 800; color: var(--primary); display: flex; align-items: center; gap: 8px; }
        .logo:hover { animation: h-wiggle 0.5s infinite; }
        @keyframes h-wiggle {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(-5deg); }
          75% { transform: rotate(5deg); }
        }

        .nav-actions { display: flex; gap: 12px; align-items: center; }
        .nav-admin-btn { background: #5c4033; color: #fff; border: none; padding: 10px 20px; border-radius: 20px; font-weight: 700; cursor: pointer; transition: 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
        .nav-admin-btn:hover { transform: scale(1.1) rotate(-2deg); background: #3e2b22; }
        .nav-admin-btn:active { transform: scale(0.9); }

        .nav-sub-btn { background: var(--primary); color: #fff; border: none; padding: 10px 20px; border-radius: 20px; font-weight: 800; display: flex; align-items: center; gap: 8px; cursor: pointer; box-shadow: 0 5px 15px rgba(255,133,162,0.3); transition: 0.3s; }
        .nav-sub-btn:hover { transform: scale(1.1); box-shadow: 0 8px 25px rgba(255,133,162,0.5); }
        .nav-sub-btn:active { transform: scale(0.95); }

        .nav-profile-btn { text-decoration: none; color: var(--text); font-weight: 700; display: flex; align-items: center; gap: 8px; padding: 10px 20px; background: #fff; border-radius: 20px; border: 2px solid #ffe4e6; transition: 0.3s; }
        .nav-profile-btn:hover { background: #fff0f3; transform: scale(1.1); border-color: var(--primary); }
        .nav-profile-btn:active { transform: scale(0.95); }
        
        .nav-gift-btn { background: #fffbeb; border: 2px solid #fef3c7; color: #d97706; padding: 10px; border-radius: 15px; cursor: pointer; transition: 0.3s; display: flex; align-items: center; justify-content: center; }
        .nav-gift-btn:hover { transform: scale(1.2) rotate(15deg); background: #fef3c7; }
        .nav-gift-btn:active { transform: scale(0.8); }

        .nav-logout-btn { background: #fff5f5; border: 2px solid #fecaca; color: #dc2626; padding: 10px; border-radius: 15px; cursor: pointer; transition: 0.3s; display: flex; align-items: center; justify-content: center; }
        .nav-logout-btn:hover { transform: scale(1.2) rotate(-15deg); background: #fecaca; }
        .nav-logout-btn:active { transform: scale(0.8); }

        /* HERO */
        .hero-container { 
          display: flex; 
          flex-wrap: wrap; 
          align-items: center; 
          justify-content: center;
          max-width: 1200px; 
          margin: 0 auto; 
          padding: 60px 5%; 
          gap: 40px;
          position: relative;
        }
        .hero-left { flex: 1; min-width: 320px; }
        .hero-tag { background: #fff; color: var(--primary); padding: 8px 20px; border-radius: 30px; font-size: 0.9rem; font-weight: 800; border: 2px solid #fff0f3; display: inline-block; margin-bottom: 24px; box-shadow: 0 4px 10px rgba(0,0,0,0.02); }
        .hero-left h1 { font-size: 4.5rem; line-height: 1; font-weight: 800; margin: 0 0 24px 0; color: var(--text); }
        .hero-left p { font-size: 1.3rem; color: var(--text-light); line-height: 1.6; margin-bottom: 40px; font-weight: 500; }
        
        .hero-stats { display: flex; gap: 15px; }
        .h-stat { background: #fff; padding: 14px 24px; border-radius: 25px; font-size: 1rem; font-weight: 700; display: flex; align-items: center; gap: 10px; border: 2px solid #fdf2f8; box-shadow: 0 10px 20px rgba(0,0,0,0.02); transition: 0.3s; cursor: default; }
        .h-stat:hover { transform: translateY(-5px); border-color: var(--primary-light); }
        .h-stat.highlight { border-color: var(--primary); color: var(--primary); }

        .hero-right { flex: 0.8; min-width: 320px; display: flex; justify-content: center; }
        .evo-card-v4 { background: #fff; padding: 45px; border-radius: 50px; width: 100%; max-width: 420px; box-shadow: 0 25px 50px rgba(255,133,162,0.1); position: relative; text-align: center; border: 4px solid #fff; }
        .v4-badge { position: absolute; top: 25px; left: 25px; background: #ff4d4d; color: #fff; font-size: 0.8rem; font-weight: 800; padding: 6px 14px; border-radius: 10px; box-shadow: 0 5px 15px rgba(255,77,77,0.3); }
        .v4-dog-visual { font-size: 9rem; margin: 25px 0; position: relative; animation: h-bounce 2s infinite ease-in-out; }
        @keyframes h-bounce { 0%, 100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-15px) scale(1.05); } }

        .v4-chat { position: absolute; top: -10px; left: 50%; transform: translateX(-50%); background: #5c4033; color: #fff; padding: 12px 24px; border-radius: 20px; font-size: 1rem; white-space: nowrap; z-index: 10; box-shadow: 0 5px 15px rgba(0,0,0,0.2); }
        .v4-bowl { background: #fff0f3; height: 110px; width: 240px; border-radius: 35px; margin: 25px auto; position: relative; overflow: hidden; cursor: pointer; border: 5px solid #fff; box-shadow: inset 0 5px 10px rgba(0,0,0,0.05); transition: 0.3s; }
        .v4-bowl:hover { transform: scale(1.05); border-color: var(--primary); }
        .v4-fill { position: absolute; bottom: 0; left: 0; right: 0; background: var(--primary); transition: 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
        .v4-label { background: #fffcfd; color: var(--primary); padding: 6px 20px; border-radius: 25px; font-size: 1rem; font-weight: 800; display: inline-block; border: 2px solid #fff0f3; }
        .v4-status { color: var(--text-light); font-size: 0.9rem; font-weight: 700; margin-top: 10px; margin-bottom: 20px; }
        .v4-play-btn { background: var(--text); color: #fff; border: none; padding: 14px 28px; border-radius: 20px; font-weight: 800; cursor: pointer; display: flex; align-items: center; gap: 10px; margin: 0 auto; transition: 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); box-shadow: 0 10px 20px rgba(0,0,0,0.1); }
        .v4-play-btn:hover { transform: scale(1.15) rotate(2deg); background: var(--primary); box-shadow: 0 15px 30px rgba(255,133,162,0.4); }
        .v4-play-btn:active { transform: scale(0.9); }

        /* ROOMS */
        .rooms-section { padding: 80px 5%; max-width: 1200px; margin: 0 auto; }
        .section-head { text-align: center; margin-bottom: 50px; }
        .section-head h2 { font-size: 2.5rem; font-weight: 800; margin: 0; display: flex; align-items: center; justify-content: center; gap: 12px; }
        .rooms-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 30px; }
        .room-card-v4 { background: #fff; border-radius: 40px; overflow: hidden; border: 3px solid #fff; transition: 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); cursor: pointer; box-shadow: 0 15px 30px rgba(0,0,0,0.02); }
        .room-card-v4:hover { transform: translateY(-12px) scale(1.02); box-shadow: 0 25px 50px rgba(255,133,162,0.15); border-color: var(--primary); }
        .rv4-thumb { position: relative; aspect-ratio: 16/9; overflow: hidden; }
        .rv4-thumb img { width: 100%; height: 100%; object-fit: cover; transition: 0.5s; }
        .room-card-v4:hover .rv4-thumb img { transform: scale(1.1); }
        
        .rv4-badge { position: absolute; top: 15px; left: 15px; background: #ff4d4d; color: #fff; padding: 6px 12px; border-radius: 10px; font-size: 0.75rem; font-weight: 800; box-shadow: 0 5px 10px rgba(255,77,77,0.3); }
        .rv4-viewers { position: absolute; bottom: 15px; right: 15px; background: rgba(0,0,0,0.6); backdrop-filter: blur(5px); color: #fff; padding: 6px 12px; border-radius: 10px; font-size: 0.75rem; display: flex; align-items: center; gap: 6px; }
        
        .rv4-info { padding: 25px; }
        .rv4-title { display: flex; align-items: center; gap: 12px; margin-bottom: 15px; }
        .rv4-emoji { width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; font-size: 2rem; overflow: hidden; background: #fff5f7; border-radius: 15px; }
        .rv4-emoji img { width: 100%; height: 100%; object-fit: cover; }
        .rv4-title h3 { font-size: 1.3rem; font-weight: 800; margin: 0; }
        .rv4-info p { font-size: 1rem; color: var(--text-light); line-height: 1.5; height: 45px; overflow: hidden; margin-bottom: 18px; font-weight: 500; }
        .rv4-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
        .rv4-tags span { background: #fff0f3; color: var(--primary); padding: 4px 12px; border-radius: 10px; font-size: 0.75rem; font-weight: 800; }
        .rv4-btn { width: 100%; background: var(--text); color: #fff; border: none; padding: 14px; border-radius: 20px; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px; transition: 0.3s; }
        .room-card-v4:hover .rv4-btn { background: var(--primary); transform: translateY(-2px); }

        @media (max-width: 768px) {
          .hero-left h1 { font-size: 3rem; }
          .hero-container { text-align: center; padding: 40px 5%; }
          .hero-stats { justify-content: center; }
        }
      ` }} />
    </div>
  );
}

export default Home;