export const ROLES = {
  CUSTOMER: "CUSTOMER",
  AGENT: "AGENT",
  TEAM_LEAD: "TEAM_LEAD",
  ADMIN: "ADMIN",
};

export const ROLE_DASHBOARDS = {
  CUSTOMER: "/customer/dashboard",
  AGENT: "/agent/dashboard",
  TEAM_LEAD: "/teamlead/dashboard",
  ADMIN: "/admin/dashboard",
};

export function getDashboardPath(role) {
  return ROLE_DASHBOARDS[role] || "/unauthorized";
}