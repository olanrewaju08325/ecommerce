'use client';

import { useState } from 'react';

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{role: 'user'|'bot', content: string}[]>([
    { role: 'bot', content: 'Hi there! How can I help you today?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = input.trim();
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(process.env.NEXT_PUBLIC_API_URL ? `${process.env.NEXT_PUBLIC_API_URL}/chatbot` : 'http://localhost:8000/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg })
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'bot', content: data.response }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'bot', content: 'Oops! Something went wrong.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 bg-black text-white p-4 rounded-full shadow-lg hover:bg-neutral-800 transition-all ${isOpen ? 'hidden' : 'block'}`}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>
      </button>

      {isOpen && (
        <div className="fixed bottom-6 right-6 w-80 bg-white border border-neutral-200 rounded-xl shadow-2xl flex flex-col overflow-hidden z-50">
          <div className="bg-black text-white px-4 py-3 flex justify-between items-center">
            <h3 className="font-medium text-sm">Support Chat</h3>
            <button onClick={() => setIsOpen(false)} className="text-neutral-400 hover:text-white">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
          
          <div className="flex-1 p-4 overflow-y-auto min-h-64 max-h-96 flex flex-col gap-3 bg-neutral-50 text-sm">
            {messages.map((msg, i) => (
              <div key={i} className={`max-w-[85%] p-3 rounded-lg ${msg.role === 'user' ? 'bg-black text-white self-end rounded-tr-none' : 'bg-white border border-neutral-200 text-neutral-800 self-start rounded-tl-none'}`}>
                {msg.content}
              </div>
            ))}
            {loading && <div className="text-neutral-400 text-xs self-start italic">Typing...</div>}
          </div>

          <form onSubmit={sendMessage} className="p-3 bg-white border-t border-neutral-200 flex gap-2">
            <input 
              type="text" 
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 bg-neutral-100 border-none rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-black text-neutral-800"
            />
            <button type="submit" disabled={loading || !input.trim()} className="bg-black text-white px-3 rounded-md text-sm hover:bg-neutral-800 disabled:opacity-50">
              Send
            </button>
          </form>
        </div>
      )}
    </>
  );
}
