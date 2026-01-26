"use client";

import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Mic, MicOff, Loader2, Save, X } from "lucide-react";
import { isVoiceInputSupported, createSpeechRecognition } from "@/lib/voice-input";
import { cn } from "@/lib/utils";

interface SpeechRecognitionInstance {
  stop: () => void;
}

interface WindowWithRecognition extends Window {
  _recognition?: SpeechRecognitionInstance;
}

interface NoteFormProps {
  initialContent?: string;
  patientId: string;
  onSubmit: (data: { content: string; type: "TEXT" | "VOICE" }) => Promise<void>;
  onCancel: () => void;
  isEditing?: boolean;
}

const MAX_CHARACTERS = 10000;

export function NoteForm({
  initialContent = "",
  patientId: _patientId,
  onSubmit,
  onCancel,
  isEditing = false,
}: NoteFormProps) {
  const t = useTranslations("Notes");
  const tCommon = useTranslations("Common");

  const [content, setContent] = useState(initialContent);
  const [isRecording, setIsRecording] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [usedVoice, setUsedVoice] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");

  useEffect(() => {
    setVoiceSupported(isVoiceInputSupported());
  }, []);

  const handleVoiceInput = useCallback(() => {
    if (!voiceSupported) return;

    if (isRecording) {
      // Stop recording - handled by recognition.stop()
      return;
    }

    const recognition = createSpeechRecognition({
      language: "es-ES",
      continuous: true,
      interimResults: true,
      onResult: (transcript, isFinal) => {
        if (isFinal) {
          setContent((prev) => {
            const newContent = prev + (prev ? " " : "") + transcript;
            return newContent.slice(0, MAX_CHARACTERS);
          });
          setInterimTranscript("");
          setUsedVoice(true);
        } else {
          setInterimTranscript(transcript);
        }
      },
      onError: (error) => {
        console.error("Voice input error:", error);
        setIsRecording(false);
        setInterimTranscript("");
      },
      onStart: () => {
        setIsRecording(true);
      },
      onEnd: () => {
        setIsRecording(false);
        setInterimTranscript("");
      },
    });

    if (recognition) {
      recognition.start();

      // Store recognition instance for stopping
      (window as WindowWithRecognition)._recognition = recognition as SpeechRecognitionInstance;
    }
  }, [voiceSupported, isRecording]);

  const stopRecording = useCallback(() => {
    const win = window as WindowWithRecognition;
    const recognition = win._recognition;
    if (recognition) {
      recognition.stop();
      win._recognition = undefined;
    }
    setIsRecording(false);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!content.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        content: content.trim(),
        type: usedVoice ? "VOICE" : "TEXT",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const characterCount = content.length;
  const isOverLimit = characterCount > MAX_CHARACTERS;

  return (
    <Card>
      <form onSubmit={handleSubmit}>
        <CardHeader>
          <CardTitle>{isEditing ? t("editNote") : t("addNote")}</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="content">{t("startTyping")}</Label>
              {voiceSupported && (
                <Button
                  type="button"
                  variant={isRecording ? "destructive" : "outline"}
                  size="sm"
                  onClick={isRecording ? stopRecording : handleVoiceInput}
                  className="gap-2"
                >
                  {isRecording ? (
                    <>
                      <MicOff className="h-4 w-4" />
                      <span className="hidden sm:inline">{t("recording")}</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" />
                      <span className="hidden sm:inline">{t("voiceInput")}</span>
                    </>
                  )}
                </Button>
              )}
            </div>

            <div className="relative">
              <Textarea
                id="content"
                value={content + (interimTranscript ? " " + interimTranscript : "")}
                onChange={(e) => setContent(e.target.value)}
                placeholder={t("startTyping")}
                className={cn(
                  "min-h-[200px] resize-none",
                  isRecording && "border-red-500 focus-visible:ring-red-500"
                )}
                disabled={isRecording}
              />

              {isRecording && (
                <div className="absolute bottom-2 left-2">
                  <Badge variant="destructive" className="animate-pulse gap-1">
                    <span className="h-2 w-2 rounded-full bg-white" />
                    {t("recording")}
                  </Badge>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className={cn(isOverLimit && "text-destructive")}>
                {t("characterCount", { count: characterCount })} / {MAX_CHARACTERS}
              </span>
              {usedVoice && <Badge variant="secondary">Voz</Badge>}
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            <X className="mr-2 h-4 w-4" />
            {tCommon("cancel")}
          </Button>
          <Button type="submit" disabled={!content.trim() || isOverLimit || isSubmitting}>
            {isSubmitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            {tCommon("save")}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
