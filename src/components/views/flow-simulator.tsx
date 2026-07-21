"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import {
  Send, Bot, User, Play, RotateCcw, CheckCircle2, CircleDot,
  Ticket as TicketIcon, Loader2, Zap, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/*  Types matching the flow graph stored in the DB                     */
/* ------------------------------------------------------------------ */
interface FlowNodeData {
  type: string; // start | message | input | choice | raiseTicket | condition | delay | end
  label: string;
  actionType?: string; // create_ticket | assign_agent | etc.
  config: Record<string, any>;
}
interface FlowNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: FlowNodeData;
}
interface FlowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  label?: string;
  animated?: boolean;
}
interface FlowTrigger {
  type: string;
  match?: string;
  matchMode?: string;
}

interface ChatMessage {
  id: string;
  role: "bot" | "user";
  text: string;
  kind?: string; // the node kind that produced this
  nodeId?: string;
  timestamp: number;
}

/* ------------------------------------------------------------------ */
/*  Variable interpolation                                            */
/* ------------------------------------------------------------------ */
function interpolate(text: string, vars: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
}

/* ------------------------------------------------------------------ */
/*  Flow executor                                                     */
/* ------------------------------------------------------------------ */
export function FlowSimulator({
  open,
  onOpenChange,
  nodes,
  edges,
  trigger,
  flowName,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  nodes: FlowNode[];
  edges: FlowEdge[];
  trigger: FlowTrigger;
  flowName: string;
}) {
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [waiting, setWaiting] = React.useState(false);
  const [typing, setTyping] = React.useState(false);
  const [activeNodeId, setActiveNodeId] = React.useState<string | null>(null);
  const [vars, setVars] = React.useState<Record<string, string>>({});
  const [finished, setFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  // Build lookup maps
  const nodeMap = React.useMemo(() => {
    const m = new Map<string, FlowNode>();
    nodes.forEach((n) => m.set(n.id, n));
    return m;
  }, [nodes]);

  const edgesFrom = React.useMemo(() => {
    const m = new Map<string, FlowEdge[]>();
    edges.forEach((e) => {
      const arr = m.get(e.source) ?? [];
      arr.push(e);
      m.set(e.source, arr);
    });
    return m;
  }, [edges]);

  const startNode = React.useMemo(
    () => nodes.find((n) => n.data.type === "start") ?? nodes[0],
    [nodes],
  );

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typing]);

  // Push a bot message with typing indicator
  const pushBotMessage = React.useCallback(async (text: string, nodeId?: string, kind?: string) => {
    setTyping(true);
    await new Promise((r) => setTimeout(r, 700 + Math.min(text.length * 12, 1200)));
    setTyping(false);
    setMessages((prev) => [...prev, {
      id: `m${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: "bot",
      text,
      nodeId,
      kind,
      timestamp: Date.now(),
    }]);
  }, []);

  // Execute the flow starting from a node. Uses a ref so the start-effect can
  // call it without it being a dependency (avoids re-running on every var change).
  const executeFromRef = React.useRef<(nodeId: string) => Promise<void>>(async () => {});
  const varsRef = React.useRef<Record<string, string>>({});

  React.useEffect(() => {
    varsRef.current = vars;
  }, [vars]);

  const executeFrom = React.useCallback(async (nodeId: string) => {
    const node = nodeMap.get(nodeId);
    if (!node) { setFinished(true); return; }
    setActiveNodeId(nodeId);
    const type = node.data.type;
    const config = node.data.config ?? {};
    const v = varsRef.current;

    if (type === "start") {
      const next = edgesFrom.get(nodeId)?.[0]?.target;
      if (next) executeFromRef.current(next);
      else setFinished(true);
      return;
    }

    if (type === "message") {
      const text = interpolate(String(config.text ?? ""), v);
      await pushBotMessage(text, nodeId, type);
      const next = edgesFrom.get(nodeId)?.[0]?.target;
      if (next) executeFromRef.current(next);
      else setFinished(true);
      return;
    }

    if (type === "input" || type === "question") {
      const text = interpolate(String(config.text ?? ""), v);
      await pushBotMessage(text, nodeId, type);
      setWaiting(true);
      return;
    }

    if (type === "choice") {
      const text = interpolate(String(config.text ?? node.data.label ?? ""), v);
      const options: any[] = config.options ?? [];
      const optsText = options.map((o: any, i: number) => {
        if (typeof o === "string") return `${i + 1}. ${o}`;
        return `${o.value ?? i + 1}. ${o.label ?? o}`;
      }).join("\n");
      await pushBotMessage(optsText ? `${text}\n\n${optsText}` : text, nodeId, type);
      setWaiting(true);
      return;
    }

    if (type === "raiseTicket") {
      const ticketId = `TKT-${String(Math.floor(Math.random() * 900000) + 100000)}`;
      const newVars = { ...v, ticket_id: ticketId };
      varsRef.current = newVars;
      setVars(newVars);
      await pushBotMessage(`🎫 Creating ticket…`, nodeId, type);
      await new Promise((r) => setTimeout(r, 800));
      const next = edgesFrom.get(nodeId)?.[0]?.target;
      if (next) executeFromRef.current(next);
      else setFinished(true);
      return;
    }

    if (type === "delay") {
      const ms = Number(config.value ?? config.duration ?? 1000) * (config.unit === "minutes" ? 60000 : config.unit === "hours" ? 3600000 : 1000);
      setTyping(true);
      await new Promise((r) => setTimeout(r, Math.min(ms, 2000)));
      setTyping(false);
      const next = edgesFrom.get(nodeId)?.[0]?.target;
      if (next) executeFromRef.current(next);
      else setFinished(true);
      return;
    }

    if (type === "condition") {
      const varValue = v[config.variable ?? ""] ?? "";
      const targetValue = String(config.value ?? "");
      const operator = config.operator ?? "equals";
      let match = false;
      switch (operator) {
        case "equals": match = varValue === targetValue; break;
        case "not_equals": match = varValue !== targetValue; break;
        case "contains": match = varValue.includes(targetValue); break;
        case "gt": match = Number(varValue) > Number(targetValue); break;
        case "gte": match = Number(varValue) >= Number(targetValue); break;
        case "lt": match = Number(varValue) < Number(targetValue); break;
        case "lte": match = Number(varValue) <= Number(targetValue); break;
      }
      const outEdges = edgesFrom.get(nodeId) ?? [];
      const trueEdge = outEdges.find((e) => e.sourceHandle === "true" || (!e.sourceHandle && e.label !== "else"));
      const falseEdge = outEdges.find((e) => e.sourceHandle === "false" || e.label === "else");
      const next = match ? (trueEdge?.target ?? falseEdge?.target) : (falseEdge?.target ?? trueEdge?.target);
      if (next) executeFromRef.current(next);
      else setFinished(true);
      return;
    }

    if (type === "saveVar" || type === "updateVar") {
      const rawValue = String(config.value ?? "");
      const name = config.name ?? "";
      v[name] = interpolate(rawValue, v);
      const next = edgesFrom.get(nodeId)?.[0]?.target;
      if (next) executeFromRef.current(next);
      else setFinished(true);
      return;
    }

    if (type === "notifyAdmin") {
      await pushBotMessage(`🔔 ${interpolate(String(config.message ?? ""), v)}`, nodeId, type);
      const next = edgesFrom.get(nodeId)?.[0]?.target;
      if (next) executeFromRef.current(next);
      else setFinished(true);
      return;
    }

    if (type === "location") {
      await pushBotMessage(`📍 Location: ${config.name ?? ""} (${config.lat}, ${config.lng})`, nodeId, type);
      const next = edgesFrom.get(nodeId)?.[0]?.target;
      if (next) executeFromRef.current(next);
      else setFinished(true);
      return;
    }

    if (type === "end") {
      setFinished(true);
      return;
    }

    const next = edgesFrom.get(nodeId)?.[0]?.target;
    if (next) executeFromRef.current(next);
    else setFinished(true);
  }, [nodeMap, edgesFrom, pushBotMessage]);

  React.useEffect(() => {
    executeFromRef.current = executeFrom;
  }, [executeFrom]);

  // Reset when opened
  React.useEffect(() => {
    if (open) {
      setMessages([]);
      setVars({});
      varsRef.current = {};
      setFinished(false);
      setStarted(false);
      setWaiting(false);
      setTyping(false);
      setActiveNodeId(null);
    }
  }, [open]);

  // Start the flow when opened
  React.useEffect(() => {
    if (open && !started && startNode) {
      setStarted(true);
      const triggerMsg: ChatMessage = {
        id: `m${Date.now()}-trigger`,
        role: "user",
        text: trigger?.match?.split(",")[0] ?? "hi",
        timestamp: Date.now(),
      };
      setMessages([triggerMsg]);
      const id = startNode.id;
      setTimeout(() => executeFromRef.current(id), 800);
    }
  }, [open, started, startNode, trigger]);

  // Handle user input when waiting
  const handleSend = async () => {
    if (!input.trim() || !waiting) return;
    const userText = input.trim();
    setInput("");
    setWaiting(false);

    // Push user message
    setMessages((prev) => [...prev, {
      id: `m${Date.now()}-u`,
      role: "user",
      text: userText,
      timestamp: Date.now(),
    }]);

    // Find the current node (the one we're waiting on)
    const node = activeNodeId ? nodeMap.get(activeNodeId) : null;
    if (!node) return;
    const type = node.data.type;
    const config = node.data.config ?? {};

    if (type === "input" || type === "question") {
      // Save the reply to a variable
      const varName = config.variable ?? "input";
      const newVars = { ...varsRef.current, [varName]: userText };
      varsRef.current = newVars;
      setVars(newVars);
      await new Promise((r) => setTimeout(r, 400));
      const next = edgesFrom.get(activeNodeId!)?.[0]?.target;
      if (next) executeFromRef.current(next);
      else setFinished(true);
      return;
    }

    if (type === "choice") {
      // Find matching option
      const options: any[] = config.options ?? [];
      const userLower = userText.toLowerCase();
      const match = options.find((o: any) => {
        const optLabel = typeof o === "string" ? o : o.label ?? o.value ?? o;
        const optNum = options.indexOf(o) + 1;
        return userText === String(optNum) || optLabel.toLowerCase() === userLower;
      });
      const next = edgesFrom.get(activeNodeId!)?.[0]?.target;
      await new Promise((r) => setTimeout(r, 400));
      if (next) executeFromRef.current(next);
      else setFinished(true);
      return;
    }
  };

  const handleRestart = () => {
    setMessages([]);
    setVars({});
    setFinished(false);
    setStarted(false);
    setWaiting(false);
    setTyping(false);
    setActiveNodeId(null);
    setTimeout(() => {
      setStarted(true);
      setMessages([{
        id: `m${Date.now()}-trigger`,
        role: "user",
        text: trigger?.match?.split(",")[0] ?? "hi",
        timestamp: Date.now(),
      }]);
      if (startNode) setTimeout(() => executeFrom(startNode.id), 800);
    }, 200);
  };

  const activeNode = activeNodeId ? nodeMap.get(activeNodeId) : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md p-0 flex flex-col" side="right">
        {/* Header */}
        <SheetHeader className="px-4 py-3 border-b border-border bg-gradient-to-r from-emerald-600 to-teal-600 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 grid place-items-center backdrop-blur">
              <Bot className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <SheetTitle className="text-white text-sm font-semibold truncate">{flowName}</SheetTitle>
              <SheetDescription className="text-white/80 text-xs flex items-center gap-1.5">
                {finished ? (
                  <><CheckCircle2 className="w-3 h-3" /> Conversation ended</>
                ) : typing ? (
                  <><span className="flex gap-0.5"><span className="w-1 h-1 rounded-full bg-white animate-bounce" style={{ animationDelay: "0ms" }} /><span className="w-1 h-1 rounded-full bg-white animate-bounce" style={{ animationDelay: "150ms" }} /><span className="w-1 h-1 rounded-full bg-white animate-bounce" style={{ animationDelay: "300ms" }} /></span> typing…</>
                ) : waiting ? (
                  <><CircleDot className="w-3 h-3" /> Waiting for your reply</>
                ) : (
                  <><span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-white" /></span> Bot online</>
                )}
              </SheetDescription>
            </div>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-white hover:bg-white/20" onClick={handleRestart}>
              <RotateCcw className="w-4 h-4" />
            </Button>
          </div>
          {activeNode && !finished && (
            <div className="mt-1.5 text-[10px] text-white/70 flex items-center gap-1">
              <Zap className="w-2.5 h-2.5" /> Node: <span className="font-mono font-semibold text-white/90">{activeNode.data.label}</span>
            </div>
          )}
        </SheetHeader>

        {/* Chat area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto scroll-thin p-4 space-y-3 bg-[#0b141a] dark:bg-[#0b141a] bg-[#efeae2]">
          {/* System notice */}
          <div className="flex justify-center">
            <div className="text-[10px] text-center text-amber-900 dark:text-amber-200/70 bg-amber-100 dark:bg-amber-500/10 rounded-lg px-3 py-1.5 max-w-[85%]">
              🧪 <strong>Simulator mode</strong> — this is a test run of your flow. Messages are not sent to real WhatsApp.
            </div>
          </div>

          {messages.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}
            >
              <div className={cn(
                "max-w-[80%] rounded-2xl px-3 py-2 shadow-sm whitespace-pre-wrap break-words",
                m.role === "user"
                  ? "bg-[#005c4b] text-white rounded-br-sm"
                  : "bg-white dark:bg-[#1f2c33] text-foreground rounded-bl-sm",
              )}>
                {m.role === "bot" && m.kind && (
                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1">
                    <TicketIcon className="w-3 h-3 text-amber-500" />
                    {m.kind}
                  </div>
                )}
                <div className="text-sm leading-relaxed">{m.text}</div>
                <div className={cn(
                  "text-[9px] mt-0.5 text-right",
                  m.role === "user" ? "text-emerald-200/70" : "text-muted-foreground",
                )}>
                  {new Date(m.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                  {m.role === "user" && " ✓✓"}
                </div>
              </div>
            </motion.div>
          ))}

          {/* Typing indicator */}
          <AnimatePresence>
            {typing && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex justify-start"
              >
                <div className="bg-white dark:bg-[#1f2c33] rounded-2xl rounded-bl-sm px-3 py-2.5 shadow-sm">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Finished state */}
          {finished && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex justify-center mt-4"
            >
              <div className="flex flex-col items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-5 py-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">Flow completed</span>
                <Button size="sm" variant="outline" className="h-7 text-xs mt-1" onClick={handleRestart}>
                  <RotateCcw className="w-3 h-3 mr-1" /> Run again
                </Button>
              </div>
            </motion.div>
          )}
        </div>

        {/* Variables debug panel */}
        {Object.keys(vars).length > 0 && (
          <div className="shrink-0 border-t border-border bg-muted/30 px-3 py-2 max-h-24 overflow-y-auto scroll-thin">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">Captured variables</div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(vars).map(([k, v]) => (
                <Badge key={k} variant="secondary" className="text-[10px] font-mono gap-1 bg-primary/10 text-primary">
                  {k} = <span className="font-normal text-foreground">{v}</span>
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="shrink-0 border-t border-border bg-background p-3 flex items-center gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
            placeholder={waiting ? "Type your reply…" : finished ? "Conversation ended" : "Bot is thinking…"}
            disabled={!waiting}
            className="flex-1"
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!waiting || !input.trim()}
            className="bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
