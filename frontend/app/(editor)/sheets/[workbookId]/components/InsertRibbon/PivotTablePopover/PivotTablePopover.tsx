"use client";

import { RibbonMenuList, type RibbonMenuItem } from "../RibbonMenuList";
import {
  PivotTableInsertIcon,
  SlicerIcon,
} from "@/sheets/ui/icons/InsertRibbonIcons";

interface PivotTablePopoverProps {
  onClose: () => void;
  /** Called when the user picks "PivotTable". TODO: wire to PivotBuilderPanel open action. */
  onPickPivotTable?: () => void;
}

export function PivotTablePopover({ onClose, onPickPivotTable }: PivotTablePopoverProps) {
  const ITEMS: RibbonMenuItem[] = [
    {
      key: "pivot-table",
      label: (
        <span className="flex items-center gap-2">
          <PivotTableInsertIcon className="h-4 w-4 shrink-0 text-wps-text-secondary" />
          <span>PivotTable</span>
        </span>
      ),
      onSelect: () => {
        // TODO: dispatch "open pivot builder" intent — wire to PivotBuilderPanel open action
        onPickPivotTable?.();
        console.log("[PivotTablePopover] PivotTable selected — pivot builder wiring pending");
      },
    },
    {
      key: "slicer",
      label: (
        <span className="flex items-center gap-2">
          <SlicerIcon className="h-4 w-4 shrink-0 text-wps-text-secondary" />
          <span>Slicer</span>
        </span>
      ),
      // Slicer entity not yet scaffolded — model/service/hook is a separate task
      disabled: true,
      title: "Coming soon",
    },
  ];

  return (
    <RibbonMenuList
      items={ITEMS}
      minWidth={150}
      onItemClick={(key) => {
        if (key !== "slicer") {
          onClose();
        }
      }}
    />
  );
}
