"use client";

import { Alert, AlertDescription, AlertTitle } from "@LangURS/ui/components/alert";
import { Badge } from "@LangURS/ui/components/badge";
import { Button } from "@LangURS/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@LangURS/ui/components/dialog";
import { Input } from "@LangURS/ui/components/input";
import { Label } from "@LangURS/ui/components/label";
import { cn } from "@LangURS/ui/lib/utils";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@LangURS/ui/components/select";
import { KeyRound, ShieldCheck, Sparkles } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import {
  type AiByokSettings,
  type AiProviderChoice,
  loadByokSettings,
  saveByokSettings,
} from "@/lib/rewriter-types";

const PROVIDER_ITEMS = [
  { label: "Auto-detect from key prefix", value: "auto" },
  { label: "Google Gemini", value: "gemini" },
  { label: "OpenAI / Compatible", value: "openai" },
];

interface AiSettingsDialogProps {
  hasServerAi: boolean;
  serverProvider: string;
  onSettingsChanged?: () => void;
  triggerClassName?: string;
}

export function AiSettingsDialog({
  hasServerAi,
  serverProvider,
  onSettingsChanged,
  triggerClassName,
}: AiSettingsDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [settings, setSettings] = React.useState<AiByokSettings>({
    provider: "auto",
    apiKey: "",
    model: "",
  });

  React.useEffect(() => {
    setSettings(loadByokSettings());
  }, [open]);

  const hasLocalKey = settings.apiKey.trim().length > 0;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveByokSettings(settings);
    onSettingsChanged?.();
    toast.success(
      settings.apiKey.trim()
        ? "Browser AI key saved locally for this device."
        : "Browser AI key cleared; using server default.",
    );
    setOpen(false);
  };

  const handleClear = () => {
    const cleared: AiByokSettings = { provider: "auto", apiKey: "", model: "" };
    setSettings(cleared);
    saveByokSettings(cleared);
    onSettingsChanged?.();
    toast.success("Browser AI key cleared.");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant="outline" size="sm" className={cn("gap-1.5", triggerClassName)} />}
      >
        <Sparkles data-icon="inline-start" />
        <span className="sr-only sm:not-sr-only">
          {hasLocalKey ? "Own key on" : hasServerAi ? "AI ready" : "Set up AI"}
        </span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-4" />
            <span>AI Provider &amp; OCR Settings</span>
          </DialogTitle>
          <DialogDescription>
            Configure an optional personal API key for live LLM rewriting, bilingual glossaries,
            meaning verification, and Vision OCR.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <Alert>
            <ShieldCheck />
            <AlertTitle className="flex items-center gap-2">
              <span>Server status:</span>
              <Badge variant={hasServerAi ? "default" : "secondary"}>
                {hasServerAi ? `Configured (${serverProvider})` : "Preview mode (no AI)"}
              </Badge>
            </AlertTitle>
            <AlertDescription>
              {hasServerAi
                ? "This deployment already has server AI, which takes priority: a personal key is not used while server AI is configured. "
                : null}
              Any key you enter here stays in your browser&apos;s localStorage and is sent to the
              LangURS server in request headers so it can call the provider for you. It is never
              saved in the database.
            </AlertDescription>
          </Alert>

          <form onSubmit={handleSave} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="byok-provider">Provider</Label>
              <Select
                items={PROVIDER_ITEMS}
                value={settings.provider}
                onValueChange={(value) => {
                  if (value === "auto" || value === "gemini" || value === "openai") {
                    setSettings((prev) => ({ ...prev, provider: value as AiProviderChoice }));
                  }
                }}
              >
                <SelectTrigger id="byok-provider" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {PROVIDER_ITEMS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="byok-key">API Key (Optional)</Label>
              <Input
                id="byok-key"
                type="password"
                placeholder="AIza... (Gemini) or sk-... (OpenAI)"
                value={settings.apiKey}
                onChange={(e) => setSettings((prev) => ({ ...prev, apiKey: e.target.value }))}
                autoComplete="off"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="byok-model">Model Override (Optional)</Label>
              <Input
                id="byok-model"
                type="text"
                placeholder="Optional, e.g. gemini-flash-latest or gpt-4o-mini"
                value={settings.model}
                onChange={(e) => setSettings((prev) => ({ ...prev, model: e.target.value }))}
                autoComplete="off"
              />
            </div>

            <DialogFooter className="pt-2">
              {hasLocalKey ? (
                <Button type="button" variant="ghost" onClick={handleClear}>
                  Clear Key
                </Button>
              ) : null}
              <Button type="submit">Save Settings</Button>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
