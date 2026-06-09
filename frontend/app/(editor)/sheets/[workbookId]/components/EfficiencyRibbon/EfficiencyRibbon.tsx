"use client";

// NEW BUILD (no direct rl_components match for WPS-specific Efficiency tab)
// Pattern adapted from HomeRibbon.tsx group structure.

import { useState } from "react";
import {
  OptimizeIcon,
  ExportPdfIcon,
  ExportImageIcon,
  ExportDbIcon,
  AutomateIcon,
  DeveloperIcon,
  ShortcutsIcon,
  ChevronDownIcon,
} from "@/sheets/ui/icons/AppIcons";
import { RibbonButton } from "../RibbonButton";

function GroupDivider() {
  return <div className="mx-1 h-6 w-px bg-wps-border self-center" />;
}

function Group({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-0.5 px-1">{children}</div>
      <span className="mt-0.5 text-[9px] leading-none text-wps-text-muted">
        {label}
      </span>
    </div>
  );
}

/** Split-button: main click + chevron dropdown */
function SplitButton({
  icon,
  label,
  onClick,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative flex">
      <button
        className="flex items-center gap-0.5 rounded-l px-1 py-0.5 text-[11px] font-medium text-wps-text-secondary transition-colors hover:bg-gray-100 hover:text-wps-text-primary cursor-pointer whitespace-nowrap"
        onClick={onClick ?? (() => setOpen((v) => !v))}
        title={label}
      >
        <span className="flex h-4 w-4 items-center justify-center shrink-0">
          {icon}
        </span>
        <span>{label}</span>
      </button>
      <button
        className="flex items-center rounded-r border-l border-wps-border px-0.5 py-0.5 text-wps-text-secondary transition-colors hover:bg-gray-100 hover:text-wps-text-primary cursor-pointer"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        title={`${label} options`}
      >
        <ChevronDownIcon className="h-3 w-3" />
      </button>
      {open && (
        <div
          className="absolute left-0 top-full z-50 mt-0.5 min-w-[160px] rounded-md border border-wps-border bg-white py-1 shadow-wps-card"
          onMouseLeave={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function EfficiencyRibbon() {
  return (
    <div className="flex h-[54px] items-center overflow-x-auto bg-wps-bg-ribbon px-2 scrollbar-hide">

      {/* File Optimization */}
      <Group label="File">
        <RibbonButton
          compact
          icon={<OptimizeIcon className="h-3.5 w-3.5" />}
          label="Optimize File Size"
          title="Optimize File Size"
          onClick={() => { /* TODO */ }}
        />
      </Group>

      <GroupDivider />

      {/* Export group */}
      <Group label="Export">
        <SplitButton
          icon={<ExportPdfIcon className="h-3.5 w-3.5" />}
          label="Export as PDF"
          onClick={() => { /* TODO */ }}
        >
          <button className="w-full px-3 py-1 text-left text-xs hover:bg-gray-50">A4 Portrait</button>
          <button className="w-full px-3 py-1 text-left text-xs hover:bg-gray-50">A4 Landscape</button>
          <button className="w-full px-3 py-1 text-left text-xs hover:bg-gray-50">Letter Portrait</button>
          <button className="w-full px-3 py-1 text-left text-xs hover:bg-gray-50">Letter Landscape</button>
          <button className="w-full px-3 py-1 text-left text-xs hover:bg-gray-50">Custom PDF Settings…</button>
        </SplitButton>

        <SplitButton
          icon={<ExportImageIcon className="h-3.5 w-3.5" />}
          label="Export as Picture"
          onClick={() => { /* TODO */ }}
        >
          <button className="w-full px-3 py-1 text-left text-xs hover:bg-gray-50">Export as PNG</button>
          <button className="w-full px-3 py-1 text-left text-xs hover:bg-gray-50">Export as JPG</button>
          <button className="w-full px-3 py-1 text-left text-xs hover:bg-gray-50">Export Selected Range</button>
        </SplitButton>

        <RibbonButton
          compact
          icon={<ExportDbIcon className="h-3.5 w-3.5" />}
          label="Export as DBSheet"
          title="Export as DBSheet (WPS)"
          onClick={() => { /* TODO */ }}
        />
      </Group>

      <GroupDivider />

      {/* Automation */}
      <Group label="Automation">
        <RibbonButton
          compact
          icon={<AutomateIcon className="h-3.5 w-3.5" />}
          label="Automated Process"
          title="Automated Process (RPA)"
          onClick={() => { /* TODO */ }}
        />
      </Group>

      <GroupDivider />

      {/* Development */}
      <Group label="Development">
        <RibbonButton
          compact
          icon={<DeveloperIcon className="h-3.5 w-3.5" />}
          label="Advanced Development"
          title="Advanced Development"
          onClick={() => { /* TODO */ }}
        />
      </Group>

      <GroupDivider />

      {/* Shortcuts */}
      <Group label="Help">
        <RibbonButton
          compact
          icon={<ShortcutsIcon className="h-3.5 w-3.5" />}
          label="Shortcuts"
          title="Keyboard Shortcuts Cheatsheet"
          onClick={() => { /* TODO */ }}
        />
      </Group>

      <div className="flex-1" />
    </div>
  );
}
