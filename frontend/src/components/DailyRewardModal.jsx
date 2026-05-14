import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Gift, Star, CheckCircle2, Crown, Bone } from 'lucide-react';

const DailyRewardModal = ({ isOpen, onClose, userId, onClaimSuccess }) => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [rewardAmount, setRewardAmount] = useState(0);

  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

  useEffect(() => {
    if (isOpen && userId) {
      fetchStatus();
    }
  }, [isOpen, userId]);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/daily-reward/status`, {
        headers: { 'x-user-id': userId }
      });
      const data = await res.json();
      setStatus(data);
      setLoading(false);
    } catch (err) {
      console.error('Fetch status failed', err);
      setLoading(false);
    }
  };

  const handleClaim = async () => {
    setClaiming(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/daily-reward/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });
      const data = await res.json();
      if (data.success) {
        setRewardAmount(data.reward);
        setShowSuccess(true);
        if (onClaimSuccess) onClaimSuccess();
      }
    } catch (err) {
      console.error('Claim failed', err);
    } finally {
      setClaiming(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="daily-modal-overlay">
      <motion.div 
        className="daily-card"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
      >
        <button className="close-btn" onClick={onClose}><X size={20} /></button>

        {!showSuccess ? (
          <>
            <div className="daily-header">
              <div className="gift-icon-wrapper">
                <Gift size={40} className="gift-anim" />
              </div>
              <h2>ของขวัญเช็คอินรายวัน</h2>
              <p>กลับมาทุกวันเพื่อรับรางวัลใหญ่ในวันที่ 7!</p>
            </div>

            <div className="days-grid">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                const isPast = day <= (status?.streak || 0);
                const isCurrent = day === (status?.streak || 0) + 1;
                const isSpecial = day === 7;

                return (
                  <div key={day} className={`day-box ${isPast ? 'past' : ''} ${isCurrent ? 'current' : ''} ${isSpecial ? 'special' : ''}`}>
                    <span className="day-num">Day {day}</span>
                    <div className="day-reward">
                      {isPast ? <CheckCircle2 size={24} color="#16a34a" /> : 
                       isSpecial ? <Crown size={24} color="#fbbf24" /> : <Bone size={20} />}
                    </div>
                    <span className="reward-val">{isSpecial ? '100' : '10'}</span>
                  </div>
                );
              })}
            </div>

            <button 
              className="claim-btn" 
              onClick={handleClaim} 
              disabled={claiming || !status?.canClaim}
            >
              {claiming ? 'กำลังดำเนินการ...' : status?.canClaim ? 'รับรางวัลวันนี้' : 'รับไปแล้ว เจอกันพรุ่งนี้!'}
            </button>
          </>
        ) : (
          <motion.div className="success-view" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="success-icon">✨</div>
            <h3>ยินดีด้วย!</h3>
            <p>คุณได้รับ <b>{rewardAmount} Credits</b></p>
            <p className="sub-text">สะสมให้ครบเพื่อช่วยเหลือน้องหมานะ!</p>
            <button className="done-btn" onClick={onClose}>เยี่ยมไปเลย!</button>
          </motion.div>
        )}
      </motion.div>

      <style dangerouslySetInnerHTML={{ __html: `
        .daily-modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.85); backdrop-filter: blur(8px); z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 20px; }
        .daily-card { background: #fff; width: 100%; max-width: 500px; border-radius: 40px; padding: 40px; position: relative; overflow: hidden; text-align: center; }
        .close-btn { position: absolute; top: 20px; right: 24px; background: #f3f4f6; border: none; padding: 8px; border-radius: 12px; cursor: pointer; color: #666; }
        
        .daily-header { margin-bottom: 30px; }
        .gift-icon-wrapper { width: 80px; height: 80px; background: #fff8e6; border-radius: 24px; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; color: #fbbf24; }
        .gift-anim { animation: wobble 2s infinite ease-in-out; }
        @keyframes wobble { 0%, 100% { transform: rotate(0); } 15% { transform: rotate(-10deg) scale(1.1); } 30% { transform: rotate(10deg) scale(1.1); } }
        
        .daily-header h2 { font-size: 1.8rem; font-weight: 800; margin: 0 0 10px 0; color: #111827; }
        .daily-header p { color: #6b7280; font-size: 0.95rem; }

        .days-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 30px; }
        .day-box { background: #f9fafb; padding: 15px 10px; border-radius: 20px; display: flex; flex-direction: column; align-items: center; gap: 8px; border: 2px solid transparent; transition: 0.3s; }
        .day-box.past { background: #f0fdf4; border-color: #dcfce7; opacity: 0.8; }
        .day-box.current { background: #fffbeb; border-color: #fbbf24; transform: scale(1.05); box-shadow: 0 10px 20px rgba(251, 191, 36, 0.15); }
        .day-box.special { grid-column: span 2; background: linear-gradient(135deg, #111, #333); color: #fff; }
        .day-box.special.past { background: #111; border-color: #fbbf24; }
        
        .day-num { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; opacity: 0.6; }
        .special .day-num { color: #fbbf24; opacity: 1; }
        .day-reward { height: 32px; display: flex; align-items: center; }
        .reward-val { font-size: 0.85rem; font-weight: 800; }

        .claim-btn { width: 100%; background: #fbbf24; border: none; padding: 18px; border-radius: 20px; font-weight: 800; font-size: 1.1rem; cursor: pointer; transition: 0.3s; box-shadow: 0 10px 25px rgba(251, 191, 36, 0.2); }
        .claim-btn:hover:not(:disabled) { transform: translateY(-3px); box-shadow: 0 15px 30px rgba(251, 191, 36, 0.3); }
        .claim-btn:disabled { background: #e5e7eb; color: #9ca3af; cursor: not-allowed; box-shadow: none; }

        .success-view { padding: 40px 0; }
        .success-icon { font-size: 5rem; margin-bottom: 20px; animation: pop 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
        @keyframes pop { 0% { transform: scale(0); } 100% { transform: scale(1); } }
        .success-view h3 { font-size: 2rem; font-weight: 800; margin-bottom: 10px; }
        .sub-text { color: #6b7280; font-size: 0.9rem; margin-top: 5px; }
        .done-btn { background: #111; color: #fff; border: none; padding: 15px 40px; border-radius: 15px; font-weight: 700; margin-top: 30px; cursor: pointer; }

        @media (max-width: 480px) {
          .days-grid { grid-template-columns: repeat(3, 1fr); }
          .day-box.special { grid-column: span 3; }
        }
      `}} />
    </div>
  );
};

export default DailyRewardModal;
