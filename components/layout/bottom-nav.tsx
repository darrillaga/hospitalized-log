"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Home, FileText, Stethoscope, Pill, HelpCircle } from "lucide-react";

const navItems = [
  { href: "/dashboard", icon: Home, labelKey: "home" },
  { href: "/notes", icon: FileText, labelKey: "notes" },
  { href: "/rounds", icon: Stethoscope, labelKey: "rounds" },
  { href: "/medications", icon: Pill, labelKey: "medications" },
  { href: "/questions", icon: HelpCircle, labelKey: "questions" },
];

export function BottomNav() {
  const pathname = usePathname();
  const t = useTranslations("Navigation");

  // Extract the locale from the pathname
  const locale = pathname.split("/")[1] ?? "es";

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background md:hidden">
      <div className="flex h-16 items-center justify-around">
        {navItems.map((item) => {
          const href = `/${locale}${item.href}`;
          const isActive = pathname.startsWith(href);

          return (
            <Link
              key={item.href}
              href={href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 px-3 py-2 text-xs",
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <item.icon className="h-5 w-5" />
              <span>{t(item.labelKey)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
