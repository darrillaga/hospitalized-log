"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PatientSelector } from "@/components/patient/patient-selector";
import { usePatient } from "@/components/providers/patient-provider";
import { Menu, LogOut, Settings, Users2 } from "lucide-react";
import {
  Home,
  FileText,
  Stethoscope,
  Pill,
  Activity,
  Users,
  HelpCircle,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Patient-scoped nav items
const patientNavItems = [
  { href: "/dashboard", icon: Home, labelKey: "dashboard" },
  { href: "/timeline", icon: Clock, labelKey: "timeline" },
  { href: "/notes", icon: FileText, labelKey: "notes" },
  { href: "/rounds", icon: Stethoscope, labelKey: "rounds" },
  { href: "/medications", icon: Pill, labelKey: "medications" },
  { href: "/vitals", icon: Activity, labelKey: "vitals" },
  { href: "/visitors", icon: Users, labelKey: "visitors" },
  { href: "/questions", icon: HelpCircle, labelKey: "questions" },
];

export function Header() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const t = useTranslations("Navigation");
  const tAuth = useTranslations("Auth");

  // Extract the locale from the pathname
  const locale = pathname.split("/")[1] ?? "es";

  // Get current patient from context
  let currentPatientId: string | null = null;
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const { currentPatient, patients } = usePatient();
    currentPatientId = currentPatient?.id ?? patients[0]?.id ?? null;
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
    return `/${locale}${path}`;
  };

  // Check if current path is patient-scoped
  const isPatientScopedRoute = pathname.includes("/p/");

  const userInitials =
    session?.user?.name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) ?? "U";

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center border-b bg-background px-4 md:px-6">
      {/* Mobile menu */}
      <Sheet>
        <SheetTrigger asChild className="md:hidden">
          <Button variant="ghost" size="icon" className="mr-2">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0">
          <div className="flex h-16 items-center border-b px-6">
            <Link href={`/${locale}/patients`} className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <span className="text-lg font-bold text-primary-foreground">H</span>
              </div>
              <span className="font-semibold">Hospital Care</span>
            </Link>
          </div>

          {/* Patient Selector for mobile */}
          <div className="border-b px-3 py-3">
            <PatientSelector className="w-full" />
          </div>

          <ScrollArea className="flex-1 px-3 py-4">
            <nav className="flex flex-col gap-1">
              {patientNavItems.map((item) => {
                const href = getPatientHref(item.href);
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

              {/* Patients link */}
              <Link
                href={`/${locale}/patients`}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  pathname.startsWith(`/${locale}/patients`)
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Users2 className="h-4 w-4" />
                {t("patients")}
              </Link>
            </nav>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Logo for mobile */}
      <Link href={`/${locale}/patients`} className="flex items-center gap-2 md:hidden">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
          <span className="text-lg font-bold text-primary-foreground">H</span>
        </div>
      </Link>

      {/* Spacer */}
      <div className="flex-1" />

      {/* User menu */}
      {session?.user && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-9 w-9 rounded-full">
              <Avatar className="h-9 w-9">
                <AvatarImage src={session.user.image ?? undefined} alt={session.user.name ?? ""} />
                <AvatarFallback>{userInitials}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <div className="flex items-center justify-start gap-2 p-2">
              <div className="flex flex-col space-y-1 leading-none">
                {session.user.name && <p className="font-medium">{session.user.name}</p>}
                {session.user.email && (
                  <p className="w-[200px] truncate text-sm text-muted-foreground">
                    {session.user.email}
                  </p>
                )}
              </div>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={`/${locale}/patients`}>
                <Users2 className="mr-2 h-4 w-4" />
                {t("patients")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={`/${locale}/settings`}>
                <Settings className="mr-2 h-4 w-4" />
                {t("settings")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => signOut({ callbackUrl: `/${locale}/login` })}
              className="text-red-600 dark:text-red-400"
            >
              <LogOut className="mr-2 h-4 w-4" />
              {tAuth("signOut")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </header>
  );
}
