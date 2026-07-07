"use client";

import { create } from "zustand";
import type { View } from "@/lib/types";

interface AppState {
  mode: "landing" | "app";
  setMode: (m: "landing" | "app") => void;
  view: View;
  setView: (v: View) => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  flowId: string | null; // active flow being edited
  setFlowId: (id: string | null) => void;
  campaignId: string | null; // active campaign being monitored
  setCampaignId: (id: string | null) => void;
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
}));
