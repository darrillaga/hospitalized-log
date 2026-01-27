"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { UpgradePrompt } from "@/components/ui/upgrade-prompt";
import {
  Upload,
  FileText,
  Loader2,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  X,
} from "lucide-react";
import { toast } from "sonner";

type DialogState = "idle" | "selected" | "uploading" | "success" | "error";

interface ImportResult {
  importBatchId: string;
  importedCount: number;
  duplicateCount: number;
  skippedSystemMessages: number;
  parseErrors: number;
}

interface WhatsAppImportDialogProps {
  patientId: string;
  isPremium?: boolean;
}

export function WhatsAppImportDialog({ patientId, isPremium = true }: WhatsAppImportDialogProps) {
  const t = useTranslations("WhatsAppImport");
  const [open, setOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [state, setState] = useState<DialogState>("idle");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setState("idle");
    setSelectedFile(null);
    setResult(null);
    setErrorMessage("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  useEffect(() => {
    if (!open) {
      // Reset when dialog closes, but allow success state to persist briefly
      const timer = setTimeout(reset, 300);
      return () => clearTimeout(timer);
    }
  }, [open, reset]);

  const handleTriggerClick = () => {
    if (!isPremium) {
      setUpgradeOpen(true);
      return;
    }
    setOpen(true);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".txt")) {
      toast.error(t("invalidFileType"));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error(t("fileTooLarge"));
      return;
    }

    setSelectedFile(file);
    setState("selected");
    setErrorMessage("");
  };

  const handleUpload = async () => {
    if (!selectedFile || !patientId) return;

    setState("uploading");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("patientId", patientId);

      const response = await fetch("/api/notes/import-whatsapp", {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        const data: ImportResult = await response.json();
        setResult(data);
        setState("success");
      } else {
        const error = await response.json();
        setErrorMessage(error.error ?? t("uploadError"));
        setState("error");
      }
    } catch {
      setErrorMessage(t("connectionError"));
      setState("error");
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={handleTriggerClick} className="gap-2">
        <MessageSquare className="h-4 w-4" />
        {t("importButton")}
      </Button>

      <UpgradePrompt
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        feature={t("featureName")}
        featureDescription={t("featureDescription")}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>{t("description")}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* File input area */}
            {(state === "idle" || state === "selected") && (
              <>
                <div
                  className="cursor-pointer rounded-lg border-2 border-dashed p-6 text-center transition-colors hover:border-primary hover:bg-muted/50"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {selectedFile ? (
                    <div className="flex items-center justify-center gap-2">
                      <FileText className="h-5 w-5 text-green-600" />
                      <span className="text-sm font-medium">{selectedFile.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({(selectedFile.size / 1024).toFixed(0)} KB)
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          reset();
                        }}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <Upload className="mx-auto h-8 w-8 text-muted-foreground" />
                      <p className="mt-2 text-sm font-medium">{t("selectFile")}</p>
                      <p className="text-xs text-muted-foreground">{t("fileFormat")}</p>
                    </>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="text-xs">{t("exportHelp")}</AlertDescription>
                </Alert>
              </>
            )}

            {/* Uploading state */}
            {state === "uploading" && (
              <div className="flex flex-col items-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="mt-4 text-sm text-muted-foreground">{t("uploading")}</p>
              </div>
            )}

            {/* Success state */}
            {state === "success" && result && (
              <div className="space-y-3">
                <div className="flex flex-col items-center py-4">
                  <CheckCircle2 className="h-8 w-8 text-green-600" />
                  <p className="mt-2 font-medium text-green-700">{t("importSuccess")}</p>
                </div>

                <div className="rounded-lg bg-muted p-3 text-sm">
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("messagesImported")}</span>
                      <span className="font-medium">{result.importedCount}</span>
                    </div>
                    {result.duplicateCount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t("duplicatesSkipped")}</span>
                        <span className="font-medium">{result.duplicateCount}</span>
                      </div>
                    )}
                    {result.skippedSystemMessages > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t("systemSkipped")}</span>
                        <span className="font-medium">{result.skippedSystemMessages}</span>
                      </div>
                    )}
                    {result.parseErrors > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t("parseErrors")}</span>
                        <span className="font-medium">{result.parseErrors}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Error state */}
            {state === "error" && (
              <div className="space-y-3">
                <div className="flex flex-col items-center py-4">
                  <AlertCircle className="h-8 w-8 text-destructive" />
                  <p className="mt-2 text-sm text-destructive">{errorMessage}</p>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            {(state === "idle" || state === "selected") && (
              <>
                <Button variant="outline" onClick={() => setOpen(false)}>
                  {t("cancel")}
                </Button>
                <Button onClick={handleUpload} disabled={!selectedFile}>
                  <Upload className="mr-2 h-4 w-4" />
                  {t("uploadButton")}
                </Button>
              </>
            )}
            {state === "success" && (
              <Button onClick={() => setOpen(false)}>{t("done")}</Button>
            )}
            {state === "error" && (
              <>
                <Button variant="outline" onClick={() => setOpen(false)}>
                  {t("cancel")}
                </Button>
                <Button onClick={reset}>{t("tryAgain")}</Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
