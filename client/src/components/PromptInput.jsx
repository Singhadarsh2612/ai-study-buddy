import React, { useState, useRef } from 'react';

const SUGGESTIONS = [
  'Send an email to John saying the meeting is tomorrow',
  'Set a reminder tomorrow at 5 PM for project discussion',
  'Draft an email to the team about the sprint review',
  'Schedule a meeting with Sarah next Monday at 10 AM',
];

export default function PromptInput({ onSend, isLoading }) {
  const [value, setValue] = useState('');
  const [focused, setFocused] = useState(false);
  const textareaRef = useRef(null);

  const handleSubmit = () => {
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setValue('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = (e) => {
    setValue(e.target.value);
    // Auto-resize
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = 'auto';
      ta.style.height = Math.min(ta.scrollHeight, 140) + 'px';
    }
  };

  const handleSuggestion = (s) => {
    setValue(s);
    textareaRef.current?.focus();
  };

  return (
    <div className="w-full">
      {/* Suggestions — shown when input is empty */}
      {value === '' && !isLoading && (
        <div className="flex flex-wrap gap-2 mb-3 px-1">
          {SUGGESTIONS.map((s, i) => (
            <button
              key={i}
              onClick={() => handleSuggestion(s)}
              className="text-xs px-3 py-1.5 rounded-full transition-all duration-200"
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
                color: 'var(--text-secondary)',
              }}
              onMouseEnter={e => {
                e.target.style.borderColor = 'var(--accent-border)';
                e.target.style.color = 'var(--accent-soft)';
              }}
              onMouseLeave={e => {
                e.target.style.borderColor = 'var(--border)';
                e.target.style.color = 'var(--text-secondary)';
              }}
            >
              {s.length > 40 ? s.slice(0, 38) + '…' : s}
            </button>
          ))}
        </div>
      )}

      {/* Input bar */}
      <div
        className="flex items-end gap-3 rounded-2xl px-4 py-3 transition-all duration-300"
        style={{
          background: 'var(--bg-input)',
          border: `1px solid ${focused ? 'var(--accent-border)' : 'var(--border)'}`,
          boxShadow: focused ? '0 0 0 3px var(--accent-glow)' : 'none',
        }}
      >
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Ask me to send an email, set a reminder…"
          rows={1}
          disabled={isLoading}
          className="flex-1 bg-transparent resize-none outline-none text-sm leading-relaxed"
          style={{
            color: 'var(--text-primary)',
            fontFamily: 'DM Mono, monospace',
            maxHeight: '140px',
            minHeight: '24px',
          }}
        />

        {/* Send button */}
        <button
          onClick={handleSubmit}
          disabled={!value.trim() || isLoading}
          className="flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200"
          style={{
            background: value.trim() && !isLoading
              ? 'linear-gradient(135deg, #7c6af7, #a78bfa)'
              : 'var(--bg-card)',
            border: '1px solid var(--border)',
            cursor: value.trim() && !isLoading ? 'pointer' : 'not-allowed',
            opacity: value.trim() && !isLoading ? 1 : 0.4,
            boxShadow: value.trim() && !isLoading ? '0 0 16px rgba(124,106,247,0.35)' : 'none',
          }}
        >
          {isLoading ? (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="white" strokeWidth="3" />
              <path className="opacity-75" fill="white" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" stroke="white" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          )}
        </button>
      </div>

      <p className="text-center mt-2.5 text-xs" style={{ color: 'var(--text-muted)' }}>
        Press <kbd className="px-1 py-0.5 rounded text-xs" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>Enter</kbd> to send · <kbd className="px-1 py-0.5 rounded text-xs" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>Shift+Enter</kbd> for new line
      </p>
    </div>
  );
}
