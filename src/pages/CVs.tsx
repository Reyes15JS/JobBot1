import { useState } from "react";
import { trpc } from "@/providers/trpc";
import {
  FileText,
  FileSpreadsheet,
  Eye,
  Trash2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Search,
  Filter,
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export default function CVs() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCV, setSelectedCV] = useState<number | null>(null);
  const limit = 10;

  const { data, isLoading, refetch } = trpc.cv.list.useQuery({
    page,
    limit,
    status: status || undefined,
  });

  const { data: cvDetail } = trpc.cv.getById.useQuery(
    { id: selectedCV! },
    { enabled: !!selectedCV }
  );

  const deleteMutation = trpc.cv.delete.useMutation({
    onSuccess: () => refetch(),
  });

  const statusColors: Record<string, string> = {
    pending: "bg-[#f59e0b]/15 text-[#f59e0b] border-[#f59e0b]/30",
    processing: "bg-[#3b82f6]/15 text-[#3b82f6] border-[#3b82f6]/30",
    completed: "bg-[#22c55e]/15 text-[#22c55e] border-[#22c55e]/30",
    error: "bg-[#ef4444]/15 text-[#ef4444] border-[#ef4444]/30",
  };

  const statusLabels: Record<string, string> = {
    pending: "Pendiente",
    processing: "Procesando",
    completed: "Completado",
    error: "Error",
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100" style={{ fontFamily: "Space Grotesk" }}>
            CVs Recibidos
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {data?.total || 0} curriculums procesados
          </p>
        </div>
        <div className="flex items-center gap-2">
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
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input
            placeholder="Buscar por nombre o telefono..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 bg-[#111827] border-[#1e293b] text-slate-200 placeholder:text-slate-500 focus-visible:ring-[#4f46e5]"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-[160px] bg-[#111827] border-[#1e293b] text-slate-200 focus:ring-[#4f46e5]">
            <Filter className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent className="bg-[#111827] border-[#1e293b]">
            <SelectItem value="">Todos</SelectItem>
            <SelectItem value="pending">Pendiente</SelectItem>
            <SelectItem value="processing">Procesando</SelectItem>
            <SelectItem value="completed">Completado</SelectItem>
            <SelectItem value="error">Error</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="bg-[#111827] border border-[#1e293b] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#1e293b]">
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-5 py-3.5">
                  Usuario
                </th>
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-5 py-3.5">
                  Archivo
                </th>
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-5 py-3.5">
                  Profesion
                </th>
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-5 py-3.5">
                  Estado
                </th>
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-5 py-3.5">
                  Fecha
                </th>
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-5 py-3.5">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="px-5 py-4">
                      <div className="animate-pulse bg-[#1e293b] h-8 rounded" />
                    </td>
                  </tr>
                ))
              ) : data?.items && data.items.length > 0 ? (
                data.items.map((cv) => {
                  const parsed = cv.parsedData as Record<string, unknown> | null;
                  const careerTitle = parsed?.careerTitle as string || "-";
                  return (
                    <tr key={cv.id} className="hover:bg-[#1e293b]/30 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#4f46e5]/30 to-[#22d3ee]/30 flex items-center justify-center text-sm font-medium text-[#818cf8]">
                            {(cv.userName || "U")[0]?.toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-200">
                              {cv.userName || "Sin nombre"}
                            </p>
                            <p className="text-xs text-slate-500">{cv.userPhone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          {cv.fileType === "pdf" ? (
                            <FileText className="w-4 h-4 text-red-400" />
                          ) : (
                            <FileSpreadsheet className="w-4 h-4 text-blue-400" />
                          )}
                          <span className="text-sm text-slate-300">{cv.fileName}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm text-slate-300">{careerTitle}</span>
                      </td>
                      <td className="px-5 py-4">
                        <Badge
                          variant="outline"
                          className={statusColors[cv.status] || "text-slate-400"}
                        >
                          {statusLabels[cv.status] || cv.status}
                        </Badge>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm text-slate-500">
                          {format(new Date(cv.createdAt), "d MMM yyyy", { locale: es })}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedCV(cv.id)}
                            className="h-8 w-8 p-0 text-slate-400 hover:text-[#818cf8] hover:bg-[#4f46e5]/10"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteMutation.mutate({ id: cv.id })}
                            className="h-8 w-8 p-0 text-slate-400 hover:text-red-400 hover:bg-red-500/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <FileText className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                    <p className="text-sm text-slate-500">No hay CVs procesados aun</p>
                    <p className="text-xs text-slate-600 mt-1">
                      Los CVs enviados por WhatsApp apareceran aqui
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data && data.total > limit && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-[#1e293b]">
            <p className="text-xs text-slate-500">
              Mostrando {(page - 1) * limit + 1} a {Math.min(page * limit, data.total)} de {data.total}
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="h-8 w-8 p-0 text-slate-400 hover:text-slate-200"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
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
          </div>
        )}
      </div>

      {/* CV Detail Dialog */}
      <Dialog open={!!selectedCV} onOpenChange={() => setSelectedCV(null)}>
        <DialogContent className="max-w-2xl bg-[#111827] border-[#1e293b] text-slate-100">
          <DialogHeader>
            <DialogTitle className="text-lg" style={{ fontFamily: "Space Grotesk" }}>
              Detalle del CV
            </DialogTitle>
          </DialogHeader>
          {cvDetail && (
            <div className="space-y-4 mt-2">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#4f46e5] to-[#22d3ee] flex items-center justify-center text-lg font-bold text-white">
                  {cvDetail.user?.name?.[0]?.toUpperCase() || "?"}
                </div>
                <div>
                  <p className="text-base font-semibold text-slate-100">
                    {cvDetail.user?.name || "Sin nombre"}
                  </p>
                  <p className="text-sm text-slate-400">{cvDetail.user?.phone}</p>
                </div>
              </div>

              {cvDetail.parsedData ? (
                <div className="space-y-3">
                  {(() => {
                    const parsed = cvDetail.parsedData as Record<string, unknown>;
                    return (
                      <>
                        {parsed.careerTitle && (
                          <div>
                            <p className="text-xs font-medium text-slate-500 uppercase">Titulo Profesional</p>
                            <p className="text-sm text-slate-200 mt-0.5">{parsed.careerTitle as string}</p>
                          </div>
                        )}
                        {parsed.skills && (parsed.skills as string[]).length > 0 && (
                          <div>
                            <p className="text-xs font-medium text-slate-500 uppercase">Habilidades</p>
                            <div className="flex flex-wrap gap-1.5 mt-1.5">
                              {(parsed.skills as string[]).map((skill, i) => (
                                <span key={i} className="px-2.5 py-1 rounded-full bg-[#4f46e5]/15 text-[#818cf8] text-xs border border-[#4f46e5]/30">
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {parsed.experience && (parsed.experience as string[]).length > 0 && (
                          <div>
                            <p className="text-xs font-medium text-slate-500 uppercase">Experiencia</p>
                            <ul className="mt-1.5 space-y-1">
                              {(parsed.experience as string[]).slice(0, 5).map((exp, i) => (
                                <li key={i} className="text-sm text-slate-300 flex items-start gap-2">
                                  <span className="w-1 h-1 rounded-full bg-[#22d3ee] mt-2 shrink-0" />
                                  {exp}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {parsed.education && (parsed.education as string[]).length > 0 && (
                          <div>
                            <p className="text-xs font-medium text-slate-500 uppercase">Educacion</p>
                            <ul className="mt-1.5 space-y-1">
                              {(parsed.education as string[]).slice(0, 3).map((edu, i) => (
                                <li key={i} className="text-sm text-slate-300 flex items-start gap-2">
                                  <span className="w-1 h-1 rounded-full bg-[#f59e0b] mt-2 shrink-0" />
                                  {edu}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              ) : null}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
