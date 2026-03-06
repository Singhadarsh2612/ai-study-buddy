import React from 'react';

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';

  return (
    <div
      className={`message-enter flex w-full mb-5 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      {/* Avatar — assistant only */}
      {!isUser && (
        <div
          className="flex-shrink-0 w-8 h-8 rounded-lg mr-3 mt-0.5 flex items-center justify-center text-sm"
          style={{
            background: 'linear-gradient(135deg, #7c6af7, #a78bfa)',
            boxShadow: '0 0 16px rgba(124,106,247,0.4)',
          }}
        >
          ✦
        </div>
      )}

      <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-[75%]`}>
        {/* Label */}
        <span
          className="text-xs mb-1.5 font-display tracking-widest uppercase"
          style={{ color: 'var(--text-muted)', fontSize: '10px' }}
        >
          {isUser ? 'You' : 'Assistant'}
        </span>

        {/* Bubble */}
        <div
          className="px-4 py-3 rounded-2xl text-sm leading-relaxed"
          style={
            isUser
              ? {
                  background: 'var(--user-bubble)',
                  border: '1px solid var(--user-border)',
                  color: 'var(--text-primary)',
                  borderBottomRightRadius: '4px',
                }
              : {
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)',
                  borderBottomLeftRadius: '4px',
                }
          }
        >
          {message.content}
        </div>

        {/* Timestamp */}
        {message.timestamp && (
          <span className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
            {formatTime(message.timestamp)}
          </span>
        )}
      </div>

      {/* Avatar — user only */}
      {isUser && (
        <div
          className="flex-shrink-0 w-8 h-8 rounded-lg ml-3 mt-0.5 flex items-center justify-center text-xs font-display font-bold"
          style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border)',
            color: 'var(--accent-soft)',
          }}
        >
          U
        </div>
      )}
    </div>
  );
}
