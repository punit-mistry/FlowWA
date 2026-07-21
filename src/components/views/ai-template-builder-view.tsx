"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Wand2,
  Send,
  Loader2,
  Bot,
  ClipboardCopy,
  Check,
  Sparkles,
  MessageSquare,
  MoreVertical,
  Smile,
  Paperclip,
  BookmarkPlus,
  Clock,
  Trash2,
  ArrowUpRight,
  History,
  X,
  Save,
  Edit3,
  PanelRightOpen,
  PanelRightClose,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

const EASE = [0.22, 1, 0.36, 1] as const;

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface SavedTemplate {
  id: string;
  name: string;
  message: string;
  variables: string[];
  industry?: string;
  purpose?: string;
  createdAt: string;
}

const suggestedProblems = [
  "I run a salon and want to remind customers about their appointments",
  "I own a restaurant and want to send promotional offers to regular customers",
  "I have an e-commerce store and need order update notifications",
  "My real estate agency needs to send property updates to clients",
  "I run a clinic and need appointment confirmation messages",
];

export function AITemplateBuilderView() {
  const router = useRouter();
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [historyOpen, setHistoryOpen] = React.useState(false);
  const [savedTemplates, setSavedTemplates] = React.useState<SavedTemplate[]>([]);
  const [loadingHistory, setLoadingHistory] = React.useState(false);
  const [saveOpen, setSaveOpen] = React.useState(false);
  const [pendingTemplate, setPendingTemplate] = React.useState<string | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editMessage, setEditMessage] = React.useState("");
  const [editIndustry, setEditIndustry] = React.useState("");
  const [editPurpose, setEditPurpose] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [copiedIndex, setCopiedIndex] = React.useState<number | null>(null);
  const bottomRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const scrollToBottom = () => bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  React.useEffect(() => { scrollToBottom(); }, [messages, loading]);

  const fetchTemplates = React.useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await fetch("/api/templates");
      if (res.ok) setSavedTemplates(await res.json());
    } catch {}
    setLoadingHistory(false);
  }, []);

  React.useEffect(() => { if (historyOpen) fetchTemplates(); }, [historyOpen, fetchTemplates]);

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
        const res = await fetch("/api/ai/template-builder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: updated.map(m => ({ role: m.role, content: m.content })) }),
        });
        const data = await res.json();
        if (!res.ok) { toast.error(data.error || "Failed"); setLoading(false); return; }

        setMessages(prev => [...prev, { role: "assistant", content: data.message.content }]);
      } catch (err: any) {
        toast.error(err?.message || "Network error");
      } finally {
        setLoading(false);
      }
    },
    [messages, loading],
  );

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); sendMessage(input); };
  const handleSuggested = (problem: string) => { sendMessage(problem); };

  const handleReset = () => {
    setMessages([]);
    setInput("");
    setStarted(false);
    setPendingTemplate(null);
  };

  const extractVars = (text: string): string[] => {
    const matches = [...text.matchAll(/\{\{(\w+)\}\}/g)];
    return [...new Set(matches.map(m => m[1]))];
  };

  const openSaveDialog = (content: string) => {
    const clean = content.replace(/```[\s\S]*?```/g, "").replace(/\*\*FINAL TEMPLATE\*\*/g, "").trim();
    const codeBlock = content.match(/```[\s\S]*?```/);
    const message = codeBlock ? codeBlock[0].replace(/```\w*/g, "").trim() : clean;
    const lines = content.split("\n").filter(l => l.includes("Industry") || l.includes("industry"));
    const industry = lines.length > 0 ? lines[0].split(":").pop()?.trim() || "" : "";

    setEditName(`Template #${savedTemplates.length + 1}`);
    setEditMessage(message);
    setEditIndustry(industry);
    setEditPurpose("");
    setPendingTemplate(message);
    setSaveOpen(true);
  };

  const handleSave = async () => {
    if (!editName.trim() || !editMessage.trim()) { toast.error("Name and message are required"); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          message: editMessage.trim(),
          variables: extractVars(editMessage),
          industry: editIndustry.trim() || null,
          purpose: editPurpose.trim() || null,
        }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      toast.success("Template saved!");
      setSaveOpen(false);
      fetchTemplates();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/templates/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      setSavedTemplates(prev => prev.filter(t => t.id !== id));
      toast.success("Template deleted");
    } catch {
      toast.error("Failed to delete");
    }
  };

  const useInCampaign = async (msg: string) => {
    try {
      await navigator.clipboard.writeText(msg);
      toast.success("Template copied! Open Bulk Messaging to paste it.", { duration: 4000 });
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(idx);
      toast.success("Copied!");
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const extractTemplateText = (content: string): string | null => {
    const match = content.match(/```[\s\S]*?```/);
    if (match) return match[0].replace(/```\w*/g, "").trim();
    const tMatch = content.match(/\*\*FINAL TEMPLATE\*\*[\s\S]*/);
    if (tMatch) return tMatch[0].trim();
    return null;
  };

  const getTime = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase();
  const timeAgo = (iso: string) => {
    const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return "just now";
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
  };

  const renderContent = (content: string) => {
    const parts = content.split(/(```[\s\S]*?```)/g);
    return parts.map((part, i) => {
      if (part.startsWith("```") && part.endsWith("```")) {
        const code = part.replace(/```\w*/g, "").trim();
        return (
          <div key={i} className="relative group my-1.5">
            <pre className="bg-black/10 dark:bg-white/10 rounded-lg p-2.5 text-xs overflow-x-auto whitespace-pre-wrap font-mono leading-relaxed">{code}</pre>
            <button onClick={() => handleCopy(code, i)} className="absolute top-1.5 right-1.5 size-6 rounded-md bg-background/80 hover:bg-background border flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              {copiedIndex === i ? <Check className="size-3" /> : <ClipboardCopy className="size-3" />}
            </button>
          </div>
        );
      }
      const formatted = part.split(/(\*\*[^*]+\*\*)/g).map((seg, j) =>
        seg.startsWith("**") && seg.endsWith("**")
          ? <strong key={j} className="font-semibold">{seg.slice(2, -2)}</strong>
          : seg
      );
      return <span key={i}>{formatted}</span>;
    });
  };

  const lastMsg = messages[messages.length - 1];
  const hasTemplate = lastMsg?.role === "assistant" && lastMsg.content.includes("**FINAL TEMPLATE**");

  return (
    <>
      <div className="flex h-full bg-[#efeae2] dark:bg-[#0b141a]">
        {/* Chat area */}
        <div className={cn("flex flex-col flex-1 min-w-0 relative", historyOpen && "hidden lg:flex")}>
          <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.06] pointer-events-none"
            style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")` }}
          />

          {/* Top bar */}
          <div className="relative shrink-0 bg-[#075e54] dark:bg-[#202c33] text-white px-4 py-2.5 flex items-center gap-3 z-10">
            <button onClick={() => setHistoryOpen(v => !v)} className="size-9 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors lg:hidden">
              <History className="size-5" />
            </button>
            <div className="size-9 rounded-full bg-[#1f7a6d] dark:bg-[#2a3942] flex items-center justify-center shrink-0">
              <Bot className="size-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[15px] font-medium leading-tight">AI Template Builder</div>
              <div className="text-[11px] text-white/70">{loading ? "typing..." : started ? "online" : "tap to start"}</div>
            </div>
            {hasTemplate && (
              <button onClick={() => openSaveDialog(lastMsg.content)} className="size-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors" title="Save template">
                <BookmarkPlus className="size-5" />
              </button>
            )}
            {started && (
              <button onClick={handleReset} className="size-9 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors" title="Start over">
                <Wand2 className="size-5" />
              </button>
            )}
            <button onClick={() => setHistoryOpen(v => !v)} className={cn("size-9 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors", historyOpen && "bg-white/15")} title="History">
              {historyOpen ? <PanelRightClose className="size-5" /> : <PanelRightOpen className="size-5" />}
            </button>
          </div>

          {/* Messages */}
          <div className="relative flex-1 overflow-y-auto px-3 py-2 space-y-1 scroll-thin">
            {!started ? (
              <div className="flex flex-col items-center justify-center min-h-full py-12 px-4">
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4, ease: EASE }} className="bg-white dark:bg-[#1f2c33] rounded-2xl shadow-lg border-0 p-6 max-w-md w-full text-center">
                  <div className="size-14 rounded-full bg-[#00a884] mx-auto flex items-center justify-center mb-4">
                    <MessageSquare className="size-7 text-white" />
                  </div>
                  <h2 className="text-lg font-semibold mb-1.5 text-[#111b21] dark:text-[#e9edef]">What business problem do you want to solve?</h2>
                  <p className="text-sm text-[#667781] dark:text-[#8696a0] mb-5 leading-relaxed">
                    Describe your business and messaging goal. The AI will ask a few questions to understand your needs, then generate a perfect WhatsApp template.
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {suggestedProblems.map((problem, i) => (
                      <button key={i} onClick={() => handleSuggested(problem)}
                        className="text-left text-sm px-3.5 py-2.5 rounded-xl bg-[#f0f2f5] dark:bg-[#2a3942] hover:bg-[#e9edef] dark:hover:bg-[#333f4a] text-[#111b21] dark:text-[#e9edef] transition-colors leading-snug">
                        {problem}
                      </button>
                    ))}
                  </div>
                </motion.div>
              </div>
            ) : (
              <>
                <div className="pt-2" />
                {messages.map((msg, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.2, ease: EASE }}
                    className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[85%] sm:max-w-[75%]")}>
                      <div className={cn(
                        "relative px-3 py-2 text-sm leading-relaxed shadow-sm",
                        msg.role === "user"
                          ? "bg-[#d9fdd3] dark:bg-[#005c4b] text-[#111b21] dark:text-[#e9edef] rounded-lg rounded-tr-sm"
                          : "bg-white dark:bg-[#202c33] text-[#111b21] dark:text-[#e9edef] rounded-lg rounded-tl-sm",
                        msg.content.includes("**FINAL TEMPLATE**") && msg.role === "assistant" && "ring-1 ring-[#00a884]/30"
                      )}>
                        {renderContent(msg.content)}
                        <div className={cn("text-[10px] text-right mt-1 -mb-0.5", msg.role === "user" ? "text-[#667781] dark:text-[#aebac1]" : "text-[#667781] dark:text-[#8696a0]")}>{getTime()}</div>
                      </div>
                      {msg.content.includes("**FINAL TEMPLATE**") && msg.role === "assistant" && (
                        <div className="mt-1 flex gap-2 pl-1">
                          <button onClick={() => { const t = extractTemplateText(msg.content); if (t) handleCopy(t, i); }}
                            className="flex items-center gap-1 text-xs text-[#00a884] hover:text-[#06cf9c] transition-colors font-medium">
                            {copiedIndex === i ? <><Check className="size-3.5" /> Copied</> : <><ClipboardCopy className="size-3.5" /> Copy</>}
                          </button>
                          <button onClick={() => openSaveDialog(msg.content)}
                            className="flex items-center gap-1 text-xs text-[#00a884] hover:text-[#06cf9c] transition-colors font-medium">
                            <Save className="size-3.5" /> Save
                          </button>
                          <button onClick={() => { const t = extractTemplateText(msg.content); if (t) useInCampaign(t); }}
                            className="flex items-center gap-1 text-xs text-[#00a884] hover:text-[#06cf9c] transition-colors font-medium">
                            <ArrowUpRight className="size-3.5" /> Use
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
                {loading && (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex justify-start">
                    <div className="bg-white dark:bg-[#202c33] rounded-lg rounded-tl-sm px-3 py-2.5 shadow-sm">
                      <div className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-[#8696a0] animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="size-2 rounded-full bg-[#8696a0] animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="size-2 rounded-full bg-[#8696a0] animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    </div>
                  </motion.div>
                )}
                <div ref={bottomRef} />
              </>
            )}
          </div>

          {/* Input */}
          <div className="relative shrink-0 bg-[#f0f2f5] dark:bg-[#202c33] px-3 py-2 z-10">
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <button type="button" className="size-10 rounded-full hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-center shrink-0 transition-colors">
                <Smile className="size-5 text-[#8696a0]" />
              </button>
              <div className="flex-1 relative">
                <input ref={inputRef}
                  placeholder={started ? "Type your answer..." : "Describe your business problem..."}
                  value={input} onChange={e => setInput(e.target.value)} disabled={loading}
                  className="w-full bg-white dark:bg-[#2a3942] text-[#111b21] dark:text-[#e9edef] placeholder:text-[#8696a0] rounded-lg px-3 py-2.5 text-sm outline-none border-0 focus:ring-0"
                  autoFocus />
              </div>
              <button type="button" className="size-10 rounded-full hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-center shrink-0 transition-colors">
                <Paperclip className="size-5 text-[#8696a0]" />
              </button>
              <button type="submit" disabled={!input.trim() || loading}
                className={cn("size-11 rounded-full flex items-center justify-center shrink-0 transition-colors",
                  input.trim() && !loading ? "bg-[#00a884] hover:bg-[#06cf9c] text-white" : "bg-[#e9edef] dark:bg-[#2a3942] text-[#8696a0] cursor-not-allowed")}>
                {loading ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
              </button>
            </form>
          </div>
        </div>

        {/* History panel */}
        <AnimatePresence>
          {historyOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 340, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: EASE }}
              className="border-l bg-white dark:bg-[#111b21] overflow-hidden shrink-0 hidden lg:block"
            >
              <div className="w-[340px] h-full flex flex-col">
                <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b">
                  <div className="flex items-center gap-2">
                    <History className="size-4 text-[#00a884]" />
                    <span className="font-semibold text-sm">Saved Templates</span>
                    <span className="text-[11px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">{savedTemplates.length}</span>
                  </div>
                  <button onClick={() => setHistoryOpen(false)} className="size-7 rounded-md hover:bg-muted flex items-center justify-center">
                    <X className="size-4" />
                  </button>
                </div>
                <ScrollArea className="flex-1">
                  {loadingHistory ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="size-5 animate-spin text-muted-foreground" />
                    </div>
                  ) : savedTemplates.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                      <div className="size-12 rounded-full bg-[#00a884]/10 flex items-center justify-center mb-3">
                        <BookmarkPlus className="size-6 text-[#00a884]" />
                      </div>
                      <p className="text-sm text-muted-foreground">No saved templates yet</p>
                      <p className="text-xs text-muted-foreground/70 mt-1">Generate a template and save it here</p>
                    </div>
                  ) : (
                    <div className="p-3 space-y-2">
                      {savedTemplates.map((t) => (
                        <div key={t.id} className="group rounded-xl border bg-card hover:bg-accent/50 transition-colors p-3.5">
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <h3 className="text-sm font-semibold truncate">{t.name}</h3>
                            <button onClick={() => handleDelete(t.id)}
                              className="size-7 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive flex items-center justify-center shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-2">{t.message}</p>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                              <Clock className="size-3" />
                              {timeAgo(t.createdAt)}
                              {t.variables.length > 0 && (
                                <span className="bg-muted px-1.5 py-0.5 rounded">{t.variables.length} vars</span>
                              )}
                            </div>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => handleCopy(t.message, -1)}
                                className="size-6 rounded bg-[#00a884]/10 hover:bg-[#00a884]/20 text-[#00a884] flex items-center justify-center" title="Copy">
                                <ClipboardCopy className="size-3" />
                              </button>
                              <button onClick={() => useInCampaign(t.message)}
                                className="size-6 rounded bg-[#00a884]/10 hover:bg-[#00a884]/20 text-[#00a884] flex items-center justify-center" title="Use in campaign">
                                <ArrowUpRight className="size-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile history sheet */}
      <AnimatePresence>
        {historyOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 lg:hidden"
            onClick={() => setHistoryOpen(false)}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.25, ease: EASE }}
              className="absolute right-0 top-0 bottom-0 w-[85vw] max-w-sm bg-white dark:bg-[#111b21] shadow-xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="h-full flex flex-col">
                <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b">
                  <div className="flex items-center gap-2">
                    <History className="size-4 text-[#00a884]" />
                    <span className="font-semibold text-sm">Saved Templates</span>
                    <span className="text-[11px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">{savedTemplates.length}</span>
                  </div>
                  <button onClick={() => setHistoryOpen(false)} className="size-7 rounded-md hover:bg-muted flex items-center justify-center">
                    <X className="size-4" />
                  </button>
                </div>
                <ScrollArea className="flex-1">
                  {loadingHistory ? (
                    <div className="flex items-center justify-center py-12"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
                  ) : savedTemplates.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                      <div className="size-12 rounded-full bg-[#00a884]/10 flex items-center justify-center mb-3">
                        <BookmarkPlus className="size-6 text-[#00a884]" />
                      </div>
                      <p className="text-sm text-muted-foreground">No saved templates yet</p>
                      <p className="text-xs text-muted-foreground/70 mt-1">Generate a template and save it here</p>
                    </div>
                  ) : (
                    <div className="p-3 space-y-2">
                      {savedTemplates.map((t) => (
                        <div key={t.id} className="rounded-xl border bg-card p-3.5">
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <h3 className="text-sm font-semibold truncate">{t.name}</h3>
                            <button onClick={() => handleDelete(t.id)} className="size-7 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive flex items-center justify-center shrink-0"><Trash2 className="size-3.5" /></button>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-2">{t.message}</p>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                              <Clock className="size-3" />{timeAgo(t.createdAt)}
                              {t.variables.length > 0 && <span className="bg-muted px-1.5 py-0.5 rounded">{t.variables.length} vars</span>}
                            </div>
                            <div className="flex gap-1">
                              <button onClick={() => handleCopy(t.message, -1)} className="size-6 rounded bg-[#00a884]/10 hover:bg-[#00a884]/20 text-[#00a884] flex items-center justify-center"><ClipboardCopy className="size-3" /></button>
                              <button onClick={() => useInCampaign(t.message)} className="size-6 rounded bg-[#00a884]/10 hover:bg-[#00a884]/20 text-[#00a884] flex items-center justify-center"><ArrowUpRight className="size-3" /></button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Save dialog */}
      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Save className="size-4 text-[#00a884]" />
              Save Template
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Template name</label>
              <Input value={editName} onChange={e => setEditName(e.target.value)} placeholder="e.g. Salon Appointment Reminder" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Message template</label>
              <Textarea value={editMessage} onChange={e => setEditMessage(e.target.value)} rows={8} className="font-mono text-sm" placeholder="Template content..." />
              {extractVars(editMessage).length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {extractVars(editMessage).map(v => (
                    <span key={v} className="text-[10px] bg-[#00a884]/10 text-[#00a884] px-1.5 py-0.5 rounded-full font-mono">{`{{${v}}}`}</span>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Industry (optional)</label>
                <Input value={editIndustry} onChange={e => setEditIndustry(e.target.value)} placeholder="e.g. Salon, Restaurant" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Purpose (optional)</label>
                <Input value={editPurpose} onChange={e => setEditPurpose(e.target.value)} placeholder="e.g. Promotion, Reminder" />
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setSaveOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin mr-2" /> : <Save className="size-4 mr-2" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
