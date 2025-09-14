// components/AIAgent/AIAgent.jsx
import React, { useState, useRef, useEffect, useContext } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { AppContext } from '../../Context/AppContext';

const AIAgent = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const { token, url } = useContext(AppContext);
  const navigate = useNavigate();
  const location = useLocation();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      loadConversationHistory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) loadContextualSuggestions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, isOpen]);

  const loadConversationHistory = async () => {
    try {
      const res = await fetch(`${url}/api/agent/history?limit=10`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data.history) && data.data.history.length > 0) {
        // Ensure timestamps are Date objects (or keep as ISO strings and parse when rendering)
        setMessages(data.data.history);
      } else {
        setMessages([{
          role: 'assistant',
          content: "👋 Hi! I'm your IRCTC assistant. I can help you search trains, manage bookings, handle users and payment cards. How can I assist you today?",
          timestamp: new Date().toISOString(),
          actions: [],
          suggestions: ["Search trains", "My bookings", "Add passenger", "Help"]
        }]);
      }
    } catch (err) {
      console.error('Error loading conversation history:', err);
      setMessages([{
        role: 'assistant',
        content: "👋 Welcome! I'm here to help with your IRCTC bookings. How can I assist you?",
        timestamp: new Date().toISOString(),
        actions: []
      }]);
    }
  };

  const loadContextualSuggestions = async () => {
    try {
      const res = await fetch(`${url}/api/agent/suggestions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          currentPath: location.pathname,
          lastMessage: messages[messages.length - 1]?.content || ''
        })
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data.suggestions)) {
        setSuggestions(data.data.suggestions);
      }
    } catch (err) {
      console.error('Error loading suggestions:', err);
    }
  };

  // sendMessage accepts optional messageText so suggestion buttons can call it directly
  const sendMessage = async (messageText = inputMessage) => {
    if (!messageText || !messageText.trim() || isLoading) return;

    const userMessage = {
      role: 'user',
      content: messageText,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);
    setIsTyping(true);
    setShowSuggestions(false);

    try {
      const res = await fetch(`${url}/api/agent/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          message: messageText,
          context: {
            currentPath: location.pathname,
            timestamp: new Date().toISOString(),
            previousMessages: messages.slice(-3)
          }
        })
      });

      const data = await res.json();

      if (!data.success) throw new Error(data.message || 'Failed to get response');

      const assistantMessage = {
        role: 'assistant',
        content: data.data.response || data.data.text || '…',
        timestamp: new Date().toISOString(),
        actions: data.data.actions || [],
        suggestions: data.data.suggestions || [],
        intent: data.data.intent,
        confidence: data.data.confidence
      };

      // simulate typing
      const typingDelay = Math.random() * 800 + 400;
      setTimeout(() => {
        setIsTyping(false);
        setMessages(prev => [...prev, assistantMessage]);

        // execute actions
        if (assistantMessage.actions && assistantMessage.actions.length) {
          assistantMessage.actions.forEach(executeAction);
        }

        // update suggestions if present
        if (assistantMessage.suggestions && assistantMessage.suggestions.length) {
          setSuggestions(assistantMessage.suggestions);
        }
      }, typingDelay);

    } catch (err) {
      console.error('Chat error:', err);
      setIsTyping(false);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I'm sorry, I encountered an issue processing your request. Please try again later.",
        timestamp: new Date().toISOString(),
        actions: []
      }]);
      toast.error('Failed to send message');
    } finally {
      setIsLoading(false);
    }
  };

  const executeAction = (action) => {
    if (!action || !action.type) return;
    switch (action.type) {
      case 'NAVIGATE':
        setTimeout(() => {
          if (action.payload) {
            navigate(action.payload);
            toast.info(`Navigating to ${action.payload}`);
            setTimeout(() => setIsOpen(false), 1200);
          }
        }, 600);
        break;
      case 'OPEN_MODAL':
        // implement your modal trigger logic here (emit event / set state in parent)
        break;
      case 'SCROLL_TO':
        // implement scroll-to logic if needed (document.querySelector(...).scrollIntoView())
        break;
      default:
        console.log('Unknown action', action);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = async () => {
    try {
      await fetch(`${url}/api/agent/history`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages([{
        role: 'assistant',
        content: "Chat cleared! How can I help you today?",
        timestamp: new Date().toISOString(),
        actions: [],
        suggestions: ["Search trains", "My bookings", "Add passenger", "Help"]
      }]);
      setSuggestions([]);
      toast.success('Chat history cleared');
    } catch (err) {
      console.error('Error clearing chat:', err);
      toast.error('Failed to clear chat history');
    }
  };

  const handleSuggestionClick = (suggestion) => {
    // send suggestion immediately
    sendMessage(suggestion);
    inputRef.current?.focus();
  };

  const toggleSuggestions = () => setShowSuggestions(s => !s);

  const formatMessage = (content) => {
    if (!content) return null;
    return content.split('\n').map((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('- ')) {
        return <div key={idx} className="ml-4 text-gray-600 italic text-sm">{trimmed.substring(2)}</div>;
      }
      if (trimmed.startsWith('**') && trimmed.endsWith('**')) {
        return <div key={idx} className="font-semibold">{trimmed.replace(/\*\*/g, '')}</div>;
      }
      // simple emoji header handling
      if (trimmed.startsWith('🚂') || trimmed.startsWith('💳') || trimmed.startsWith('👥')) {
        return <div key={idx} className="font-semibold text-blue-700 mb-1">{trimmed}</div>;
      }
      if (trimmed === '') return <div key={idx} className="h-2" />;
      return <div key={idx} className="text-sm text-gray-800">{trimmed}</div>;
    });
  };

  const formatTime = (ts) => {
    try {
      const d = new Date(ts);
      if (isNaN(d)) return '';
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  if (!token) return null;

  return (
    <>
      {/* Toggle button */}
      <div className="fixed bottom-4 right-4 z-50">
        <div className="relative">
          <button
            onClick={() => setIsOpen(o => !o)}
            className={`w-16 h-16 rounded-full shadow-lg flex items-center justify-center text-white ${
              isOpen ? 'bg-red-500' : 'bg-gradient-to-r from-blue-500 to-blue-600 animate-pulse'
            }`}
            aria-label="Toggle AI chat"
          >
            {isOpen ? (
              <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
            ) : (
              <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/></svg>
            )}
          </button>

          {!isOpen && (
            <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs">
              AI
            </div>
          )}
        </div>

        {isOpen && suggestions.length > 0 && (
          <button
            onClick={toggleSuggestions}
            className={`absolute -left-20 top-1/2 transform -translate-y-1/2 w-12 h-12 rounded-full shadow-lg text-white ${showSuggestions ? 'bg-green-500' : 'bg-purple-500'}`}
            title="Quick suggestions"
          >
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3"/></svg>
          </button>
        )}
      </div>

      {/* Quick Suggestions Panel */}
      {isOpen && showSuggestions && suggestions.length > 0 && (
        <div className="fixed bottom-24 right-20 w-64 bg-white rounded-lg shadow-xl border p-4 z-40">
          <h4 className="text-sm font-semibold mb-2">Quick Suggestions</h4>
          <div className="space-y-1">
            {suggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => handleSuggestionClick(s)}
                className="w-full text-left px-3 py-2 text-sm text-gray-600 hover:bg-blue-50 rounded"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-4 w-96 h-[500px] bg-white rounded-lg shadow-xl border z-50 flex flex-col">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 rounded-t-lg flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor"><path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z"/></svg>
              </div>
              <div>
                <h3 className="font-semibold">IRCTC Assistant</h3>
                <p className="text-xs opacity-80">🟢 Online</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button onClick={toggleSuggestions} className="text-white p-1" title="Quick suggestions">✦</button>
              <button onClick={clearChat} className="text-white p-1" title="Clear chat">🗑</button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] p-3 rounded-lg ${msg.role === 'user' ? 'bg-blue-500 text-white rounded-br-none' : 'bg-white text-gray-800 rounded-bl-none shadow-sm border'}`}>
                  <div className="text-sm">{msg.role === 'assistant' ? formatMessage(msg.content) : msg.content}</div>
                  <div className={`text-xs mt-1 ${msg.role === 'user' ? 'text-blue-100' : 'text-gray-400'}`}>
                    {formatTime(msg.timestamp)}
                  </div>

                  {msg.suggestions && msg.suggestions.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {msg.suggestions.map((s, i) => (
                        <button key={i} onClick={() => sendMessage(s)} className="inline-block text-xs bg-blue-100 px-2 py-1 rounded mr-1 mb-1">
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white p-3 rounded-lg rounded-bl-none shadow-sm border">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-gray-200 bg-white rounded-b-lg">
            <div className="flex space-x-2">
              <textarea
                ref={inputRef}
                value={inputMessage}
                onChange={e => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask me anything about train bookings..."
                disabled={isLoading}
                className="flex-1 p-2 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                rows={1}
                style={{ minHeight: '38px', maxHeight: '100px' }}
              />
              <button
                onClick={() => sendMessage()}
                disabled={isLoading || !inputMessage.trim()}
                className={`px-4 py-2 rounded-lg ${isLoading || !inputMessage.trim() ? 'bg-gray-300 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-600 text-white'}`}
              >
                {isLoading ? <div className="w-5 h-5 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" /> : 'Send'}
              </button>
            </div>

            <div className="flex space-x-1 mt-2">
              {['Search trains', 'My bookings', 'Help'].map(a => (
                <button key={a} onClick={() => sendMessage(a)} disabled={isLoading} className="px-2 py-1 text-xs bg-gray-100 rounded">
                  {a}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AIAgent;
