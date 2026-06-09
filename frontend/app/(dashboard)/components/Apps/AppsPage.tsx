"use client";

import Link from "next/link";

import {
  AppsIcon,
  DocsAppTile,
  SheetsAppTile,
  SlidesAppTile,
} from "@/launcher/ui/icons/AppIcons";

interface AppEntry {
  href: string;
  label: string;
  Tile: () => React.JSX.Element;
  blurb: string;
  disabled?: boolean;
}

// Sheets-only clone: Docs/Slides have no editor, so they're shown disabled.
const APPS: AppEntry[] = [
  {
    href: "/launch/docs",
    label: "Docs",
    Tile: () => <DocsAppTile />,
    blurb: "Word processor — .docx files",
    disabled: true,
  },
  {
    href: "/sheets",
    label: "Sheets",
    Tile: () => <SheetsAppTile />,
    blurb: "Spreadsheets — .xlsx files",
  },
  {
    href: "/slides",
    label: "Slides",
    Tile: () => <SlidesAppTile />,
    blurb: "Presentations — .pptx files",
    disabled: true,
  },
];

/** Apps directory — surfaces the per-app routes. */
export function AppsPage() {
  return (
    <section className="mx-6 mt-6 pb-12">
      <header className="mb-6 flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-wps-link/10 text-wps-link">
          <AppsIcon className="h-5 w-5" />
        </span>
        <h2 className="text-[20px] font-bold text-wps-text-primary">Apps</h2>
      </header>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {APPS.map((a) => (
          <li key={a.href}>
            <AppCard app={a} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function AppCard({ app }: { app: AppEntry }) {
  const body = (
    <>
      <app.Tile />
      <div>
        <div className="text-[15px] font-semibold text-wps-text-primary">
          {app.label}
        </div>
        <div className="text-[12px] text-wps-text-secondary">{app.blurb}</div>
      </div>
    </>
  );

  if (app.disabled) {
    return (
      <div
        aria-disabled
        title={`${app.label} is not available in WPS Sheets`}
        className="flex cursor-not-allowed items-center gap-4 rounded-lg border border-wps-border bg-wps-bg-card p-4 opacity-40"
      >
        {body}
      </div>
    );
  }

  return (
    <Link
      href={app.href}
      className="flex items-center gap-4 rounded-lg border border-wps-border bg-wps-bg-card p-4 transition-shadow hover:shadow-wps-card"
    >
      {body}
    </Link>
  );
}
