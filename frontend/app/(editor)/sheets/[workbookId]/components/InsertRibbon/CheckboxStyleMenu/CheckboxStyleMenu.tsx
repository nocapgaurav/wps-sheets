"use client";

/**
 * CheckboxMenu — WPS reference: two actions, "Set Checkbox" / "Clear Checkbox".
 * Set turns the selected cell(s) into checkboxes (value 0 = unchecked); Clear
 * removes the checkbox and the cell value. The checked state is the cell value
 * (1/0) — toggled by clicking the rendered box.
 */

import { RibbonMenuList, type RibbonMenuItem } from "../RibbonMenuList";

interface CheckboxStyleMenuProps {
  onSet: () => void;
  onClear: () => void;
}

export function CheckboxStyleMenu({ onSet, onClear }: CheckboxStyleMenuProps) {
  const items: RibbonMenuItem[] = [
    { key: "set", label: "Set Checkbox", onSelect: onSet },
    { key: "clear", label: "Clear Checkbox", onSelect: onClear },
  ];
  return <RibbonMenuList items={items} minWidth={180} />;
}
