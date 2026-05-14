import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Crown, Star, Award, CheckCircle, Bone, CreditCard,
  Loader2, Sparkles, Heart, Calendar, Shield
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

function SubscriptionModal({ isOpen, onClose, onUpdate }) {
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [currentSub, setCurrentSub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [step, setStep] = useState('plans'); // 'plans' or 'payment'
  const [paymentMethod, setPaymentMethod] = useState('promptpay');

  useEffect(() => {
    if (isOpen && user) {
      fetchData();
    }
  }, [isOpen, user]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [plansRes, subRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/subscription/plans`),
        fetch(`${BACKEND_URL}/api/subscription/current`, {
          headers: { 'x-user-id': user.id }
        })
      ]);
      const plansData = await plansRes.json();
      const subData = await subRes.json();

      // ตรวจสอบให้แน่ใจว่าเป็น Array ก่อนเซ็ตค่า
      setPlans(Array.isArray(plansData) ? plansData : []);
      setCurrentSub(subData);
    } catch (error) {
      console.error('Error fetching subscription:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPlan = (plan) => {
    setSelectedPlan(plan);
    setStep('payment');
  };

  const handleConfirm = async () => {
    try {
      setSubscribing(true);
      const response = await fetch(`${BACKEND_URL}/api/subscription/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          planId: selectedPlan.id,
          paymentMethod
        })
      });
      const data = await response.json();
      if (data.success) {
        if (onUpdate) onUpdate();
        setStep('success');
        setTimeout(() => {
          onClose();
          setStep('plans');
          setSelectedPlan(null);
        }, 3000);
      }
    } catch (error) {
      alert('เกิดข้อผิดพลาดในการสมัครสมาชิก');
    } finally {
      setSubscribing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="sub-modal-overlay">
        <motion.div
          className="sub-modal-content"
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
        >
          <header className="sub-modal-header">
            <div className="header-title">
              <Sparkles className="icon-gold" size={24} />
              <h2>{step === 'plans' ? 'สนับสนุนน้องหมา' : step === 'payment' ? 'ชำระเงิน' : 'สำเร็จ!'}</h2>
            </div>
            <button className="close-btn" onClick={onClose}><X size={24} /></button>
          </header>

          <div className="sub-modal-body">
            {loading ? (
              <div className="sub-loading">
                <Loader2 className="animate-spin" size={40} />
                <p>กำลังโหลดข้อมูลสมาชิก...</p>
              </div>
            ) : step === 'plans' ? (
              <div className="plans-grid">
                {Array.isArray(plans) ? plans.map((plan, i) => (
                  <motion.div
                    key={plan.id}
                    className={`plan-card ${currentSub?.plan_id === plan.id ? 'active' : ''} ${i === 2 ? 'premium' : ''}`}
                    whileHover={{ y: -5 }}
                    onClick={() => currentSub?.plan_id !== plan.id && handleSelectPlan(plan)}
                  >
                    {i === 2 && <div className="popular-badge">ยอดนิยม</div>}
                    <div className="plan-icon">
                      {i === 0 ? <Star size={32} /> : i === 1 ? <Award size={32} /> : <Crown size={32} />}
                    </div>
                    <h3>{plan.name}</h3>
                    <div className="plan-price">
                      <span className="currency">฿</span>
                      <span className="amount">{plan.price_monthly}</span>
                      <span className="period">/ด</span>
                    </div>
                    <ul className="plan-perks">
                      {Array.isArray(plan.perks) ? plan.perks.slice(0, 3).map((p, j) => (
                        <li key={j}><CheckCircle size={14} /> {p}</li>
                      )) : (
                        <li><CheckCircle size={14} /> สิทธิพิเศษพื้นฐาน</li>
                      )}
                      <li><Bone size={14} /> {plan.meal_credits} Credits</li>
                    </ul>
                    <button className="select-btn">
                      {currentSub?.plan_id === plan.id ? 'เป็นสมาชิกอยู่แล้ว' : 'เลือกแผนนี้'}
                    </button>
                  </motion.div>
                )) : (
                  <div className="sub-loading">ไม่พบข้อมูลแผนสมาชิก</div>
                )}
              </div>
            ) : step === 'payment' ? (
              <div className="payment-view">
                <div className="order-summary">
                  <div className="summary-info">
                    <h4>แผนที่เลือก: {selectedPlan.name}</h4>
                    <p>{selectedPlan.description}</p>
                  </div>
                  <div className="summary-price">฿{selectedPlan.price_monthly}</div>
                </div>

                <div className="payment-methods">
                  <h5>เลือกช่องทางชำระเงิน</h5>
                  <div className="methods-grid">
                    {['promptpay', 'creditcard', 'bank'].map(m => (
                      <div
                        key={m}
                        className={`method-item ${paymentMethod === m ? 'selected' : ''}`}
                        onClick={() => setPaymentMethod(m)}
                      >
                        <CreditCard size={20} />
                        <span>{m === 'promptpay' ? 'PromptPay' : m === 'creditcard' ? 'บัตรเครดิต' : 'โอนเงิน'}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="payment-footer">
                  <button className="back-btn" onClick={() => setStep('plans')}>ย้อนกลับ</button>
                  <button className="confirm-btn" onClick={handleConfirm} disabled={subscribing}>
                    {subscribing ? <Loader2 className="animate-spin" /> : <Heart size={18} />}
                    {subscribing ? 'กำลังดำเนินการ...' : `ยืนยันสนับสนุน ฿${selectedPlan.price_monthly}`}
                  </button>
                </div>
              </div>
            ) : (
              <div className="success-view">
                <div className="success-icon">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', damping: 10 }}
                  >
                    <Heart size={80} fill="#ef4444" color="#ef4444" />
                  </motion.div>
                </div>
                <h3>ขอบคุณที่สนับสนุนน้องหมา!</h3>
                <p>คุณได้รับ {selectedPlan.meal_credits} Meal Credits แล้ว</p>
                <p className="hint">กำลังพากลับหน้าสตรีม...</p>
              </div>
            )}
          </div>
        </motion.div>

        <style dangerouslySetInnerHTML={{
          __html: `
          .sub-modal-overlay {
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.85);
            backdrop-filter: blur(8px);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 9999;
            padding: 20px;
          }
          .sub-modal-content {
            background: #1e293b;
            width: 100%;
            max-width: 900px;
            border-radius: 24px;
            border: 1px solid rgba(255, 255, 255, 0.1);
            overflow: hidden;
            display: flex;
            flex-direction: column;
            max-height: 90vh;
          }
          .sub-modal-header {
            padding: 24px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          }
          .header-title { display: flex; align-items: center; gap: 12px; }
          .header-title h2 { margin: 0; font-size: 1.5rem; color: #fff; }
          .icon-gold { color: #fbbf24; }
          .close-btn { background: none; border: none; color: #94a3b8; cursor: pointer; }
          
          .sub-modal-body { padding: 32px; overflow-y: auto; flex: 1; }
          .sub-loading { display: flex; flex-direction: column; align-items: center; gap: 20px; color: #94a3b8; padding: 60px 0; }
          
          .plans-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 24px; }
          .plan-card {
            background: rgba(255, 255, 255, 0.03);
            border: 2px solid rgba(255, 255, 255, 0.05);
            border-radius: 20px;
            padding: 24px;
            text-align: center;
            cursor: pointer;
            transition: 0.3s;
            position: relative;
          }
          .plan-card.premium { border-color: #fbbf24; background: rgba(251, 191, 36, 0.05); }
          .plan-card.active { border-color: #10b981; background: rgba(16, 185, 129, 0.05); cursor: default; }
          .popular-badge {
            position: absolute; top: -12px; left: 50%; transform: translateX(-50%);
            background: linear-gradient(90deg, #fbbf24, #f59e0b);
            color: #000; padding: 4px 16px; border-radius: 20px; font-size: 0.75rem; font-weight: 800;
          }
          .plan-icon { color: #fbbf24; margin-bottom: 16px; }
          .plan-card h3 { margin: 0 0 16px; color: #fff; }
          .plan-price { display: flex; align-items: baseline; justify-content: center; gap: 4px; margin-bottom: 24px; }
          .currency { font-size: 1.2rem; color: #fbbf24; font-weight: 600; }
          .amount { font-size: 2.5rem; color: #fff; font-weight: 800; }
          .period { color: #94a3b8; }
          .plan-perks { list-style: none; padding: 0; margin: 0 0 24px; text-align: left; }
          .plan-perks li { display: flex; align-items: center; gap: 8px; color: #cbd5e1; font-size: 0.85rem; margin-bottom: 10px; }
          .plan-perks svg { color: #10b981; }
          .select-btn {
            width: 100%; padding: 12px; border-radius: 12px; border: none;
            background: rgba(255, 255, 255, 0.1); color: #fff; font-weight: 700; cursor: pointer; transition: 0.2s;
          }
          .plan-card:hover:not(.active) .select-btn { background: #fbbf24; color: #000; }
          .plan-card.active .select-btn { background: rgba(16, 185, 129, 0.2); color: #10b981; }

          .payment-view { max-width: 500px; margin: 0 auto; }
          .order-summary {
            background: rgba(255, 255, 255, 0.05); padding: 20px; border-radius: 16px;
            display: flex; justify-content: space-between; align-items: center; margin-bottom: 32px;
          }
          .summary-info h4 { margin: 0 0 4px; color: #fff; }
          .summary-info p { margin: 0; color: #94a3b8; font-size: 0.85rem; }
          .summary-price { font-size: 1.5rem; font-weight: 800; color: #fbbf24; }
          
          .payment-methods h5 { color: #fff; margin: 0 0 16px; }
          .methods-grid { display: grid; gap: 12px; margin-bottom: 32px; }
          .method-item {
            background: rgba(255, 255, 255, 0.05); padding: 16px; border-radius: 12px;
            display: flex; align-items: center; gap: 16px; cursor: pointer; border: 1px solid transparent; transition: 0.2s;
          }
          .method-item:hover { background: rgba(255, 255, 255, 0.1); }
          .method-item.selected { border-color: #3b82f6; background: rgba(59, 130, 246, 0.1); color: #3b82f6; }
          
          .payment-footer { display: flex; gap: 16px; }
          .back-btn {
            padding: 14px 24px; border-radius: 12px; border: 1px solid rgba(255, 255, 255, 0.1);
            background: none; color: #94a3b8; font-weight: 700; cursor: pointer;
          }
          .confirm-btn {
            flex: 1; padding: 14px; border-radius: 12px; border: none;
            background: linear-gradient(90deg, #fbbf24, #f59e0b); color: #000;
            font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px;
          }
          .confirm-btn:disabled { opacity: 0.5; cursor: not-allowed; }

          .success-view { text-align: center; padding: 40px 0; }
          .success-icon { margin-bottom: 24px; }
          .success-view h3 { font-size: 1.5rem; color: #fff; margin-bottom: 12px; }
          .success-view p { color: #94a3b8; }
          .hint { font-size: 0.85rem; font-style: italic; margin-top: 24px; }

          @media (max-width: 600px) {
            .plans-grid { grid-template-columns: 1fr; }
            .payment-footer { flex-direction: column-reverse; }
          }
        ` }} />
      </div>
    </AnimatePresence>
  );
}

export default SubscriptionModal;
