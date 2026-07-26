"use client";

import { useState } from "react";
import { MessageSquare, X, Send, Sparkles } from "lucide-react";

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<
    { role: "user" | "bot"; content: string }[]
  >([
    {
      role: "bot",
      content:
        "Hi there! I am the TradePilot AI assistant. How can I help you today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = input.trim();
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(
        process.env.NEXT_PUBLIC_API_URL
          ? `${process.env.NEXT_PUBLIC_API_URL}/chatbot`
          : "http://localhost:8000/chatbot",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: userMsg }),
        },
      );
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "bot", content: data.response }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "bot", content: "Oops! Something went wrong." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 bg-indigo-600 text-white p-4 rounded-full shadow-xl shadow-indigo-600/30 hover:bg-indigo-700 hover:scale-105 active:scale-95 transition-all z-40 ${isOpen ? "hidden" : "flex"}`}
      >
        <MessageSquare className="w-6 h-6" />
      </button>

      {isOpen && (
        <div className="fixed bottom-6 right-6 w-96 bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50 animate-in slide-in-from-bottom-5">
          <div className="bg-slate-900 text-white px-5 py-4 flex justify-between items-center relative overflow-hidden">
            <div className="absolute top-0 right-0 p-16 bg-indigo-500/20 blur-[50px] rounded-full pointer-events-none"></div>
            <div className="flex items-center gap-2 relative z-10">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              <div>
                <h3 className="font-bold text-sm tracking-wide">
                  TradePilot Support
                </h3>
                <p className="text-xs text-slate-400">Powered by LLaMA 3.3</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white transition-colors relative z-10 p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 p-5 overflow-y-auto h-96 flex flex-col gap-4 bg-slate-50 text-sm">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`max-w-[85%] p-3.5 rounded-2xl ${msg.role === "user" ? "bg-indigo-600 text-white self-end rounded-tr-sm shadow-md shadow-indigo-600/20" : "bg-white border border-slate-200 text-slate-800 self-start rounded-tl-sm shadow-sm"}`}
              >
                {msg.content}
              </div>
            ))}
            {loading && (
              <div className="bg-white border border-slate-200 text-slate-800 self-start rounded-2xl rounded-tl-sm shadow-sm p-3.5 max-w-[85%] flex items-center gap-2">
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></span>
                <span
                  className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"
                  style={{ animationDelay: "0.2s" }}
                ></span>
                <span
                  className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"
                  style={{ animationDelay: "0.4s" }}
                ></span>
              </div>
            )}
          </div>

          <form
            onSubmit={sendMessage}
            className="p-4 bg-white border-t border-slate-100 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything..."
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-900 transition-shadow"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="bg-indigo-600 text-white p-2.5 rounded-xl text-sm hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-sm"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
