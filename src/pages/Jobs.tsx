import { useState } from "react";
import { trpc } from "@/providers/trpc";
import {
  Briefcase,
  MapPin,
  DollarSign,
  Clock,
  ExternalLink,
  Send,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Search,
  RefreshCw,
  Linkedin,
  Globe,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const sourceIcons: Record<string, React.ReactNode> = {
  linkedin: <Linkedin className="w-4 h-4 text-[#0a66c2]" />,
  indeed: <Globe className="w-4 h-4 text-[#f5a623]" />,
  computrabajo: <Globe className="w-4 h-4 text-[#003b8f]" />,
  bumeran: <Globe className="w-4 h-4 text-[#e4002b]" />,
  google_jobs: <Globe className="w-4 h-4 text-[#4285f4]" />,
};

const sourceLabels: Record<string, string> = {
  linkedin: "LinkedIn",
  indeed: "Indeed",
  computrabajo: "CompuTrabajo",
  bumeran: "Bumeran",
  google_jobs: "Google Jobs",
};

const sourceColors: Record<string, string> = {
  linkedin: "bg-[#0a66c2]/15 text-[#60a5fa] border-[#0a66c2]/30",
  indeed: "bg-[#f5a623]/15 text-[#fbbf24] border-[#f5a623]/30",
  computrabajo: "bg-[#003b8f]/15 text-[#60a5fa] border-[#003b8f]/30",
  bumeran: "bg-[#e4002b]/15 text-[#f87171] border-[#e4002b]/30",
  google_jobs: "bg-[#4285f4]/15 text-[#60a5fa] border-[#4285f4]/30",
};

function getRelevanceColor(score: number): string {
  if (score >= 80) return "bg-[#22c55e]/15 text-[#22c55e] border-[#22c55e]/30";
  if (score >= 50) return "bg-[#f59e0b]/15 text-[#fbbf24] border-[#f59e0b]/30";
  return "bg-[#ef4444]/15 text-[#f87171] border-[#ef4444]/30";
}

export default function Jobs() {
  const [page, setPage] = useState(1);
  const [source, setSource] = useState<string>("");
  const [status, setStatus] = useState<string>("");
  const limit = 12;

  const { data, isLoading, refetch } = trpc.job.list.useQuery({
    page,
    limit,
    source: source || undefined,
    status: status || undefined,
  });

  const updateStatus = trpc.job.updateStatus.useMutation({
    onSuccess: () => refetch(),
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100" style={{ fontFamily: "Space Grotesk" }}>
            Empleos Encontrados
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {data?.total || 0} ofertas de empleo
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="border-[#1e293b] bg-[#111827] text-slate-300 hover:bg-[#1e293b] hover:text-slate-100"
        >
          <RefreshCw className="w-4 h-4 mr-1.5" />
          Actualizar
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input
            placeholder="Buscar empleos..."
            className="pl-9 bg-[#111827] border-[#1e293b] text-slate-200 placeholder:text-slate-500 focus-visible:ring-[#4f46e5]"
          />
        </div>
        <Select value={source} onValueChange={setSource}>
          <SelectTrigger className="w-[160px] bg-[#111827] border-[#1e293b] text-slate-200 focus:ring-[#4f46e5]">
            <SelectValue placeholder="Fuente" />
          </SelectTrigger>
          <SelectContent className="bg-[#111827] border-[#1e293b]">
            <SelectItem value="">Todas las fuentes</SelectItem>
            <SelectItem value="linkedin">LinkedIn</SelectItem>
            <SelectItem value="indeed">Indeed</SelectItem>
            <SelectItem value="computrabajo">CompuTrabajo</SelectItem>
            <SelectItem value="bumeran">Bumeran</SelectItem>
            <SelectItem value="google_jobs">Google Jobs</SelectItem>
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-[140px] bg-[#111827] border-[#1e293b] text-slate-200 focus:ring-[#4f46e5]">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent className="bg-[#111827] border-[#1e293b]">
            <SelectItem value="">Todos</SelectItem>
            <SelectItem value="new">Nuevos</SelectItem>
            <SelectItem value="sent">Enviados</SelectItem>
            <SelectItem value="dismissed">Descartados</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Source Pills */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(sourceLabels).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setSource(source === key ? "" : key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
              source === key
                ? sourceColors[key]
                : "bg-[#111827] text-slate-400 border-[#1e293b] hover:border-[#4f46e5]/30"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Job Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-[#111827] border border-[#1e293b] rounded-xl p-5 animate-pulse">
              <div className="h-4 bg-[#1e293b] rounded w-3/4 mb-3" />
              <div className="h-3 bg-[#1e293b] rounded w-1/2 mb-2" />
              <div className="h-3 bg-[#1e293b] rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : data?.items && data.items.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.items.map((job) => (
            <div
              key={job.id}
              className="bg-[#111827] border border-[#1e293b] rounded-xl p-5 hover:border-[#4f46e5]/30 transition-all duration-300 group"
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  {sourceIcons[job.source]}
                  <Badge variant="outline" className={sourceColors[job.source]}>
                    {sourceLabels[job.source]}
                  </Badge>
                </div>
                {job.relevanceScore !== null && job.relevanceScore !== undefined && (
                  <Badge variant="outline" className={getRelevanceColor(job.relevanceScore)}>
                    {job.relevanceScore}% match
                  </Badge>
                )}
              </div>

              {/* Content */}
              <h3 className="text-base font-semibold text-slate-100 mb-1 group-hover:text-[#818cf8] transition-colors">
                {job.title}
              </h3>
              <p className="text-sm text-slate-400 mb-3">{job.company}</p>

              <div className="flex flex-wrap gap-2 mb-3">
                <span className="flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="w-3 h-3" />
                  {job.location}
                </span>
                {job.salary && (
                  <span className="flex items-center gap-1 text-xs text-slate-500">
                    <DollarSign className="w-3 h-3" />
                    {job.salary}
                  </span>
                )}
                {job.jobType && (
                  <span className="flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="w-3 h-3" />
                    {job.jobType}
                  </span>
                )}
              </div>

              {job.description && (
                <p className="text-sm text-slate-500 line-clamp-2 mb-4">
                  {job.description}
                </p>
              )}

              {/* Actions */}
              <div className="flex items-center gap-2 pt-3 border-t border-[#1e293b]">
                <a
                  href={job.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4f46e5]/15 text-[#818cf8] text-xs font-medium hover:bg-[#4f46e5]/25 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Ver Oferta
                </a>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => updateStatus.mutate({ id: job.id, status: "sent" })}
                  className="h-7 px-2 text-xs text-slate-400 hover:text-[#22c55e] hover:bg-[#22c55e]/10"
                >
                  <Send className="w-3.5 h-3.5 mr-1" />
                  Enviar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => updateStatus.mutate({ id: job.id, status: "dismissed" })}
                  className="h-7 px-2 text-xs text-slate-400 hover:text-red-400 hover:bg-red-500/10"
                >
                  <XCircle className="w-3.5 h-3.5 mr-1" />
                  Descartar
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-[#111827] border border-[#1e293b] rounded-xl p-12 text-center">
          <Briefcase className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-sm text-slate-500">No hay empleos encontrados aun</p>
          <p className="text-xs text-slate-600 mt-1">
            Los empleos apareceran cuando un usuario envie un CV
          </p>
        </div>
      )}

      {/* Pagination */}
      {data && data.total > limit && (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="h-8 w-8 p-0 text-slate-400 hover:text-slate-200"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-xs text-slate-500 px-2">
            Pagina {page}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPage((p) => p + 1)}
            disabled={page * limit >= data.total}
            className="h-8 w-8 p-0 text-slate-400 hover:text-slate-200"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
