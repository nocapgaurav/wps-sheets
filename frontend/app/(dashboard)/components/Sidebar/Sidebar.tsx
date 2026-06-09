"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useMenus, type MenuItem } from "@/launcher/hooks/useMenus";
import { WpsLogo } from "@/app/(dashboard)/components/WpsLogo";
import {
  AppsIcon,
  DocsAppTile,
  DriveIcon,
  HomeIcon,
  SheetsAppTile,
  SlidesAppTile,
} from "@/launcher/ui/icons/AppIcons";

const VISIBLE_KEYS = ["Home", "Drive", "Apps", "Docs", "Slides"] as const;

// Sheets-only clone: only Home is functional. Drive/Apps/Docs/Slides render
// visible-but-disabled (greyed, no navigation).
const DISABLED_KEYS = new Set(["Drive", "Apps", "Docs", "Slides"]);

const ROUTE_FOR: Record<string, string> = {
  Home: "/",
  Drive: "/drive",
  Apps: "/apps",
  Docs: "/launch/docs",
  Slides: "/slides",
  Sheets: "/sheets",
};

export function Sidebar() {
  const { menus } = useMenus();
  const pathname = usePathname();

  return (
    <aside className="flex w-[60px] shrink-0 flex-col items-center border-r border-wps-border bg-wps-bg-sidebar">
      <Link href="/" className="flex h-14 items-center justify-center">
        <WpsLogo className="h-7 w-7" />
      </Link>
      <nav className="flex w-full flex-1 flex-col items-center gap-1 pt-1">
        {menus
          .filter(visibleInSidebar)
          .map((m) => {
            if (DISABLED_KEYS.has(m.key)) {
              return <SidebarDisabled key={m.id} menu={m} />;
            }
            const route = ROUTE_FOR[m.key] ?? "/";
            const active = isActive(pathname, route);
            return (
              <SidebarLink key={m.id} menu={m} href={route} active={active} />
            );
          })}
      </nav>
    </aside>
  );
}

function visibleInSidebar(m: MenuItem): boolean {
  return (VISIBLE_KEYS as readonly string[]).includes(m.key);
}

function isActive(pathname: string | null, route: string): boolean {
  if (!pathname) return false;
  if (route === "/") return pathname === "/";
  return pathname === route || pathname.startsWith(route + "/");
}

function SidebarLink({
  menu,
  href,
  active,
}: {
  menu: MenuItem;
  href: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`relative flex h-[52px] w-[52px] flex-col items-center justify-center gap-0.5 rounded-md transition-colors ${
        active
          ? "bg-wps-active-bg text-wps-link"
          : "text-wps-text-secondary hover:bg-wps-active-bg/40"
      }`}
    >
      <MenuIconFor item={menu} active={active} />
      <span className="text-[11px] leading-none">{labelFor(menu.key)}</span>
    </Link>
  );
}

function SidebarDisabled({ menu }: { menu: MenuItem }) {
  return (
    <div
      aria-disabled
      title={`${labelFor(menu.key)} is not available in WPS Sheets`}
      className="relative flex h-[52px] w-[52px] cursor-not-allowed flex-col items-center justify-center gap-0.5 rounded-md text-wps-text-secondary opacity-40"
    >
      <MenuIconFor item={menu} active={false} />
      <span className="text-[11px] leading-none">{labelFor(menu.key)}</span>
    </div>
  );
}

function labelFor(key: string): string {
  switch (key) {
    case "Home":
      return "Home";
    case "Drive":
      return "Drive";
    case "Apps":
      return "Apps";
    case "Docs":
      return "Docs";
    case "Slides":
      return "Slides";
    case "Sheets":
      return "Sheets";
    case "AirPage":
      return "AirPage";
    default:
      return key;
  }
}

function MenuIconFor({ item, active }: { item: MenuItem; active: boolean }) {
  const cls = `h-[22px] w-[22px] ${active ? "text-wps-link" : "text-wps-text-secondary"}`;
  switch (item.key) {
    case "Home":
      return <HomeIcon className={cls} />;
    case "Drive":
      return <DriveIcon className={cls} />;
    case "Apps":
      return <AppsIcon className={cls} />;
    case "Docs":
      return <DocsAppTile />;
    case "Slides":
      return <SlidesAppTile />;
    case "Sheets":
      return <SheetsAppTile />;
    default:
      return <span className="h-[22px] w-[22px]" />;
  }
}
