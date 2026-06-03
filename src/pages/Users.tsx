import { useState } from "react";
import { trpc } from "@/providers/trpc";
import {
  Users,
  Phone,
  UserCheck,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export default function UsersPage() {
  const [page, setPage] = useState(1);
  const limit = 15;

  const { data, isLoading, refetch } = trpc.whatsapp.getConversations.useQuery({ page, limit });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100" style={{ fontFamily: "Space Grotesk" }}>
            Usuarios del Bot
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {data?.length || 0} conversaciones activas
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

      <div className="bg-[#111827] border border-[#1e293b] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#1e293b]">
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-5 py-3.5">
                  Usuario
                </th>
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-5 py-3.5">
                  Telefono
                </th>
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-5 py-3.5">
                  Mensajes
                </th>
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-5 py-3.5">
                  Ultima actividad
                </th>
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-5 py-3.5">
                  Estado
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={5} className="px-5 py-4">
                      <div className="animate-pulse bg-[#1e293b] h-8 rounded" />
                    </td>
                  </tr>
                ))
              ) : data && data.length > 0 ? (
                data.map((conv, i) => (
                  <tr key={i} className="hover:bg-[#1e293b]/30 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#4f46e5]/30 to-[#22d3ee]/30 flex items-center justify-center text-sm font-medium text-[#818cf8]">
                          {(conv.user?.name || "U")[0]?.toUpperCase()}
                        </div>
                        <span className="text-sm font-medium text-slate-200">
                          {conv.user?.name || "Sin nombre"}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-slate-500" />
                        <span className="text-sm text-slate-300">{conv.phone}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm text-slate-300 font-medium">
                        {conv.messageCount}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm text-slate-500">
                        {format(new Date(conv.lastMessage), "d MMM yyyy, HH:mm", { locale: es })}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <Badge
                        variant="outline"
                        className="bg-[#22c55e]/15 text-[#22c55e] border-[#22c55e]/30"
                      >
                        <UserCheck className="w-3 h-3 mr-1" />
                        Activo
                      </Badge>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <Users className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                    <p className="text-sm text-slate-500">No hay usuarios aun</p>
                    <p className="text-xs text-slate-600 mt-1">
                      Los usuarios apareceran cuando interactuen con el bot
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {data && data.length >= limit && (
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
          <span className="text-xs text-slate-500 px-2">Pagina {page}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPage((p) => p + 1)}
            className="h-8 w-8 p-0 text-slate-400 hover:text-slate-200"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
