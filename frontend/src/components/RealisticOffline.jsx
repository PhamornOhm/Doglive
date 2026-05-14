import { motion } from 'framer-motion';
import { RefreshCw, Bell, History } from 'lucide-react';

const RealisticOffline = ({ room, onReload, onShowVods }) => {
  return (
    <div className="v-offline-realistic">
      <div className="v-offline-bg" style={{ backgroundImage: 'url("/assets/images/offline_bg.png")' }}>
        <div className="v-offline-overlay" />
      </div>
      
      <div className="v-offline-content">
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="v-offline-card"
        >
          <div className="v-offline-status">
            <span className="v-status-dot" />
            พักผ่อนอยู่จ้า
          </div>
          
          <h2 className="v-offline-title">ตอนนี้ {room?.name || 'น้องหมา'} กำลังหลับปุ๋ย...</h2>
          <p className="v-offline-desc">
            ขณะนี้ไม่มีการถ่ายทอดสด คุณสามารถรับชมวิดีโอย้อนหลัง หรือกดติดตามเพื่อรับแจ้งเตือนเมื่อเรากลับมาไลฟ์อีกครั้ง!
          </p>
          
          <div className="v-offline-actions">
            <button className="v-btn-primary" onClick={onShowVods}>
              <History size={18} /> ดูย้อนหลัง
            </button>
            <button className="v-btn-secondary" onClick={() => alert('จะแจ้งเตือนเมื่อมีไลฟ์ใหม่!')}>
              <Bell size={18} /> แจ้งเตือนฉัน
            </button>
          </div>
          
          <button className="v-btn-reload" onClick={onReload}>
            <RefreshCw size={14} /> ตรวจสอบสถานะอีกครั้ง
          </button>
        </motion.div>
      </div>
      
      <style dangerouslySetInnerHTML={{ __html: `
        .v-offline-realistic {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          background: #000;
        }
        .v-offline-bg {
          position: absolute;
          inset: 0;
          background-size: cover;
          background-position: center;
          filter: blur(8px) brightness(0.6);
          transform: scale(1.1);
        }
        .v-offline-overlay {
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at center, transparent 0%, rgba(0,0,0,0.8) 100%);
        }
        .v-offline-content {
          position: relative;
          z-index: 10;
          width: 100%;
          max-width: 500px;
          padding: 20px;
          text-align: center;
        }
        .v-offline-card {
          background: rgba(24, 24, 27, 0.8);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 24px;
          padding: 40px 30px;
          box-shadow: 0 20px 50px rgba(0,0,0,0.5);
        }
        .v-offline-status {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgba(255, 255, 255, 0.1);
          padding: 6px 16px;
          border-radius: 100px;
          font-size: 0.85rem;
          font-weight: 600;
          color: #adadb8;
          margin-bottom: 24px;
        }
        .v-status-dot {
          width: 8px;
          height: 8px;
          background: #53535f;
          border-radius: 50%;
        }
        .v-offline-title {
          font-size: 1.5rem;
          margin-bottom: 12px;
          color: #fff;
        }
        .v-offline-desc {
          color: #adadb8;
          font-size: 0.95rem;
          line-height: 1.6;
          margin-bottom: 30px;
        }
        .v-offline-actions {
          display: flex;
          gap: 12px;
          justify-content: center;
          margin-bottom: 24px;
        }
        .v-btn-primary {
          background: var(--am, #fbbf24);
          color: #000;
          border: none;
          padding: 12px 24px;
          border-radius: 12px;
          font-weight: 700;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 8px;
          transition: 0.2s;
        }
        .v-btn-primary:hover { transform: scale(1.05); }
        .v-btn-secondary {
          background: rgba(255,255,255,0.1);
          color: #fff;
          border: 1px solid rgba(255,255,255,0.2);
          padding: 12px 24px;
          border-radius: 12px;
          font-weight: 700;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 8px;
          transition: 0.2s;
        }
        .v-btn-secondary:hover { background: rgba(255,255,255,0.2); }
        .v-btn-reload {
          background: none;
          border: none;
          color: #53535f;
          font-size: 0.8rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 4px;
          margin: 0 auto;
        }
        .v-btn-reload:hover { color: #fff; }
      `}} />
    </div>
  );
};

export default RealisticOffline;
