"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Wand2,
  Send,
  Loader2,
  Bot,
  User,
  ClipboardCopy,
  Check,
  Sparkles,
  AlertCircle,
  MessageSquare,
} from "lucide-react";

const EASE = [0.22, 1, 0.36, 1] as const;

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const suggestedProblems = [
  "I run a salon and want to remind customers about their appointments",
  "I own a restaurant and want to send promotional offers to regular customers",
  "I have an e-commerce store and need order update notifications",
  "My real estate agency needs to send property updates to clients",
  "I run a clinic and need appointment confirmation messages",
];

export function AITemplateBuilderView() {
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const isLastAiTemplate = React.useMemo(() => {
    if (messages.length < 2) return false;
    const last = messages[messages.length - 1];
    return last.role === "assistant" && last.content.includes("**FINAL TEMPLATE**");
  }, [messages]);

  const sendMessage = React.useCallback(
    async (content: string) => {
      if (!content.trim() || loading) return;

      const userMsg: ChatMessage = { role: "user", content: content.trim() };
      const updated = [...messages, userMsg];
      setMessages(updated);
      setInput("");
      setStarted(true);
      setLoading(true);

      try {
        const apiMessages = updated.map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const res = await fetch("/api/ai/template-builder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: apiMessages }),
        });

        const data = await res.json();

        if (!res.ok) {
          toast.error(data.error || "Failed to get AI response");
          setLoading(false);
          return;
        }

        const aiMsg: ChatMessage = {
          role: "assistant",
          content: data.message.content,
        };
        setMessages((prev) => [...prev, aiMsg]);
      } catch (err: any) {
        toast.error(err?.message || "Network error");
      } finally {
        setLoading(false);
      }
    },
    [messages, loading],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleSuggested = (problem: string) => {
    sendMessage(problem);
  };

  const handleReset = () => {
    setMessages([]);
    setInput("");
    setStarted(false);
    setCopied(false);
  };

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleCopyTemplate = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Template copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const extractTemplateText = (content: string): string | null => {
    const match = content.match(/```[\s\S]*?```/);
    if (match) return match[0].replace(/```\w*/g, "").trim();
    const templateMatch = content.match(/\*\*FINAL TEMPLATE\*\*[\s\S]*/);
    if (templateMatch) return templateMatch[0].trim();
    return null;
  };

  const renderContent = (content: string) => {
    const parts = content.split(/(```[\s\S]*?```)/g);
    return parts.map((part, i) => {
      if (part.startsWith("```") && part.endsWith("```")) {
        const code = part.replace(/```\w*/g, "").trim();
        return (
          <div key={i} className="relative group my-2">
            <pre className="bg-muted/80 border rounded-lg p-3 text-sm overflow-x-auto whitespace-pre-wrap font-mono">
              {code}
            </pre>
            <Button
              size="icon"
              variant="ghost"
              className="absolute top-2 right-2 size-7 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={() => handleCopyTemplate(code)}
            >
              {copied ? (
                <Check className="size-3.5 text-green-500" />
              ) : (
                <ClipboardCopy className="size-3.5" />
              )}
            </Button>
          </div>
        );
      }
      const formatted = part
        .split(/(\*\*[^*]+\*\*)/g)
        .map((seg, j) => {
          if (seg.startsWith("**") && seg.endsWith("**")) {
            return (
              <strong key={j} className="font-semibold">
                {seg.slice(2, -2)}
              </strong>
            );
          }
          return seg;
        });
      return <span key={i}>{formatted}</span>;
    });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b shrink-0">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-sm">
            <Sparkles className="size-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">AI Template Builder</h1>
            <p className="text-sm text-muted-foreground">
              Describe your business and get a custom WhatsApp message template
            </p>
          </div>
        </div>
        {started && (
          <Button variant="outline" size="sm" onClick={handleReset}>
            <Wand2 className="size-4 mr-2" />
            Start Over
          </Button>
        )}
      </div>

      {/* Messages */}
      <ScrollArea ref={scrollRef} className="flex-1 px-6 py-4">
        {!started ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="flex flex-col items-center justify-center min-h-[400px] gap-8"
          >
            <div className="size-16 rounded-2xl bg-gradient-to-br from-violet-500/20 to-purple-600/20 border flex items-center justify-center">
              <MessageSquare className="size-8 text-violet-500" />
            </div>
            <div className="text-center max-w-md">
              <h2 className="text-xl font-semibold mb-2">
                What business problem do you want to solve?
              </h2>
              <p className="text-sm text-muted-foreground">
                Describe your business and messaging goal. The AI will ask a few
                questions to understand your needs, then generate a perfect
                WhatsApp template.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 max-w-lg">
              {suggestedProblems.map((problem, i) => (
                <Button
                  key={i}
                  variant="outline"
                  size="sm"
                  className="text-xs h-auto py-1.5 px-3 whitespace-normal text-left"
                  onClick={() => handleSuggested(problem)}
                >
                  {problem}
                </Button>
              ))}
            </div>
          </motion.div>
        ) : (
          <div className="space-y-4 max-w-3xl mx-auto">
            <AnimatePresence mode="popLayout">
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.3, ease: EASE }}
                  className={cn(
                    "flex gap-3",
                    msg.role === "user" ? "justify-end" : "justify-start",
                  )}
                >
                  {msg.role === "assistant" && (
                    <Avatar className="size-8 mt-0.5 shrink-0">
                      <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-xs">
                        <Bot className="size-4" />
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={cn(
                      "max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-tr-sm"
                        : "bg-muted/50 border rounded-tl-sm",
                      msg.content.includes("**FINAL TEMPLATE**") &&
                        msg.role === "assistant" &&
                        "border-violet-500/30 bg-violet-500/5",
                    )}
                  >
                    {renderContent(msg.content)}
                    {msg.content.includes("**FINAL TEMPLATE**") &&
                      msg.role === "assistant" && (
                        <div className="mt-3 pt-3 border-t border-violet-500/20">
                          <Button
                            size="sm"
                            variant="default"
                            className="w-full gap-2"
                            onClick={() => {
                              const text = extractTemplateText(msg.content);
                              if (text) handleCopyTemplate(text);
                            }}
                          >
                            {copied ? (
                              <>
                                <Check className="size-4" /> Copied
                              </>
                            ) : (
                              <>
                                <ClipboardCopy className="size-4" /> Copy Template
                              </>
                            )}
                          </Button>
                        </div>
                      )}
                  </div>
                  {msg.role === "user" && (
                    <Avatar className="size-8 mt-0.5 shrink-0">
                      <AvatarFallback className="bg-primary/10 text-primary text-xs">
                        <User className="size-4" />
                      </AvatarFallback>
                    </Avatar>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {loading && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3"
              >
                <Avatar className="size-8 mt-0.5 shrink-0">
                  <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-xs">
                    <Bot className="size-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-muted/50 border rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <Loader2 className="size-4 animate-spin text-violet-500" />
                    <span className="text-sm text-muted-foreground">Thinking...</span>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        )}
      </ScrollArea>

      {/* Input */}
      <div className="border-t shrink-0 px-6 py-4">
        <form onSubmit={handleSubmit} className="flex gap-3 max-w-3xl mx-auto">
          <div className="relative flex-1">
            <Input
              placeholder={
                isLastAiTemplate
                  ? "Ask for another template..."
                  : started
                    ? "Type your answer..."
                    : "Describe your business problem..."
              }
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              className="pr-10 h-11"
              autoFocus
            />
          </div>
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || loading}
            className="size-11 shrink-0"
          >
            {loading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
          </Button>
        </form>
        {started && !isLastAiTemplate && (
          <p className="text-xs text-muted-foreground text-center mt-2">
            The AI will only ask questions to understand your business — no
            chit-chat
          </p>
        )}
      </div>
    </div>
  );
}
