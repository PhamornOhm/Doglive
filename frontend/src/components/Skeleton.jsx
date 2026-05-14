import React from 'react';
import { motion } from 'framer-motion';

export function VideoSkeleton() {
  return (
    <div className="skeleton-video">
      <div className="skeleton-shimmer" />
      <div className="skeleton-live-badge">LIVE</div>
      <style>{`
        .skeleton-video {
          width: 100%;
          height: 100%;
          background: #16161a;
          border-radius: 12px;
          position: relative;
          overflow: hidden;
          min-height: 300px;
        }
        .skeleton-shimmer {
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.05), transparent);
          animation: shimmer 1.5s infinite;
        }
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .skeleton-live-badge {
          position: absolute;
          top: 16px;
          left: 16px;
          background: #eb0400;
          color: white;
          padding: 4px 12px;
          border-radius: 4px;
          font-size: 0.75rem;
          font-weight: 800;
        }
      `}</style>
    </div>
  );
}

export function ChatSkeleton() {
  return (
    <div className="skeleton-chat">
      {[...Array(5)].map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: i * 0.1 }}
          className="skeleton-chat-row"
        >
          <div className="skeleton-avatar" />
          <div className="skeleton-lines">
            <div className="skeleton-line short" />
            <div className="skeleton-line long" />
          </div>
        </motion.div>
      ))}
      <style>{`
        .skeleton-chat {
          display: flex;
          flex-direction: column;
          gap: 16px;
          padding: 20px;
        }
        .skeleton-chat-row {
          display: flex;
          gap: 12px;
          align-items: flex-start;
        }
        .skeleton-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: #26262c;
          animation: pulse 1.5s infinite;
        }
        .skeleton-lines {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .skeleton-line {
          height: 12px;
          border-radius: 6px;
          background: #26262c;
          animation: pulse 1.5s infinite;
        }
        .skeleton-line.short { width: 40%; }
        .skeleton-line.long { width: 80%; }
        @keyframes pulse {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}

export function CardSkeleton({ height = 200 }) {
  return (
    <div className="skeleton-card" style={{ height }}>
      <div className="skeleton-shimmer" />
      <style>{`
        .skeleton-card {
          background: #16161a;
          border-radius: 12px;
          border: 1px solid #26262c;
          position: relative;
          overflow: hidden;
        }
      `}</style>
    </div>
  );
}

export function StatSkeleton() {
  return (
    <div className="skeleton-stat">
      <div className="skeleton-value" />
      <div className="skeleton-label" />
      <style>{`
        .skeleton-stat {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .skeleton-value {
          width: 80px;
          height: 32px;
          background: #26262c;
          border-radius: 6px;
          animation: pulse 1.5s infinite;
        }
        .skeleton-label {
          width: 120px;
          height: 14px;
          background: #26262c;
          border-radius: 4px;
          animation: pulse 1.5s infinite;
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}