import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { motion } from 'framer-motion';
import { Mail, Lock, User, Eye, EyeOff, UserPlus } from 'lucide-react';

function Register() {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('รหัสผ่านไม่ตรงกัน');
      return;
    }

    if (password.length < 6) {
      setError('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
      return;
    }

    setLoading(true);

    const { data, error: signUpError } = await signUp(email, password, { name });
    
    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    setLoading(false);
    navigate('/login');
  };

  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="blob-yellow"></div>
        <div className="blob-pink"></div>
      </div>

      <motion.div 
        className="auth-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="auth-header">
          <span className="auth-logo">🐾 PawLive</span>
          <h1>สมัครสมาชิกใหม่</h1>
          <p>ร่วมเป็นส่วนหนึ่งในการช่วยเหลือน้องหมา</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error && (
            <motion.div 
              className="auth-error"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              {error}
            </motion.div>
          )}

          <div className="form-group">
            <label>ชื่อ-นามสกุล</label>
            <div className="input-wrapper">
              <User size={18} />
              <input
                type="text"
                placeholder="กรอกชื่อของคุณ"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>อีเมล</label>
            <div className="input-wrapper">
              <Mail size={18} />
              <input
                type="email"
                placeholder="example@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>รหัสผ่าน</label>
            <div className="input-wrapper">
              <Lock size={18} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="อย่างน้อย 6 ตัวอักษร"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button 
                type="button" 
                className="toggle-password"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label>ยืนยันรหัสผ่าน</label>
            <div className="input-wrapper">
              <Lock size={18} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="กรอกรหัสผ่านอีกครั้ง"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn-auth" disabled={loading}>
            {loading ? 'กำลังสมัคร...' : (
              <>
                <UserPlus size={18} /> สมัครสมาชิก
              </>
            )}
          </button>
        </form>

        <div className="auth-footer">
          <p>มีบัญชีอยู่แล้ว? <Link to="/login">เข้าสู่ระบบ</Link></p>
        </div>
      </motion.div>

      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Mitr:wght@400;600;700&display=swap');
        
        .auth-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #fffaf0;
          font-family: 'Mitr', sans-serif;
          position: relative;
          overflow: hidden;
        }
        
        .auth-bg {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }
        
        .blob-yellow {
          position: absolute;
          top: -10%;
          left: -10%;
          width: 500px;
          height: 500px;
          background: #fef3c7;
          filter: blur(100px);
          border-radius: 50%;
        }
        
        .blob-pink {
          position: absolute;
          bottom: -10%;
          right: -10%;
          width: 400px;
          height: 400px;
          background: #ffe4e6;
          filter: blur(100px);
          border-radius: 50%;
        }
        
        .auth-card {
          background: #fff;
          padding: 40px;
          border-radius: 30px;
          width: 100%;
          max-width: 420px;
          box-shadow: 0 20px 60px rgba(0,0,0,0.05);
          border: 2px solid #fef3c7;
          position: relative;
          z-index: 10;
        }
        
        .auth-header {
          text-align: center;
          margin-bottom: 30px;
        }
        
        .auth-logo {
          font-size: 1.8rem;
          font-weight: 700;
          color: #d97706;
        }
        
        .auth-header h1 {
          font-size: 1.5rem;
          margin: 16px 0 8px;
          color: #1a1a1a;
        }
        
        .auth-header p {
          color: #666;
          font-size: 0.9rem;
        }
        
        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        
        .form-group label {
          display: block;
          font-weight: 600;
          margin-bottom: 8px;
          color: #333;
          font-size: 0.9rem;
        }
        
        .input-wrapper {
          display: flex;
          align-items: center;
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 0 14px;
          gap: 10px;
          transition: border-color 0.2s;
        }
        
        .input-wrapper:focus-within {
          border-color: #fbbf24;
        }
        
        .input-wrapper input {
          flex: 1;
          border: none;
          background: transparent;
          padding: 14px 0;
          outline: none;
          font-size: 1rem;
          font-family: inherit;
        }
        
        .toggle-password {
          background: none;
          border: none;
          cursor: pointer;
          color: #888;
          padding: 0;
        }
        
        .auth-error {
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #dc2626;
          padding: 12px 16px;
          border-radius: 10px;
          font-size: 0.85rem;
          font-weight: 600;
        }
        
        .btn-auth {
          background: #fbbf24;
          border: none;
          padding: 16px;
          border-radius: 14px;
          font-weight: 700;
          font-size: 1rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          transition: all 0.2s;
          font-family: inherit;
        }
        
        .btn-auth:hover {
          background: #f59e0b;
          transform: translateY(-2px);
        }
        
        .btn-auth:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }
        
        .auth-footer {
          text-align: center;
          margin-top: 24px;
          padding-top: 24px;
          border-top: 1px solid #f0f0f0;
        }
        
        .auth-footer p {
          color: #666;
          font-size: 0.9rem;
        }
        
        .auth-footer a {
          color: #d97706;
          font-weight: 700;
          text-decoration: none;
        }
        
        .auth-footer a:hover {
          text-decoration: underline;
        }
        
        @media (max-width: 480px) {
          .auth-card {
            margin: 20px;
            padding: 30px;
          }
        }
      ` }} />
    </div>
  );
}

export default Register;