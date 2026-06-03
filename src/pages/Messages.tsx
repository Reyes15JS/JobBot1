import { useState } from "react";
import { trpc } from "@/providers/trpc";
import {
  MessageCircle,
  Send,
  RefreshCw,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export default function Messages() {
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [replyMessage, setReplyMessage] = useState("");

  const { data: conversations, isLoading, refetch } = trpc.whatsapp.getConversations.useQuery({
    page: 1,
    limit: 20,
  });

  const { data: messages } = trpc.whatsapp.getHistory.useQuery(
    { phone: selectedPhone!, page: 1, limit: 50 },
    { enabled: !!selectedPhone, refetchInterval: 5000 }
  );

  const sendMessage = trpc.whatsapp.sendMessage.useMutation({
    onSuccess: () => {
      setReplyMessage("");
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100" style={{ fontFamily: "Space Grotesk" }}>
            Mensajes WhatsApp
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Conversaciones con usuarios del bot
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

      <div className="bg-[#111827] border border-[#1e293b] rounded-xl overflow-hidden flex h-[calc(100vh-220px)] min-h-[500px]">
        {/* Conversation List */}
        <div className="w-80 border-r border-[#1e293b] flex flex-col shrink-0">
          <div className="p-3 border-b border-[#1e293b]">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Conversaciones
            </p>
          </div>
          <ScrollArea className="flex-1">
            <div className="divide-y divide-[#1e293b]">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="p-3">
                    <div className="animate-pulse bg-[#1e293b] h-12 rounded" />
                  </div>
                ))
              ) : conversations && conversations.length > 0 ? (
                conversations.map((conv, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedPhone(conv.phone)}
                    className={`w-full p-3 text-left transition-colors hover:bg-[#1e293b]/50 ${
                      selectedPhone === conv.phone ? "bg-[#4f46e5]/10 border-l-2 border-[#4f46e5]" : "border-l-2 border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#4f46e5]/30 to-[#22d3ee]/30 flex items-center justify-center text-sm font-medium text-[#818cf8] shrink-0">
                        {(conv.user?.name || "U")[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-200 truncate">
                          {conv.user?.name || conv.phone}
                        </p>
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {conv.lastBody?.substring(0, 40) || "..."}
                        </p>
                      </div>
                      {conv.messageCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#4f46e5] text-white text-[10px] font-medium shrink-0">
                          {conv.messageCount}
                        </span>
                      )}
                    </div>
                  </button>
                ))
              ) : (
                <div className="p-8 text-center">
                  <MessageCircle className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                  <p className="text-xs text-slate-500">Sin conversaciones</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col">
          {selectedPhone ? (
            <>
              {/* Chat Header */}
              <div className="p-3 border-b border-[#1e293b] flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#4f46e5]/30 to-[#22d3ee]/30 flex items-center justify-center text-sm font-medium text-[#818cf8]">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-200">{selectedPhone}</p>
                  <p className="text-xs text-[#22c55e]">En linea</p>
                </div>
              </div>

              {/* Messages */}
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-3">
                  {messages && messages.length > 0 ? (
                    [...messages].reverse().map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.direction === "incoming" ? "justify-start" : "justify-end"}`}
                      >
                        <div
                          className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                            msg.direction === "incoming"
                              ? "bg-[#1e293b] text-slate-200 rounded-bl-md"
                              : "bg-[#4f46e5] text-white rounded-br-md"
                          }`}
                        >
                          {msg.messageType === "document" ? (
                            <div className="flex items-center gap-2">
                              <svg className="w-5 h-5 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                              <span className="text-sm">Documento</span>
                            </div>
                          ) : (
                            <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                          )}
                          <p className={`text-[10px] mt-1 ${msg.direction === "incoming" ? "text-slate-500" : "text-indigo-200"}`}>
                            {format(new Date(msg.createdAt), "HH:mm", { locale: es })}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center justify-center h-full py-12">
                      <p className="text-sm text-slate-500">Sin mensajes</p>
                    </div>
                  )}
                </div>
              </ScrollArea>

              {/* Reply Input */}
              <div className="p-3 border-t border-[#1e293b]">
                <div className="flex gap-2">
                  <Textarea
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    placeholder="Escribe un mensaje..."
                    className="min-h-[44px] max-h-[120px] bg-[#1e293b] border-[#334155] text-slate-200 placeholder:text-slate-500 focus-visible:ring-[#4f46e5] resize-none"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && replyMessage.trim()) {
                        e.preventDefault();
                        sendMessage.mutate({ phone: selectedPhone, message: replyMessage });
                      }
                    }}
                  />
                  <Button
                    onClick={() => {
                      if (replyMessage.trim()) {
                        sendMessage.mutate({ phone: selectedPhone, message: replyMessage });
                      }
                    }}
                    disabled={!replyMessage.trim() || sendMessage.isPending}
                    className="h-[44px] px-4 bg-[#4f46e5] hover:bg-[#4f46e5]/90 text-white shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="w-16 h-16 rounded-2xl bg-[#1e293b] flex items-center justify-center mb-4">
                <MessageCircle className="w-8 h-8 text-slate-500" />
              </div>
              <p className="text-sm text-slate-400">Selecciona una conversacion</p>
              <p className="text-xs text-slate-600 mt-1">
                Elige un chat de la lista para ver los mensajes
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
