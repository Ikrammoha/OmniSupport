import { getComplianceColor } from "../../utils/sla";
import { useEffect, useState } from "react";
import {
  Ticket,
  Clock,
  CheckCircle,
  AlertCircle,
  Star,
  RefreshCw,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import { reportsApi } from "../../api/reports";
import "../../styles/tickets.css";

const COLORS = [
  "#0077a8",
  "#00aeef",
  "#16a34a",
  "#d97706",
  "#dc2626",
  "#7c3aed",
  "#64748b",
];

function formatLabel(value) {
  if (!value) return "Unclassified";

  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatMinutes(value) {
  if (value == null) return "N/A";

  if (value < 60) {
    return `${value.toFixed(1)} min`;
  }

  return `${(value / 60).toFixed(1)} hrs`;
}

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>
        <Icon size={24} />
      </div>

      <div>
        <p>{title}</p>
        <h2>{value}</h2>
      </div>
    </div>
  );
}

function MetricChart({ title, data, color }) {
  return (
    <section className="content-card">
      <div className="card-heading">
        <h2>{title}</h2>
      </div>

      <div className="metrics-chart">
        {data.length === 0 ? (
          <div className="empty-state">
            No data available.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={data}
              margin={{
                top: 10,
                right: 15,
                bottom: 65,
                left: 0,
              }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="name"
                angle={-35}
                textAnchor="end"
                interval={0}
                tick={{ fontSize: 11 }}
              />

              <YAxis allowDecimals={false} />

              <Tooltip />

              <Bar
                dataKey="total"
                name="Tickets"
                fill={color}
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}

export default function ServiceMetrics() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadMetrics() {
      setLoading(true);
      setError("");

      try {
        const data = await reportsApi.serviceMetrics();

        if (!cancelled) {
          setMetrics(data);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load service metrics.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadMetrics();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const statusData =
    metrics?.tickets_by_status.map((item) => ({
      name: formatLabel(item.status),
      total: item.total,
    })) || [];

  const priorityData =
    metrics?.tickets_by_priority.map((item) => ({
      name: formatLabel(item.priority__name),
      total: item.total,
    })) || [];

  const categoryData =
    metrics?.tickets_by_category.map((item) => ({
      name: item.category__name || "Unclassified",
      total: item.total,
    })) || [];

  const slaData = metrics
    ? [
        {
          name: "Compliant",
          value: metrics.sla.compliant_tickets,
        },
        {
          name: "Breached",
          value: metrics.sla.breached_tickets,
        },
        {
          name: "Pending Evaluation",
          value: Math.max(
            0,
            metrics.sla.tickets_with_sla -
              metrics.sla.evaluated_tickets
          ),
        },
      ].filter((item) => item.value > 0)
    : [];

  const slaColors = {
    Compliant: "#16a34a",
    Breached: "#dc2626",
    "Pending Evaluation": "#d97706",
  };

  return (
    <div className="ticket-page">
      <div className="page-heading">
        <div>
          <h1>Service Metrics</h1>
          <p>
            Analyze customer support performance and
            service quality.
          </p>
        </div>

        <button
          type="button"
          className="secondary-button"
          disabled={loading}
          onClick={() =>
            setRefreshKey((previous) => previous + 1)
          }
        >
          <RefreshCw size={17} />
          {loading ? "Loading..." : "Refresh Data"}
        </button>
      </div>

      {loading && (
        <div className="empty-state" role="status">
          Loading service metrics...
        </div>
      )}

      {error && (
        <div className="page-error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && metrics && (
        <>
          <div className="stats-grid">
            <StatCard
              title="Total Tickets"
              value={metrics.total_tickets}
              icon={Ticket}
              color="blue"
            />

            <StatCard
              title="Active Tickets"
              value={metrics.active_tickets}
              icon={Clock}
              color="orange"
            />

            <StatCard
              title="Resolved Tickets"
              value={metrics.resolved_tickets}
              icon={CheckCircle}
              color="green"
            />

            <StatCard
              title="Escalated Tickets"
              value={metrics.escalated_tickets}
              icon={AlertCircle}
              color="red"
            />
          </div>

          <div className="stats-grid">
            <StatCard
              title="Average Response"
              value={formatMinutes(
                metrics.performance.average_response_minutes
              )}
              icon={Clock}
              color="blue"
            />

            <StatCard
              title="Average Resolution"
              value={formatMinutes(
                metrics.performance.average_resolution_minutes
              )}
              icon={Clock}
              color="orange"
            />

            <StatCard
              title="Customer Satisfaction"
              value={
                metrics.customer_satisfaction.average_rating == null
                  ? "N/A"
                  : `${metrics.customer_satisfaction.average_rating}/5`
              }
              icon={Star}
              color="green"
            />

            <StatCard
              title="SLA Compliance"
              value={
                metrics.sla.compliance_rate == null
                  ? "N/A"
                  : `${metrics.sla.compliance_rate}%`
              }
              icon={CheckCircle}
              color={getComplianceColor(metrics.sla.compliance_rate)}
            />
          </div>

          <div className="metrics-grid">
            <MetricChart
              title="Tickets by Status"
              data={statusData}
              color={COLORS[0]}
            />

            <section className="content-card">
              <div className="card-heading">
                <h2>SLA Performance</h2>
              </div>

              <div className="metrics-chart">
                {slaData.length === 0 ? (
                  <div className="empty-state">
                    No SLA data available.
                  </div>
                ) : (
                  <ResponsiveContainer
                    width="100%"
                    height={300}
                  >
                    <PieChart>
                      <Pie
                        data={slaData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="45%"
                        innerRadius={55}
                        outerRadius={95}
                        paddingAngle={3}
                      >
                        {slaData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={slaColors[entry.name]}
                          />
                        ))}
                      </Pie>

                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </section>

            <MetricChart
              title="Tickets by Priority"
              data={priorityData}
              color={COLORS[1]}
            />

            <MetricChart
              title="Tickets by Category"
              data={categoryData}
              color={COLORS[5]}
            />
          </div>

          <section className="content-card metrics-summary">
            <div className="card-heading">
              <h2>Service Performance Summary</h2>
            </div>

            <div className="detail-card-body">
              <dl className="detail-list">
                <dt>Closed Tickets</dt>
                <dd>{metrics.closed_tickets}</dd>

                <dt>Tickets Under SLA</dt>
                <dd>{metrics.sla.tickets_with_sla}</dd>

                <dt>Compliant Tickets</dt>
                <dd>{metrics.sla.compliant_tickets}</dd>

                <dt>Breached Tickets</dt>
                <dd>{metrics.sla.breached_tickets}</dd>

                <dt>Evaluated Tickets</dt>
                <dd>{metrics.sla.evaluated_tickets}</dd>

                <dt>Customer Surveys Received</dt>
                <dd>
                  {metrics.customer_satisfaction.total_surveys}
                </dd>
              </dl>
            </div>
          </section>
        </>
      )}
    </div>
  );
}