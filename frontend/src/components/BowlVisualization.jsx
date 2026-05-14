import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const FOOD_ICONS = ['🍖', '🦴', '🍗', '🥩', '🥓'];

function BowlVisualization({ bowlLevel = 0, bowlCapacity = 100, lastDonation, roomEmoji }) {
  const [fallingFoods, setFallingFoods] = useState([]);
  const [showBurst, setShowBurst] = useState(false);

  useEffect(() => {
    if (lastDonation && lastDonation.foodAdded > 0) {
      const newFoods = [];
      for (let i = 0; i < Math.min(lastDonation.foodAdded, 10); i++) {
        newFoods.push({
          id: Date.now() + i,
          icon: FOOD_ICONS[Math.floor(Math.random() * FOOD_ICONS.length)],
          x: 30 + Math.random() * 40,
          delay: i * 100,
        });
      }
      setFallingFoods(prev => [...prev, ...newFoods]);

      setTimeout(() => {
        setShowBurst(true);
        setTimeout(() => setShowBurst(false), 800);
      }, 500);

      setTimeout(() => {
        setFallingFoods(prev => prev.filter(f => !newFoods.find(nf => nf.id === f.id)));
      }, 2500);
    }
  }, [lastDonation]);

  const percentage = Math.min((bowlLevel / bowlCapacity) * 100, 100);
  const isFull = bowlLevel >= bowlCapacity;

  return (
    <div className="bowl-container">
      <div className="bowl-header">
        <span className="bowl-title">
          {roomEmoji?.includes('/') ? (
            <img src={roomEmoji} alt="" style={{ width: '20px', height: '20px', borderRadius: '50%', marginRight: '8px', verticalAlign: 'middle' }} />
          ) : (
            <span style={{ marginRight: '8px' }}>{roomEmoji}</span>
          )}
          จานอาหาร
        </span>
        <span className="bowl-level">{bowlLevel}%</span>
      </div>

      <div className="bowl-visual">
        <div className="bowl-outer">
          <motion.div
            className="bowl-inner"
            initial={{ height: '0%' }}
            animate={{ height: `${percentage}%` }}
            transition={{ type: 'spring', stiffness: 100, damping: 20 }}
          >
            <div className="bowl-food-fill">
              {isFull && (
                <motion.div
                  className="bowl-full-text"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ repeat: Infinity, duration: 1 }}
                >
                  ✨ อิ่มแล้ว! ✨
                </motion.div>
              )}
            </div>
          </motion.div>

          <AnimatePresence>
            {fallingFoods.map(food => (
              <motion.div
                key={food.id}
                className="falling-food"
                initial={{ y: -50, x: 0, opacity: 1, rotate: 0 }}
                animate={{ y: 150, x: (Math.random() - 0.5) * 30, opacity: [1, 1, 0], rotate: 360 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.5, delay: food.delay / 1000, ease: 'easeIn' }}
                style={{ left: `${food.x}%` }}
              >
                {food.icon}
              </motion.div>
            ))}
          </AnimatePresence>

          {showBurst && (
            <motion.div
              className="bowl-burst"
              initial={{ scale: 0, opacity: 1 }}
              animate={{ scale: [1, 1.5], opacity: [1, 0] }}
              transition={{ duration: 0.5 }}
            >
              <div className="burst-particles">
                {['🍖', '🦴', '✨', '⭐', '💫'].map((emoji, i) => (
                  <motion.span
                    key={i}
                    initial={{ y: 0, x: 0 }}
                    animate={{
                      y: -50 - Math.random() * 30,
                      x: (Math.random() - 0.5) * 80,
                      scale: [1, 0],
                    }}
                    transition={{ duration: 0.8, delay: i * 0.05 }}
                    style={{ position: 'absolute' }}
                  >
                    {emoji}
                  </motion.span>
                ))}
              </div>
            </motion.div>
          )}
        </div>

        <div className="bowl-emoji">{isFull ? '😋' : '🍽️'}</div>
      </div>

      <div className="bowl-progress-bar">
        <motion.div
          className="bowl-progress-fill"
          animate={{ width: `${percentage}%` }}
          transition={{ type: 'spring', stiffness: 100, damping: 20 }}
        />
      </div>

      {lastDonation && lastDonation.donation && (
        <motion.div
          className="donation-toast"
          initial={{ opacity: 0, y: 20, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.8 }}
        >
          <span className="donor-name">{lastDonation.donation.name}</span>
          <span className="donor-amount">฿{lastDonation.donation.amount}</span>
          <span className="food-added">+{lastDonation.foodAdded} 🍖</span>
        </motion.div>
      )}

      <style>{`
        .bowl-container {
          background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
          border-radius: 20px;
          padding: 20px;
          border: 3px solid #f59e0b;
          position: relative;
        }

        .bowl-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
        }

        .bowl-title {
          font-weight: 800;
          color: #92400e;
          font-size: 1.1rem;
        }

        .bowl-level {
          background: #f59e0b;
          color: #fff;
          padding: 4px 12px;
          border-radius: 20px;
          font-weight: 800;
          font-size: 0.85rem;
        }

        .bowl-visual {
          display: flex;
          flex-direction: column;
          align-items: center;
          position: relative;
          margin-bottom: 15px;
        }

        .bowl-outer {
          width: 100%;
          height: 120px;
          background: linear-gradient(to bottom, #f5f5f4, #e7e5e4);
          border-radius: 0 0 60px 60px;
          position: relative;
          overflow: hidden;
          border: 4px solid #d6d3d1;
          border-top: none;
        }

        .bowl-inner {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          background: linear-gradient(to top, #fbbf24, #f59e0b);
          transition: height 0.5s ease-out;
          display: flex;
          align-items: flex-end;
          justify-content: center;
        }

        .bowl-food-fill {
          width: 100%;
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 30px;
        }

        .bowl-full-text {
          color: #fff;
          font-weight: 800;
          text-shadow: 0 2px 4px rgba(0,0,0,0.2);
          font-size: 0.9rem;
        }

        .falling-food {
          position: absolute;
          top: 0;
          font-size: 1.8rem;
          z-index: 10;
          pointer-events: none;
          filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
        }

        .bowl-burst {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          z-index: 20;
        }

        .bowl-emoji {
          font-size: 2.5rem;
          margin-top: -10px;
        }

        .bowl-progress-bar {
          height: 12px;
          background: #e7e5e4;
          border-radius: 6px;
          overflow: hidden;
          border: 2px solid #d6d3d1;
        }

        .bowl-progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #fbbf24, #f59e0b);
          border-radius: 6px;
          transition: width 0.5s ease-out;
        }

        .donation-toast {
          position: absolute;
          top: -10px;
          right: -10px;
          background: #fff;
          border: 2px solid #fbbf24;
          border-radius: 12px;
          padding: 8px 14px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          z-index: 30;
        }

        .donor-name {
          font-weight: 800;
          color: #92400e;
          font-size: 0.8rem;
        }

        .donor-amount {
          color: #16a34a;
          font-weight: 700;
          font-size: 0.9rem;
        }

        .food-added {
          color: #f59e0b;
          font-weight: 800;
          font-size: 0.75rem;
        }
      `}</style>
    </div>
  );
}

export default BowlVisualization;
