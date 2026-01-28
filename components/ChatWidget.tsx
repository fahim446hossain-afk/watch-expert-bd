import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, Product, Customer, AiResponse } from '../models/types';
import { processAiMessage } from '../services/geminiService';

interface ChatWidgetProps {
  products: Product[];
  customers: Customer[];
  onAction: (response: AiResponse) => void;
}

const ChatWidget: React.FC<ChatWidgetProps> = ({ products, customers, onAction }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: 'Hello! I am your Watch Expert Assistant. How can I help you manage your business today?' }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleStatusChange = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', handleStatusChange);
    window.addEventListener('offline', handleStatusChange);
    return () => {
      window.removeEventListener('online', handleStatusChange);
      window.removeEventListener('offline', handleStatusChange);
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');

    if (!isOnline) {
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: 'I am currently in "Vault Mode" (Offline). Chronos Intelligence requires a connection to process advanced requests, but you can still manage your local records!' 
      }]);
      return;
    }

    setIsLoading(true);

    try {
      const response = await processAiMessage(input, products, customers, messages);
      setMessages(prev => [...prev, { role: 'assistant', content: response.message }]);
      onAction(response);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please check your connection.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[300] no-print">
      {isOpen ? (
        <div className="w-80 md:w-96 h-[500px] bg-white rounded-[2rem] shadow-2xl border border-slate-100 flex flex-col overflow-hidden animate-fade-in">
          <div className="p-5 bg-slate-900 text-white flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-amber-500 rounded-lg flex items-center justify-center text-slate-900">
                <i className="fas fa-sparkles text-sm"></i>
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-widest">Smart Assistant</p>
                <div className="flex items-center">
                  <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-rose-500'} mr-1.5 animate-pulse`}></span>
                  <span className="text-[10px] text-white/60 font-medium">
                    {isOnline ? 'Intelligence Active' : 'Vault Mode (Offline)'}
                  </span>
                </div>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-white/40 hover:text-white transition-colors">
              <i className="fas fa-times"></i>
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 p-5 overflow-y-auto space-y-4 bg-slate-50/50">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] p-3 rounded-2xl text-sm font-medium shadow-sm ${
                  m.role === 'user' 
                    ? 'bg-amber-500 text-white rounded-tr-none' 
                    : 'bg-white text-slate-700 rounded-tl-none border border-slate-100'
                }`}>
                  {m.content}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white p-3 rounded-2xl rounded-tl-none shadow-sm border border-slate-100 flex space-x-1">
                  <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce delay-100"></div>
                  <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce delay-200"></div>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 bg-white border-t border-slate-100">
            {!isOnline && (
              <div className="mb-2 px-2 py-1 bg-rose-50 text-rose-500 text-[8px] font-black uppercase tracking-widest text-center rounded-lg border border-rose-100">
                Connection Required for Intelligence
              </div>
            )}
            <div className="relative">
              <input 
                type="text" 
                className="w-full pl-4 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500 transition-all font-medium"
                placeholder={isOnline ? "Ask me anything..." : "Intelligence sleeping..."}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              />
              <button 
                onClick={handleSend}
                disabled={isLoading}
                className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 ${isOnline ? 'bg-slate-900' : 'bg-slate-300'} text-white rounded-lg flex items-center justify-center hover:bg-amber-500 transition-all disabled:opacity-50`}
              >
                <i className="fas fa-paper-plane text-xs"></i>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button 
          onClick={() => setIsOpen(true)}
          className="w-16 h-16 bg-slate-900 text-white rounded-full flex items-center justify-center shadow-2xl active-tap hover:scale-110 transition-transform group"
        >
          <div className="relative">
            <i className="fas fa-comment-dots text-2xl group-hover:rotate-12 transition-transform"></i>
            <span className={`absolute -top-1 -right-1 w-3 h-3 ${isOnline ? 'bg-amber-500' : 'bg-rose-500'} rounded-full border-2 border-slate-900`}></span>
          </div>
        </button>
      )}
    </div>
  );
};

export default ChatWidget;