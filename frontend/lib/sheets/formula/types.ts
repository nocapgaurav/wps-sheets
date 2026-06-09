/**
 * Formula Engine Types
 * Core type definitions for the formula parsing and evaluation system
 */

// ============================================
// Error Types (matching Excel error codes)
// ============================================

export enum FormulaErrorType {
  DIV_ZERO = '#DIV/0!',
  VALUE = '#VALUE!',
  REF = '#REF!',
  NAME = '#NAME?',
  NUM = '#NUM!',
  NA = '#N/A',
  NULL = '#NULL!',
  SPILL = '#SPILL!',
  CALC = '#CALC!',
  ERROR = '#ERROR!',
}

export interface FormulaError {
  type: FormulaErrorType;
  message?: string;
}

export function isFormulaError(value: unknown): value is FormulaError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    Object.values(FormulaErrorType).includes((value as FormulaError).type)
  );
}

export function createError(type: FormulaErrorType, message?: string): FormulaError {
  return { type, message };
}

// ============================================
// Token Types (Lexer Output)
// ============================================

export enum TokenType {
  NUMBER = 'NUMBER',
  STRING = 'STRING',
  BOOLEAN = 'BOOLEAN',
  CELL_REF = 'CELL_REF',
  IDENTIFIER = 'IDENTIFIER',
  RANGE = 'RANGE',
  SHEET_REF = 'SHEET_REF',
  PLUS = 'PLUS',
  MINUS = 'MINUS',
  MULTIPLY = 'MULTIPLY',
  DIVIDE = 'DIVIDE',
  POWER = 'POWER',
  PERCENT = 'PERCENT',
  CONCAT = 'CONCAT',
  EQUALS = 'EQUALS',
  NOT_EQUALS = 'NOT_EQUALS',
  LESS_THAN = 'LESS_THAN',
  GREATER_THAN = 'GREATER_THAN',
  LESS_EQUAL = 'LESS_EQUAL',
  GREATER_EQUAL = 'GREATER_EQUAL',
  LPAREN = 'LPAREN',
  RPAREN = 'RPAREN',
  LBRACE = 'LBRACE',
  RBRACE = 'RBRACE',
  COMMA = 'COMMA',
  SEMICOLON = 'SEMICOLON',
  COLON = 'COLON',
  FUNCTION = 'FUNCTION',
  EOF = 'EOF',
  ERROR = 'ERROR',
}

export interface Token {
  type: TokenType;
  value: string;
  position: number;
}

// ============================================
// AST Node Types (Parser Output)
// ============================================

export enum ASTNodeType {
  NUMBER = 'NUMBER',
  STRING = 'STRING',
  BOOLEAN = 'BOOLEAN',
  CELL_REF = 'CELL_REF',
  IDENTIFIER = 'IDENTIFIER',
  RANGE = 'RANGE',
  OMITTED = 'OMITTED',
  BINARY_OP = 'BINARY_OP',
  UNARY_OP = 'UNARY_OP',
  FUNCTION_CALL = 'FUNCTION_CALL',
  LAMBDA_INVOKE = 'LAMBDA_INVOKE',
  ARRAY_LITERAL = 'ARRAY_LITERAL',
  ERROR = 'ERROR',
}

export interface BaseASTNode {
  type: ASTNodeType;
}

export interface NumberNode extends BaseASTNode {
  type: ASTNodeType.NUMBER;
  value: number;
}

export interface StringNode extends BaseASTNode {
  type: ASTNodeType.STRING;
  value: string;
}

export interface BooleanNode extends BaseASTNode {
  type: ASTNodeType.BOOLEAN;
  value: boolean;
}

export interface CellRefNode extends BaseASTNode {
  type: ASTNodeType.CELL_REF;
  column: string;
  row: number;
  absoluteColumn: boolean;
  absoluteRow: boolean;
  /** Optional sheet name for cross-sheet refs (e.g. 'Sheet2'!A1). Undefined = current sheet. */
  sheet?: string;
}

export interface IdentifierNode extends BaseASTNode {
  type: ASTNodeType.IDENTIFIER;
  name: string;
}

export interface RangeNode extends BaseASTNode {
  type: ASTNodeType.RANGE;
  start: CellRefNode;
  end: CellRefNode;
  /** Optional sheet name for cross-sheet ranges (e.g. 'Sheet2'!A1:B5). Undefined = current sheet. */
  sheet?: string;
}

export interface OmittedNode extends BaseASTNode {
  type: ASTNodeType.OMITTED;
}

export type BinaryOperator = '+' | '-' | '*' | '/' | '^' | '&' | '=' | '<>' | '<' | '>' | '<=' | '>=';

export interface BinaryOpNode extends BaseASTNode {
  type: ASTNodeType.BINARY_OP;
  operator: BinaryOperator;
  left: ASTNode;
  right: ASTNode;
}

export type UnaryOperator = '+' | '-' | '%';

export interface UnaryOpNode extends BaseASTNode {
  type: ASTNodeType.UNARY_OP;
  operator: UnaryOperator;
  operand: ASTNode;
}

export interface FunctionCallNode extends BaseASTNode {
  type: ASTNodeType.FUNCTION_CALL;
  name: string;
  args: ASTNode[];
}

export interface ErrorNode extends BaseASTNode {
  type: ASTNodeType.ERROR;
  error: FormulaError;
}

export interface LambdaInvokeNode extends BaseASTNode {
  type: ASTNodeType.LAMBDA_INVOKE;
  lambda: FunctionCallNode;
  invokeArgs: ASTNode[];
}

/**
 * Array literal node — represents inline array constants like {1,2,3} or {1,2;3,4}.
 * rows is a 2-D array: outer dimension = rows (separated by semicolons),
 * inner dimension = columns (separated by commas).
 * Each element is an ASTNode (NUMBER, STRING, BOOLEAN, or UNARY_OP for negation).
 */
export interface ArrayLiteralNode extends BaseASTNode {
  type: ASTNodeType.ARRAY_LITERAL;
  rows: ASTNode[][];
}

export type ASTNode =
  | NumberNode
  | StringNode
  | BooleanNode
  | CellRefNode
  | IdentifierNode
  | RangeNode
  | OmittedNode
  | BinaryOpNode
  | UnaryOpNode
  | FunctionCallNode
  | LambdaInvokeNode
  | ArrayLiteralNode
  | ErrorNode;

// ============================================
// Evaluation Types
// ============================================

export type FormulaValue = number | string | boolean | FormulaError | null;
export type FormulaArrayValue = FormulaValue[];
export interface FormulaMatrix {
  kind: 'matrix';
  values: FormulaValue[][];
  rows: number;
  cols: number;
}
export type FormulaResult = FormulaValue | FormulaMatrix;

/**
 * Cell-value getter. Optional `sheet` parameter resolves cross-sheet references
 * (e.g. 'Sheet2'!A1). When omitted, the lookup happens on the current sheet.
 * Existing single-sheet getters remain backward compatible — the parameter is optional.
 */
export type CellValueGetter = (row: number, col: number, sheet?: string) => FormulaValue;
export type FormulaVariableValue = FormulaValue | FormulaArrayValue | FormulaMatrix;

export interface CellRange {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

// ============================================
// Function Definition Types
// ============================================

export type FormulaFunction = (args: FormulaValue[], getCellValue: CellValueGetter) => FormulaResult;

/** Helper passed to range-aware functions to expand a range AST node into a flat array */
export type RangeExpander = (rangeNode: ASTNode) => FormulaValue[] | FormulaError;
/** Helper passed to range-aware functions to evaluate a single AST node */
export type NodeEvaluator = (node: ASTNode) => FormulaValue;

/**
 * Range-aware function that receives raw AST args so it can expand each range independently.
 * Used by SUMPRODUCT, SUMIF, etc. that need to keep range arrays separate.
 */
export type RangeAwareFunction = (
  args: ASTNode[],
  expandRange: RangeExpander,
  evaluateNode: NodeEvaluator,
  getCellValue: CellValueGetter,
  parentVariables?: Record<string, FormulaVariableValue>,
) => FormulaResult;

export interface FunctionDefinition {
  name: string;
  minArgs: number;
  maxArgs: number;
  description?: string;
  calculate: FormulaFunction;
  /** If set, the evaluator calls this instead of calculate, passing raw AST args */
  calculateWithRanges?: RangeAwareFunction;
}

// ============================================
// Helper Functions
// ============================================

export function isFormula(input: string): boolean {
  return input.trim().startsWith('=');
}

export function columnLetterToIndex(column: string): number {
  let result = 0;
  for (let i = 0; i < column.length; i++) {
    result = result * 26 + (column.charCodeAt(i) - 64);
  }
  return result - 1;
}

export function indexToColumnLetter(index: number): string {
  let result = '';
  let n = index;
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

export function parseCellReference(ref: string): {
  column: string;
  row: number;
  absoluteColumn: boolean;
  absoluteRow: boolean;
} | null {
  const match = ref.match(/^(\$?)([A-Za-z]+)(\$?)(\d+)$/);
  if (!match) return null;
  
  return {
    absoluteColumn: match[1] === '$',
    column: match[2].toUpperCase(),
    absoluteRow: match[3] === '$',
    row: parseInt(match[4], 10),
  };
}

export function formatError(error: FormulaError): string {
  return error.type;
}

export function isFormulaMatrix(value: unknown): value is FormulaMatrix {
  return (
    typeof value === 'object' &&
    value !== null &&
    'kind' in value &&
    (value as FormulaMatrix).kind === 'matrix'
  );
}

export function toNumber(value: FormulaValue): number | FormulaError {
  if (typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    const upper = trimmed.toUpperCase();
    if (upper === 'TRUE') return 1;
    if (upper === 'FALSE') return 0;
    // Handle percentage strings like "5%" → 0.05
    if (trimmed.endsWith('%')) {
      const base = Number(trimmed.slice(0, -1));
      if (!isNaN(base)) return base / 100;
    }
    const num = Number(trimmed);
    if (!isNaN(num)) return num;
    return createError(FormulaErrorType.VALUE, `Cannot convert "${value}" to number`);
  }
  if (value === null) return 0;
  if (isFormulaError(value)) return value;
  return createError(FormulaErrorType.VALUE);
}
