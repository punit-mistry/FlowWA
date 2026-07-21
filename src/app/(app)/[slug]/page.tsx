"use client";

import { useParams, notFound } from "next/navigation";
import { NAV_ITEMS } from "@/lib/nav";
import { DashboardView } from "@/components/views/dashboard-view";
import { SessionsView } from "@/components/views/sessions-view";
import { ContactsView } from "@/components/views/contacts-view";
import { MessagingView } from "@/components/views/messaging-view";
import { CampaignsView } from "@/components/views/campaigns-view";
import { InboxView } from "@/components/views/inbox-view";
import { FlowStudioView } from "@/components/views/flow-studio-view";
import { TicketsView } from "@/components/views/tickets-view";
import { AnalyticsView } from "@/components/views/analytics-view";
import { SettingsView } from "@/components/views/settings-view";
import { AITemplateBuilderView } from "@/components/views/ai-template-builder-view";

const VIEW_COMPONENTS: Record<string, React.ComponentType> = {
  dashboard: DashboardView,
  sessions: SessionsView,
  contacts: ContactsView,
  messaging: MessagingView,
  campaigns: CampaignsView,
  inbox: InboxView,
  "flow-studio": FlowStudioView,
  tickets: TicketsView,
  analytics: AnalyticsView,
  settings: SettingsView,
  "ai-template-builder": AITemplateBuilderView,
};

const VALID_SLUGS = new Set(NAV_ITEMS.map((i) => i.id));

export default function AppPage() {
  const params = useParams();
  const slug = params.slug as string;

  if (!VALID_SLUGS.has(slug)) {
    notFound();
  }

  const Component = VIEW_COMPONENTS[slug];
  if (!Component) {
    notFound();
  }

  return <Component />;
}
