"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Mic, MicOff, Sparkles, ArrowRight, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { v4 as uuidv4 } from "uuid";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const SESSION_ID = uuidv4();

const QUICK_SCENARIOS = [
  { label: "Defective item return", text: "Hi, I'm Aarav Shah. My Sony headphones I ordered are defective and I'd like a refund." },
  { label: "Outside return window", text: "I'm Divya Kapoor and I want to return my Dyson air purifier." },
  { label: "Flash sale — no refund", text: "Hi I'm Rahul Verma, I want to return my Keychron keyboard." },
  { label: "Abuse flagged → escalate", text: "Hi, I'm Vikram Nair. I want to return my Apple Watch." },
  { label: "Opened skincare", text: "I'm Pooja Iyer and I want to refund my skincare bundle, I've opened it but don't like the products." },
  { label: "Wrong item", text: "I'm Rohan Gupta, I ordered a USB-C hub but received the wrong product." },
];

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hi there! I'm Aria, your ShopEase support agent. I can help you with refund requests, returns, and order issues. Could you start by sharing your name or email, and tell me what's going on?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setVoiceSupported(!!(window.SpeechRecognition || window.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: Message = { role: "user", content: trimmed, timestamp: new Date() };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    const apiMessages = updatedMessages.map(m => ({ role: m.role, content: m.content }));

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages, sessionId: SESSION_ID }),
      });

      if (!res.ok) throw new Error("Agent request failed");

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let assistantContent = "";

      setMessages(prev => [...prev, { role: "assistant", content: "", timestamp: new Date() }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split("\n")) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === "text") {
              assistantContent += data.content;
              setMessages(prev => {
                const next = [...prev];
                next[next.length - 1] = { role: "assistant", content: assistantContent, timestamp: new Date() };
                return next;
              });
            }
          } catch { /* skip */ }
        }
      }
    } catch {
      setMessages(prev => {
        const next = [...prev];
        if (next[next.length - 1].role === "assistant" && !next[next.length - 1].content) {
          next[next.length - 1] = {
            role: "assistant",
            content: "I'm sorry, I encountered an error. Please try again.",
            timestamp: new Date(),
          };
        }
        return next;
      });
    } finally {
      setLoading(false);
    }
  }, [messages, loading]);

  const toggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SR();
    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (e: SpeechRecognitionEvent) => {
      const transcript = e.results[0][0].transcript;
      setInput(transcript);
      inputRef.current?.focus();
    };
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.start();
    recognitionRef.current = recognition;
    setIsListening(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const formatTime = (d: Date) =>
    d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="flex h-screen bg-[#0a0a0f] overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 border-r border-[#1e1e2e] bg-[#111118] flex flex-col">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-[#1e1e2e]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-sky-500 flex items-center justify-center">
              <Sparkles size={13} className="text-white" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white leading-none">Aria</div>
              <div className="text-[10px] text-[#6b6b8a] mt-0.5">ShopEase Support</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="px-3 py-4 border-b border-[#1e1e2e]">
          <div className="text-[10px] font-semibold text-[#6b6b8a] uppercase tracking-wider px-2 mb-2">Navigation</div>
          <Link href="/chat" className="flex items-center gap-2.5 px-2 py-2 rounded-lg bg-[#16161f] text-[#e2e2f0] text-sm">
            <div className="w-4 h-4 rounded bg-violet-500/20 flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-violet-400" />
            </div>
            Customer Chat
          </Link>
          <Link href="/admin" className="flex items-center gap-2.5 px-2 py-2 rounded-lg text-[#6b6b8a] hover:text-[#9898b8] text-sm mt-1 transition-colors">
            <LayoutDashboard size={14} />
            Admin Dashboard
          </Link>
        </nav>

        {/* Quick scenarios */}
        <div className="flex-1 px-3 py-4 overflow-y-auto">
          <div className="text-[10px] font-semibold text-[#6b6b8a] uppercase tracking-wider px-2 mb-3">Test Scenarios</div>
          <div className="space-y-1">
            {QUICK_SCENARIOS.map((s, i) => (
              <button
                key={i}
                onClick={() => sendMessage(s.text)}
                disabled={loading}
                className="w-full text-left px-2 py-2 rounded-lg text-[11px] text-[#6b6b8a] hover:text-[#9898b8] hover:bg-[#16161f] transition-all disabled:opacity-40 group"
              >
                <div className="flex items-start gap-1.5">
                  <ArrowRight size={9} className="mt-0.5 flex-shrink-0 group-hover:text-violet-400 transition-colors" />
                  <span>{s.label}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Session ID */}
        <div className="px-4 py-3 border-t border-[#1e1e2e]">
          <div className="text-[9px] text-[#3d3d55] font-mono truncate">
            Session: {SESSION_ID.slice(0, 16)}…
          </div>
        </div>
      </aside>

      {/* Chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-[#1e1e2e] bg-[#111118]">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-sky-500 flex items-center justify-center">
                <Sparkles size={14} className="text-white" />
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#111118] live-dot" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">Aria</div>
              <div className="text-xs text-[#00d68f]">Online · AI Refund Agent</div>
            </div>
          </div>
          <Link href="/admin" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16161f] border border-[#1e1e2e] text-[#9898b8] hover:text-white text-xs transition-colors">
            <LayoutDashboard size={12} />
            Admin
          </Link>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"} animate-[fadeUp_0.2s_ease-out]`}>
              {msg.role === "assistant" && (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-sky-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Sparkles size={13} className="text-white" />
                </div>
              )}
              <div className={`max-w-[72%] ${msg.role === "user" ? "items-end" : "items-start"} flex flex-col gap-1`}>
                <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-violet-600 text-white rounded-br-sm"
                    : "bg-[#16161f] border border-[#1e1e2e] text-[#e2e2f0] rounded-bl-sm"
                }`}>
                  {msg.content === "" && loading && i === messages.length - 1 ? (
                    <div className="flex items-center gap-1 h-4">
                      <div className="typing-dot w-1.5 h-1.5 rounded-full bg-[#6b6b8a]" />
                      <div className="typing-dot w-1.5 h-1.5 rounded-full bg-[#6b6b8a]" />
                      <div className="typing-dot w-1.5 h-1.5 rounded-full bg-[#6b6b8a]" />
                    </div>
                  ) : (
                    <span style={{ whiteSpace: "pre-wrap" }}>{msg.content}</span>
                  )}
                </div>
                <div className="text-[10px] text-[#3d3d55] px-1">{formatTime(msg.timestamp)}</div>
              </div>
              {msg.role === "user" && (
                <div className="w-8 h-8 rounded-full bg-[#2a2a3d] flex items-center justify-center flex-shrink-0 mt-0.5 text-xs font-semibold text-[#9898b8]">
                  U
                </div>
              )}
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* Input */}
        <div className="px-6 pb-6">
          <div className="flex gap-2 items-end bg-[#16161f] border border-[#1e1e2e] rounded-2xl p-2 focus-within:border-violet-500/50 transition-colors">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your message… (Enter to send, Shift+Enter for new line)"
              disabled={loading}
              rows={1}
              className="flex-1 bg-transparent text-sm text-[#e2e2f0] placeholder-[#3d3d55] resize-none outline-none py-2 px-2 max-h-32 leading-relaxed"
              style={{ height: "auto", minHeight: "36px" }}
              onInput={e => {
                const t = e.target as HTMLTextAreaElement;
                t.style.height = "auto";
                t.style.height = Math.min(t.scrollHeight, 128) + "px";
              }}
            />
            {voiceSupported && (
              <button
                onClick={toggleVoice}
                className={`p-2 rounded-xl transition-all ${
                  isListening
                    ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                    : "text-[#3d3d55] hover:text-[#9898b8] hover:bg-[#1e1e2e]"
                }`}
                title={isListening ? "Stop listening" : "Voice input"}
              >
                {isListening ? <MicOff size={16} /> : <Mic size={16} />}
              </button>
            )}
            <button
              onClick={() => sendMessage(input)}
              disabled={loading || !input.trim()}
              className="p-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <Send size={15} className="text-white" />
            </button>
          </div>
          {isListening && (
            <div className="mt-2 flex items-center gap-1.5 text-xs text-rose-400 px-1">
              <div className="w-1.5 h-1.5 rounded-full bg-rose-400 live-dot" />
              Listening — speak now
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
