import { useState } from "react";
import { trpc } from "@/providers/trpc";
import {
  MessageSquare,
  Search,
  Bot,
  Sparkles,
  Save,
  Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function SettingsPage() {
  const { data: settings, refetch } = trpc.settings.list.useQuery();
  const updateSetting = trpc.settings.update.useMutation({
    onSuccess: () => {
      refetch();
      toast.success("Configuracion guardada");
    },
  });
  const updateBatch = trpc.settings.updateBatch.useMutation({
    onSuccess: () => {
      refetch();
      toast.success("Configuraciones guardadas");
    },
  });

  const getSetting = (key: string) => settings?.find((s) => s.key === key)?.value || "";

  const [activeTab, setActiveTab] = useState("general");

  // Form states
  const [botName, setBotName] = useState(getSetting("bot_name"));
  const [welcomeMessage, setWelcomeMessage] = useState(getSetting("welcome_message"));
  const [maxJobs, setMaxJobs] = useState(getSetting("max_jobs_per_search"));
  const [autoSend, setAutoSend] = useState(getSetting("auto_send_jobs") === "true");
  const [systemPrompt, setSystemPrompt] = useState(getSetting("system_prompt_cv"));

  const handleSaveGeneral = () => {
    updateBatch.mutate([
      { key: "bot_name", value: botName || "JobBot MX" },
      { key: "welcome_message", value: welcomeMessage || "" },
    ]);
  };

  const handleSaveSearch = () => {
    updateBatch.mutate([
      { key: "max_jobs_per_search", value: maxJobs || "10" },
      { key: "auto_send_jobs", value: autoSend ? "true" : "false" },
    ]);
  };

  const handleSaveAI = () => {
    updateSetting.mutate({ key: "system_prompt_cv", value: systemPrompt || "" });
  };

  const copyWebhookUrl = () => {
    const url = `${window.location.origin}/api/trpc/whatsapp.webhook`;
    navigator.clipboard.writeText(url);
    toast.success("URL copiada al portapapeles");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100" style={{ fontFamily: "Space Grotesk" }}>
          Configuracion
        </h1>
        <p className="text-sm text-slate-400 mt-1">Personaliza el comportamiento de tu bot</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-[#111827] border border-[#1e293b]">
          <TabsTrigger value="general" className="data-[state=active]:bg-[#4f46e5] data-[state=active]:text-white">
            <Bot className="w-4 h-4 mr-1.5" />
            General
          </TabsTrigger>
          <TabsTrigger value="whatsapp" className="data-[state=active]:bg-[#4f46e5] data-[state=active]:text-white">
            <MessageSquare className="w-4 h-4 mr-1.5" />
            WhatsApp
          </TabsTrigger>
          <TabsTrigger value="search" className="data-[state=active]:bg-[#4f46e5] data-[state=active]:text-white">
            <Search className="w-4 h-4 mr-1.5" />
            Busqueda
          </TabsTrigger>
          <TabsTrigger value="ai" className="data-[state=active]:bg-[#4f46e5] data-[state=active]:text-white">
            <Sparkles className="w-4 h-4 mr-1.5" />
            IA / Prompts
          </TabsTrigger>
        </TabsList>

        {/* General Tab */}
        <TabsContent value="general" className="space-y-6">
          <div className="bg-[#111827] border border-[#1e293b] rounded-xl p-6 space-y-5">
            <h3 className="text-base font-semibold text-slate-100" style={{ fontFamily: "Space Grotesk" }}>
              Configuracion General
            </h3>

            <div className="space-y-3">
              <Label htmlFor="botName" className="text-sm text-slate-300">
                Nombre del Bot
              </Label>
              <Input
                id="botName"
                value={botName}
                onChange={(e) => setBotName(e.target.value)}
                placeholder="JobBot MX"
                className="bg-[#1a2235] border-[#334155] text-slate-200 focus-visible:ring-[#4f46e5]"
              />
            </div>

            <div className="space-y-3">
              <Label htmlFor="welcomeMsg" className="text-sm text-slate-300">
                Mensaje de Bienvenida
              </Label>
              <Textarea
                id="welcomeMsg"
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                rows={5}
                className="bg-[#1a2235] border-[#334155] text-slate-200 focus-visible:ring-[#4f46e5] resize-none"
              />
              <p className="text-xs text-slate-500">
                Este mensaje se envia cuando un usuario escribe "hola" o "inicio"
              </p>
            </div>

            <Button
              onClick={handleSaveGeneral}
              disabled={updateBatch.isPending}
              className="bg-[#4f46e5] hover:bg-[#4f46e5]/90 text-white"
            >
              <Save className="w-4 h-4 mr-1.5" />
              Guardar Cambios
            </Button>
          </div>
        </TabsContent>

        {/* WhatsApp Tab */}
        <TabsContent value="whatsapp" className="space-y-6">
          <div className="bg-[#111827] border border-[#1e293b] rounded-xl p-6 space-y-5">
            <h3 className="text-base font-semibold text-slate-100" style={{ fontFamily: "Space Grotesk" }}>
              Configuracion de WhatsApp
            </h3>

            <div className="space-y-3">
              <Label className="text-sm text-slate-300">Webhook URL</Label>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={`${typeof window !== "undefined" ? window.location.origin : ""}/api/trpc/whatsapp.webhook`}
                  className="bg-[#1a2235] border-[#334155] text-slate-400 font-mono text-sm"
                />
                <Button
                  variant="outline"
                  onClick={copyWebhookUrl}
                  className="border-[#334155] bg-[#1a2235] text-slate-300 hover:bg-[#334155]"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-xs text-slate-500">
                Configura esta URL en tu cuenta de Twilio para recibir mensajes de WhatsApp
              </p>
            </div>

            <div className="space-y-3">
              <Label className="text-sm text-slate-300">Twilio Account SID</Label>
              <Input
                type="password"
                readOnly
                value={process.env.TWILIO_ACCOUNT_SID ? "****" + process.env.TWILIO_ACCOUNT_SID.slice(-4) : "No configurado"}
                className="bg-[#1a2235] border-[#334155] text-slate-400"
              />
              <p className="text-xs text-slate-500">
                Configurado via variable de entorno TWILIO_ACCOUNT_SID
              </p>
            </div>

            <div className="space-y-3">
              <Label className="text-sm text-slate-300">Numero de WhatsApp</Label>
              <Input
                readOnly
                value={process.env.TWILIO_WHATSAPP_NUMBER || "No configurado"}
                className="bg-[#1a2235] border-[#334155] text-slate-400"
              />
              <p className="text-xs text-slate-500">
                Configurado via variable de entorno TWILIO_WHATSAPP_NUMBER
              </p>
            </div>
          </div>
        </TabsContent>

        {/* Search Tab */}
        <TabsContent value="search" className="space-y-6">
          <div className="bg-[#111827] border border-[#1e293b] rounded-xl p-6 space-y-5">
            <h3 className="text-base font-semibold text-slate-100" style={{ fontFamily: "Space Grotesk" }}>
              Configuracion de Busqueda
            </h3>

            <div className="space-y-3">
              <Label className="text-sm text-slate-300">Maximo de empleos por busqueda</Label>
              <Input
                type="number"
                value={maxJobs}
                onChange={(e) => setMaxJobs(e.target.value)}
                min={1}
                max={50}
                className="bg-[#1a2235] border-[#334155] text-slate-200 focus-visible:ring-[#4f46e5] w-32"
              />
            </div>

            <div className="flex items-center justify-between py-2">
              <div>
                <Label className="text-sm text-slate-300">Auto-enviar empleos</Label>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enviar resultados automaticamente al usuario
                </p>
              </div>
              <Switch
                checked={autoSend}
                onCheckedChange={setAutoSend}
                className="data-[state=checked]:bg-[#4f46e5]"
              />
            </div>

            <div className="space-y-3 pt-4 border-t border-[#1e293b]">
              <Label className="text-sm text-slate-300">Fuentes de busqueda habilitadas</Label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: "source_linkedin", label: "LinkedIn" },
                  { key: "source_indeed", label: "Indeed" },
                  { key: "source_computrabajo", label: "CompuTrabajo" },
                  { key: "source_bumeran", label: "Bumeran" },
                  { key: "source_google_jobs", label: "Google Jobs" },
                ].map((source) => (
                  <div key={source.key} className="flex items-center justify-between p-3 rounded-lg bg-[#1a2235] border border-[#334155]">
                    <span className="text-sm text-slate-300">{source.label}</span>
                    <Switch
                      defaultChecked={getSetting(source.key) === "true"}
                      className="data-[state=checked]:bg-[#4f46e5]"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#1e293b]">
              <Label className="text-sm text-slate-300">Ubicaciones de busqueda</Label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: "location_toluca", label: "Toluca" },
                  { key: "location_metepc", label: "Metepec" },
                  { key: "location_lerma", label: "Lerma" },
                  { key: "location_san_mateo_atenco", label: "San Mateo Atenco" },
                ].map((loc) => (
                  <div key={loc.key} className="flex items-center justify-between p-3 rounded-lg bg-[#1a2235] border border-[#334155]">
                    <span className="text-sm text-slate-300">{loc.label}</span>
                    <Switch
                      defaultChecked={getSetting(loc.key) === "true"}
                      className="data-[state=checked]:bg-[#22c55e]"
                    />
                  </div>
                ))}
              </div>
            </div>

            <Button
              onClick={handleSaveSearch}
              disabled={updateBatch.isPending}
              className="bg-[#4f46e5] hover:bg-[#4f46e5]/90 text-white"
            >
              <Save className="w-4 h-4 mr-1.5" />
              Guardar Cambios
            </Button>
          </div>
        </TabsContent>

        {/* AI Tab */}
        <TabsContent value="ai" className="space-y-6">
          <div className="bg-[#111827] border border-[#1e293b] rounded-xl p-6 space-y-5">
            <h3 className="text-base font-semibold text-slate-100" style={{ fontFamily: "Space Grotesk" }}>
              Configuracion de IA
            </h3>

            <div className="space-y-3">
              <Label className="text-sm text-slate-300">Modelo de IA</Label>
              <Input
                readOnly
                value="GPT-4o Mini"
                className="bg-[#1a2235] border-[#334155] text-slate-400"
              />
              <p className="text-xs text-slate-500">
                Modelo configurado para analisis rapido de CVs
              </p>
            </div>

            <div className="space-y-3">
              <Label className="text-sm text-slate-300">System Prompt para Analisis de CV</Label>
              <Textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                rows={15}
                className="bg-[#1a2235] border-[#334155] text-slate-200 focus-visible:ring-[#4f46e5] resize-none font-mono text-xs leading-relaxed"
              />
              <p className="text-xs text-slate-500">
                Este prompt se usa para extraer informacion estructurada de los CVs. Modificalo con cuidado.
              </p>
            </div>

            <Button
              onClick={handleSaveAI}
              disabled={updateSetting.isPending}
              className="bg-[#4f46e5] hover:bg-[#4f46e5]/90 text-white"
            >
              <Save className="w-4 h-4 mr-1.5" />
              Guardar Cambios
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
