/**
 * Design tokens for inline styles (where Tailwind classes cannot be used).
 * Values are mirrored from docs/spec.yaml#tokens and tailwind.config.ts.
 * Import these constants instead of hardcoding hex literals.
 */
export const TOKENS = {
  borderGrid: "#D8DBE0",
  borderGridActive: "#1AB17C",
  sheetsGreen: "#1AB17C",
  selectedCell: "#E8F2EC",
  bgGridHeader: "#F5F6F7",
  textSecondary: "#646A73",
} as const;
