"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion, useInView, useScroll, useTransform, AnimatePresence } from "framer-motion";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FlowWAIcon } from "@/components/flowwa-logo";
import {
  ArrowRight, Send, Workflow, Users, Ticket, Smartphone, BarChart3,
  Zap, MessageSquare, Shield, Globe, CheckCircle2, Star, ChevronRight,
  Play, Sparkles, type LucideIcon,
} from "lucide-react";

const EASE = [0.22, 1, 0.36, 1] as const;

function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = React.useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 28 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function useCountUp(target: number, duration = 1800) {
  const [val, setVal] = React.useState(0);
  const ref = React.useRef(null);
  const inView = useInView(ref, { once: true });
  React.useEffect(() => {
    if (!inView) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(target * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, target, duration]);
  return { val, ref };
}

/* ========================================================================== */
/*  NAV                                                                        */
/* ========================================================================== */
function Nav() {
  const router = useRouter();
  const [scrolled, setScrolled] = React.useState(false);
  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header className={cn("fixed top-0 inset-x-0 z-50 transition-all duration-300", scrolled ? "py-2" : "py-4")}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <nav className={cn("flex items-center justify-between rounded-2xl px-4 sm:px-5 py-2.5 transition-all duration-300", scrolled ? "glass border border-border shadow-lg shadow-black/5" : "border border-transparent")}>
          <button onClick={() => router.push("/")} className="flex items-center gap-2.5 group">
            <FlowWAIcon className="w-8 h-8 transition-transform group-hover:scale-105" />
            <span className="font-semibold text-[17px] tracking-tight">FlowWA</span>
          </button>
          <div className="hidden md:flex items-center gap-7 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#how" className="hover:text-foreground transition-colors">How it works</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
            <a href="#faq" className="hover:text-foreground transition-colors">FAQ</a>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="hidden sm:flex" onClick={() => router.push("/login")}>
              Sign in
            </Button>
            <Button size="sm" className="gap-1.5" onClick={() => router.push("/signup")}>
              Launch app <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </nav>
      </div>
    </header>
  );
}

/* ========================================================================== */
/*  HERO — animated SVG flow tracking diagram                                  */
/* ========================================================================== */
function Hero() {
  const router = useRouter();
  const { scrollY } = useScroll();
  const yOrbs = useTransform(scrollY, [0, 600], [0, 120]);

  return (
    <section className="relative min-h-screen flex items-center pt-32 pb-20 overflow-hidden">
      {/* Background grid + orbs */}
      <div className="absolute inset-0 bg-grid pointer-events-none" />
      <motion.div style={{ y: yOrbs }} className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 -left-20 w-[420px] h-[420px] rounded-full bg-primary/20 blur-[100px] animate-drift" />
        <div className="absolute top-40 right-0 w-[380px] h-[380px] rounded-full bg-chart-3/15 blur-[100px] animate-drift" style={{ animationDelay: "-6s" }} />
        <div className="absolute bottom-0 left-1/3 w-[320px] h-[320px] rounded-full bg-chart-4/12 blur-[90px] animate-drift" style={{ animationDelay: "-12s" }} />
      </motion.div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 w-full">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          {/* Left: copy */}
          <div>
            <Reveal>
              <Badge variant="secondary" className="mb-5 gap-1.5 bg-primary/10 text-primary border-primary/20 px-3 py-1">
                <Sparkles className="w-3 h-3" />
                Powered by whatsapp-web.js
                <span className="mx-1 text-muted-foreground">·</span>
                v2.4
              </Badge>
            </Reveal>
            <Reveal delay={0.06}>
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.02] text-balance">
                Build. Automate.{" "}
                <span className="text-gradient">Broadcast.</span>
              </h1>
            </Reveal>
            <Reveal delay={0.12}>
              <p className="mt-6 text-lg text-muted-foreground max-w-xl text-balance leading-relaxed">
                Turn your WhatsApp number into a smart automation platform. Scan a QR, broadcast to thousands, build visual bot flows, manage conversations, and scale customer communication — all from one polished dashboard.
              </p>
            </Reveal>
            <Reveal delay={0.18}>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Button size="lg" className="gap-2 text-base h-12 px-6" onClick={() => router.push("/dashboard")}>
                  Start free <ArrowRight className="w-4 h-4" />
                </Button>
                <Button size="lg" variant="outline" className="gap-2 text-base h-12 px-6" onClick={() => router.push("/dashboard")}>
                  <Play className="w-4 h-4" /> Live demo
                </Button>
              </div>
            </Reveal>
            <Reveal delay={0.24}>
              <div className="mt-8 flex items-center gap-5 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-primary" /> No credit card</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-primary" /> 14-day trial</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-primary" /> Cancel anytime</span>
              </div>
            </Reveal>
          </div>

          {/* Right: animated SVG flow diagram */}
          <Reveal delay={0.2} className="relative">
            <HeroFlowDiagram />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function HeroFlowDiagram() {
  return (
    <div className="relative aspect-square max-w-[560px] mx-auto">
      {/* Rotating ring backdrop */}
      <svg viewBox="0 0 560 560" className="absolute inset-0 w-full h-full animate-spin-slow opacity-30">
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--primary)" />
            <stop offset="100%" stopColor="var(--chart-3)" />
          </linearGradient>
        </defs>
        <circle cx="280" cy="280" r="240" fill="none" stroke="url(#ringGrad)" strokeWidth="1" strokeDasharray="4 8" />
        <circle cx="280" cy="280" r="190" fill="none" stroke="url(#ringGrad)" strokeWidth="1" strokeDasharray="2 10" opacity="0.6" />
      </svg>

      {/* Main flow SVG */}
      <svg viewBox="0 0 560 560" className="relative w-full h-full">
        <defs>
          <linearGradient id="flowGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--primary)" />
            <stop offset="100%" stopColor="var(--chart-3)" />
          </linearGradient>
          <linearGradient id="bubGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--primary)" />
            <stop offset="100%" stopColor="var(--chart-2)" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* Connecting flow paths with animated dashes */}
        <path d="M 140 180 C 200 180, 220 280, 280 280" fill="none" stroke="url(#flowGrad)" strokeWidth="2.5" className="flow-dash" />
        <path d="M 280 280 C 340 280, 360 180, 420 180" fill="none" stroke="url(#flowGrad)" strokeWidth="2.5" className="flow-dash" style={{ animationDelay: "-4s" }} />
        <path d="M 280 280 C 340 280, 360 400, 420 400" fill="none" stroke="url(#flowGrad)" strokeWidth="2.5" className="flow-dash" style={{ animationDelay: "-8s" }} />
        <path d="M 140 400 C 200 400, 220 300, 280 280" fill="none" stroke="url(#flowGrad)" strokeWidth="2.5" className="flow-dash" style={{ animationDelay: "-12s" }} />

        {/* Moving dots along paths */}
        <circle r="5" fill="var(--primary)" filter="url(#glow)">
          <animateMotion dur="4s" repeatCount="indefinite" path="M 140 180 C 200 180, 220 280, 280 280" />
        </circle>
        <circle r="5" fill="var(--chart-3)" filter="url(#glow)">
          <animateMotion dur="4s" repeatCount="indefinite" path="M 280 280 C 340 280, 360 180, 420 180" />
        </circle>
        <circle r="5" fill="var(--chart-4)" filter="url(#glow)">
          <animateMotion dur="5s" repeatCount="indefinite" path="M 280 280 C 340 280, 360 400, 420 400" />
        </circle>

        {/* Nodes */}
        <FlowNode x={140} y={180} label="Trigger" sub="Keyword" color="var(--primary)" icon="zap" />
        <FlowNode x={420} y={180} label="Message" sub="Welcome 👋" color="var(--chart-3)" icon="msg" />
        <FlowNode x={140} y={400} label="Capture" sub="Save var" color="var(--chart-4)" icon="db" />
        <FlowNode x={420} y={400} label="Action" sub="Create ticket" color="var(--chart-5)" icon="ticket" />

        {/* Center hub */}
        <g>
          <circle cx="280" cy="280" r="46" fill="var(--background)" stroke="url(#flowGrad)" strokeWidth="2" />
          <circle cx="280" cy="280" r="46" fill="url(#bubGrad)" opacity="0.12" />
          <circle cx="280" cy="280" r="46" fill="none" stroke="var(--primary)" strokeWidth="1" opacity="0.4">
            <animate attributeName="r" values="46;58;46" dur="3s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.4;0;0.4" dur="3s" repeatCount="indefinite" />
          </circle>
          <text x="280" y="276" textAnchor="middle" className="fill-foreground" style={{ fontSize: 20, fontWeight: 600 }}>Flow</text>
          <text x="280" y="294" textAnchor="middle" className="fill-muted-foreground" style={{ fontSize: 10 }}>Engine</text>
        </g>
      </svg>

      {/* Floating WhatsApp bubbles */}
      <FloatingBubble className="top-2 right-8" delay={0} text="Hi! I need help 🙏" />
      <FloatingBubble className="bottom-12 left-0" delay={1.5} text="Ticket #112 created ✅" outbound />
      <FloatingBubble className="top-1/2 -right-2" delay={3} text="Broadcast sent to 5,420" outbound />
    </div>
  );
}

function FlowNode({ x, y, label, sub, color, icon }: { x: number; y: number; label: string; sub: string; color: string; icon: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r="38" fill="var(--background)" stroke={color} strokeWidth="2" />
      <circle cx={x} cy={y} r="38" fill={color} opacity="0.1" />
      <circle cx={x} cy={y - 10} r="9" fill={color} opacity="0.9" />
      <text x={x} y={y + 14} textAnchor="middle" className="fill-foreground" style={{ fontSize: 11, fontWeight: 600 }}>{label}</text>
      <text x={x} y={y + 26} textAnchor="middle" className="fill-muted-foreground" style={{ fontSize: 9 }}>{sub}</text>
    </g>
  );
}

function FloatingBubble({ className, delay, text, outbound }: { className?: string; delay: number; text: string; outbound?: boolean }) {
  return (
    <div className={cn("absolute animate-float-y", className)} style={{ animationDelay: `${delay}s` }}>
      <div className={cn("rounded-2xl px-3 py-2 text-xs font-medium shadow-lg max-w-[180px]", outbound ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-card border border-border rounded-bl-sm")}>
        {text}
      </div>
    </div>
  );
}

/* ========================================================================== */
/*  LOGOS marquee                                                              */
/* ========================================================================== */
function Logos() {
  const names = ["Acme Corp", "Globex", "Initech", "Umbrella", "Hooli", "Stark Industries", "Wayne Ent.", "Soylent", "Cyberdyne", "Massive Dynamic"];
  return (
    <section className="py-12 border-y border-border bg-muted/20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p className="text-center text-xs font-medium uppercase tracking-wider text-muted-foreground mb-7">
          Powering automation for 2,400+ teams worldwide
        </p>
        <div className="relative overflow-hidden" style={{ maskImage: "linear-gradient(to right, transparent, black 12%, black 88%, transparent)", WebkitMaskImage: "linear-gradient(to right, transparent, black 12%, black 88%, transparent)" }}>
          <div className="flex gap-12 animate-marquee w-max">
            {[...names, ...names].map((n, i) => (
              <span key={i} className="text-lg font-semibold text-muted-foreground/50 whitespace-nowrap tracking-tight">{n}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ========================================================================== */
/*  STATS                                                                      */
/* ========================================================================== */
function Stats() {
  const stats = [
    { label: "Messages delivered", value: 184000000, suffix: "+", format: "m" },
    { label: "Active workspaces", value: 2400, suffix: "+", format: "k" },
    { label: "Flows executed", value: 8900000, suffix: "+", format: "m" },
    { label: "Avg. delivery rate", value: 99.6, suffix: "%", format: "f" },
  ];
  return (
    <section className="py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((s, i) => <StatCard key={s.label} {...s} delay={i * 0.08} />)}
        </div>
      </div>
    </section>
  );
}

function StatCard({ label, value, suffix, format, delay }: { label: string; value: number; suffix: string; format: string; delay: number }) {
  const { val, ref } = useCountUp(value);
  const display = format === "m" ? `${(val / 1_000_000).toFixed(val >= value ? 0 : 1)}M`
    : format === "k" ? `${(val / 1000).toFixed(val >= value ? 0 : 1)}K`
    : format === "f" ? val.toFixed(1) : Math.round(val).toString();
  return (
    <Reveal delay={delay}>
      <div ref={ref} className="text-center sm:text-left">
        <div className="text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums text-gradient">{display}{suffix}</div>
        <div className="text-sm text-muted-foreground mt-1">{label}</div>
      </div>
    </Reveal>
  );
}

/* ========================================================================== */
/*  FEATURES                                                                   */
/* ========================================================================== */
const FEATURES: { icon: LucideIcon; title: string; desc: string; color: string }[] = [
  { icon: Send, title: "Bulk Broadcasting", desc: "Paste numbers or upload CSV. Rich composer with variables, attachments, and a live WhatsApp preview. Queue thousands with smart delays.", color: "text-emerald-500 bg-emerald-500/10" },
  { icon: Workflow, title: "Visual Flow Studio", desc: "Drag-and-drop bot builder with 24 node types. Triggers, conditions, webhooks, API calls — build any conversation visually.", color: "text-teal-500 bg-teal-500/10" },
  { icon: MessageSquare, title: "Unified Inbox", desc: "WhatsApp-style 3-pane inbox. Pinned, assigned, internal notes, typing indicators, read receipts, media previews.", color: "text-amber-500 bg-amber-500/10" },
  { icon: Ticket, title: "Ticket Management", desc: "Drag-and-drop Kanban. Priorities, categories, assignment, history timeline, SLA tracking. Auto-create from flows.", color: "text-violet-500 bg-violet-500/10" },
  { icon: Users, title: "Contacts CRM", desc: "Tags, segments, custom fields, import/export. Duplicate detection, opt-out management, smart segmentation.", color: "text-rose-500 bg-rose-500/10" },
  { icon: BarChart3, title: "Deep Analytics", desc: "Campaign funnels, flow usage, reply times, drop-off analysis, agent performance, keyword heatmaps.", color: "text-cyan-500 bg-cyan-500/10" },
  { icon: Smartphone, title: "Multi-Session", desc: "Connect unlimited WhatsApp numbers. LocalAuth persistence, auto-reconnect, session health monitoring.", color: "text-lime-500 bg-lime-500/10" },
  { icon: Shield, title: "Enterprise Security", desc: "JWT auth, role-based access, audit logs, rate limiting, input validation, webhook signing.", color: "text-orange-500 bg-orange-500/10" },
];

function Features() {
  return (
    <section id="features" className="py-24 relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal className="text-center max-w-2xl mx-auto mb-14">
          <Badge variant="secondary" className="mb-4 bg-primary/10 text-primary border-primary/20">Everything you need</Badge>
          <h2 className="text-4xl sm:text-5xl font-semibold tracking-tight text-balance">
            One platform to{" "}
            <span className="text-gradient">automate all of WhatsApp</span>
          </h2>
          <p className="mt-4 text-muted-foreground text-lg">
            From bulk campaigns to sophisticated visual flows, FlowWA combines ManyChat, Intercom, n8n, and HubSpot into one polished platform.
          </p>
        </Reveal>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={(i % 4) * 0.06}>
              <div className="group h-full rounded-2xl border border-border bg-card p-6 hover:shadow-xl hover:shadow-primary/5 hover:border-primary/30 transition-all duration-300 hover:-translate-y-1">
                <div className={cn("w-11 h-11 rounded-xl grid place-items-center mb-4 group-hover:scale-110 transition-transform", f.color)}>
                  <f.icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-lg mb-1.5">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ========================================================================== */
/*  HOW IT WORKS — with connecting SVG path                                    */
/* ========================================================================== */
function HowItWorks() {
  const steps = [
    { n: "01", title: "Scan & connect", desc: "Click Connect WhatsApp, scan the QR with your phone. LocalAuth persists so it reconnects automatically.", icon: Smartphone },
    { n: "02", title: "Build or broadcast", desc: "Create a visual flow in the drag-and-drop studio, or paste numbers and broadcast a campaign instantly.", icon: Workflow },
    { n: "03", title: "Monitor & scale", desc: "Track delivery in real-time, manage replies in the unified inbox, and analyze performance with deep analytics.", icon: BarChart3 },
  ];
  return (
    <section id="how" className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-50 pointer-events-none" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal className="text-center max-w-2xl mx-auto mb-16">
          <Badge variant="secondary" className="mb-4 bg-primary/10 text-primary border-primary/20">How it works</Badge>
          <h2 className="text-4xl sm:text-5xl font-semibold tracking-tight text-balance">Live in under 60 seconds</h2>
        </Reveal>

        <div className="relative grid md:grid-cols-3 gap-8">
          {/* Connecting line */}
          <svg className="absolute top-12 left-0 w-full h-2 hidden md:block" preserveAspectRatio="none" viewBox="0 0 1000 4">
            <path d="M 60 2 L 940 2" fill="none" stroke="url(#flowGrad)" strokeWidth="2" className="draw-path" />
            <defs>
              <linearGradient id="flowGrad2" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="var(--primary)" />
                <stop offset="100%" stopColor="var(--chart-3)" />
              </linearGradient>
            </defs>
          </svg>

          {steps.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.15} className="relative">
              <div className="relative z-10 w-24 h-24 mx-auto mb-6 rounded-2xl bg-card border border-border grid place-items-center shadow-lg">
                <s.icon className="w-9 h-9 text-primary" />
                <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-primary text-primary-foreground text-xs font-bold grid place-items-center">{s.n}</span>
                <span className="absolute inset-0 rounded-2xl border-2 border-primary/0 animate-[pulse-ring_3s_ease-out_infinite]" />
              </div>
              <h3 className="text-xl font-semibold text-center mb-2">{s.title}</h3>
              <p className="text-sm text-muted-foreground text-center max-w-xs mx-auto leading-relaxed">{s.desc}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ========================================================================== */
/*  SHOWCASE — flow studio + messaging preview                                 */
/* ========================================================================== */
function Showcase() {
  const [tab, setTab] = React.useState<"flow" | "broadcast">("flow");
  return (
    <section className="py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal className="text-center max-w-2xl mx-auto mb-12">
          <Badge variant="secondary" className="mb-4 bg-primary/10 text-primary border-primary/20">See it in action</Badge>
          <h2 className="text-4xl sm:text-5xl font-semibold tracking-tight text-balance">Built for scale, designed for humans</h2>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="flex justify-center mb-8">
            <div className="inline-flex rounded-xl bg-muted p-1">
              {(["flow", "broadcast"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={cn("px-5 py-2 rounded-lg text-sm font-medium transition-all", tab === t ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}
                >
                  {t === "flow" ? "Flow Studio" : "Bulk Broadcast"}
                </button>
              ))}
            </div>
          </div>
        </Reveal>

        <AnimatePresence mode="wait">
          {tab === "flow" ? <FlowShowcase key="flow" /> : <BroadcastShowcase key="broadcast" />}
        </AnimatePresence>
      </div>
    </section>
  );
}

function FlowShowcase() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="relative rounded-3xl border border-border bg-card p-2 shadow-2xl shadow-primary/10 overflow-hidden"
    >
      <div className="rounded-2xl bg-background overflow-hidden">
        {/* Window chrome */}
        <div className="h-10 border-b border-border flex items-center px-4 gap-2">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-rose-400/70" />
            <div className="w-3 h-3 rounded-full bg-amber-400/70" />
            <div className="w-3 h-3 rounded-full bg-emerald-400/70" />
          </div>
          <div className="flex-1 text-center text-xs text-muted-foreground font-mono">flowwa.app/flow-studio/support-ticket-bot</div>
        </div>
        {/* Canvas with SVG flow */}
        <div className="relative h-[420px] bg-[radial-gradient(circle_at_1px_1px,color-mix(in_oklch,var(--muted-foreground)_12%,transparent)_1px,transparent_0)] bg-[length:20px_20px]">
          <svg viewBox="0 0 800 420" className="absolute inset-0 w-full h-full">
            <defs>
              <linearGradient id="sGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="var(--primary)" />
                <stop offset="100%" stopColor="var(--chart-3)" />
              </linearGradient>
            </defs>
            {/* Edges */}
            <path d="M 60 55 C 120 55, 160 126, 208 126" fill="none" stroke="url(#sGrad)" strokeWidth="2" className="flow-dash" />
            <path d="M 208 126 C 260 126, 300 197, 352 197" fill="none" stroke="url(#sGrad)" strokeWidth="2" className="flow-dash" style={{ animationDelay: "-4s" }} />
            <path d="M 352 197 C 400 197, 440 126, 496 126" fill="none" stroke="url(#sGrad)" strokeWidth="2" className="flow-dash" style={{ animationDelay: "-8s" }} />
            <path d="M 496 126 C 550 126, 590 197, 640 197" fill="none" stroke="url(#sGrad)" strokeWidth="2" className="flow-dash" style={{ animationDelay: "-11s" }} />
            <path d="M 352 197 C 400 197, 440 281, 496 281" fill="none" stroke="url(#sGrad)" strokeWidth="2" className="flow-dash" style={{ animationDelay: "-14s" }} />
            {/* Moving dots */}
            <circle r="4" fill="var(--primary)">
              <animateMotion dur="4s" repeatCount="indefinite" path="M 60 55 C 120 55, 160 126, 208 126 C 260 126, 300 197, 352 197 C 400 197, 440 126, 496 126 C 550 126, 590 197, 640 197" />
            </circle>
            <circle r="4" fill="var(--primary)">
              <animateMotion dur="4s" repeatCount="indefinite" begin="2s" path="M 60 55 C 120 55, 160 126, 208 126 C 260 126, 300 197, 352 197 C 400 197, 440 281, 496 281" />
            </circle>
          </svg>
          {/* Nodes */}
          <ShowcaseNode x="7.5%" y="13%" label="Trigger" sub="support" color="emerald" />
          <ShowcaseNode x="26%" y="30%" label="Ask Name" sub="Your name?" color="teal" />
          <ShowcaseNode x="44%" y="47%" label="Ask Email" sub="Your email?" color="amber" />
          <ShowcaseNode x="62%" y="30%" label="Ask Problem" sub="Describe issue" color="violet" />
          <ShowcaseNode x="80%" y="47%" label="Thank You" sub="Ticket #TKT-112" color="rose" />
          <ShowcaseNode x="62%" y="67%" label="Summary" sub="name, email, issue" color="indigo" />
        </div>
      </div>
    </motion.div>
  );
}

function ShowcaseNode({ x, y, label, sub, color }: { x: string; y: string; label: string; sub: string; color: string }) {
  const colors: Record<string, string> = {
    emerald: "border-emerald-500/40 bg-emerald-500/5 text-emerald-500",
    teal: "border-teal-500/40 bg-teal-500/5 text-teal-500",
    amber: "border-amber-500/40 bg-amber-500/5 text-amber-500",
    violet: "border-violet-500/40 bg-violet-500/5 text-violet-500",
    rose: "border-rose-500/40 bg-rose-500/5 text-rose-500",
    indigo: "border-indigo-500/40 bg-indigo-500/5 text-indigo-500",
  };
  return (
    <div className={cn("absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-card px-3 py-2 shadow-md min-w-[110px]", colors[color])} style={{ left: x, top: y }}>
      <div className="text-xs font-semibold">{label}</div>
      <div className="text-[10px] text-muted-foreground">{sub}</div>
    </div>
  );
}

function BroadcastShowcase() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="grid md:grid-cols-2 gap-6 items-center"
    >
      <div className="rounded-3xl border border-border bg-card p-6 shadow-xl">
        <div className="text-xs text-muted-foreground mb-2">Campaign</div>
        <div className="font-semibold mb-4">Diwali Mega Sale Blast</div>
        <div className="rounded-xl bg-muted/50 p-3 text-sm mb-4">
          🪔 Happy Diwali <span className="text-primary font-medium">{"{{name}}"}</span>! Get 40% off everything at <span className="text-primary font-medium">{"{{company}}"}</span>.
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-xs"><span className="text-muted-foreground">Recipients</span><span className="font-medium tabular-nums">5,420</span></div>
          <div className="flex justify-between text-xs"><span className="text-muted-foreground">Delivered</span><span className="font-medium tabular-nums text-emerald-500">5,398 (99.6%)</span></div>
          <div className="flex justify-between text-xs"><span className="text-muted-foreground">Read</span><span className="font-medium tabular-nums">4,810 (88.7%)</span></div>
        </div>
        <div className="mt-4 h-2 rounded-full bg-muted overflow-hidden">
          <motion.div initial={{ width: 0 }} animate={{ width: "99.6%" }} transition={{ duration: 1.4, ease: EASE }} className="h-full bg-gradient-to-r from-primary to-chart-3" />
        </div>
      </div>
      {/* Phone mockup */}
      <div className="flex justify-center">
        <div className="w-[260px] rounded-[2.4rem] border-[10px] border-zinc-800 dark:border-zinc-700 bg-zinc-900 p-2 shadow-2xl">
          <div className="rounded-[1.8rem] bg-[#0b141a] overflow-hidden">
            <div className="h-14 bg-[#1f2c33] flex items-center justify-center">
              <span className="text-white text-xs font-semibold">Broadcast preview</span>
            </div>
            <div className="p-3 min-h-[320px] flex flex-col gap-2">
              <ChatBubble name="Vikram" />
              <ChatBubble name="Sneha" delay={0.4} />
              <ChatBubble name="Arjun" delay={0.8} />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function ChatBubble({ name, delay = 0 }: { name: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20, scale: 0.9 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ delay, duration: 0.4, ease: EASE }}
      className="self-end max-w-[85%] rounded-2xl rounded-br-sm bg-[#005c4b] px-3 py-2 shadow"
    >
      <div className="text-[10px] text-emerald-300/80 font-medium mb-0.5">{name}</div>
      <div className="text-white text-xs">🪔 Happy Diwali! Get 40% off everything. Code: FESTIVE40</div>
      <div className="text-[9px] text-emerald-200/60 text-right mt-0.5">9:41 ✓✓</div>
    </motion.div>
  );
}

/* ========================================================================== */
/*  TESTIMONIALS                                                               */
/* ========================================================================== */
function Testimonials() {
  const items = [
    { quote: "We replaced 3 tools with FlowWA. The visual flow builder alone saves our support team 20 hours a week.", name: "Priya Sharma", role: "Head of Support, Acme Corp", rating: 5 },
    { quote: "Sent a Diwali broadcast to 5,000 customers in under an hour. 99.6% delivery rate. Unreal.", name: "Rohan Verma", role: "Marketing Lead, Globex", rating: 5 },
    { quote: "The QR connection just works. Scanned once, been running for 3 months without a single reconnect.", name: "Ananya Bose", role: "Founder, boutique studio", rating: 5 },
  ];
  return (
    <section className="py-24 bg-muted/20 border-y border-border">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal className="text-center max-w-2xl mx-auto mb-14">
          <Badge variant="secondary" className="mb-4 bg-primary/10 text-primary border-primary/20">Loved by teams</Badge>
          <h2 className="text-4xl sm:text-5xl font-semibold tracking-tight">Don't take our word for it</h2>
        </Reveal>
        <div className="grid md:grid-cols-3 gap-6">
          {items.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.1}>
              <div className="h-full rounded-2xl border border-border bg-card p-6 flex flex-col">
                <div className="flex gap-0.5 mb-4">
                  {Array.from({ length: t.rating }).map((_, j) => <Star key={j} className="w-4 h-4 fill-amber-400 text-amber-400" />)}
                </div>
                <p className="text-sm leading-relaxed flex-1">"{t.quote}"</p>
                <div className="mt-5 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-chart-3 grid place-items-center text-white text-sm font-semibold">
                    {t.name.split(" ").map(w => w[0]).join("")}
                  </div>
                  <div>
                    <div className="text-sm font-medium">{t.name}</div>
                    <div className="text-xs text-muted-foreground">{t.role}</div>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ========================================================================== */
/*  PRICING                                                                    */
/* ========================================================================== */
function Pricing() {
  const router = useRouter();
  const tiers = [
    { name: "Starter", price: "₹0", period: "forever", desc: "For trying things out", features: ["1 WhatsApp number", "500 broadcasts/mo", "2 flows", "1,000 contacts", "Community support"], cta: "Start free", highlight: false },
    { name: "Pro", price: "₹2,999", period: "/month", desc: "For growing teams", features: ["5 WhatsApp numbers", "25,000 broadcasts/mo", "Unlimited flows", "25,000 contacts", "Visual Flow Studio", "Priority support", "Analytics dashboard"], cta: "Start 14-day trial", highlight: true },
    { name: "Enterprise", price: "Custom", period: "", desc: "For scale & compliance", features: ["Unlimited numbers", "Unlimited broadcasts", "SSO + audit logs", "Dedicated infra", "SLA 99.9%", "Custom integrations", "24/7 support"], cta: "Contact sales", highlight: false },
  ];
  return (
    <section id="pricing" className="py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal className="text-center max-w-2xl mx-auto mb-14">
          <Badge variant="secondary" className="mb-4 bg-primary/10 text-primary border-primary/20">Pricing</Badge>
          <h2 className="text-4xl sm:text-5xl font-semibold tracking-tight text-balance">Simple, transparent pricing</h2>
          <p className="mt-4 text-muted-foreground text-lg">Start free. Upgrade when you grow. Cancel anytime.</p>
        </Reveal>
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {tiers.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.1}>
              <div className={cn("relative h-full rounded-3xl border p-7 flex flex-col", t.highlight ? "border-primary bg-card shadow-2xl shadow-primary/10 scale-[1.02]" : "border-border bg-card")}>
                {t.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-semibold">
                    Most popular
                  </div>
                )}
                <div className="text-sm font-medium text-muted-foreground">{t.name}</div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-4xl font-semibold tracking-tight">{t.price}</span>
                  <span className="text-sm text-muted-foreground">{t.period}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">{t.desc}</p>
                <div className="my-6 h-px bg-border" />
                <ul className="space-y-2.5 flex-1">
                  {t.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Button className="mt-6 w-full" variant={t.highlight ? "default" : "outline"} onClick={() => router.push("/dashboard")}>
                  {t.cta}
                </Button>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ========================================================================== */
/*  FINAL CTA                                                                  */
/* ========================================================================== */
function FinalCTA() {
  const router = useRouter();
  return (
    <section className="py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <Reveal>
          <div className="relative rounded-[2rem] overflow-hidden border border-primary/20 p-12 sm:p-16 text-center gradient-mesh">
            <div className="absolute inset-0 bg-grid opacity-40" />
            <div className="relative">
              <h2 className="text-4xl sm:text-5xl font-semibold tracking-tight text-balance">
                Ready to automate your <span className="text-gradient">WhatsApp?</span>
              </h2>
              <p className="mt-4 text-muted-foreground text-lg max-w-xl mx-auto">
                Connect your number in 60 seconds. No credit card, no setup fee, no nonsense.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                <Button size="lg" className="gap-2 h-12 px-7 text-base" onClick={() => router.push("/dashboard")}>
                  Launch FlowWA <ArrowRight className="w-4 h-4" />
                </Button>
                <Button size="lg" variant="outline" className="h-12 px-7 text-base" onClick={() => router.push("/dashboard")}>
                  Book a demo
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ========================================================================== */
/*  FOOTER                                                                     */
/* ========================================================================== */
function Footer() {
  const cols = [
    { title: "Product", links: ["Features", "Flow Studio", "Bulk Messaging", "Inbox", "Analytics", "Pricing"] },
    { title: "Company", links: ["About", "Blog", "Careers", "Press", "Contact"] },
    { title: "Resources", links: ["Documentation", "API Reference", "Templates", "Community", "Status"] },
    { title: "Legal", links: ["Privacy", "Terms", "Security", "GDPR", "ToS"] },
  ];
  return (
    <footer className="border-t border-border bg-muted/20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-14">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8">
          <div className="col-span-2">
            <div className="flex items-center gap-2.5 mb-3">
              <FlowWAIcon className="w-8 h-8" />
              <span className="font-semibold text-lg">FlowWA</span>
            </div>
            <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
              Build. Automate. Broadcast. The enterprise WhatsApp automation platform powered by whatsapp-web.js.
            </p>
            <div className="flex gap-2 mt-4">
              {["𝕏", "in", "GH", "◎"].map((s) => (
                <div key={s} className="w-8 h-8 rounded-lg border border-border grid place-items-center text-xs text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors cursor-pointer">{s}</div>
              ))}
            </div>
          </div>
          {cols.map((c) => (
            <div key={c.title}>
              <h4 className="text-sm font-semibold mb-3">{c.title}</h4>
              <ul className="space-y-2">
                {c.links.map((l) => <li key={l}><a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">{l}</a></li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 pt-6 border-t border-border flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
            </span>
            All systems operational
          </div>
          <div>© 2025 FlowWA. Built with whatsapp-web.js.</div>
        </div>
      </div>
    </footer>
  );
}

/* ========================================================================== */
/*  ROOT                                                                       */
/* ========================================================================== */
export function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <Nav />
      <Hero />
      <Logos />
      <Stats />
      <Features />
      <HowItWorks />
      <Showcase />
      <Testimonials />
      <Pricing />
      <FinalCTA />
      <Footer />
    </div>
  );
}
