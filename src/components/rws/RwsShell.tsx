"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Cpu,
  Download,
  FolderGit2,
  ListChecks,
  ScanSearch,
  Smartphone,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "الرئيسية", icon: Cpu },
  { href: "/rws/studio-ui", label: "واجهة الهاتف", icon: Smartphone },
  { href: "/rws/repo", label: "المستودع", icon: FolderGit2 },
  { href: "/rws/roadmap", label: "المراحل", icon: ListChecks },
  { href: "/rws/inspector", label: "فاحص GLB", icon: ScanSearch },
];

export function RwsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";

  return (
    <div className="rws-shell" dir="rtl">
      <header className="rws-topbar">
        <div className="rws-topbar-inner">
          <Link href="/" className="rws-brand">
            <span className="rws-brand-badge">
              <Cpu size={19} strokeWidth={2.2} />
            </span>
            <span className="rws-brand-text">
              <strong className="rws-latin">RWS ENGINE</strong>
              <small>C++20 · Vulkan · Kotlin</small>
            </span>
          </Link>

          <nav className="rws-desk-nav" aria-label="التنقل الرئيسي">
            {NAV_ITEMS.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href} className={active ? "active" : ""}>
                  <item.icon size={15} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <a href="/releases/RWS-ENGINE.zip" download="RWS-ENGINE.zip" className="rws-dl-btn">
            <Download size={14} />
            <span>تحميل المستودع</span>
          </a>
        </div>
      </header>

      <main className="rws-container">{children}</main>

      <nav className="rws-bottom-nav" aria-label="تنقل الهاتف">
        {NAV_ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} className={active ? "active" : ""}>
              <item.icon size={19} strokeWidth={active ? 2.2 : 1.7} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
