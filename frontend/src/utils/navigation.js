import {
  LayoutDashboard,
  Ticket,
  PlusCircle,
  BookOpen,
  Users,
  Clock,
  BarChart3,
  Tags,
  Flag,
  Settings,
} from "lucide-react";

export const navigation = {
  CUSTOMER: [
    {
      label: "Dashboard",
      path: "/customer/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "My Tickets",
      path: "/customer/tickets",
      icon: Ticket,
    },
    {
      label: "Create Ticket",
      path: "/customer/tickets/create",
      icon: PlusCircle,
    },
    {
      label: "Knowledge Base",
      path: "/customer/knowledge-base",
      icon: BookOpen,
    },
  ],

  AGENT: [
    {
      label: "Dashboard",
      path: "/agent/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "Assigned Tickets",
      path: "/agent/tickets",
      icon: Ticket,
    },
    {
      label: "Knowledge Base",
      path: "/agent/knowledge-base",
      icon: BookOpen,
    },
  ],

  TEAM_LEAD: [
    {
      label: "Dashboard",
      path: "/teamlead/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "All Tickets",
      path: "/teamlead/tickets",
      icon: Ticket,
    },
    {
      label: "Agent Assignment",
      path: "/teamlead/assignments",
      icon: Users,
    },
    {
      label: "SLA Monitoring",
      path: "/teamlead/sla",
      icon: Clock,
    },
    {
      label: "Service Metrics",
      path: "/teamlead/metrics",
      icon: BarChart3,
    },
    {
      label: "Knowledge Base",
      path: "/teamlead/knowledge-base",
      icon: BookOpen,
    },
  ],

  ADMIN: [
    {
      label: "Dashboard",
      path: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "All Tickets",
      path: "/admin/tickets",
      icon: Ticket,
    },
    {
      label: "User Management",
      path: "/admin/users",
      icon: Users,
    },
    {
      label: "Categories",
      path: "/admin/categories",
      icon: Tags,
    },
    {
      label: "Priorities",
      path: "/admin/priorities",
      icon: Flag,
    },
    {
      label: "SLA Policies",
      path: "/admin/sla-policies",
      icon: Settings,
    },
    {
      label: "Knowledge Base",
      path: "/admin/knowledge-base",
      icon: BookOpen,
    },
    {
      label: "Service Metrics",
      path: "/admin/metrics",
      icon: BarChart3,
    },
  ],
};
