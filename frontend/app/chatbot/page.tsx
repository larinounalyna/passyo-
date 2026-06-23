"use client";
import { useState, useRef, useEffect } from "react";
import Sidebar from "@/components/sidebar/sidebar";
import PageTitle from "@/components/page_title/page_title";
import { Send, Sparkles, User, RefreshCw, Lightbulb } from "lucide-react";
import { createChatSession, sendChatMessage } from "@/lib/api/chatbot";
import { toast } from "sonner";
import "./page.css";

type MessageRole = "assistant" | "user";

type Message = {
  id: number;
  role: MessageRole;
  text: string;
};

const INITIAL_MESSAGES: Message[] = [
  {
    id: 1,
    role: "assistant",
    text: "Hello! I'm your Passyo AI assistant. I can help you analyze project status, review resource availability, identify risks, and generate reports. What would you like to know?",
  },
];

const SAMPLE_PROMPTS = [
  "Summarize the status of all active projects",
  "Which resources are critically low?",
  "What are the top 3 risks this week?",
  "Explain the avenant approval workflow",
];

export default function ChatbotPage() {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const ensureSession = async (): Promise<number> => {
    if (sessionId) return sessionId;
    const session = await createChatSession("Passyo Assistant");
    setSessionId(session.id);
    return session.id;
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || isTyping) return;
    const userMsg: Message = { id: Date.now(), role: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);
    inputRef.current?.focus();

    try {
      const sid = await ensureSession();
      const reply = await sendChatMessage(sid, text);
      setIsTyping(false);
      const aiMsg: Message = {
        id: reply.id,
        role: "assistant",
        text: reply.content,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: unknown) {
      setIsTyping(false);
      const message = err instanceof Error ? err.message : "Failed to reach AI assistant";
      toast.error(message);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: "I'm having trouble connecting to the knowledge base. Please ensure you're signed in and the backend is running.",
        },
      ]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleReset = () => {
    setMessages(INITIAL_MESSAGES);
    setSessionId(null);
    setInput("");
    inputRef.current?.focus();
  };

  const showPrompts = messages.length === 1 && !isTyping;

  return (
    <div className="chatbot-shell app-shell">
      <Sidebar />

      <main className="chatbot-content app-content">
        {/* ── Header ── */}
        <header className="chatbot-header">
          <div className="chatbot-header-left">
            <div className="chatbot-ai-icon">
              <Sparkles size={16} />
            </div>
            <PageTitle title="AI Assistant" />
          </div>
          <button
            className="chatbot-reset-btn"
            onClick={handleReset}
            title="Start a new conversation"
          >
            <RefreshCw size={14} />
            New chat
          </button>
        </header>

        {/* ── Message list ── */}
        <div className="chatbot-messages">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`chat-message ${msg.role}`}
              aria-label={
                msg.role === "assistant" ? "AI message" : "Your message"
              }
            >
              <div className={`chat-avatar ${msg.role}`}>
                {msg.role === "assistant" ? (
                  <Sparkles size={13} />
                ) : (
                  <User size={13} />
                )}
              </div>
              <div className="chat-bubble">
                {msg.text.split("\n").map((line, i) => {
                  if (line.startsWith("•")) {
                    return (
                      <p key={i} className="chat-line bullet">
                        {line.replace(/\*\*(.*?)\*\*/g, "$1")}
                      </p>
                    );
                  }
                  if (line.trim() === "") return <br key={i} />;
                  return (
                    <p key={i} className="chat-line">
                      {line.replace(/\*\*(.*?)\*\*/g, "$1")}
                    </p>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <div className="chat-message assistant">
              <div className="chat-avatar assistant">
                <Sparkles size={13} />
              </div>
              <div className="chat-bubble typing">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* ── Sample prompts ── */}
        {showPrompts && (
          <div className="chatbot-prompts">
            <div className="chatbot-prompts-label">
              <Lightbulb size={14} />
              Try asking…
            </div>
            <div className="chatbot-prompts-grid">
              {SAMPLE_PROMPTS.map((p) => (
                <button
                  key={p}
                  className="chatbot-prompt-chip"
                  onClick={() => sendMessage(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Input area ── */}
        <form className="chatbot-input-area" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            className="chatbot-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask me anything about your projects…"
            disabled={isTyping}
            autoComplete="off"
          />
          <button
            type="submit"
            className="chatbot-send-btn"
            disabled={!input.trim() || isTyping}
            aria-label="Send message"
          >
            <Send size={17} />
          </button>
        </form>
      </main>
    </div>
  );
}
