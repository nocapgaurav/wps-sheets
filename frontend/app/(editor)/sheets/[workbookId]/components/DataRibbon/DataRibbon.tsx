"use client";

// Data ribbon — pixel target: WPS reference screencap 9:58:17 PM.
// Single horizontal row of `[icon] [label] [chevron]` pills with thin
// vertical dividers between groups. Replaces the previous two-row layout
// (icons on top, group labels under) which doesn't match WPS.

import { useRef, useState } from "react";
import {
  DataImportIcon,
  PivotTableIcon,
  FilterIcon,
  SortIcon,
  ConditionalFormatIcon,
  DataValidationIcon,
  DuplicatesIcon,
} from "@/sheets/ui/icons/AppIcons";
import {
  ConditionalFormatDropdown,
  type CFAction,
} from "../ConditionalFormatDropdown";
import { SortDropdown, type SortAction } from "../SortDropdown";
import { DuplicatesDropdown, type DuplicatesAction } from "../DuplicatesDropdown";
import { DataMoreDropdown, type DataMoreAction } from "../DataMoreDropdown";
import { RibbonPill, RibbonPillDivider } from "../RibbonPill";

interface DataRibbonProps {
  onInsertPivot?: () => void;
  /** Data Validation dialog (HEAD — collaboration). */
  onDataValidation?: () => void;
  /** Single callback the parent dispatches against — keeps DataRibbon
   *  unaware of CF internals (the menu config + dropdown own them). */
  onConditionalFormat?: (action: CFAction) => void;
  /** Toggle the per-column filter mode (header chevrons appear on row 1). */
  onToggleFilter?: () => void;
  /** Sort actions dispatched by the new Sort dropdown menu. */
  onSort?: (action: SortAction) => void;
  /** Opens the Import File Data dialog. */
  onDataImport?: () => void;
  /** Duplicates flyout dispatch — highlight (with color) or delete. */
  onDuplicates?: (action: DuplicatesAction) => void;
  /** "More" flyout dispatch — text-to-number, smart fill, group, etc. */
  onDataMore?: (action: DataMoreAction) => void;
  /** Row number label for Group submenu, e.g. "1". */
  groupRowLabel?: string;
  /** Column letter label for Group submenu, e.g. "A". */
  groupColLabel?: string;
}

export function DataRibbon({
  onInsertPivot,
  onDataValidation,
  onConditionalFormat,
  onToggleFilter,
  onSort,
  onDuplicates,
  onDataMore,
  groupRowLabel,
  groupColLabel,
}: DataRibbonProps) {
  const [filterActive, setFilterActive] = useState(false);
  const [cfDropdownOpen, setCfDropdownOpen] = useState(false);
  const [cfAnchorRect, setCfAnchorRect] = useState<DOMRect | null>(null);
  const cfBtnRef = useRef<HTMLDivElement>(null);
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);
  const [sortAnchorRect, setSortAnchorRect] = useState<DOMRect | null>(null);
  const sortBtnRef = useRef<HTMLDivElement>(null);
  const [dupOpen, setDupOpen] = useState(false);
  const [dupAnchorRect, setDupAnchorRect] = useState<DOMRect | null>(null);
  const dupBtnRef = useRef<HTMLDivElement>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [moreAnchorRect, setMoreAnchorRect] = useState<DOMRect | null>(null);
  const moreBtnRef = useRef<HTMLDivElement>(null);

  const openCfDropdown = () => {
    if (cfBtnRef.current) {
      setCfAnchorRect(cfBtnRef.current.getBoundingClientRect());
    }
    setCfDropdownOpen(true);
  };

  const openSortDropdown = () => {
    if (sortBtnRef.current) {
      setSortAnchorRect(sortBtnRef.current.getBoundingClientRect());
    }
    setSortDropdownOpen(true);
  };

  const openDupDropdown = () => {
    if (dupBtnRef.current) {
      setDupAnchorRect(dupBtnRef.current.getBoundingClientRect());
    }
    setDupOpen(true);
  };

  const openMoreDropdown = () => {
    if (moreBtnRef.current) {
      setMoreAnchorRect(moreBtnRef.current.getBoundingClientRect());
    }
    setMoreOpen(true);
  };

  return (
    <div className="flex h-[40px] items-center justify-[safe_center] overflow-x-auto bg-wps-bg-ribbon px-2 scrollbar-hide">
      <RibbonPill
        icon={<DataImportIcon className="h-4 w-4" />}
        label="Data Import"
        iconColor="#1e88e5"
        disabled
      />

      <RibbonPillDivider />

      <RibbonPill
        icon={<PivotTableIcon className="h-4 w-4" />}
        label="PivotTable"
        iconColor="#43a047"
        onClick={onInsertPivot}
        onChevronClick={onInsertPivot}
      />

      <RibbonPillDivider />

      <RibbonPill
        icon={<FilterIcon className="h-4 w-4" />}
        label="Filter"
        iconColor="#1f2329"
        active={filterActive}
        onClick={() => {
          setFilterActive((v) => !v);
          onToggleFilter?.();
        }}
        onChevronClick={() => {
          setFilterActive((v) => !v);
          onToggleFilter?.();
        }}
      />

      <RibbonPill
        icon={<SortIcon className="h-4 w-4" />}
        label="Sort"
        iconColor="#1768d0"
        onClick={openSortDropdown}
        onChevronClick={openSortDropdown}
        innerRef={sortBtnRef}
      />

      <RibbonPill
        icon={<ConditionalFormatIcon className="h-4 w-4" />}
        label="Conditional Formatting"
        iconColor="#20804E"
        onClick={openCfDropdown}
        onChevronClick={openCfDropdown}
        innerRef={cfBtnRef}
      />

      <RibbonPill
        icon={<DataValidationIcon className="h-4 w-4" />}
        label="Data Validation"
        iconColor="#43a047"
        onClick={onDataValidation}
        onChevronClick={onDataValidation}
      />

      <RibbonPill
        icon={<DuplicatesIcon className="h-4 w-4" />}
        label="Duplicates"
        iconColor="#43a047"
        onClick={openDupDropdown}
        onChevronClick={openDupDropdown}
        innerRef={dupBtnRef}
      />

      <RibbonPillDivider />

      <RibbonPill
        icon={
          <span className="inline-flex items-center" style={{ fontSize: 14, lineHeight: 1, color: "#666" }}>
            …
          </span>
        }
        label="More"
        iconColor="#666"
        onClick={openMoreDropdown}
        onChevronClick={openMoreDropdown}
        innerRef={moreBtnRef}
      />

      <ConditionalFormatDropdown
        open={cfDropdownOpen}
        anchorRect={cfAnchorRect}
        onClose={() => setCfDropdownOpen(false)}
        onDispatch={(action) => onConditionalFormat?.(action)}
      />

      <SortDropdown
        open={sortDropdownOpen}
        anchorRect={sortAnchorRect}
        onClose={() => setSortDropdownOpen(false)}
        onAction={(action) => onSort?.(action)}
      />

      <DuplicatesDropdown
        open={dupOpen}
        anchorRect={dupAnchorRect}
        onClose={() => setDupOpen(false)}
        onDispatch={(action) => onDuplicates?.(action)}
      />

      <DataMoreDropdown
        open={moreOpen}
        anchorRect={moreAnchorRect}
        onClose={() => setMoreOpen(false)}
        onDispatch={(action) => onDataMore?.(action)}
        rowLabel={groupRowLabel}
        colLabel={groupColLabel}
      />
    </div>
  );
}
