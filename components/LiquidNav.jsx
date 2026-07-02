'use client';
import { useState, useRef, useEffect } from 'react';

export default function LiquidNav({ items, active, onChange, accent }) {
  const idx = items.findIndex((i) => i.id === active);
  const [stretch, setStretch] = useState(false);
  const prevActive = useRef(active);

  useEffect(() => {
    if (prevActive.current !== active) {
      setStretch(true);
      const t = setTimeout(() => setStretch(false), 480);
      prevActive.current = active;
      return () => clearTimeout(t);
    }
  }, [active]);

  return (
    <div className="fixed bottom-5 left-0 right-0 px-5 z-20">
      <div className="max-w-md mx-auto relative">
        <div
          className="relative grid rounded-full px-2 py-2 overflow-hidden"
          style={{
            gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
            background: 'rgba(21,24,29,0.55)',
            backdropFilter: 'blur(28px) saturate(160%)',
            WebkitBackdropFilter: 'blur(28px) saturate(160%)',
            border: '1px solid rgba(255,255,255,0.12)',
            boxShadow: '0 10px 35px rgba(0,0,0,0.45)',
          }}
        >
          <div className="liquid-sheen" />
          <div
            className={`liquid-blob ${stretch ? 'liquid-stretching' : ''}`}
            style={{
              left: `calc(${idx * (100 / items.length)}% + 4px)`,
              width: `calc(${100 / items.length}% - 8px)`,
              background: accent,
            }}
          />
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === active;
            return (
              <button
                key={item.id}
                onClick={() => onChange(item.id)}
                className="relative z-10 flex flex-col items-center gap-1 py-1.5 active:scale-90 transition-transform"
              >
                <Icon size={19} color={isActive ? '#0B0D10' : '#9aa1ad'} />
                <span
                  className="font-medium"
                  style={{ color: isActive ? '#0B0D10' : '#9aa1ad', fontSize: '10px' }}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
