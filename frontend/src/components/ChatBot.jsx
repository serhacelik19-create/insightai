import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, X, Send, RotateCcw } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { api } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { formatCurrency, formatPercent } from '../utils/format';

function ChatBot({
  isOpen,
  onClose,
  messages = [],
  setMessages,
  financialRecords = [],
  currency = 'USD',
}) {
  const { lang, t } = useLanguage();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const fetchHistory = async () => {
      try {
        const history = await api.getChatHistory();
        if (!active) return;
        if (Array.isArray(history) && history.length > 0) {
          setMessages(
            history.map((item) => ({
              role: item.role === 'user' ? 'user' : 'ai',
              content: item.content,
            }))
          );
        } else {
          setMessages([{ role: 'ai', content: t('chat.welcome') }]);
        }
      } catch (err) {
        console.warn('Failed to load chat history:', err);
      }
    };
    fetchHistory();
    return () => {
      active = false;
    };
  }, [isOpen, setMessages, t]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleFallbackResponse = () => {
    if (!financialRecords || financialRecords.length === 0) {
      setMessages((prev) => [...prev, { role: 'ai', content: t('chat.offlineNoData') }]);
      return;
    }

    const worstMonth = financialRecords.reduce(
      (min, r) => (r.profit < min.profit ? r : min),
      financialRecords[0]
    );
    const totalRev = financialRecords.reduce((s, r) => s + Number(r.revenue || 0), 0);
    const totalProf = financialRecords.reduce((s, r) => s + Number(r.profit || 0), 0);
    const profitMargin = totalRev > 0 ? (totalProf / totalRev) * 100 : 0;

    const content = t('chat.offlineSummary', {
      revenue: formatCurrency(totalRev, currency),
      margin: formatPercent(profitMargin, 1),
      period: worstMonth.date,
      profit: formatCurrency(worstMonth.profit, currency),
    });
    setMessages((prev) => [...prev, { role: 'ai', content }]);
  };

  const sendMessage = async (text) => {
    if (!text.trim() || loading) return;

    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setLoading(true);
    setInput('');

    try {
      const data = await api.sendChatMessage(text, lang);
      setMessages((prev) => [...prev, { role: 'ai', content: data.reply }]);
    } catch {
      handleFallbackResponse();
    } finally {
      setLoading(false);
    }
  };

  const clearChatHistory = async () => {
    try {
      await api.clearChat();
      setMessages([{ role: 'ai', content: t('chat.cleared') }]);
    } catch (err) {
      console.warn('Failed to clear chat history:', err);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const prompts =
    !financialRecords || financialRecords.length === 0
      ? t('chat.promptsEmpty')
      : t('chat.promptsActive');

  return (
    <>
      <div className={`chat-overlay ${isOpen ? 'show' : ''}`} onClick={onClose} />
      <aside className={`ai-chat-panel ${isOpen ? 'open' : ''}`} aria-label={t('chat.title')}>
        <div className="chat-panel-header">
          <div className="chat-panel-title">
            <Sparkles size={16} className="text-accent" />
            <span>{t('chat.title')}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <button
              type="button"
              onClick={clearChatHistory}
              className="btn btn-sm btn-ghost"
              title={t('chat.newChat')}
            >
              <RotateCcw size={13} />
              <span>{t('chat.newChat')}</span>
            </button>
            <button
              type="button"
              className="close-chat-btn"
              onClick={onClose}
              aria-label={t('chat.close')}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="chat-messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`chat-bubble ${msg.role === 'user' ? 'user' : 'ai'}`}>
              {msg.role === 'user' ? <span>{msg.content}</span> : <ReactMarkdown>{msg.content}</ReactMarkdown>}
            </div>
          ))}
          {loading && (
            <div className="chat-bubble ai text-muted">{t('chat.thinking')}</div>
          )}
          <div ref={chatEndRef} />
        </div>

        {Array.isArray(prompts) && messages.length <= 1 && (
          <div className="chat-prompts">
            {prompts.map((promptText, idx) => (
              <button
                key={idx}
                type="button"
                className="chat-prompt-btn"
                onClick={() => sendMessage(promptText)}
              >
                {promptText}
              </button>
            ))}
          </div>
        )}

        <form className="chat-input-form" onSubmit={handleSubmit}>
          <input
            type="text"
            className="form-input"
            placeholder={t('chat.placeholder')}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading || !input.trim()}
            aria-label={t('chat.send')}
          >
            <Send size={15} />
          </button>
        </form>
      </aside>
    </>
  );
}

export default ChatBot;
