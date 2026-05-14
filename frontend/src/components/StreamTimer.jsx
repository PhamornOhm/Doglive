import { useState, useEffect } from 'react';

const StreamTimer = ({ startTime }) => {
  const [elapsed, setElapsed] = useState('00:00:00');

  useEffect(() => {
    const start = startTime ? new Date(startTime) : new Date();
    const timer = setInterval(() => {
      const now = new Date();
      const diff = Math.floor((now - start) / 1000);
      
      const h = Math.floor(diff / 3600).toString().padStart(2, '0');
      const m = Math.floor((diff % 3600) / 60).toString().padStart(2, '0');
      const s = (diff % 60).toString().padStart(2, '0');
      
      setElapsed(`${h}:${m}:${s}`);
    }, 1000);

    return () => clearInterval(timer);
  }, [startTime]);

  return (
    <span className="v-timer">{elapsed}</span>
  );
};

export default StreamTimer;
