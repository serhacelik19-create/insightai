import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, X, Send, Plus, RotateCcw, Check } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { api } from '../services/api';
import { formatCurrency, formatPercent } from '../utils/format';

function ChatBot({
  isOpen,
  onClose,
  messages = [],
  setMessages,
  financialRecords = [],
  currency = 'USD',
}) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [actionToast, setActionToast] = useState(null);
  const [addedIndex, setAddedIndex] = useState(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const fetchHistory = async () => {
      try {
        const history = await api.getChatHistory();
        if (active && Array.isArray(history) && history.length > 0) {
          setMessages(
            history.map((item) => ({
              role: item.role === 'user' ? 'user' : 'ai',
              content: item.content,
            }))
          );
        }
      } catch (err) {
        console.warn('Failed to load chat history:', err);
      }
    };
    fetchHistory();
    return () => {
      active = false;
    };
  }, [isOpen, setMessages]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleFallbackResponse = () => {
    if (!financialRecords || financialRecords.length === 0) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          content:
            'Unable to reach the server right now. Upload or enter at least one monthly financial record so I can summarize your revenue, expenses, and margins.',
        },
      ]);
      return;
    }

    const worstMonth = financialRecords.reduce(
      (min, r) => (r.profit < min.profit ? r : min),
      financialRecords[0]
    );
    const totalRev = financialRecords.reduce((s, r) => s + Number(r.revenue || 0), 0);
    const totalProf = financialRecords.reduce((s, r) => s + Number(r.profit || 0), 0);
    const profitMargin = totalRev > 0 ? (totalProf / totalRev) * 100 : 0;

    const content = `Server connection is currently unavailable. Based on your loaded records: total revenue is **${formatCurrency(totalRev, currency)}** with a net margin of **${formatPercent(profitMargin, 1)}**. Your weakest period was **${worstMonth.date}** (${formatCurrency(worstMonth.profit, currency)} net).`;
    setMessages((prev) => [...prev, { role: 'ai', content }]);
  };

  const sendMessage = async (text) => {
    if (!text.trim() || loading) return;

    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setLoading(true);
    setInput('');

    try {
      const data = await api.sendChatMessage(text);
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
      setMessages([
        {
          role: 'ai',
          content:
            'Chat history cleared. Ask a new question about your revenue, expenses, cash runway, or product margins.',
        },
      ]);
    } catch (err) {
      console.warn('Failed to clear chat history:', err);
    }
  };

  const handleAddToActionTracker = async (content, index) => {
    const cleanText = content.replace(/[#*`_[\]()]/g, '').trim();
    const actionTitle =
      cleanText.length > 80 ? `${cleanText.substring(0, 77)}...` : cleanText;

    try {
      await api.createAction({
        title: actionTitle,
        impact: 'AI Recommendation',
      });
      setAddedIndex(index);
      setActionToast({ type: 'success', text: 'Added to Action Board on Overview.' });
      setTimeout(() => {
        setActionToast(null);
        setAddedIndex(null);
      }, 3000);
    } catch (err) {
      setActionToast({
        type: 'danger',
        text: err.message || 'Could not add action item.',
      });
      setTimeout(() => setActionToast(null), 3500);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const getPrompts = () => {
    if (!financialRecords || financialRecords.length === 0) {
      return [
        'What financial data format should I upload?',
        'How is cash runway calculated?',
        'What affects my break-even point?',
      ];
    }
    const worstMonth = financialRecords.reduce(
      (min, r) => (r.profit < min.profit ? r : min),
      financialRecords[0]
    );
    const prompts = [];
    if (worstMonth.profit < 0) {
      prompts.push(
        `How do I recover from the ${formatCurrency(Math.abs(worstMonth.profit), currency)} loss in ${worstMonth.date}?`
      );
    } else {
      prompts.push(`How can I improve profit margin compared to ${worstMonth.date}?`);
    }

    if (financialRecords.length > 1) {
      const last = financialRecords[financialRecords.length - 1];
      const prev = financialRecords[financialRecords.length - 2];
      if (last.expenses > prev.expenses) {
        prompts.push('Which expense category drove my recent cost increase?');
      } else {
        prompts.push('What are my strongest margin opportunities right now?');
      }
    } else {
      prompts.push('Where can I trim fixed or variable expenses?');
    }
    prompts.push('Summarize my 3-month cash flow outlook.');
    return prompts;
  };

  const prompts = getPrompts();

  return (
    <>
      <div className={`chat-overlay ${isOpen ? 'show' : ''}`} onClick={onClose} />
      <aside className={`ai-chat-panel ${isOpen ? 'open' : ''}`} aria-label="InsightAI Advisor">
        <div className="chat-panel-header">
          <div className="chat-panel-title">
            <Sparkles size={17} className="text-accent" />
            <span>InsightAI Advisor</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={clearChatHistory}
              className="btn btn-sm btn-ghost"
              title="Start a new chat"
            >
              <RotateCcw size={13} />
              <span>New Chat</span>
            </button>
            <button
              type="button"
              className="close-chat-btn"
              onClick={onClose}
              aria-label="Close advisor"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {actionToast && (
          <div
            className={`alert ${actionToast.type === 'success' ? 'alert-success' : 'alert-danger'}`}
            style={{ margin: '0.75rem 1.25rem 0', padding: '0.6rem 0.85rem', fontSize: '0.8rem' }}
          >
            <span>{actionToast.text}</span>
          </div>
        )}

        <div className="chat-messages-area">
          {messages.length <= 1 && (
            <div
              style={{
                padding: '0.85rem 1rem',
                backgroundColor: 'var(--bg-secondary)',
                borderRadius: 'var(--border-radius-sm)',
                border: '1px solid var(--border-color)',
                fontSize: '0.83rem',
                color: 'var(--text-secondary)',
              }}
            >
              Ask about revenue trends, cost drivers, cash runway, or menu &amp; product margins.
            </div>
          )}

          {messages.map((msg, index) => {
            const isAi = msg.role === 'ai' || msg.role === 'model';
            return (
              <div
                key={index}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isAi ? 'flex-start' : 'flex-end',
                  width: '100%',
                }}
              >
                <div className={`chat-bubble ${isAi ? 'ai' : 'user'}`}>
                  {isAi ? <ReactMarkdown>{msg.content}</ReactMarkdown> : msg.content}
                </div>

                {isAi && index > 0 && (
                  <button
                    type="button"
                    onClick={() => handleAddToActionTracker(msg.content, index)}
                    className="btn btn-sm btn-ghost"
                    style={{ marginTop: '0.35rem', fontSize: '0.74rem' }}
                  >
                    {addedIndex === index ? (
                      <>
                        <Check size={12} className="text-success" />
                        <span>Added to Actions</span>
                      </>
                    ) : (
                      <>
                        <Plus size={12} />
                        <span>Add to Actions</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="chat-bubble ai" style={{ color: 'var(--text-muted)' }}>
              Analyzing your ledger...
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="chat-input-area">
          {messages.length <= 1 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.45rem',
                marginBottom: '0.85rem',
              }}
            >
              {prompts.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  className="btn btn-sm"
                  style={{ fontSize: '0.74rem', whiteSpace: 'normal', textAlign: 'left' }}
                  onClick={() => sendMessage(prompt)}
                  disabled={loading}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}
          <form className="chat-form" onSubmit={handleSubmit}>
            <input
              type="text"
              className="chat-text-input"
              placeholder="Ask about revenue, costs, runway, or forecasts..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
            />
            <button
              type="submit"
              className="btn btn-primary"
              style={{ padding: '0.65rem 0.9rem' }}
              disabled={loading || !input.trim()}
              aria-label="Send message"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}

export default ChatBot;
