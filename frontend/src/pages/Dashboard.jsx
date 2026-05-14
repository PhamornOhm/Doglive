import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import Hls from 'hls.js';
import { supabase } from '../lib/supabase';
import { 
  LayoutDashboard, MessageSquare, Target, Trash2, Save, 
  Users, Gift, Edit3, Settings, ExternalLink, Hash, 
  Play, Radio, Activity, Eye, Key, ChevronRight, Check, Upload
} from 'lucide-react';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

function Dashboard() {
  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [editData, setEditData] = useState({});
  const [messages, setMessages] = useState([]);
  const [stats, setStats] = useState({ viewerCount: 0, totalDonations: 0, donationGoal: 2000 });
  const [socket, setSocket] = useState(null);
  const [activeTab, setActiveTab] = useState('manager');
  const [showStreamKey, setShowStreamKey] = useState(false);
  
  // Subscription management states
  const [subscriptionStats, setSubscriptionStats] = useState({
    totalSubscriptions: 0,
    activeSubscriptions: 0,
    totalRevenue: 0,
    monthlyRevenue: 0
  });
  const [subscriptionPlans, setSubscriptionPlans] = useState([]);
  const [userSubscriptions, setUserSubscriptions] = useState([]);
  const [loadingSubscriptions, setLoadingSubscriptions] = useState(false);

  const videoRef = useRef(null);
  const hlsRef = useRef(null);

  useEffect(() => {
    fetchRooms();
    const newSocket = io(BACKEND_URL);
    setSocket(newSocket);

    newSocket.on('chat', (msg) => setMessages(prev => [...prev, msg].slice(-50)));
    newSocket.on('stats_update', (data) => setStats(data));
    newSocket.on('room_update', (updatedRoom) => {
      setRooms(prev => prev.map(r => r.id === updatedRoom.id ? updatedRoom : r));
      if (selectedRoom?.id === updatedRoom.id) {
        setSelectedRoom(updatedRoom);
      }
    });

    // Load subscription data if on subscription tab
    if (activeTab === 'subscriptions') {
      loadSubscriptionData();
    }

    return () => {
      newSocket.close();
      if (hlsRef.current) hlsRef.current.destroy();
    };
  }, [activeTab]);

  const loadSubscriptionData = async () => {
    setLoadingSubscriptions(true);
    try {
      const [statsRes, plansRes, usersRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/subscription/stats`),
        fetch(`${BACKEND_URL}/api/subscription/plans`),
        fetch(`${BACKEND_URL}/api/subscription/all-users`) // Need to create this endpoint
      ]);

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setSubscriptionStats(statsData);
      }

      if (plansRes.ok) {
        const plansData = await plansRes.json();
        setSubscriptionPlans(plansData);
      }

      // For now, we'll use a placeholder for user subscriptions
      // In production, create an endpoint to get all user subscriptions
      setUserSubscriptions([]);
    } catch (error) {
      console.error('Error loading subscription data:', error);
    } finally {
      setLoadingSubscriptions(false);
    }
  };

  useEffect(() => {
    if (selectedRoom && videoRef.current) {
      if (hlsRef.current) hlsRef.current.destroy();
      
      if (Hls.isSupported() && selectedRoom.streamUrl) {
        const hls = new Hls();
        hlsRef.current = hls;
        hls.loadSource(selectedRoom.streamUrl);
        hls.attachMedia(videoRef.current);
      }
    }
  }, [selectedRoom, activeTab]);

  // === Image Upload Logic ===
  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedRoom) return;

    const fileExt = file.name.split('.').pop();
    const fileName = `room-${selectedRoom.id}-${Math.random()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file);

    if (uploadError) {
      alert('อัปโหลดรูปไม่สำเร็จ! ตรวจสอบว่ามี Bucket "avatars" หรือไม่');
      console.error(uploadError);
      return;
    }

    const { data: publicUrlData } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath);

    setEditData({ ...editData, emoji: publicUrlData.publicUrl });
  };

  const fetchRooms = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/rooms`);
      const data = await res.json();
      setRooms(data);
      if (data.length > 0 && !selectedRoom) {
        setSelectedRoom(data[0]);
        setEditData(data[0]);
      }
    } catch (err) {
      console.error('Failed to fetch rooms:', err);
    }
  };

  const handleRoomSelect = (room) => {
    setSelectedRoom(room);
    setEditData(room);
  };

  const handleUpdateRoom = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/rooms/${selectedRoom.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editData)
      });
      if (res.ok) {
        alert('อัปเดตข้อมูลสตรีมเรียบร้อย! 🚀');
        fetchRooms();
      }
    } catch (err) {
      alert('Error updating room');
    }
  };

  return (
    <div className="twitch-dash">
      {/* SIDEBAR */}
      <aside className="t-sidebar">
        <div className="t-logo">
          <div className="t-logo-icon">🐾</div>
          <span>PawLive <small>Studio</small></span>
        </div>
        
        <nav className="t-nav">
          <div className="nav-group">
            <label>เมนูหลัก</label>
            <button className={activeTab === 'manager' ? 'active' : ''} onClick={() => setActiveTab('manager')}>
              <Activity size={18} /> Stream Manager
            </button>
            <button className={activeTab === 'subscriptions' ? 'active' : ''} onClick={() => setActiveTab('subscriptions')}>
              <Gift size={18} /> Subscriptions
            </button>
            <button className={activeTab === 'analytics' ? 'active' : ''} onClick={() => setActiveTab('analytics')}>
              <Target size={18} /> Analytics
            </button>
          </div>

          <div className="nav-group">
            <label>เลือกช่องสตรีม</label>
            {rooms.map(room => (
              <button 
                key={room.id} 
                className={`room-btn ${selectedRoom?.id === room.id ? 'selected' : ''}`}
                onClick={() => handleRoomSelect(room)}
              >
                <span className="room-status">{room.is_live ? '●' : '○'}</span>
                <span className="room-name">
                  {room.emoji?.includes('/') ? <img src={room.emoji} alt="logo" style={{width: 16, height: 16, borderRadius: '50%', marginRight: 6, verticalAlign: 'middle'}}/> : <span style={{marginRight: 6}}>{room.emoji}</span>}
                  {room.name}
                </span>
                {selectedRoom?.id === room.id && <ChevronRight size={14} />}
              </button>
            ))}
          </div>
        </nav>

        <div className="t-user-bottom">
          <div className="u-avatar">AD</div>
          <div className="u-info">
            <strong>Administrator</strong>
            <span>Verified Streamer</span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="t-main">
        {activeTab === 'manager' ? (
          <div className="stream-manager-grid">
            {/* LEFT: PREVIEW & INFO */}
            <div className="manager-left">
              <div className="preview-container">
                <div className="preview-header">
                  <div className="p-title"><Radio size={16} color="#ef4444" /> Live Preview</div>
                  <div className="p-stats">
                    <span><Eye size={14} /> {stats.viewerCount}</span>
                    <span className="p-live-time">00:42:15</span>
                  </div>
                </div>
                <div className="preview-video">
                  <video ref={videoRef} autoPlay muted playsInline />
                  {!selectedRoom?.is_live && <div className="offline-overlay">OFFLINE</div>}
                </div>
              </div>

              <div className="edit-card">
                <div className="edit-header">
                  <h3><Edit3 size={18} /> แก้ไขข้อมูลสตรีม</h3>
                  <button className="t-save-btn" onClick={handleUpdateRoom}><Check size={16} /> บันทึกข้อมูล</button>
                </div>
                
                <div className="t-form-grid">
                  <div className="t-field stream-control">
                    <label>สถานะการสตรีม (Stream Status)</label>
                    <div className="t-toggle-group">
                      <button 
                        className={`t-toggle-btn ${editData.is_live ? 'active' : ''}`}
                        onClick={() => setEditData({...editData, is_live: true})}
                      >
                        <Radio size={16} /> LIVE
                      </button>
                      <button 
                        className={`t-toggle-btn ${!editData.is_live ? 'active-off' : ''}`}
                        onClick={() => setEditData({...editData, is_live: false})}
                      >
                        <Activity size={16} /> OFFLINE
                      </button>
                    </div>
                  </div>
                  
                  <div className="t-field">
                    <label>หัวข้อไลฟ์สตรีม (Title)</label>
                    <input 
                      value={editData.name || ''} 
                      onChange={e => setEditData({...editData, name: e.target.value})}
                      placeholder="เช่น น้องโกลเด้นจอมซนมาแล้ว..."
                    />
                  </div>
                  <div className="t-field">
                    <label>Emoji ช่อง หรือ รูปโลโก้ (อัปโหลด หรือใส่ URL)</label>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <input 
                        value={editData.emoji || ''} 
                        onChange={e => setEditData({...editData, emoji: e.target.value})}
                        placeholder="🐶 ใส่ Emoji หรืออัปโหลดรูปภาพ..."
                        style={{ flex: 1 }}
                      />
                      <input 
                        type="file" 
                        id="logo-upload" 
                        accept="image/*" 
                        style={{ display: 'none' }} 
                        onChange={handleLogoUpload}
                      />
                      <label 
                        htmlFor="logo-upload" 
                        style={{ 
                          background: '#fbbf24', 
                          color: '#000', 
                          padding: '10px 16px', 
                          borderRadius: '8px', 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '6px',
                          cursor: 'pointer',
                          fontWeight: '700',
                          fontSize: '0.9rem',
                          whiteSpace: 'nowrap',
                          boxShadow: '0 4px 12px rgba(251, 191, 36, 0.2)'
                        }}
                      >
                        <Upload size={16} /> อัปโหลดรูป
                      </label>
                    </div>
                  </div>
                  
                  <div className="t-field">
                    <label>URL สตรีม (m3u8)</label>
                    <input 
                      value={editData.streamUrl || ''} 
                      onChange={e => setEditData({...editData, streamUrl: e.target.value})}
                      placeholder="http://..."
                    />
                  </div>
                  <div className="t-field">
                    <label>คำอธิบาย (Description)</label>
                    <textarea 
                      rows="3"
                      value={editData.description || ''} 
                      onChange={e => setEditData({...editData, description: e.target.value})}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: CHAT & QUICK ACTIONS */}
            <div className="manager-right">
              <div className="chat-card">
                <div className="card-title"><MessageSquare size={16} /> Stream Chat</div>
                <div className="t-chat-feed">
                  {messages.map((m, i) => (
                    <div key={i} className="t-chat-row">
                      <strong style={{ color: '#fbbf24' }}>{m.name}:</strong> <span>{m.text}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="quick-actions">
                <div className="card-title"><Settings size={16} /> Quick Actions</div>
                <div className="action-grid">
                  <button className="action-item" onClick={() => setShowStreamKey(!showStreamKey)}>
                    <Key size={18} />
                    <span>Stream Key</span>
                  </button>
                  <button className="action-item red">
                    <Trash2 size={18} />
                    <span>Clear Chat</span>
                  </button>
                  <button className="action-item">
                    <Hash size={18} />
                    <span>Edit Tags</span>
                  </button>
                </div>

                {showStreamKey && (
                  <div className="stream-key-box">
                    <label>Primary Stream Key</label>
                    <div className="key-input">
                      <input type="password" value="live_528194282_abc123xyz" readOnly />
                      <button onClick={() => alert('Copied!')}>Copy</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : activeTab === 'subscriptions' ? (
          <div className="subscription-manager">
            <div className="subscription-header">
              <h2><Gift size={24} /> Subscription Management</h2>
              <p>จัดการระบบ subscription และการให้อาหารหมา</p>
            </div>

            {/* Subscription Stats */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon" style={{ background: '#fbbf24' }}>
                  <Users size={20} />
                </div>
                <div className="stat-content">
                  <h3>{subscriptionStats.totalSubscriptions}</h3>
                  <p>Total Subscriptions</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: '#10b981' }}>
                  <Activity size={20} />
                </div>
                <div className="stat-content">
                  <h3>{subscriptionStats.activeSubscriptions}</h3>
                  <p>Active Subscriptions</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: '#3b82f6' }}>
                  <Target size={20} />
                </div>
                <div className="stat-content">
                  <h3>฿{subscriptionStats.totalRevenue.toLocaleString()}</h3>
                  <p>Total Revenue</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: '#8b5cf6' }}>
                  <Gift size={20} />
                </div>
                <div className="stat-content">
                  <h3>฿{subscriptionStats.monthlyRevenue.toLocaleString()}</h3>
                  <p>Monthly Revenue</p>
                </div>
              </div>
            </div>

            {/* Subscription Plans */}
            <div className="section-card">
              <div className="section-header">
                <h3><Gift size={18} /> Subscription Plans</h3>
                <button className="t-save-btn" onClick={() => alert('Coming soon: Add new plan')}>
                  <Check size={16} /> Add New Plan
                </button>
              </div>
              <div className="plans-grid">
                {subscriptionPlans.map(plan => (
                  <div key={plan.id} className="plan-card">
                    <div className="plan-header">
                      <h4>{plan.name}</h4>
                      <div className="plan-price">฿{plan.price}</div>
                    </div>
                    <div className="plan-features">
                      <div className="feature-item">
                        <Check size={14} color="#10b981" />
                        <span>{plan.meal_credits} meal credits</span>
                      </div>
                      <div className="feature-item">
                        <Check size={14} color="#10b981" />
                        <span>{plan.description}</span>
                      </div>
                    </div>
                    <div className="plan-actions">
                      <button className="edit-btn" onClick={() => alert(`Edit plan ${plan.id}`)}>
                        <Edit3 size={14} /> Edit
                      </button>
                      <button className="delete-btn" onClick={() => alert(`Delete plan ${plan.id}`)}>
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* User Subscriptions */}
            <div className="section-card">
              <div className="section-header">
                <h3><Users size={18} /> User Subscriptions</h3>
                <div className="search-box">
                  <input type="text" placeholder="Search users..." />
                </div>
              </div>
              {loadingSubscriptions ? (
                <div className="loading-placeholder">
                  <Activity size={24} className="spin" />
                  <p>Loading subscription data...</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="subscription-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Plan</th>
                        <th>Status</th>
                        <th>Start Date</th>
                        <th>End Date</th>
                        <th>Meal Credits</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {userSubscriptions.length > 0 ? (
                        userSubscriptions.map(sub => (
                          <tr key={sub.id}>
                            <td>{sub.user_name || sub.user_id}</td>
                            <td>{sub.plan_name}</td>
                            <td>
                              <span className={`status-badge ${sub.status === 'active' ? 'active' : 'inactive'}`}>
                                {sub.status}
                              </span>
                            </td>
                            <td>{new Date(sub.start_date).toLocaleDateString()}</td>
                            <td>{new Date(sub.end_date).toLocaleDateString()}</td>
                            <td>{sub.remaining_credits} / {sub.total_credits}</td>
                            <td>
                              <button className="action-btn" onClick={() => alert(`View details for ${sub.id}`)}>
                                <Eye size={14} />
                              </button>
                              <button className="action-btn" onClick={() => alert(`Edit subscription ${sub.id}`)}>
                                <Edit3 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="7" className="no-data">
                            <p>No subscription data available. Create API endpoint to fetch user subscriptions.</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Feeding Events */}
            <div className="section-card">
              <div className="section-header">
                <h3><Target size={18} /> Recent Feeding Events</h3>
                <button className="t-save-btn" onClick={() => alert('Coming soon: Trigger feeding event')}>
                  <Check size={16} /> Trigger Feeding
                </button>
              </div>
              <div className="feeding-events">
                <div className="event-card">
                  <div className="event-header">
                    <div className="event-title">Feeding Event #001</div>
                    <div className="event-status completed">Completed</div>
                  </div>
                  <div className="event-progress">
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: '100%' }}></div>
                    </div>
                    <div className="progress-text">฿1,000 / ฿1,000 (100%)</div>
                  </div>
                  <div className="event-details">
                    <div className="detail-item">
                      <span>Contributors:</span>
                      <strong>15 users</strong>
                    </div>
                    <div className="detail-item">
                      <span>Date:</span>
                      <strong>2024-01-15 14:30</strong>
                    </div>
                  </div>
                </div>
                <div className="event-card">
                  <div className="event-header">
                    <div className="event-title">Feeding Event #002</div>
                    <div className="event-status in-progress">In Progress</div>
                  </div>
                  <div className="event-progress">
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: '45%' }}></div>
                    </div>
                    <div className="progress-text">฿450 / ฿1,000 (45%)</div>
                  </div>
                  <div className="event-details">
                    <div className="detail-item">
                      <span>Contributors:</span>
                      <strong>8 users</strong>
                    </div>
                    <div className="detail-item">
                      <span>Started:</span>
                      <strong>2024-01-16 10:15</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : activeTab === 'analytics' ? (
          <div className="analytics-dashboard">
            <div className="analytics-header">
              <h2><Target size={24} /> Analytics Dashboard</h2>
              <p>สถิติและรายงานเชิงลึกของระบบ</p>
            </div>

            {/* Analytics Stats */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon" style={{ background: '#ef4444' }}>
                  <Eye size={20} />
                </div>
                <div className="stat-content">
                  <h3>{stats.viewerCount}</h3>
                  <p>Current Viewers</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: '#10b981' }}>
                  <Gift size={20} />
                </div>
                <div className="stat-content">
                  <h3>฿{stats.totalDonations.toLocaleString()}</h3>
                  <p>Total Donations</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: '#3b82f6' }}>
                  <Users size={20} />
                </div>
                <div className="stat-content">
                  <h3>{subscriptionStats.totalSubscriptions}</h3>
                  <p>Total Subscriptions</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: '#8b5cf6' }}>
                  <Activity size={20} />
                </div>
                <div className="stat-content">
                  <h3>{subscriptionStats.activeSubscriptions}</h3>
                  <p>Active Subscriptions</p>
                </div>
              </div>
            </div>

            {/* Charts Section */}
            <div className="charts-grid">
              <div className="chart-card">
                <div className="chart-header">
                  <h3><Target size={18} /> Revenue Trend</h3>
                  <select className="period-select">
                    <option>Last 7 days</option>
                    <option>Last 30 days</option>
                    <option>Last 90 days</option>
                  </select>
                </div>
                <div className="chart-placeholder">
                  <div className="chart-bars">
                    {[65, 80, 45, 90, 70, 85, 60].map((height, i) => (
                      <div key={i} className="chart-bar" style={{ height: `${height}%` }}></div>
                    ))}
                  </div>
                  <div className="chart-labels">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => (
                      <span key={i}>{day}</span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="chart-card">
                <div className="chart-header">
                  <h3><Users size={18} /> User Growth</h3>
                  <select className="period-select">
                    <option>Last 7 days</option>
                    <option>Last 30 days</option>
                    <option>Last 90 days</option>
                  </select>
                </div>
                <div className="chart-placeholder">
                  <div className="line-chart">
                    <svg width="100%" height="100%">
                      <path d="M0,80 L40,60 L80,40 L120,30 L160,50 L200,70 L240,60" 
                        fill="none" stroke="#fbbf24" strokeWidth="3" />
                    </svg>
                  </div>
                  <div className="chart-labels">
                    {['Week 1', 'Week 2', 'Week 3', 'Week 4'].map((week, i) => (
                      <span key={i}>{week}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Subscription Analytics */}
            <div className="section-card">
              <div className="section-header">
                <h3><Gift size={18} /> Subscription Analytics</h3>
                <div className="export-buttons">
                  <button className="export-btn">
                    <ExternalLink size={14} /> Export CSV
                  </button>
                  <button className="export-btn">
                    <ExternalLink size={14} /> Export PDF
                  </button>
                </div>
              </div>
              <div className="subscription-metrics">
                <div className="metric-item">
                  <div className="metric-label">Monthly Recurring Revenue</div>
                  <div className="metric-value">฿{subscriptionStats.monthlyRevenue.toLocaleString()}</div>
                  <div className="metric-change positive">+12.5%</div>
                </div>
                <div className="metric-item">
                  <div className="metric-label">Churn Rate</div>
                  <div className="metric-value">2.3%</div>
                  <div className="metric-change negative">-0.8%</div>
                </div>
                <div className="metric-item">
                  <div className="metric-label">Average Revenue Per User</div>
                  <div className="metric-value">฿{subscriptionStats.totalSubscriptions > 0 ? Math.round(subscriptionStats.totalRevenue / subscriptionStats.totalSubscriptions) : 0}</div>
                  <div className="metric-change positive">+5.2%</div>
                </div>
                <div className="metric-item">
                  <div className="metric-label">Lifetime Value</div>
                  <div className="metric-value">฿1,250</div>
                  <div className="metric-change positive">+8.7%</div>
                </div>
              </div>
            </div>

            {/* Feeding Event Analytics */}
            <div className="section-card">
              <div className="section-header">
                <h3><Target size={18} /> Feeding Event Analytics</h3>
                <div className="time-filter">
                  <button className="filter-btn active">Today</button>
                  <button className="filter-btn">Week</button>
                  <button className="filter-btn">Month</button>
                  <button className="filter-btn">All Time</button>
                </div>
              </div>
              <div className="feeding-analytics">
                <div className="analytics-row">
                  <div className="analytics-col">
                    <div className="analytics-label">Total Feeding Events</div>
                    <div className="analytics-value">24</div>
                  </div>
                  <div className="analytics-col">
                    <div className="analytics-label">Total Meals Provided</div>
                    <div className="analytics-value">2,400</div>
                  </div>
                  <div className="analytics-col">
                    <div className="analytics-label">Total Amount Raised</div>
                    <div className="analytics-value">฿24,000</div>
                  </div>
                  <div className="analytics-col">
                    <div className="analytics-label">Average Contribution</div>
                    <div className="analytics-value">฿66.7</div>
                  </div>
                </div>
                <div className="analytics-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Event ID</th>
                        <th>Date</th>
                        <th>Amount Raised</th>
                        <th>Contributors</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { id: 'FE-001', date: '2024-01-15', amount: '฿1,000', contributors: 15, status: 'Completed' },
                        { id: 'FE-002', date: '2024-01-16', amount: '฿450', contributors: 8, status: 'In Progress' },
                        { id: 'FE-003', date: '2024-01-10', amount: '฿1,000', contributors: 12, status: 'Completed' },
                        { id: 'FE-004', date: '2024-01-05', amount: '฿1,000', contributors: 18, status: 'Completed' }
                      ].map(event => (
                        <tr key={event.id}>
                          <td>{event.id}</td>
                          <td>{event.date}</td>
                          <td>{event.amount}</td>
                          <td>{event.contributors}</td>
                          <td>
                            <span className={`status-badge ${event.status === 'Completed' ? 'completed' : 'in-progress'}`}>
                              {event.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="analytics-placeholder">
            <Target size={48} color="#26262c" />
            <h3>Analytics Coming Soon</h3>
            <p>ระบบสถิติเชิงลึกกำลังอยู่ในการพัฒนา...</p>
          </div>
        )}
      </main>

      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
        
        .twitch-dash { display: flex; height: 100vh; background: #0e0e10; color: #efeff1; font-family: 'Inter', sans-serif; overflow: hidden; }
        
        /* SIDEBAR */
        .t-sidebar { width: 240px; background: #1f1f23; display: flex; flex-direction: column; border-right: 1px solid #000; }
        .t-logo { padding: 20px; display: flex; align-items: center; gap: 12px; border-bottom: 1px solid #26262c; }
        .t-logo-icon { font-size: 1.5rem; }
        .t-logo span { font-weight: 800; font-size: 1.1rem; color: #fbbf24; }
        .t-logo small { display: block; font-size: 0.6rem; color: #adadb8; text-transform: uppercase; letter-spacing: 1px; }
        
        .t-nav { flex: 1; padding: 15px 10px; overflow-y: auto; }
        .nav-group { margin-bottom: 24px; }
        .nav-group label { display: block; font-size: 0.7rem; font-weight: 800; color: #adadb8; text-transform: uppercase; padding: 0 10px 10px; }
        
        .t-nav button { width: 100%; background: transparent; border: none; color: #efeff1; padding: 10px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 12px; font-size: 0.9rem; font-weight: 600; transition: background 0.2s; }
        .t-nav button:hover { background: #26262c; }
        .t-nav button.active { background: #fbbf24; color: #000; font-weight: 700; }
        .t-nav button.active:hover { background: #f59e0b; }
        
        .room-btn { margin-bottom: 4px; color: #adadb8 !important; }
        .room-btn.selected { background: #26262c; color: #fff !important; }
        .room-status { font-size: 0.6rem; color: #adadb8; }
        .room-btn.selected .room-status { color: #ef4444; }
        .room-name { flex: 1; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

        .t-user-bottom { padding: 15px; border-top: 1px solid #26262c; display: flex; gap: 12px; align-items: center; }
        .u-avatar { width: 36px; height: 36px; background: #fbbf24; color: #000; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.8rem; }
        .u-info { display: flex; flex-direction: column; }
        .u-info strong { font-size: 0.85rem; }
        .u-info span { font-size: 0.7rem; color: #adadb8; }

        /* MAIN CONTENT */
        .t-main { flex: 1; padding: 30px; overflow-y: auto; background: #0e0e10; }
        .t-main h2 { margin: 0 0 4px; font-size: 1.5rem; font-weight: 800; }
        
        .stream-manager-grid { display: grid; grid-template-columns: 1fr 340px; gap: 24px; max-width: 1400px; margin: 0 auto; }
        
        .preview-container { background: #18181b; border-radius: 8px; overflow: hidden; margin-bottom: 24px; border: 1px solid #26262c; }
        .preview-header { padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; background: #1f1f23; }
        .p-title { font-size: 0.8rem; font-weight: 800; display: flex; align-items: center; gap: 8px; text-transform: uppercase; }
        .p-stats { display: flex; gap: 15px; font-size: 0.8rem; color: #adadb8; font-weight: 700; }
        .p-live-time { color: #ef4444; }
        .preview-video { width: 100%; aspect-ratio: 16/9; background: #000; position: relative; }
        .preview-video video { width: 100%; height: 100%; }
        .offline-overlay { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.8); font-weight: 800; color: #adadb8; letter-spacing: 2px; }

        .edit-card { background: #18181b; border-radius: 8px; padding: 24px; border: 1px solid #26262c; }
        .edit-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
        .edit-header h3 { margin: 0; font-size: 1.1rem; display: flex; align-items: center; gap: 10px; }
        .t-save-btn { background: #fbbf24; color: #000; border: none; padding: 10px 18px; border-radius: 4px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: background 0.2s; }
        .t-save-btn:hover { background: #f59e0b; }

        .t-form-grid { display: flex; flex-direction: column; gap: 20px; }
        .t-field { display: flex; flex-direction: column; gap: 8px; }
        .t-field-row { display: grid; grid-template-columns: 100px 1fr; gap: 20px; }
        .t-field label { font-size: 0.75rem; font-weight: 800; color: #adadb8; text-transform: uppercase; }
        .t-field input, .t-field textarea { background: #0e0e10; border: 2px solid #26262c; border-radius: 6px; padding: 12px; color: #fff; outline: none; font-family: inherit; font-size: 0.95rem; }
        .t-field input:focus { border-color: #fbbf24; }
        
        .t-toggle-group { display: flex; gap: 10px; background: #0e0e10; padding: 6px; border-radius: 8px; border: 1px solid #26262c; width: fit-content; }
        .t-toggle-btn { flex: 1; min-width: 120px; display: flex; align-items: center; justify-content: center; gap: 10px; padding: 10px 20px; border: none; border-radius: 6px; background: transparent; color: #adadb8; font-weight: 700; cursor: pointer; transition: 0.2s; }
        .t-toggle-btn.active { background: #ef4444; color: #fff; }
        .t-toggle-btn.active-off { background: #3f3f46; color: #fff; }
        .t-toggle-btn:hover:not(.active):not(.active-off) { background: #1f1f23; }

        .chat-card { background: #18181b; border-radius: 8px; height: 500px; display: flex; flex-direction: column; border: 1px solid #26262c; margin-bottom: 24px; }
        .card-title { padding: 12px 16px; font-size: 0.8rem; font-weight: 800; text-transform: uppercase; background: #1f1f23; display: flex; align-items: center; gap: 10px; border-bottom: 1px solid #26262c; }
        .t-chat-feed { flex: 1; padding: 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; font-size: 0.9rem; }
        .t-chat-row { line-height: 1.5; }

        .quick-actions { background: #18181b; border-radius: 8px; padding: 20px; border: 1px solid #26262c; }
        .action-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 15px; }
        .action-item { background: #26262c; border: none; border-radius: 6px; padding: 15px 10px; color: #efeff1; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 10px; transition: background 0.2s; }
        .action-item:hover { background: #323239; }
        .action-item span { font-size: 0.7rem; font-weight: 700; }
        .action-item.red { color: #ef4444; }

        .stream-key-box { margin-top: 20px; padding: 15px; background: #0e0e10; border-radius: 6px; border: 1px solid #26262c; }
        .stream-key-box label { display: block; font-size: 0.7rem; font-weight: 800; color: #adadb8; margin-bottom: 10px; text-transform: uppercase; }
        .key-input { display: flex; gap: 10px; }
        .key-input input { flex: 1; background: #18181b; border: 1px solid #26262c; color: #fff; padding: 8px; border-radius: 4px; font-size: 0.8rem; }
        .key-input button { background: #26262c; color: #fff; border: none; padding: 0 15px; border-radius: 4px; font-size: 0.8rem; cursor: pointer; }

        .analytics-placeholder { height: 400px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 20px; color: #adadb8; }
        
        /* Subscription Manager Styles */
        .subscription-manager { max-width: 1200px; margin: 0 auto; }
        .subscription-header { margin-bottom: 30px; }
        .subscription-header h2 { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; color: #fbbf24; }
        .subscription-header p { color: #adadb8; font-size: 0.9rem; }
        
        .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 30px; }
        .stat-card { background: #18181b; border-radius: 8px; padding: 20px; border: 1px solid #26262c; display: flex; align-items: center; gap: 15px; transition: transform 0.2s; }
        .stat-card:hover { transform: translateY(-2px); border-color: #fbbf24; }
        .stat-icon { width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #000; }
        .stat-content h3 { font-size: 1.5rem; font-weight: 800; margin: 0; }
        .stat-content p { font-size: 0.8rem; color: #adadb8; margin: 4px 0 0; }
        
        .section-card { background: #18181b; border-radius: 8px; padding: 24px; border: 1px solid #26262c; margin-bottom: 24px; }
        .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
        .section-header h3 { display: flex; align-items: center; gap: 10px; margin: 0; font-size: 1.1rem; }
        .search-box input { background: #0e0e10; border: 2px solid #26262c; border-radius: 6px; padding: 10px 12px; color: #fff; outline: none; width: 200px; }
        .search-box input:focus { border-color: #fbbf24; }
        
        .plans-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
        .plan-card { background: #0e0e10; border-radius: 8px; padding: 20px; border: 1px solid #26262c; }
        .plan-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; }
        .plan-header h4 { margin: 0; font-size: 1.1rem; }
        .plan-price { font-size: 1.5rem; font-weight: 800; color: #fbbf24; }
        .plan-features { margin-bottom: 20px; }
        .feature-item { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; font-size: 0.9rem; }
        .plan-actions { display: flex; gap: 10px; }
        .edit-btn, .delete-btn { flex: 1; padding: 8px 12px; border-radius: 4px; border: none; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; }
        .edit-btn { background: #3b82f6; color: #fff; }
        .delete-btn { background: #ef4444; color: #fff; }
        
        .loading-placeholder { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px; color: #adadb8; }
        .loading-placeholder .spin { animation: spin 1s linear infinite; }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        
        .table-container { overflow-x: auto; }
        .subscription-table { width: 100%; border-collapse: collapse; }
        .subscription-table th { text-align: left; padding: 12px 16px; background: #0e0e10; color: #adadb8; font-size: 0.8rem; font-weight: 800; text-transform: uppercase; border-bottom: 1px solid #26262c; }
        .subscription-table td { padding: 12px 16px; border-bottom: 1px solid #26262c; font-size: 0.9rem; }
        .subscription-table tr:hover { background: #1f1f23; }
        .status-badge { padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; }
        .status-badge.active { background: #10b981; color: #fff; }
        .status-badge.inactive { background: #6b7280; color: #fff; }
        .action-btn { background: #26262c; border: none; color: #fff; width: 32px; height: 32px; border-radius: 4px; cursor: pointer; margin-right: 6px; }
        .action-btn:hover { background: #323239; }
        .no-data { text-align: center; padding: 40px; color: #adadb8; }
        
        .feeding-events { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; }
        .event-card { background: #0e0e10; border-radius: 8px; padding: 20px; border: 1px solid #26262c; }
        .event-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; }
        .event-title { font-weight: 700; }
        .event-status { padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; }
        .event-status.completed { background: #10b981; color: #fff; }
        .event-status.in-progress { background: #fbbf24; color: #000; }
        .event-progress { margin-bottom: 15px; }
        .progress-bar { height: 8px; background: #26262c; border-radius: 4px; overflow: hidden; }
        .progress-fill { height: 100%; background: #fbbf24; }
        .progress-text { font-size: 0.8rem; color: #adadb8; margin-top: 6px; }
        .event-details { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
        .detail-item { display: flex; justify-content: space-between; font-size: 0.85rem; }
        .detail-item span { color: #adadb8; }
        
        /* Analytics Dashboard Styles */
        .analytics-dashboard { max-width: 1200px; margin: 0 auto; }
        .analytics-header { margin-bottom: 30px; }
        .analytics-header h2 { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; color: #fbbf24; }
        .analytics-header p { color: #adadb8; font-size: 0.9rem; }
        
        .charts-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; margin-bottom: 30px; }
        .chart-card { background: #18181b; border-radius: 8px; padding: 20px; border: 1px solid #26262c; }
        .chart-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
        .chart-header h3 { display: flex; align-items: center; gap: 10px; margin: 0; font-size: 1rem; }
        .period-select { background: #0e0e10; border: 2px solid #26262c; border-radius: 4px; padding: 6px 10px; color: #fff; outline: none; font-size: 0.8rem; }
        .period-select:focus { border-color: #fbbf24; }
        
        .chart-placeholder { height: 200px; display: flex; flex-direction: column; justify-content: flex-end; }
        .chart-bars { display: flex; align-items: flex-end; justify-content: space-around; height: 150px; padding: 0 10px; }
        .chart-bar { width: 30px; background: #fbbf24; border-radius: 4px 4px 0 0; transition: height 0.3s; }
        .chart-bar:hover { background: #f59e0b; }
        .chart-labels { display: flex; justify-content: space-around; padding-top: 10px; border-top: 1px solid #26262c; }
        .chart-labels span { font-size: 0.75rem; color: #adadb8; }
        
        .line-chart { height: 150px; padding: 20px; }
        .line-chart svg { width: 100%; height: 100%; }
        
        .export-buttons { display: flex; gap: 10px; }
        .export-btn { background: #26262c; border: 1px solid #3f3f46; color: #fff; padding: 8px 12px; border-radius: 4px; font-size: 0.8rem; cursor: pointer; display: flex; align-items: center; gap: 6px; }
        .export-btn:hover { background: #323239; }
        
        .subscription-metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }
        .metric-item { background: #0e0e10; border-radius: 8px; padding: 15px; border: 1px solid #26262c; }
        .metric-label { font-size: 0.75rem; color: #adadb8; margin-bottom: 8px; }
        .metric-value { font-size: 1.5rem; font-weight: 800; margin-bottom: 4px; }
        .metric-change { font-size: 0.75rem; font-weight: 700; }
        .metric-change.positive { color: #10b981; }
        .metric-change.negative { color: #ef4444; }
        
        .time-filter { display: flex; gap: 8px; }
        .filter-btn { background: #26262c; border: none; color: #adadb8; padding: 6px 12px; border-radius: 4px; font-size: 0.75rem; cursor: pointer; }
        .filter-btn.active { background: #fbbf24; color: #000; font-weight: 700; }
        .filter-btn:hover:not(.active) { background: #323239; }
        
        .feeding-analytics { margin-top: 20px; }
        .analytics-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 30px; }
        .analytics-col { background: #0e0e10; border-radius: 8px; padding: 15px; border: 1px solid #26262c; }
        .analytics-label { font-size: 0.75rem; color: #adadb8; margin-bottom: 8px; }
        .analytics-value { font-size: 1.2rem; font-weight: 800; }
        
        .analytics-table { overflow-x: auto; }
        .analytics-table table { width: 100%; border-collapse: collapse; }
        .analytics-table th { text-align: left; padding: 12px 16px; background: #0e0e10; color: #adadb8; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; border-bottom: 1px solid #26262c; }
        .analytics-table td { padding: 12px 16px; border-bottom: 1px solid #26262c; font-size: 0.85rem; }
        .analytics-table tr:hover { background: #1f1f23; }
        
        .status-badge.completed { background: #10b981; color: #fff; }
        .status-badge.in-progress { background: #fbbf24; color: #000; }
      ` }} />
    </div>
  );
}

export default Dashboard;
