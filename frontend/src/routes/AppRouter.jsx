import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import CustomerDashboard from "../pages/customer/CustomerDashboard";
import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";

import KnowledgeBaseManagement from "../pages/shared/KnowledgeBaseManagement";
import SLAPolicyManagement from "../pages/admin/SLAPolicyManagement";
import PriorityManagement from "../pages/admin/PriorityManagement";
import CategoryManagement from "../pages/admin/CategoryManagement";
import AdminDashboard from "../pages/admin/AdminDashboard";
import ServiceMetrics from "../pages/shared/ServiceMetrics";
import SLAMonitoring from "../pages/teamlead/SLAMonitoring";
import AgentAssignment from "../pages/teamlead/AgentAssignment";
import TeamLeadDashboard from "../pages/teamlead/TeamLeadDashboard";
import AgentDashboard from "../pages/agent/AgentDashboard";
import TicketDetail from "../pages/shared/TicketDetail";
import KnowledgeBase from "../pages/shared/KnowledgeBase";
import MyTickets from "../pages/customer/MyTickets";
import Login from "../pages/auth/Login";
import DashboardLayout from "../layouts/DashboardLayout";
import DashboardPlaceholder from "../pages/shared/DashboardPlaceholder";
import Unauthorized from "../pages/shared/Unauthorized";
import CreateTicket from "../pages/customer/CreateTicket";

import { ROLES } from "../utils/roles";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
        </Route>

        {/* Customer workspace */}

        <Route
          element={<ProtectedRoute allowedRoles={[ROLES.CUSTOMER]} />}
        >
          <Route path="/customer" element={<DashboardLayout />}>
            <Route
              path="dashboard"
              element={<CustomerDashboard />}
            />
            <Route
              path="tickets/create"
              element={<CreateTicket />}
            />
            <Route
              path="tickets"
              element={<MyTickets />}
            />
            <Route
              path="tickets/:id"
              element={<TicketDetail />}
            />
            <Route
              path="knowledge-base"
              element={<KnowledgeBase />}
            />

          </Route>
        </Route>

        {/* Agent workspace */}

        <Route
          element={<ProtectedRoute allowedRoles={[ROLES.AGENT]} />}
        >
          <Route path="/agent" element={<DashboardLayout />}>
            <Route
              path="dashboard"
              element={<AgentDashboard />}
            />
            <Route
              path="tickets/:id"
              element={<TicketDetail />}
            />
            <Route
              path="knowledge-base"
              element={<KnowledgeBaseManagement />}
            />
            <Route
              path="tickets"
              element={<MyTickets />}
            />
          </Route>
        </Route>



        {/* Team Lead workspace */}

        <Route
          element={<ProtectedRoute allowedRoles={[ROLES.TEAM_LEAD]} />}
        >
          <Route path="/teamlead" element={<DashboardLayout />}>
            <Route
              path="dashboard"
              element={<TeamLeadDashboard />}
            />
            <Route
              path="tickets/:id"
              element={<TicketDetail />}
            />
            <Route
              path="knowledge-base"
              element={<KnowledgeBaseManagement />}
            />
            <Route
              path="tickets"
              element={<MyTickets />}
            />
            <Route
              path="assignments"
              element={<AgentAssignment />}
              />
            <Route
              path="sla"
              element={<SLAMonitoring />}
            />
            <Route
              path="metrics"
              element={<ServiceMetrics />}
            />
          </Route>
        </Route>

        {/* Administrator workspace */}

        <Route
          element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}
        >
          <Route path="/admin" element={<DashboardLayout />}>
            <Route
              path="dashboard"
              element={<AdminDashboard />}
            />
            <Route
              path="tickets/:id"
              element={<TicketDetail />}
            />
            <Route
              path="knowledge-base"
              element={<KnowledgeBaseManagement />}
            />
            <Route
              path="tickets"
              element={<MyTickets />}
            />
            <Route
              path="assignments"
              element={<AgentAssignment />}
              />
            <Route
              path="sla"
              element={<SLAMonitoring />}
            />
            <Route
              path="metrics"
              element={<ServiceMetrics />}
            />
            <Route
              path="categories"
              element={<CategoryManagement />}
            />
            <Route
              path="priorities"
              element={<PriorityManagement />}
            />
            <Route
              path="sla-policies"
              element={<SLAPolicyManagement />}
            />

          </Route>
        </Route>

        <Route
          path="/unauthorized"
          element={<Unauthorized />}
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}