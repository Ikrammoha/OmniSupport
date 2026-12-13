import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import CustomerDashboard from "../pages/customer/CustomerDashboard";
import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";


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
              element={<KnowledgeBase />}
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
              element={<DashboardPlaceholder />}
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
              element={<DashboardPlaceholder />}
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