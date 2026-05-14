import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import io from 'socket.io-client';
import Hls from 'hls.js';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, Users, Star, Info, Heart, MessageSquare, Gift, Sun, Moon,
  ShieldCheck, ChevronRight, ChevronLeft, PanelLeftClose, PanelRightClose,
  PlayCircle, History, Radio, MapPin, Calendar, Share2,
  Crown, Award
} from 'lucide-react';
import { VideoSkeleton, ChatSkeleton } from '../components/Skeleton.jsx';
import BowlVisualization from '../components/BowlVisualization.jsx';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import StreamTimer from '../components/StreamTimer.jsx';
import RealisticOffline from '../components/RealisticOffline.jsx';
import SubscriptionModal from '../components/SubscriptionModal.jsx';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

function Viewer() {
  const navigate = useNavigate();
  const { roomId } = useParams();
  const { user, subscription, isAdmin } = useAuth();
  
  const [socket, setSocket] = useState(null);
  const [room, setRoom] = useState(null);
  const [allRooms, setAllRooms] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [stats, setStats] = useState({ viewerCount: 0, totalDonations: 0, bowlLevel: 0, bowlCapacity: 100 });
  const [alerts, setAlerts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState('live'); 
  const [vods, setVods] = useState([]);
  const [selectedVod, setSelectedVod] = useState(null);
  const [isSideCollapsed, setIsSideCollapsed] = useState(false);
  const [isChatCollapsed, setIsChatCollapsed] = useState(false);
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [feedingEvent, setFeedingEvent] = useState({ current: 0, target: 1000 });

  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/rooms`).then(res => res.json()).then(data => setAllRooms(data));
  }, []);

  useEffect(() => {
    setIsLoading(true);
    const newSocket = io(BACKEND_URL, {
      transports: ['websocket'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });
    setSocket(newSocket);

    newSocket.on('connect', () => {
      setIsLoading(false);
      newSocket.emit('join_room', roomId);
    });

    newSocket.on('room_joined', (data) => {
      setRoom(data);
      fetchVods(data.id);
    });

    newSocket.on('chat', (msg) => setMessages(prev => [...prev, msg].slice(-50)));
    newSocket.on('stats_update', (data) => setStats(prev => ({ ...prev, ...data })));
    newSocket.on('room_update', (updated) => {
      if (updated.id === roomId) setRoom(prev => ({ ...prev, ...updated }));
      setAllRooms(prev => prev.map(r => r.id === updated.id ? updated : r));
    });

    newSocket.on('donation', (d) => {
      setAlerts(prev => [`${d.name} มอบขนม ฿${d.amount}! 🍖`, ...prev]);
      setTimeout(() => setAlerts(prev => prev.slice(0, -1)), 4000);
    });

    fetch(`${BACKEND_URL}/api/subscription/feeding-event`)
      .then(res => res.json())
      .then(data => setFeedingEvent(data));

    newSocket.on('feeding_goal_update', (data) => setFeedingEvent(data));

    return () => { if (hlsRef.current) hlsRef.current.destroy(); newSocket.close(); };
  }, [roomId]);

  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState(false);

  useEffect(() => {
    let timer;
    if ((room?.is_live || selectedVod) && videoRef.current) {
      setVideoLoading(true);
      setVideoError(false);
      
      const source = selectedVod ? selectedVod.video_url : room?.streamUrl;
      
      timer = setTimeout(() => {
        if (Hls.isSupported() && source) {
          if (hlsRef.current) hlsRef.current.destroy();
          
          const hls = new Hls({
            enableWorker: true,
            lowLatencyMode: true,
            manifestLoadingTimeOut: 20000,
            manifestLoadingMaxRetry: 20,
            manifestLoadingRetryDelay: 1000,
            levelLoadingTimeOut: 20000,
            levelLoadingMaxRetry: 20,
            liveSyncDurationCount: 3,
            liveMaxLatencyDurationCount: 8,
            maxBufferLength: 30,
            maxMaxBufferLength: 60
          });
          
          hlsRef.current = hls;
          hls.loadSource(source);
          hls.attachMedia(videoRef.current);
          
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            setVideoLoading(false);
            videoRef.current.play().catch(e => console.error("Auto-play blocked:", e));
          });

          hls.on(Hls.Events.ERROR, (event, data) => {
            if (data.fatal) {
              console.warn("HLS Fatal Error:", data.type);
              switch (data.type) {
                case Hls.ErrorTypes.NETWORK_ERROR: hls.startLoad(); break;
                case Hls.ErrorTypes.MEDIA_ERROR: hls.recoverMediaError(); break;
                default: setVideoError(true); hls.destroy(); break;
              }
            }
          });
        } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
          videoRef.current.src = source;
          setVideoLoading(false);
        }
      }, 2000);
    }
    
    return () => {
      clearTimeout(timer);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [room?.is_live, room?.streamUrl, selectedVod, isLoading]);

  const fetchVods = async (id) => {
    const { data } = await supabase.from('vods').select('*').eq('room_id', id).order('created_at', { ascending: false });
    setVods(data || []);
  };

  useEffect(() => {
    if (user && room) {
      supabase.from('follows').select('*').eq('user_id', user.id).eq('room_id', room.id).single()
        .then(({ data }) => setIsFollowing(!!data));
    }
  }, [user, room]);

  useEffect(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), [messages]);

  const playVod = (vod) => {
    setSelectedVod(vod);
    setActiveTab('live');
    if (hlsRef.current) hlsRef.current.loadSource(vod.video_url);
  };

  const backToLive = () => {
    setSelectedVod(null);
    if (hlsRef.current && room?.streamUrl) hlsRef.current.loadSource(room.streamUrl);
  };

  const toggleFollow = async () => {
    if (!user) return navigate('/login');
    if (isFollowing) {
      await supabase.from('follows').delete().eq('user_id', user.id).eq('room_id', room.id);
      setIsFollowing(false);
    } else {
      await supabase.from('follows').insert({ user_id: user.id, room_id: room.id });
      setIsFollowing(true);
    }
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim() || !socket) return;
    
    const badge = subscription?.plan_id || null;
    socket.emit('chat', { 
      name: user?.user_metadata?.name || user?.email?.split('@')[0] || 'ผู้ใจดี', 
      text: input,
      badge: badge
    });
    setInput('');
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    alert('คัดลอกลิงก์แล้ว! ส่งให้เพื่อนมาดูน้องกันเถอะ 🐾');
  };

  return (
    <div className={`v-page ${isDarkMode ? 'v-dark' : 'v-light'}`}>
      <header className="v-header">
        <div className="v-header-left">
          <Link to="/" className="v-logo">🐾 PawLive</Link>
          <nav className="v-nav"><Link to="/">หน้าหลัก</Link><Link to="/charity">โครงการ</Link></nav>
        </div>
        <div className="v-header-right">
          <button className="v-theme-btn" onClick={() => setIsDarkMode(!isDarkMode)}>
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {user ? (
            <div className="v-user-group">
              <div className="v-user-card">
                <span>สวัสดี,</span> 
                <Link to="/profile">
                  <b className="v-username">{user?.user_metadata?.name || user?.email.split('@')[0]}</b>
                </Link>
              </div>
              {isAdmin && (
                <button className="v-studio-btn" onClick={() => navigate('/admin')}>
                  เข้าสู่ Studio ⚙️
                </button>
              )}
            </div>
          ) : (
            <Link to="/login" className="v-login-btn">เข้าสู่ระบบ</Link>
          )}
        </div>
      </header>

      {isLoading ? (
        <div className="v-loading"><VideoSkeleton /><ChatSkeleton /></div>
      ) : (
        <div className="v-body">
          <motion.aside className={`v-sidebar ${isSideCollapsed ? 'v-side-collapsed' : ''}`} animate={{ width: isSideCollapsed ? 80 : 240 }}>
            <div className="v-sidebar-head">
              {!isSideCollapsed && <span>ช่องแนะนำ</span>}
              <button className="v-side-toggle-btn" onClick={() => setIsSideCollapsed(!isSideCollapsed)}>
                {isSideCollapsed ? <ChevronRight size={22} /> : <PanelLeftClose size={22} />}
              </button>
            </div>
            <div className="v-sidebar-list">
              {allRooms.map(r => (
                <Link key={r.id} to={`/live/${r.id}`} className={`v-room-item ${r.id === roomId ? 'active' : ''}`}>
                  <div className="v-room-avatar">
                    {r.emoji?.includes('/') ? <img src={r.emoji} alt="logo" className="v-avatar-img" /> : r.emoji}
                    {r.is_live && <i className="v-live-dot" />}
                  </div>
                  {!isSideCollapsed && (
                    <div className="v-room-info">
                      <div className="v-room-name">{r.name}</div>
                      <div className="v-room-v"><Users size={12}/> {r.viewerCount}</div>
                    </div>
                  )}
                </Link>
              ))}
            </div>
          </motion.aside>

          <main className="v-main">
            <div className="v-tabs">
              <button className={activeTab === 'live' ? 'active' : ''} onClick={() => setActiveTab('live')}>
                {selectedVod ? <History size={18}/> : <Radio size={18}/>} {selectedVod ? 'วิดีโอย้อนหลัง' : 'ถ่ายทอดสด'}
              </button>
              <button className={activeTab === 'videos' ? 'active' : ''} onClick={() => setActiveTab('videos')}>
                <PlayCircle size={18}/> คลิปทั้งหมด
              </button>
            </div>

            <div className="v-scroll-area">
              {activeTab === 'live' ? (
                <div className="v-stream-section">
                  <div className="v-player-container">
                    {(!room?.is_live && !selectedVod) ? (
                      <RealisticOffline 
                        room={room} 
                        onReload={() => window.location.reload()} 
                        onShowVods={() => setActiveTab('videos')} 
                      />
                    ) : (
                      <div className="v-video-wrapper">
                        <video ref={videoRef} autoPlay muted playsInline />
                        {videoLoading && (
                          <div className="v-video-loading">
                            <div className="v-spinner" />
                            <p>กำลังเชื่อมต่อสัญญาณ...</p>
                          </div>
                        )}
                        {videoError && (
                          <div className="v-video-error"><p>❌ ไม่สามารถโหลดวิดีโอได้</p></div>
                        )}
                      </div>
                    )}
                    
                    <div className="v-player-badges">
                      {selectedVod ? (
                        <span className="v-badge-vod"><History size={12}/> VOD</span>
                      ) : (
                        room?.is_live ? (
                          <div className="v-live-group">
                            <span className="v-badge-live">LIVE</span>
                            <span className="v-badge-timer"><StreamTimer startTime={room?.live_at} /></span>
                            <span className="v-badge-viewers"><Users size={12}/> {stats.viewerCount}</span>
                          </div>
                        ) : (
                          <span className="v-badge-off">OFFLINE</span>
                        )
                      )}
                    </div>
                    {selectedVod && <button className="v-back-btn" onClick={backToLive}>กลับไปสตรีมสด</button>}
                    
                    <div className="v-alerts">
                      <AnimatePresence>
                        {alerts.map((a, i) => (
                          <motion.div key={i} initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ opacity: 0 }} className="v-alert-pill"><Gift size={16}/> {a}</motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>

                  <div className="v-info-area">
                    <div className="v-info-header">
                      <div className="v-info-left">
                        <div className="v-info-avatar">
                          {room?.emoji?.includes('/') ? <img src={room?.emoji} alt="logo" className="v-avatar-img" /> : room?.emoji}
                        </div>
                        <div className="v-info-text">
                          <h2>{selectedVod ? selectedVod.title : room?.name} <ShieldCheck size={20} color="#ff85a2"/></h2>
                          <div className="v-tags">{room?.tags?.map(t => <span key={t} className="v-tag">#{t}</span>)}</div>
                        </div>
                      </div>
                      <div className="v-info-actions">
                        <button className={`v-btn-follow ${isFollowing ? 'active' : ''}`} onClick={toggleFollow}>
                          <Heart size={18} fill={isFollowing ? 'currentColor' : 'none'}/> {isFollowing ? 'ติดตามแล้ว' : 'ติดตาม'}
                        </button>
                        <button className="v-btn-sub" onClick={() => user ? setIsSubModalOpen(true) : navigate('/login')}>
                          <Star size={18}/> สนับสนุน
                        </button>
                        <button className="v-btn-share" onClick={handleShare}><Share2 size={18}/></button>
                      </div>
                    </div>
                    <div className={`v-info-grid ${isChatCollapsed ? 'full' : ''}`}>
                      <div className="v-card">
                        <h3><Info size={18}/> เกี่ยวกับช่อง</h3>
                        <p>{room?.description}</p>
                        <div className="v-card-footer">
                          <span><MapPin size={14}/> สถานสงเคราะห์</span> 
                          <span><Calendar size={14}/> อัปเดตล่าสุด: วันนี้</span>
                        </div>
                      </div>
                      <div className="v-card bowl-card">
                        <BowlVisualization bowlLevel={stats.bowlLevel} bowlCapacity={stats.bowlCapacity} roomEmoji={room?.emoji} />
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="v-vod-grid">
                  {vods.length > 0 ? vods.map(v => (
                    <div key={v.id} className="v-vod-item" onClick={() => playVod(v)}>
                      <div className="v-vod-thumb"><img src={v.thumbnail_url} /><span className="v-vod-dur">{v.duration}</span></div>
                      <div className="v-vod-info"><h4>{v.title}</h4><p>{v.views} views • {new Date(v.created_at).toLocaleDateString()}</p></div>
                    </div>
                  )) : <div className="v-empty">ยังไม่มีวิดีโอย้อนหลัง</div>}
                </div>
              )}
            </div>
          </main>

          <motion.aside className={`v-chat ${isChatCollapsed ? 'v-collapsed' : ''}`} animate={{ width: isChatCollapsed ? 60 : 320 }}>
            <div className="v-chat-head">
              {isChatCollapsed ? (
                <button className="v-chat-expand-btn" onClick={() => setIsChatCollapsed(false)}>
                  <ChevronLeft size={22} />
                </button>
              ) : (
                <>
                  <span>STREAM CHAT 💬</span>
                  <button onClick={() => setIsChatCollapsed(true)}><PanelRightClose size={18}/></button>
                </>
              )}
            </div>
            {!isChatCollapsed && (
              <>
                <div className="v-feeding-goal">
                  <div className="v-goal-top"><span>เป้าหมายให้อาหาร 🦴</span><span>{feedingEvent.achieved_amount || 0}/{feedingEvent.target_amount || 1000}</span></div>
                  <div className="v-goal-bar">
                    <motion.div className="v-goal-fill" initial={{ width: 0 }} animate={{ width: `${Math.min(((feedingEvent.achieved_amount || 0) / (feedingEvent.target_amount || 1)) * 100, 100)}%` }} />
                  </div>
                </div>
                <div className="v-chat-feed">
                  {messages.map((m, i) => {
                    const isPlatinum = m.badge === 'platinum';
                    const isGold = m.badge === 'gold';
                    const isSilver = m.badge === 'silver';
                    return (
                      <div key={i} className={`v-chat-msg ${isPlatinum ? 'msg-platinum' : ''}`}>
                        <div className="v-chat-badges">
                          {isPlatinum && <Crown size={14} className="badge-crown" />}
                          {isGold && <Award size={14} className="badge-gold" />}
                          {isSilver && <Star size={14} className="badge-silver" />}
                        </div>
                        <span className={`v-chat-user ${isPlatinum ? 'name-platinum' : isGold ? 'name-gold' : isSilver ? 'name-silver' : ''}`}>
                          {m.name}:
                        </span> 
                        <span className="v-chat-text">{m.text}</span>
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>
                <div className="v-chat-footer">
                  <form onSubmit={sendMessage} className="v-chat-form">
                    <input value={input} onChange={e => setInput(e.target.value)} placeholder="พิมพ์ข้อความ..." className="v-chat-input" />
                    <button type="submit"><Send size={18}/></button>
                  </form>
                </div>
              </>
            )}
          </motion.aside>

          {isSideCollapsed && (
            <button className="v-side-float-toggle" onClick={() => setIsSideCollapsed(false)}>
              <ChevronRight size={20}/>
            </button>
          )}
        </div>
      )}

      <SubscriptionModal isOpen={isSubModalOpen} onClose={() => setIsSubModalOpen(false)} roomId={roomId} />

      <style dangerouslySetInnerHTML={{ __html: `
        :root { 
          --am: #ff85a2; 
          --am-d: #e11d48; 
          --am-l: #fff0f3;
          --glass: rgba(255, 255, 255, 0.85);
          --glass-dark: rgba(26, 18, 32, 0.85);
          --shadow: 0 10px 40px rgba(255, 133, 162, 0.15);
          --shadow-premium: 0 15px 35px rgba(255, 133, 162, 0.25);
          --gold: linear-gradient(135deg, #fbbf24, #f59e0b);
          --gold-shine: linear-gradient(45deg, #fbbf24 25%, #fef3c7 50%, #fbbf24 75%);
        }

        .v-page { 
          display: flex; flex-direction: column; height: 100vh; 
          background: #fff5f7; color: #5c4033; 
          font-family: 'Outfit', 'Mitr', sans-serif; overflow: hidden; 
        }
        .v-dark { background: #1a1220; color: #f5e6d3; }
        
        .v-header { 
          height: 80px; background: var(--glass); backdrop-filter: blur(25px);
          border-bottom: 2px solid var(--am-l); display: flex; 
          justify-content: space-between; align-items: center; padding: 0 40px; 
          z-index: 1000; box-shadow: 0 4px 20px rgba(0,0,0,0.02);
        }
        .v-dark .v-header { background: var(--glass-dark); border-color: #2d2233; }
        .v-header-left { display: flex; align-items: center; gap: 35px; }
        .v-logo { font-size: 1.8rem; font-weight: 800; color: var(--am); text-decoration: none; display: flex; align-items: center; gap: 10px; transition: 0.3s; }
        .v-logo:hover { transform: scale(1.05); text-shadow: 0 0 15px rgba(255,133,162,0.4); }
        .v-nav { display: flex; gap: 20px; }
        .v-nav a { text-decoration: none; color: inherit; font-weight: 600; font-size: 0.95rem; transition: 0.3s; position: relative; }
        .v-nav a::after { content: ''; position: absolute; bottom: -5px; left: 0; width: 0; height: 2px; background: var(--am); transition: 0.3s; }
        .v-nav a:hover { color: var(--am); }
        .v-nav a:hover::after { width: 100%; }

        .v-header-right { display: flex; align-items: center; gap: 15px; }
        .v-theme-btn { 
          background: #fff; border: 2px solid var(--am-l); border-radius: 12px; padding: 8px; 
          cursor: pointer; color: inherit; transition: 0.3s; display: flex; align-items: center; justify-content: center;
        }
        .v-dark .v-theme-btn { background: #2d2233; border-color: #3d3243; }
        .v-theme-btn:hover { background: var(--am-l); transform: rotate(15deg) scale(1.1); color: var(--am); }
        .v-theme-btn:active { transform: scale(0.9); }

        .v-user-group { display: flex; align-items: center; gap: 12px; }
        .v-user-card { font-size: 0.9rem; color: #7c5c4e; }
        .v-username { color: var(--am); text-decoration: none; font-weight: 800; border-bottom: 2px solid var(--am-l); transition: 0.3s; }
        .v-username:hover { color: var(--am-d); border-color: var(--am); }
        
        .v-login-btn { 
          background: var(--am); color: #fff; text-decoration: none; padding: 10px 22px; 
          border-radius: 20px; font-weight: 700; font-size: 0.9rem; transition: 0.3s; 
          box-shadow: 0 5px 15px rgba(255,133,162,0.2);
        }
        .v-login-btn:hover { transform: translateY(-3px); box-shadow: 0 8px 20px rgba(255,133,162,0.4); background: var(--am-d); }
        .v-login-btn:active { transform: translateY(-1px); }

        .v-studio-btn { 
          background: var(--gold); color: #fff; border: none; padding: 10px 20px; 
          border-radius: 18px; font-weight: 800; font-size: 0.85rem; cursor: pointer;
          transition: 0.4s; box-shadow: 0 4px 15px rgba(251,191,36,0.3);
          position: relative; overflow: hidden;
        }
        .v-studio-btn::before {
          content: ''; position: absolute; top: -50%; left: -50%; width: 200%; height: 200%;
          background: linear-gradient(45deg, transparent, rgba(255,255,255,0.3), transparent);
          transform: rotate(45deg); transition: 0.5s; left: -150%;
        }
        .v-studio-btn:hover { transform: translateY(-3px) scale(1.02); box-shadow: 0 10px 25px rgba(251,191,36,0.5); }
        .v-studio-btn:hover::before { left: 100%; }
        .v-studio-btn:active { transform: translateY(-1px); }

        .v-loading { display: flex; flex: 1; gap: 20px; padding: 30px; }
        .v-body { display: flex; flex: 1; overflow: hidden; position: relative; }
        
        .v-sidebar { 
          width: 240px; background: #ffffff !important; border-right: 2px solid var(--am-l); 
          display: flex; flex-direction: column; padding: 0; z-index: 100;
          box-shadow: 5px 0 20px rgba(0,0,0,0.02); overflow-x: hidden;
          flex-shrink: 0;
        }
        .v-dark .v-sidebar { background: #1e1428 !important; border-color: #2d2233; }
        .v-sidebar-head { 
          height: 70px; padding: 0 20px; font-weight: 800; color: var(--am); 
          font-size: 0.85rem; text-transform: uppercase; letter-spacing: 1.5px; 
          display: flex; justify-content: space-between; align-items: center; 
          border-bottom: 2px solid var(--am-l); background: #fff; 
        }
        .v-dark .v-sidebar-head { background: #1e1428; border-color: #2d2233; }
        .v-sidebar.v-side-collapsed .v-sidebar-head { justify-content: center; padding: 0; }
        
        .v-side-toggle-btn { 
          background: var(--glass); backdrop-filter: blur(10px); border: 2px solid var(--am-l); 
          cursor: pointer; color: var(--am); width: 42px; height: 42px; border-radius: 12px; 
          transition: 0.3s; display: flex; align-items: center; justify-content: center; 
          flex-shrink: 0; box-shadow: 0 4px 10px rgba(0,0,0,0.02); 
        }
        .v-dark .v-side-toggle-btn { background: rgba(255,255,255,0.05); border-color: rgba(255,255,255,0.1); color: #fff; }
        .v-side-toggle-btn:hover { background: var(--am); color: #fff; transform: scale(1.1); border-color: var(--am); box-shadow: 0 5px 15px rgba(255,133,162,0.3); }
        .v-side-toggle-btn:active { transform: scale(0.9); }

        .v-sidebar-list { flex: 1; overflow-y: auto; padding-top: 15px; }
        .v-room-item { 
          display: flex; align-items: center; gap: 14px; padding: 12px 20px; 
          text-decoration: none; color: inherit; margin: 4px 12px; border-radius: 20px; 
          transition: 0.3s; justify-content: flex-start;
        }
        .v-sidebar.v-side-collapsed .v-room-item { justify-content: center; padding: 12px; margin: 8px auto; width: 56px; }
        .v-room-item:hover { background: var(--am-l); transform: translateX(5px); }
        .v-dark .v-room-item:hover { background: rgba(255,133,162,0.1); }
        .v-sidebar.v-side-collapsed .v-room-item:hover { transform: scale(1.1); }
        .v-room-item.active { background: var(--am); color: #fff; box-shadow: 0 10px 25px rgba(255,133,162,0.2); }
        
        .v-room-avatar { 
          min-width: 44px; width: 44px; height: 44px; background: #fff; border-radius: 14px; 
          display: flex; align-items: center; justify-content: center; font-size: 1.5rem;
          position: relative; border: 2px solid #fff; box-shadow: 0 4px 10px rgba(0,0,0,0.05); overflow: hidden;
        }
        .v-avatar-img { width: 100%; height: 100%; object-fit: cover; }
        .v-room-info { flex: 1; min-width: 0; }
        .v-room-name { font-weight: 700; font-size: 0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .v-room-v { font-size: 0.8rem; opacity: 0.6; display: flex; align-items: center; gap: 5px; margin-top: 2px; }
        
        .v-main { flex: 1; display: flex; flex-direction: column; background: #fffcfd; overflow: hidden; position: relative; }
        .v-dark .v-main { background: #1a1220; }
        
        .v-tabs { display: flex; gap: 8px; padding: 15px 30px; border-bottom: 2px solid var(--am-l); background: #fff; }
        .v-dark .v-tabs { background: #1e1428; border-color: #2d2233; }
        .v-tabs button { 
          background: #fffcfd; border: 2px solid var(--am-l); padding: 10px 22px; border-radius: 16px; 
          font-weight: 700; font-size: 0.95rem; cursor: pointer; color: inherit; 
          display: flex; align-items: center; gap: 8px; transition: 0.3s;
        }
        .v-dark .v-tabs button { background: #1a1220; border-color: #2d2233; }
        .v-tabs button.active { background: var(--am); color: #fff; border-color: var(--am); box-shadow: 0 8px 20px rgba(255,133,162,0.2); }
        .v-tabs button:hover:not(.active) { background: var(--am-l); transform: translateY(-2px); border-color: var(--am); }
        .v-tabs button:active { transform: translateY(0); }

        .v-scroll-area { flex: 1; overflow-y: auto; padding: 20px; }
        
        .v-player-container { 
          width: 100%; max-width: 1100px; margin: 0 auto; 
          aspect-ratio: 16/9; background: #000; border-radius: 40px; 
          overflow: hidden; position: relative; box-shadow: var(--shadow-premium);
          border: 10px solid #fff; transition: 0.3s;
        }
        .v-dark .v-player-container { border-color: #2d2233; }
        .v-player-container:hover { transform: translateY(-5px); box-shadow: 0 25px 60px rgba(255,133,162,0.3); }

        .v-player-badges { position: absolute; top: 20px; left: 20px; display: flex; gap: 8px; z-index: 10; }
        .v-badge-live { background: #ef4444; color: #fff; padding: 6px 16px; border-radius: 12px; font-weight: 800; font-size: 0.8rem; box-shadow: 0 4px 15px rgba(239,68,68,0.4); animation: v-pulse-glow 2s infinite; }
        @keyframes v-pulse-glow { 0% { box-shadow: 0 0 0 0 rgba(239,68,68,0.7); } 70% { box-shadow: 0 0 0 15px rgba(239,68,68,0); } 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0); } }
        
        .v-back-btn { 
          position: absolute; bottom: 20px; right: 20px; background: var(--glass); backdrop-filter: blur(10px); 
          color: var(--am); border: 2px solid var(--am); padding: 12px 24px; border-radius: 18px; 
          font-weight: 800; cursor: pointer; z-index: 10; transition: 0.3s; box-shadow: 0 5px 15px rgba(0,0,0,0.1);
        }
        .v-back-btn:hover { background: var(--am); color: #fff; transform: scale(1.05); box-shadow: 0 8px 25px rgba(255,133,162,0.4); }

        .v-alerts { position: absolute; bottom: 80px; left: 20px; display: flex; flex-direction: column; gap: 8px; z-index: 10; }
        .v-alert-pill { background: linear-gradient(135deg, #fbbf24, #f59e0b); color: #fff; padding: 10px 20px; border-radius: 20px; font-weight: 700; font-size: 0.9rem; display: flex; align-items: center; gap: 8px; box-shadow: 0 5px 15px rgba(251,191,36,0.3); }

        .v-info-area { margin-top: 30px; max-width: 1100px; margin-left: auto; margin-right: auto; }
        .v-info-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 25px; flex-wrap: wrap; gap: 15px; }
        .v-info-left { display: flex; gap: 20px; align-items: center; }
        .v-info-avatar { width: 70px; height: 70px; background: #fff; border-radius: 20px; border: 3px solid var(--am); display: flex; align-items: center; justify-content: center; font-size: 2.5rem; box-shadow: 0 5px 15px rgba(0,0,0,0.05); overflow: hidden; }
        .v-info-text h2 { margin: 0; font-size: 1.5rem; font-weight: 800; display: flex; align-items: center; gap: 10px; }
        .v-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
        .v-tag { background: var(--am-l); color: var(--am-d); padding: 4px 12px; border-radius: 10px; font-size: 0.8rem; font-weight: 700; }
        .v-info-actions { display: flex; gap: 10px; align-items: center; }
        
        .v-btn-follow { background: var(--am); color: #fff; border: none; padding: 12px 24px; border-radius: 20px; font-weight: 800; cursor: pointer; transition: 0.3s; box-shadow: 0 5px 15px rgba(255,133,162,0.3); display: flex; align-items: center; gap: 8px; }
        .v-btn-follow:hover { transform: scale(1.05); box-shadow: 0 8px 25px rgba(255,133,162,0.4); }
        .v-btn-follow.active { background: #fff; color: var(--am); border: 2px solid var(--am); }
        .v-btn-sub { background: linear-gradient(135deg, #fbbf24, #f59e0b); color: #fff; border: none; padding: 12px 24px; border-radius: 20px; font-weight: 800; cursor: pointer; transition: 0.3s; display: flex; align-items: center; gap: 8px; }
        .v-btn-sub:hover { transform: scale(1.05); }
        .v-btn-share { background: #fff; border: 2px solid var(--am-l); border-radius: 50%; width: 45px; height: 45px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.3s; color: inherit; }
        .v-btn-share:hover { background: var(--am-l); }

        .v-info-grid { display: grid; grid-template-columns: 1fr 300px; gap: 20px; }
        .v-info-grid.full { grid-template-columns: 1fr 1fr; }
        .v-card { background: #fff; border: 2px solid var(--am-l); border-radius: 30px; padding: 25px; box-shadow: 0 5px 20px rgba(0,0,0,0.02); }
        .v-dark .v-card { background: #1e1428; border-color: #2d2233; }
        .v-card h3 { margin: 0 0 15px; font-size: 1.1rem; display: flex; align-items: center; gap: 12px; color: var(--am-d); }
        .v-card p { line-height: 1.7; font-size: 0.95rem; }
        .v-card-footer { display: flex; gap: 20px; margin-top: 15px; font-size: 0.85rem; opacity: 0.7; }
        .v-card-footer span { display: flex; align-items: center; gap: 5px; }

        .v-vod-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; }
        .v-vod-item { cursor: pointer; border-radius: 20px; overflow: hidden; background: #fff; border: 2px solid var(--am-l); transition: 0.3s; }
        .v-vod-item:hover { transform: translateY(-5px); box-shadow: var(--shadow); }
        .v-vod-thumb { position: relative; aspect-ratio: 16/9; background: #000; }
        .v-vod-thumb img { width: 100%; height: 100%; object-fit: cover; }
        .v-vod-dur { position: absolute; bottom: 8px; right: 8px; background: rgba(0,0,0,0.7); color: #fff; padding: 3px 8px; border-radius: 8px; font-size: 0.8rem; font-weight: 700; }
        .v-vod-info { padding: 15px; }
        .v-vod-info h4 { margin: 0 0 5px; font-weight: 700; }
        .v-vod-info p { margin: 0; font-size: 0.85rem; opacity: 0.6; }
        .v-empty { text-align: center; padding: 60px; opacity: 0.5; font-size: 1.1rem; }
        
        .v-chat { width: 320px; background: #fff; display: flex; flex-direction: column; z-index: 50; overflow: hidden; flex-shrink: 0; border-left: 2px solid var(--am-l); transition: border-color 0.3s; }
        .v-chat.v-collapsed { width: 60px; border-left: 2px solid var(--am-l); }
        .v-dark .v-chat { background: #1e1428; border-color: #2d2233; }
        .v-chat-head { height: 70px; padding: 0 25px; font-weight: 800; color: var(--am-d); border-bottom: 2px solid var(--am-l); font-size: 1.1rem; display: flex; justify-content: space-between; align-items: center; }
        .v-chat.v-collapsed .v-chat-head { justify-content: center; padding: 0; height: 70px; }
        .v-chat-expand-btn { background: var(--am); color: #fff; border: none; width: 42px; height: 42px; border-radius: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.3s; box-shadow: 0 4px 12px rgba(255,133,162,0.3); }
        .v-chat-expand-btn:hover { background: var(--am-d); transform: scale(1.1); }
        .v-chat-head button { background: none; border: none; cursor: pointer; color: inherit; padding: 6px; border-radius: 8px; transition: 0.3s; }
        .v-chat-head button:hover { background: var(--am-l); }
        
        .v-feeding-goal { padding: 25px; background: var(--am-l); border-bottom: 2px solid #fff; }
        .v-goal-top { display: flex; justify-content: space-between; font-size: 0.9rem; font-weight: 800; margin-bottom: 12px; color: #fff; text-shadow: 0 1px 3px rgba(0,0,0,0.2); }
        .v-goal-bar { height: 18px; background: rgba(0,0,0,0.1); border-radius: 20px; overflow: hidden; border: 2px solid rgba(255,255,255,0.5); box-shadow: inset 0 2px 5px rgba(0,0,0,0.1); }
        .v-goal-fill { 
          height: 100%; background: linear-gradient(90deg, #ffd700, #ff85a2, #ffd700); 
          background-size: 200% 100%; animation: v-flow 2s linear infinite;
          box-shadow: 0 0 15px rgba(255,133,162,0.8);
        }
        @keyframes v-flow { 0% { background-position: 200% 0; } 100% { background-position: 0 0; } }

        .v-chat-feed { flex: 1; padding: 20px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; background: #fffcfd; }
        .v-dark .v-chat-feed { background: #1a1220; }
        .v-chat-msg { padding: 12px 18px; background: #fff; border-radius: 20px; font-size: 0.95rem; border: 2px solid #fff; box-shadow: 0 4px 10px rgba(0,0,0,0.02); transition: 0.2s; }
        .v-dark .v-chat-msg { background: #241a30; border-color: #2d2233; }
        .v-chat-msg:hover { transform: scale(1.02); }
        .v-chat-msg.msg-platinum { background: linear-gradient(135deg, #fef3c7, #fde68a); border-color: #fbbf24; }
        .v-chat-badges { display: inline-flex; gap: 4px; margin-right: 6px; vertical-align: middle; }
        .badge-crown { color: #f59e0b; }
        .badge-gold { color: #fbbf24; }
        .badge-silver { color: #9ca3af; }
        .v-chat-user { font-weight: 800; color: #a88a7d; margin-right: 8px; }
        .name-platinum { color: #f59e0b; }
        .name-gold { color: #fbbf24; }
        .name-silver { color: #9ca3af; }
        .v-chat-text { word-break: break-word; }
        .v-chat-footer { }
        
        .v-chat-form { background: #fff; border: 3px solid var(--am-l); border-radius: 35px; padding: 8px 8px 8px 25px; margin: 20px; display: flex; align-items: center; gap: 10px; transition: 0.3s; }
        .v-dark .v-chat-form { background: #241a30; border-color: #2d2233; }
        .v-chat-form:focus-within { border-color: var(--am); box-shadow: 0 0 20px rgba(255,133,162,0.2); }
        .v-chat-form input { flex: 1; border: none; outline: none; font-family: inherit; font-weight: 700; font-size: 1rem; color: #5c4033; background: transparent; }
        .v-dark .v-chat-form input { color: #f5e6d3; }
        .v-chat-form button { background: var(--am); color: #fff; border: none; width: 45px; height: 45px; border-radius: 50%; cursor: pointer; transition: 0.3s; display: flex; align-items: center; justify-content: center; flex-shrink: 0; min-width: 45px; aspect-ratio: 1/1; }
        .v-chat-form button:hover { transform: rotate(15deg) scale(1.1); box-shadow: 0 5px 15px rgba(255,133,162,0.4); }

        @media (max-width: 1024px) {
          .v-sidebar { position: fixed; left: 0; top: 80px; bottom: 0; z-index: 200; transform: translateX(-180px); transition: 0.3s; box-shadow: 10px 0 30px rgba(0,0,0,0.1); }
          .v-sidebar:not(.v-side-collapsed) { transform: translateX(0); }
          .v-room-info { display: none; }
          .v-chat { position: fixed; right: 0; top: 80px; bottom: 0; transform: translateX(calc(100% - 60px)); transition: 0.3s; z-index: 200; box-shadow: -10px 0 30px rgba(0,0,0,0.1); }
          .v-chat:not(.v-collapsed) { transform: translateX(0); }
          .v-info-grid { grid-template-columns: 1fr; }
        }

        @media (max-width: 600px) {
          .v-header { padding: 0 20px; height: 60px; }
          .v-logo { font-size: 1.4rem; }
          .v-nav, .v-user-card span { display: none; }
          .v-scroll-area { padding: 15px; }
          .v-player-container { border-width: 4px; border-radius: 20px; }
          .v-info-avatar { width: 50px; height: 50px; font-size: 1.8rem; }
          .v-info-text h2 { font-size: 1.2rem; }
          .v-btn-follow, .v-btn-sub { padding: 8px 16px; font-size: 0.8rem; }
        }
      ` }} />
    </div>
  );
}

export default Viewer;
