import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { askEcoAiAssistant, fetchChatHistory } from '../services/ecoService';

const SUGGESTED_QUESTIONS = [
  'What should I do with an old battery?',
  'Can plastic bottles be recycled?',
  'How can I reduce plastic use?',
  'How should I dispose of an old phone?'
];

export default function EcoAI() {
  const { user, session } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [fallbackNotice, setFallbackNotice] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      try {
        setLoadingHistory(true);
        const rows = await fetchChatHistory(user.id);
        if (!active) return;
        const formatted = [];
        rows.forEach((row) => {
          formatted.push({ id: `${row.id}-u`, role: 'user', text: row.message });
          formatted.push({ id: `${row.id}-a`, role: 'ai', text: row.response });
        });
        setMessages(formatted);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load chat history.');
      } finally {
        if (active) setLoadingHistory(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || sending) return;

    setError('');
    setFallbackNotice('');
    if (!textToSend) setInput('');

    const tempId = `temp-${Date.now()}`;
    setMessages((prev) => [...prev, { id: tempId, role: 'user', text: trimmed }]);

    try {
      setSending(true);
      const data = await askEcoAiAssistant({
        message: trimmed,
        accessToken: session?.access_token
      });

      if (data.mode === 'fallback') {
        setFallbackNotice(
          data.fallbackReason || 'Gemini API is unavailable. Showing predefined fallback response.'
        );
      }

      setMessages((prev) => [
        ...prev,
        { id: `${data.id}-a`, role: 'ai', text: data.response }
      ]);
    } catch (err) {
      setError(err.message || 'Unable to reach EcoAI backend.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div className="stat-icon tone-green">
            <Bot size={22} />
          </div>
          <div>
            <h1 className="page-title">EcoAI</h1>
            <p className="page-subtitle">Your personal sustainability assistant.</p>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            className="btn btn-secondary"
            style={{ padding: '0.45rem 0.85rem', fontSize: '0.84rem' }}
            disabled={sending}
            onClick={() => sendMessage(q)}
          >
            <Sparkles size={14} />
            <span>{q}</span>
          </button>
        ))}
      </div>

      {fallbackNotice && (
        <div className="alert alert-warning">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>
            <strong>Fallback Mode:</strong> {fallbackNotice}
          </span>
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          <span>{error}</span>
        </div>
      )}

      <div className="chat-container">
        <div className="chat-messages">
          {loadingHistory ? (
            <p style={{ color: 'var(--text-secondary)', margin: 'auto' }}>
              Loading your conversation history...
            </p>
          ) : messages.length === 0 ? (
            <div style={{ margin: 'auto', textAlign: 'center', maxWidth: '420px' }}>
              <div
                className="stat-icon tone-green"
                style={{ margin: '0 auto 0.75rem', width: '48px', height: '48px' }}
              >
                <Bot size={24} />
              </div>
              <h3 style={{ marginBottom: '0.35rem' }}>Ask EcoAI anything about sustainability</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                Tap a suggested question above or type your own question below.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={`chat-bubble ${m.role}`}>
                {m.role === 'ai' && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      color: 'var(--green-dark)',
                      marginBottom: '0.3rem'
                    }}
                  >
                    <Bot size={14} />
                    <span>EcoAI</span>
                  </div>
                )}
                <div>{m.text}</div>
              </div>
            ))
          )}

          {sending && (
            <div className="chat-bubble ai">
              <span style={{ color: 'var(--text-secondary)' }}>EcoAI is thinking...</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form
          className="chat-input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
        >
          <input
            type="text"
            className="form-input"
            placeholder="Ask about recycling, e-waste, composting, or eco habits..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={sending || !input.trim()}
          >
            <Send size={16} />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
