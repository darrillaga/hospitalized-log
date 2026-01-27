"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Bell, Loader2, Save, Send, Crown, Clock, Phone, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface NotificationSettings {
  id: string;
  patientId: string;
  enabled: boolean;
  roundReminderMinutes: number;
  isPremium: boolean;
}

interface TestResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export default function NotificationSettingsPage() {
  const t = useTranslations("Notifications");
  const tCommon = useTranslations("Common");
  const pathname = usePathname();

  // Get patientId from URL
  const patientIdMatch = pathname.match(/\/p\/([^/]+)/);
  const patientId = patientIdMatch?.[1] ?? "";

  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Form state
  const [enabled, setEnabled] = useState(true);
  const [reminderMinutes, setReminderMinutes] = useState(60);

  // Test notification state
  const [testPhone, setTestPhone] = useState("");
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);

  useEffect(() => {
    async function fetchSettings() {
      if (!patientId) return;

      try {
        const response = await fetch(`/api/notifications/settings?patientId=${patientId}`);
        if (response.ok) {
          const data = await response.json();
          setSettings(data);
          setEnabled(data.enabled);
          setReminderMinutes(data.roundReminderMinutes);
        }
      } catch (error) {
        console.error("Failed to fetch notification settings:", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchSettings();
  }, [patientId]);

  const handleSave = async () => {
    if (!patientId) return;

    setIsSaving(true);
    try {
      const response = await fetch("/api/notifications/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          enabled,
          roundReminderMinutes: reminderMinutes,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setSettings((prev) => prev ? { ...prev, ...data } : data);
        toast.success(t("settingsSaved"));
      } else {
        const error = await response.json();
        toast.error(error.error ?? t("saveError"));
      }
    } catch {
      toast.error(t("saveError"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendTest = async () => {
    if (!patientId || !testPhone.trim()) return;

    setIsSendingTest(true);
    setTestResult(null);

    try {
      const response = await fetch("/api/notifications/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          phoneNumber: testPhone.trim(),
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setTestResult(data);
        if (data.success) {
          toast.success(t("testSent"));
        } else {
          toast.error(data.error ?? t("testFailed"));
        }
      } else {
        setTestResult({ success: false, error: data.error ?? t("testFailed") });
        toast.error(data.error ?? t("testFailed"));
      }
    } catch {
      setTestResult({ success: false, error: t("testFailed") });
      toast.error(t("testFailed"));
    } finally {
      setIsSendingTest(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const isPremium = settings?.isPremium ?? false;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
          <Bell className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">{t("title")}</h1>
          <p className="text-muted-foreground">{t("subtitle")}</p>
        </div>
      </div>

      {/* Premium Warning */}
      {!isPremium && (
        <Alert>
          <Crown className="h-4 w-4" />
          <AlertTitle>{t("premiumRequired")}</AlertTitle>
          <AlertDescription>
            {t("premiumRequiredDescription")}
          </AlertDescription>
        </Alert>
      )}

      {/* Main Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {t("roundReminders")}
            {!isPremium && <Badge variant="secondary"><Crown className="mr-1 h-3 w-3" /> Premium</Badge>}
          </CardTitle>
          <CardDescription>{t("roundRemindersDescription")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Enable/Disable Toggle */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="notifications-enabled">{t("enableNotifications")}</Label>
              <p className="text-sm text-muted-foreground">{t("enableNotificationsDescription")}</p>
            </div>
            <Switch
              id="notifications-enabled"
              checked={enabled}
              onCheckedChange={setEnabled}
              disabled={!isPremium}
            />
          </div>

          {/* Reminder Time */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <Label htmlFor="reminder-minutes">{t("reminderTime")}</Label>
            </div>
            <div className="flex items-center gap-3">
              <Input
                id="reminder-minutes"
                type="number"
                min={15}
                max={1440}
                value={reminderMinutes}
                onChange={(e) => setReminderMinutes(parseInt(e.target.value) || 60)}
                className="w-24"
                disabled={!isPremium}
              />
              <span className="text-sm text-muted-foreground">{t("minutesBefore")}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              {t("reminderTimeHelp")}
            </p>
          </div>

          {/* Save Button */}
          <Button
            onClick={handleSave}
            disabled={!isPremium || isSaving}
            className="w-full sm:w-auto"
          >
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <Save className="mr-2 h-4 w-4" />
            {tCommon("save")}
          </Button>
        </CardContent>
      </Card>

      {/* Test Notification */}
      {isPremium && (
        <Card>
          <CardHeader>
            <CardTitle>{t("testNotification")}</CardTitle>
            <CardDescription>{t("testNotificationDescription")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <Label htmlFor="test-phone">{t("phoneNumber")}</Label>
            </div>
            <div className="flex gap-3">
              <Input
                id="test-phone"
                type="tel"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                placeholder="+52 55 1234 5678"
                className="flex-1"
              />
              <Button
                onClick={handleSendTest}
                disabled={!testPhone.trim() || isSendingTest}
                variant="outline"
              >
                {isSendingTest ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                {t("sendTest")}
              </Button>
            </div>

            {testResult && (
              <Alert variant={testResult.success ? "default" : "destructive"}>
                {testResult.success ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
                <AlertTitle>
                  {testResult.success ? t("testSuccess") : t("testFailed")}
                </AlertTitle>
                {testResult.error && (
                  <AlertDescription>{testResult.error}</AlertDescription>
                )}
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Info Card */}
      <Card>
        <CardHeader>
          <CardTitle>{t("howItWorks")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-inside list-disc space-y-2 text-sm text-muted-foreground">
            <li>{t("howItWorks1")}</li>
            <li>{t("howItWorks2")}</li>
            <li>{t("howItWorks3")}</li>
            <li>{t("howItWorks4")}</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
