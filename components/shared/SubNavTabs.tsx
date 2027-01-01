"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export interface SubNavTab {
  label: string;
  href: string;
}

export function SubNavTabs({
  tabs,
  className,
}: {
  tabs: SubNavTab[];
  className?: string;
}) {
  const pathname = usePathname();

  return (
    <div
      className={cn(
        "inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.07]",
        className,
      )}
    >
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap",
              active
                ? "bg-white/[0.10] text-white shadow-sm border border-white/10"
                : "text-white/45 hover:text-white/80 hover:bg-white/[0.04] border border-transparent",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
