"use client";

import { create } from "zustand";
import type { View, WhatsAppSession } from "@/lib/types";

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  avatar?: string | null;
}

interface AppState {
  mode: "landing" | "app";
  setMode: (m: "landing" | "app") => void;
  view: View;
  setView: (v: View) => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  flowId: string | null;
  setFlowId: (id: string | null) => void;
  campaignId: string | null;
  setCampaignId: (id: string | null) => void;
  user: User | null;
  setUser: (user: User | null) => void;
  sessions: WhatsAppSession[];
  setSessions: (sessions: WhatsAppSession[]) => void;
}

export const useApp = create<AppState>((set) => ({
  mode: "landing",
  setMode: (m) => set({ mode: m }),
  view: "dashboard",
  setView: (v) => set({ view: v }),
  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  commandOpen: false,
  setCommandOpen: (open) => set({ commandOpen: open }),
  flowId: null,
  setFlowId: (id) => set({ flowId: id }),
  campaignId: null,
  setCampaignId: (id) => set({ campaignId: id }),
  user: null,
  setUser: (user) => set({ user }),
  sessions: [],
  setSessions: (sessions) => set({ sessions }),
}));
