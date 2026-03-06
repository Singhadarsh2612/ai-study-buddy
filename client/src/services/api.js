import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5001';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

/**
 * Send a prompt to the AI assistant.
 * thread_id ties the message to a conversation in SQLite.
 * If null, Python creates a new thread automatically.
 *
 * @param {string} prompt - The new user message
 * @param {string|null} threadId - Existing thread ID, or null for a new chat
 * @returns {{ response: string, thread_id: string, timestamp: string }}
 */
export async function sendPrompt(prompt, threadId = null) {
  const { data } = await api.post('/api/prompt', { prompt, thread_id: threadId });
  return data;
}

/**
 * Fetch all past conversation thread IDs for the sidebar.
 * @returns {string[]}
 */
export async function fetchThreads() {
  const { data } = await api.get('/api/threads');
  return data.threads;
}

/**
 * Load the full message history for a thread.
 * @param {string} threadId
 * @returns {{ role: string, content: string }[]}
 */
export async function fetchThreadHistory(threadId) {
  const { data } = await api.get(`/api/threads/${threadId}`);
  return data.messages;
}

/**
 * Delete a thread and clear it from SQLite.
 * @param {string} threadId
 */
export async function deleteThread(threadId) {
  const { data } = await api.delete(`/api/threads/${threadId}`);
  return data;
}

export default api;