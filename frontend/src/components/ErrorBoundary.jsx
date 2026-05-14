import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, RefreshCw } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="error-boundary"
        >
          <div className="error-content">
            <AlertTriangle size={64} color="#eb0400" />
            <h2>เกิดข้อผิดพลาด</h2>
            <p>ดูเหมือนมีบางอย่างผิดพลาด กรุณาลองใหม่อีกครั้ง</p>
            <button onClick={this.handleReset} className="error-retry-btn">
              <RefreshCw size={18} /> ลองใหม่
            </button>
          </div>
          <style>{`
            .error-boundary {
              position: fixed;
              inset: 0;
              background: #0c0c0e;
              display: flex;
              align-items: center;
              justify-content: center;
              z-index: 9999;
            }
            .error-content {
              text-align: center;
              padding: 40px;
              max-width: 400px;
            }
            .error-content h2 {
              color: #efeff1;
              margin: 20px 0 10px;
              font-size: 1.5rem;
            }
            .error-content p {
              color: #adadb8;
              margin-bottom: 24px;
            }
            .error-retry-btn {
              background: #fbbf24;
              color: #000;
              border: none;
              padding: 12px 24px;
              border-radius: 8px;
              font-weight: 700;
              cursor: pointer;
              display: inline-flex;
              align-items: center;
              gap: 8px;
              transition: transform 0.2s;
            }
            .error-retry-btn:hover {
              transform: scale(1.05);
            }
          `}</style>
        </motion.div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;