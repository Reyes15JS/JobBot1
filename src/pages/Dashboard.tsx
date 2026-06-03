import { trpc } from "@/providers/trpc";
import {
  Users,
  Search,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { format } from "date-fns";
import { es } from "date-fns/locale";

function StatCard({
  title,
  value,
  icon: Icon,
  color,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="bg-[#111827] border border-[#1e293b] rounded-xl p-5 hover:border-[#4f46e5]/40 transition-all duration-300 hover:shadow-lg hover:shadow-[#4f46e5]/5">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <p className="text-sm text-slate-400">{title}</p>
          <p className="text-2xl font-bold text-slate-100" style={{ fontFamily: "Space Grotesk" }}>
            {value}
          </p>
        </div>
        <div className={`w-11 h-11 rounded-lg ${color} flex items-center justify-center`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data: overview } = trpc.dashboard.overview.useQuery();
  const { data: chartData } = trpc.dashboard.chartData.useQuery();
  const { data: activityFeed } = trpc.dashboard.activityFeed.useQuery();

  // Format chart data
  const cvsChartData = chartData?.cvsByDay.map((d) => ({
    date: d.date,
    cvs: d.count,
    label: format(new Date(d.date), "EEE d", { locale: es }),
  })) || [];

  const jobsBySourceData = chartData?.jobsBySource.map((d) => ({
    source: d.source,
    count: d.count,
    label: d.source === "google_jobs" ? "Google Jobs" : d.source.charAt(0).toUpperCase() + d.source.slice(1),
  })) || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-100" style={{ fontFamily: "Space Grotesk" }}>
          Dashboard
        </h1>
        <p className="text-sm text-slate-400 mt-1">Monitorea el rendimiento de tu bot de empleos</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Usuarios Activos"
          value={overview?.totalUsers || 0}
          icon={Users}
          color="bg-[#4f46e5]"
        />
        <StatCard
          title="CVs Procesados"
          value={overview?.totalCVs || 0}
          icon={FileText}
          color="bg-[#22d3ee]"
        />
        <StatCard
          title="Empleos Encontrados"
          value={overview?.totalJobs || 0}
          icon={Briefcase}
          color="bg-[#f59e0b]"
        />
        <StatCard
          title="Busquedas Hoy"
          value={overview?.cvsToday || 0}
          icon={Search}
          color="bg-[#22c55e]"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CVs Chart */}
        <div className="bg-[#111827] border border-[#1e293b] rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-4" style={{ fontFamily: "Space Grotesk" }}>
            CVs Procesados (Ultimos 7 dias)
          </h3>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={cvsChartData}>
              <defs>
                <linearGradient id="cvsGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="label" stroke="#64748b" fontSize={12} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={12} tickLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#111827",
                  border: "1px solid #1e293b",
                  borderRadius: "8px",
                  color: "#f1f5f9",
                }}
              />
              <Area
                type="monotone"
                dataKey="cvs"
                stroke="#4f46e5"
                strokeWidth={2}
                fill="url(#cvsGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Jobs by Source */}
        <div className="bg-[#111827] border border-[#1e293b] rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-4" style={{ fontFamily: "Space Grotesk" }}>
            Empleos por Fuente
          </h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={jobsBySourceData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" stroke="#64748b" fontSize={12} tickLine={false} allowDecimals={false} />
              <YAxis dataKey="label" type="category" stroke="#64748b" fontSize={12} tickLine={false} width={100} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#111827",
                  border: "1px solid #1e293b",
                  borderRadius: "8px",
                  color: "#f1f5f9",
                }}
              />
              <Bar dataKey="count" fill="#22d3ee" radius={[0, 4, 4, 0]} barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activity Feed */}
        <div className="lg:col-span-2 bg-[#111827] border border-[#1e293b] rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-4" style={{ fontFamily: "Space Grotesk" }}>
            Actividad Reciente
          </h3>
          <div className="space-y-3">
            {activityFeed && activityFeed.length > 0 ? (
              activityFeed.map((item, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-lg hover:bg-[#1e293b]/50 transition-colors">
                  <div className="w-8 h-8 rounded-full bg-[#4f46e5]/15 flex items-center justify-center shrink-0 mt-0.5">
                    {item.type === "cv" && <FileText className="w-4 h-4 text-[#818cf8]" />}
                    {item.type === "job" && <Briefcase className="w-4 h-4 text-[#22d3ee]" />}
                    {item.type === "message" && (
                      <MessageCircle className="w-4 h-4 text-[#22c55e]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-200">{item.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {format(new Date(item.createdAt), "d MMM, HH:mm", { locale: es })}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500 text-center py-8">Sin actividad reciente</p>
            )}
          </div>
        </div>

        {/* Top Locations */}
        <div className="bg-[#111827] border border-[#1e293b] rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-4" style={{ fontFamily: "Space Grotesk" }}>
            Top Ubicaciones
          </h3>
          <div className="space-y-4">
            {chartData?.jobsByLocation.map((loc, i) => {
              const maxCount = Math.max(...(chartData?.jobsByLocation.map((l) => l.count) || [1]));
              const percentage = (loc.count / maxCount) * 100;
              return (
                <div key={i}>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-sm text-slate-300">{loc.location}</span>
                    <span className="text-xs text-slate-500 font-medium">{loc.count} empleos</span>
                  </div>
                  <div className="h-2 bg-[#1e293b] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor:
                          i === 0
                            ? "#4f46e5"
                            : i === 1
                            ? "#22d3ee"
                            : i === 2
                            ? "#22c55e"
                            : "#f59e0b",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function FileText(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M10 9H8" />
      <path d="M16 13H8" />
      <path d="M16 17H8" />
    </svg>
  );
}

function MessageCircle(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
    </svg>
  );
}

function Briefcase(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect width="20" height="14" x="2" y="7" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  );
}
