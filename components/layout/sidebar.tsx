"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { isAdmin } from "@/lib/admin";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PatientSelector } from "@/components/patient/patient-selector";
import { usePatient } from "@/components/providers/patient-provider";
import {
  Home,
  FileText,
  Stethoscope,
  Pill,
  Activity,
  Users,
  HelpCircle,
  Settings,
  Clock,
  Shield,
  ShieldCheck,
  Bot,
  Sparkles,
  Users2,
} from "lucide-react";

// Patient-scoped nav items (will be prefixed with /p/[patientId])
const patientNavItems = [
  { href: "/dashboard", icon: Home, labelKey: "dashboard" },
  { href: "/timeline", icon: Clock, labelKey: "timeline" },
  { href: "/notes", icon: FileText, labelKey: "notes" },
  { href: "/rounds", icon: Stethoscope, labelKey: "rounds" },
  { href: "/medications", icon: Pill, labelKey: "medications" },
  { href: "/vitals", icon: Activity, labelKey: "vitals" },
  { href: "/visitors", icon: Users, labelKey: "visitors" },
  { href: "/questions", icon: HelpCircle, labelKey: "questions" },
  { href: "/chat", icon: Bot, labelKey: "chat" },
  { href: "/recap", icon: Sparkles, labelKey: "recap" },
  { href: "/settings", icon: Settings, labelKey: "settings" },
];

const bottomNavItems = [
  { href: "/patients", icon: Users2, labelKey: "patients" },
];

export function Sidebar() {
  const pathname = usePathname();
  const t = useTranslations("Navigation");
  const { data: session } = useSession();

  // Extract the locale from the pathname
  const locale = pathname.split("/")[1] ?? "es";
  const userIsAdmin = isAdmin(session?.user?.email);

  // Get current patient from context
  let currentPatientId: string | null = null;
  let isPatientOwner = false;
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const { currentPatient, patients } = usePatient();
    currentPatientId = currentPatient?.id ?? patients[0]?.id ?? null;
    isPatientOwner = currentPatient?.role === "OWNER";
  } catch {
    // PatientProvider might not be available
    // Extract patientId from URL if in patient-scoped route
    const patientIdMatch = pathname.match(/\/p\/([^/]+)/);
    currentPatientId = patientIdMatch?.[1] ?? null;
  }

  // Build patient-scoped href
  const getPatientHref = (path: string) => {
    if (currentPatientId) {
      return `/${locale}/p/${currentPatientId}${path}`;
    }
    // Fallback to old routes if no patient selected
    return `/${locale}${path}`;
  };

  // Check if current path is patient-scoped
  const isPatientScopedRoute = pathname.includes("/p/");

  return (
    <aside className="hidden w-64 shrink-0 border-r bg-background md:block">
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center border-b px-6">
          <Link href={`/${locale}/patients`} className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <span className="text-lg font-bold text-primary-foreground">H</span>
            </div>
            <span className="font-semibold">Hospital Care</span>
          </Link>
        </div>

        {/* Patient Selector */}
        <div className="border-b px-3 py-3">
          <PatientSelector className="w-full" />
        </div>

        <ScrollArea className="flex-1 px-3 py-4">
          <nav className="flex flex-col gap-1">
            {patientNavItems.map((item) => {
              const href = getPatientHref(item.href);
              // Check active state for patient-scoped routes
              const isActive = isPatientScopedRoute
                ? pathname.includes(item.href)
                : pathname.startsWith(`/${locale}${item.href}`);

              return (
                <Link
                  key={item.href}
                  href={href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {t(item.labelKey)}
                </Link>
              );
            })}
          </nav>
        </ScrollArea>

        <div className="border-t px-3 py-4">
          <nav className="flex flex-col gap-1">
            {isPatientOwner && currentPatientId && (
              <Link
                href={getPatientHref("/audit-logs")}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  pathname.includes("/audit-logs")
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <ShieldCheck className="h-4 w-4" />
                {t("auditLog")}
              </Link>
            )}
            {userIsAdmin && (
              <Link
                href={`/${locale}/admin/whitelist`}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  pathname.includes("/admin")
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Shield className="h-4 w-4" />
                {t("admin")}
              </Link>
            )}
            {bottomNavItems.map((item) => {
              const href = `/${locale}${item.href}`;
              const isActive = pathname.startsWith(href);

              return (
                <Link
                  key={item.href}
                  href={href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {t(item.labelKey)}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </aside>
  );
}
