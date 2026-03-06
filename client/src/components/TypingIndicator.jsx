import React from 'react';

export default function TypingIndicator() {
  return (
    <div className="message-enter flex items-start w-full mb-5">
      {/* Avatar */}
      <div
        className="flex-shrink-0 w-8 h-8 rounded-lg mr-3 mt-0.5 flex items-center justify-center text-sm"
        style={{
          background: 'linear-gradient(135deg, #7c6af7, #a78bfa)',
          boxShadow: '0 0 16px rgba(124,106,247,0.4)',
          animation: 'glow-pulse 2s ease-in-out infinite',
        }}
      >
        ✦
      </div>

      <div className="flex flex-col items-start">
        <span
          className="text-xs mb-1.5 font-display tracking-widest uppercase"
          style={{ color: 'var(--text-muted)', fontSize: '10px' }}
        >
          Assistant
        </span>
        <div
          className="px-4 py-3.5 rounded-2xl flex items-center gap-1.5"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderBottomLeftRadius: '4px',
          }}
        >
          {[1, 2, 3].map(i => (
            <div
              key={i}
              className={`w-1.5 h-1.5 rounded-full dot-${i}`}
              style={{ background: 'var(--accent-soft)' }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
