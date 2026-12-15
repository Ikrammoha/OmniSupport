import { lazy, Suspense } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";
import DashboardLayout from "../layouts/DashboardLayout";
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import Unauthorized from "../pages/shared/Unauthorized";
import { ROLES } from "../utils/roles";

// Customer workspace
const CustomerDashboard = lazy(() =>
  import("../pages/customer/CustomerDashboard")
);

const CreateTicket = lazy(() =>
  import("../pages/customer/CreateTicket")
);

const MyTickets = lazy(() =>
  import("../pages/customer/MyTickets")
);

// Agent workspace
const AgentDashboard = lazy(() =>
  import("../pages/agent/AgentDashboard")
);

// Team Lead workspace
const TeamLeadDashboard = lazy(() =>
  import("../pages/teamlead/TeamLeadDashboard")
);

const AgentAssignment = lazy(() =>
  import("../pages/teamlead/AgentAssignment")
);

const SLAMonitoring = lazy(() =>
  import("../pages/teamlead/SLAMonitoring")
);

// Administrator workspace
const UserManagement = lazy(() =>
  import("../pages/admin/UserManagement")
);

const AdminDashboard = lazy(() =>
  import("../pages/admin/AdminDashboard")
);

const CategoryManagement = lazy(() =>
  import("../pages/admin/CategoryManagement")
);

const PriorityManagement = lazy(() =>
  import("../pages/admin/PriorityManagement")
);

const SLAPolicyManagement = lazy(() =>
  import("../pages/admin/SLAPolicyManagement")
);

// Shared pages
const TicketDetail = lazy(() =>
  import("../pages/shared/TicketDetail")
);

const KnowledgeBase = lazy(() =>
  import("../pages/shared/KnowledgeBase")
);

const KnowledgeBaseManagement = lazy(() =>
  import("../pages/shared/KnowledgeBaseManagement")
);

const ServiceMetrics = lazy(() =>
  import("../pages/shared/ServiceMetrics")
);

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <div className="route-loading" role="status">
            <div className="route-spinner"></div>
            <p>Loading page...</p>
          </div>
        }
      >
        <Routes>
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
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
              path="users"
              element={<UserManagement />}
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
      </Suspense>
    </BrowserRouter>
  );
}