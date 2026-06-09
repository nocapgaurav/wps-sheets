/**
 * Formula Editing Types
 * Based on Univer's formula editing architecture
 */

/**
 * State machine for formula selection mode
 * Determines how cell clicks are handled during formula editing
 */
export enum FormulaSelectingType {
  /** Normal mode - clicks navigate to cells */
  NOT_SELECT = 0,
  /** Formula mode - clicks will ADD a new cell reference */
  NEED_ADD = 1,
  /** Formula mode - clicks will EDIT/REPLACE the current reference */
  CAN_EDIT = 2,
}

/**
 * Parsed sequence node from formula text
 * Represents a token in the formula
 */
export enum SequenceNodeType {
  REFERENCE = 0,   // Cell references like A1, B2:C3
  STRING = 1,      // String literals
  NUMBER = 2,      // Numeric literals
  FUNCTION = 3,    // Function names like SUM, AVERAGE
  ARRAY = 4,       // Array literals
  OPERATOR = 5,    // Operators like +, -, *, /
  UNKNOWN = 6,     // Other tokens
}

export interface SequenceNode {
  token: string;
  nodeType: SequenceNodeType;
  startIndex: number;
  endIndex: number;
}

/**
 * Reference selection with color for highlighting
 */
export interface RefSelection {
  refIndex: number;
  themeColor: string;
  token: string;
  startIndex: number;
  endIndex: number;
  range: {
    startRow: number;
    endRow: number;
    startCol: number;
    endCol: number;
  };
}

/**
 * Formula editing state
 */
export interface FormulaEditingState {
  /** Whether we're currently editing a formula (input starts with =) */
  isFormulaMode: boolean;
  /** The current formula text being edited */
  formulaText: string;
  /** Cursor position in the formula */
  cursorPosition: number;
  /** The cell being edited */
  editingCell: { row: number; col: number } | null;
  /** Parsed sequence nodes from the formula */
  sequenceNodes: SequenceNode[];
  /** Current selection mode */
  selectingType: FormulaSelectingType;
  /** Index of the node currently being edited (for CAN_EDIT mode) */
  editingNodeIndex: number | null;
  /** Colored reference selections for highlighting */
  refSelections: RefSelection[];
}

/**
 * Tokens that indicate the user can input a cell reference after them
 * These are operators and delimiters where a reference makes sense
 */
export const REF_DRAW_TOKENS = new Set([
  '=', '(', ',', '+', '-', '*', '/', '^', '&', '<', '>', ':', ';',
  '<=', '>=', '<>', ' '
]);

/**
 * Check if a character is a ref draw token (allows reference input after it)
 */
export function isRefDrawToken(char: string): boolean {
  return REF_DRAW_TOKENS.has(char);
}

/**
 * Colors for reference highlighting (cycling through these)
 */
export const FORMULA_REF_COLORS = [
  '#4285f4', // Blue
  '#ea4335', // Red
  '#34a853', // Green
  '#fbbc04', // Yellow
  '#9c27b0', // Purple
  '#ff6d00', // Orange
  '#00bcd4', // Cyan
  '#e91e63', // Pink
  '#795548', // Brown
  '#607d8b', // Blue Grey
  '#3f51b5', // Indigo
  '#009688', // Teal
];

export function getRefColor(index: number): string {
  return FORMULA_REF_COLORS[index % FORMULA_REF_COLORS.length];
}

