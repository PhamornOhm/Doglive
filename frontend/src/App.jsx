import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LayoutDashboard, ExternalLink } from 'lucide-react';
import Home from './pages/Home';
import Viewer from './pages/Viewer';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth();

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        height: '100vh',
        fontFamily: 'Mitr, sans-serif'
      }}>
        กำลังโหลด...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function AdminToggle() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = window.location.pathname;

  if (!isAdmin) return null;

  const isDash = location.startsWith('/dashboard');

  return (
    <button 
      onClick={() => navigate(isDash ? '/' : '/dashboard')}
      style={{
        position: 'fixed',
        bottom: '80px',
        right: '24px',
        zIndex: 10000,
        background: isDash ? '#1f1f23' : '#fbbf24',
        color: isDash ? '#fff' : '#000',
        border: 'none',
        borderRadius: '50px',
        padding: '12px 24px',
        fontWeight: '800',
        fontSize: '0.85rem',
        boxShadow: '0 10px 25px rgba(251, 191, 36, 0.4)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        fontFamily: "'Mitr', sans-serif"
      }}
    >
      {isDash ? (
        <><ExternalLink size={16} /> กลับไปหน้าเว็บ</>
      ) : (
        <><LayoutDashboard size={16} /> เข้าสู่ Studio 管理</>
      )}
    </button>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/live" element={<Viewer />} />
          <Route path="/live/:roomId" element={<Viewer />} />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute adminOnly>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;