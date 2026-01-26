"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { isAdmin } from "@/lib/admin";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Home,
  FileText,
  Stethoscope,
  Pill,
  Activity,
  Users,
  HelpCircle,
  User,
  Settings,
  Clock,
  Shield,
  Bot,
  Sparkles,
} from "lucide-react";

const navItems = [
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
];

const bottomNavItems = [
  { href: "/patient", icon: User, labelKey: "patient" },
  { href: "/settings", icon: Settings, labelKey: "settings" },
];

export function Sidebar() {
  const pathname = usePathname();
  const t = useTranslations("Navigation");
  const { data: session } = useSession();

  // Extract the locale from the pathname
  const locale = pathname.split("/")[1] ?? "es";
  const userIsAdmin = isAdmin(session?.user?.email);

  return (
    <aside className="hidden w-64 shrink-0 border-r bg-background md:block">
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center border-b px-6">
          <Link href={`/${locale}/dashboard`} className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <span className="text-lg font-bold text-primary-foreground">H</span>
            </div>
            <span className="font-semibold">Hospital Care</span>
          </Link>
        </div>

        <ScrollArea className="flex-1 px-3 py-4">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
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
        </ScrollArea>

        <div className="border-t px-3 py-4">
          <nav className="flex flex-col gap-1">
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
