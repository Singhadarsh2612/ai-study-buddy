import React, { useState, useRef, useEffect } from 'react';
import MessageBubble from '../components/MessageBubble';
import TypingIndicator from '../components/TypingIndicator';
import PromptInput from '../components/PromptInput';
import { sendPrompt, fetchThreads, fetchThreadHistory, deleteThread } from '../services/api';

const welcomeMsg = (isNew) => ({
  id: 'welcome',
  role: 'assistant',
  content: isNew
    ? "Hello! I'm your AI assistant, connected to your Google account. I can send emails, create calendar reminders, and more — just tell me what you need in plain English."
    : "Welcome back! Continue where you left off.",
  timestamp: new Date().toISOString(),
});

export default function ChatPage() {
  const [messages, setMessages]   = useState([welcomeMsg(true)]);
  const [threadId, setThreadId]   = useState(null);
  const [threads, setThreads]     = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebar] = useState(true);
  const messagesEndRef = useRef(null);

  // Load sidebar thread list on mount
  useEffect(() => {
    fetchThreads().then(setThreads).catch(() => {});
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // ── Send message ────────────────────────────────────────────────────────────

  const handleSend = async (prompt) => {
    const userMsg = {
      id: Date.now().toString(),
      role: 'user',
      content: prompt,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const data = await sendPrompt(prompt, threadId);

      // First message in a new chat — save the thread_id Python created
      if (!threadId) {
        setThreadId(data.thread_id);
        setThreads(prev => [data.thread_id, ...prev]);
      }

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response,
        timestamp: data.timestamp || new Date().toISOString(),
      }]);
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Something went wrong. Please try again.';
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `⚠️ ${errMsg}`,
        timestamp: new Date().toISOString(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // ── Thread actions ──────────────────────────────────────────────────────────

  const handleNewChat = () => {
    setThreadId(null);
    setMessages([welcomeMsg(true)]);
  };

  const handleLoadThread = async (tid) => {
    if (tid === threadId) return;
    setIsLoading(true);
    try {
      const history = await fetchThreadHistory(tid);
      setThreadId(tid);
      setMessages([
        welcomeMsg(false),
        ...history.map((m, i) => ({
          id: `${tid}-${i}`,
          role: m.role,
          content: m.content,
          timestamp: new Date().toISOString(),
        })),
      ]);
    } catch {
      // silently fail — thread may be empty
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteThread = async (e, tid) => {
    e.stopPropagation();
    await deleteThread(tid).catch(() => {});
    setThreads(prev => prev.filter(t => t !== tid));
    if (threadId === tid) handleNewChat();
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="flex h-screen" style={{ background: 'var(--bg-base)' }}>

      {/* ── Sidebar ── */}
      {sidebarOpen && (
        <aside
          className="flex flex-col w-64 flex-shrink-0"
          style={{ background: 'var(--bg-surface)', borderRight: '1px solid var(--border)' }}
        >
          {/* Sidebar header */}
          <div
            className="flex items-center justify-between px-4 py-4"
            style={{ borderBottom: '1px solid var(--border)' }}
          >
            <span className="font-display font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
              Conversations
            </span>
            <button
              onClick={handleNewChat}
              className="text-xs px-3 py-1.5 rounded-lg transition-all"
              style={{ background: 'var(--accent)', color: 'white', fontFamily: 'DM Mono, monospace' }}
            >
              + New
            </button>
          </div>

          {/* Thread list */}
          <div className="flex-1 overflow-y-auto py-2">
            {threads.length === 0 && (
              <p className="text-xs px-4 py-3" style={{ color: 'var(--text-muted)' }}>
                No conversations yet.
              </p>
            )}
            {threads.map((tid, i) => (
              <div
                key={tid}
                onClick={() => handleLoadThread(tid)}
                className="group flex items-center justify-between px-4 py-2.5 cursor-pointer transition-all"
                style={{
                  background: threadId === tid ? 'var(--bg-card)' : 'transparent',
                  borderLeft: threadId === tid ? '2px solid var(--accent)' : '2px solid transparent',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-card)'}
                onMouseLeave={e => e.currentTarget.style.background = threadId === tid ? 'var(--bg-card)' : 'transparent'}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span style={{ color: 'var(--accent-soft)', fontSize: '13px' }}>💬</span>
                  <span className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                    Chat {threads.length - i}
                  </span>
                </div>
                {/* Delete button — visible on hover */}
                <button
                  onClick={(e) => handleDeleteThread(e, tid)}
                  className="opacity-0 group-hover:opacity-100 text-xs px-1.5 py-0.5 rounded transition-all"
                  style={{ color: 'var(--text-muted)', flexShrink: 0 }}
                  onMouseEnter={e => e.target.style.color = '#f87171'}
                  onMouseLeave={e => e.target.style.color = 'var(--text-muted)'}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </aside>
      )}

      {/* ── Main chat area ── */}
      <div className="flex flex-col flex-1 min-w-0">

        {/* Header */}
        <header
          className="flex items-center justify-between px-6 py-4 flex-shrink-0"
          style={{ background: 'var(--bg-surface)', borderBottom: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-3">
            {/* Sidebar toggle */}
            <button
              onClick={() => setSidebar(p => !p)}
              className="text-sm px-2 py-1 rounded-lg transition-all"
              style={{ color: 'var(--text-muted)', background: 'var(--bg-input)', border: '1px solid var(--border)' }}
            >
              ☰
            </button>
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center font-display font-bold text-base"
              style={{ background: 'linear-gradient(135deg, #7c6af7, #a78bfa)', boxShadow: '0 0 20px rgba(124,106,247,0.4)' }}
            >
              ✦
            </div>
            <div>
              <h1 className="font-display font-bold text-base leading-none" style={{ color: 'var(--text-primary)' }}>
                Assist
              </h1>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Google Workspace AI</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-full"
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
            >
              <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#34d399' }} />
              Google Connected
            </div>
          </div>
        </header>

        {/* Messages */}
        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-2xl mx-auto">
            {/* Capabilities banner — only on fresh chat */}
            {messages.length === 1 && (
              <div
                className="grid grid-cols-2 gap-3 mb-8"
                style={{ animation: 'fadeUp 0.5s 0.1s ease forwards', opacity: 0 }}
              >
                {[
                  { icon: '✉️', label: 'Send Emails',      desc: 'via Gmail API' },
                  { icon: '📅', label: 'Set Reminders',    desc: 'via Google Calendar' },
                  { icon: '📝', label: 'Draft Messages',   desc: 'saved to Gmail' },
                  { icon: '📆', label: 'Schedule Meetings',desc: 'with invites' },
                ].map(({ icon, label, desc }) => (
                  <div
                    key={label}
                    className="flex items-center gap-3 p-3 rounded-xl"
                    style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
                  >
                    <span className="text-xl">{icon}</span>
                    <div>
                      <p className="text-sm font-display font-medium" style={{ color: 'var(--text-primary)' }}>{label}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {messages.map(msg => <MessageBubble key={msg.id} message={msg} />)}
            {isLoading && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </div>
        </main>

        {/* Input */}
        <footer
          className="flex-shrink-0 px-4 py-4"
          style={{ background: 'var(--bg-surface)', borderTop: '1px solid var(--border)' }}
        >
          <div className="max-w-2xl mx-auto">
            <PromptInput onSend={handleSend} isLoading={isLoading} />
          </div>
        </footer>
      </div>
    </div>
  );
}