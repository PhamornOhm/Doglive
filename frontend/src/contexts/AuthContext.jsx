import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

// สร้าง Context
const AuthContext = createContext(null);

// Hook สำหรับเรียกใช้งาน
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [subscription, setSubscription] = useState(null);

  const fetchSubscription = async (userId) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'}/api/subscription/current`, {
        headers: { 'x-user-id': userId }
      });
      const data = await response.json();
      setSubscription(data);
    } catch (err) {
      console.error('Failed to fetch subscription:', err);
    }
  };

  useEffect(() => {
    // เช็ค Session ปัจจุบัน
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        checkUserRole(session.user.id);
        fetchSubscription(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // ติดตามการเปลี่ยนแปลงสถานะ Login
    const { data: { subscription: authListener } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setUser(session?.user ?? null);
        if (session?.user) {
          checkUserRole(session.user.id);
          fetchSubscription(session.user.id);
        } else {
          setRole(null);
          setSubscription(null);
          setLoading(false);
        }
      }
    );

    return () => authListener.unsubscribe();
  }, []);

  const checkUserRole = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();
      
      if (data) {
        setRole(data.role);
      } else {
        setRole('user');
      }
    } catch (err) {
      setRole('user');
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email, password, userData = {}) => {
    return await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: userData.name || '',
          role: userData.role || 'user',
        }
      }
    });
  };

  const signIn = async (email, password) => {
    return await supabase.auth.signInWithPassword({
      email,
      password,
    });
  };

  const signOut = async () => {
    return await supabase.auth.signOut();
  };

  const value = {
    user,
    role,
    loading,
    signUp,
    signIn,
    signOut,
    subscription,
    refreshSubscription: () => user && fetchSubscription(user.id),
    isAdmin: role === 'admin',
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};