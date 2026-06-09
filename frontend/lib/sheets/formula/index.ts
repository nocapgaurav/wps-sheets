/**
 * Formula Engine
 * Main entry point for formula parsing and evaluation
 */

export * from './types';
export * from './informationRuntimeContext';
export { tokenize, Tokenizer } from './tokenizer';
export { parse, Parser } from './parser';
export { evaluate, Evaluator, getRangeBounds } from './evaluator';
export type { EvaluatorContext } from './evaluator';
export {
  registerFunction,
  registerFunctions,
  getFunction,
  hasFunction,
  getFunctionNames,
  getFunctionRegistry,
} from './functions/registry';

import { parse } from './parser';
import { evaluate, EvaluatorContext } from './evaluator';
import { formatCubeDisplayValue } from './functions/cubeHelpers';
import { withInformationRuntimeContext, withCellPositionContext } from './informationRuntimeContext';
import {
  isFormula,
  FormulaResult,
  isFormulaError,
  isFormulaMatrix,
  formatError,
  CellValueGetter,
  ASTNodeType,
} from './types';
import { getFunctionRegistry } from './functions/registry';

/**
 * Net parenthesis balance of a formula, ignoring parens inside string
 * literals. 0 = balanced; > 0 = missing closing parens; < 0 = extra closing
 * parens. A non-zero result means the formula is malformed and (per Excel)
 * must NOT be evaluated — it's stored/displayed as literal text instead.
 */
function parenBalance(formula: string): number {
  let openCount = 0;
  let inString = false;

  for (let i = 0; i < formula.length; i++) {
    const char = formula[i];
    if (char === '"' && (i === 0 || formula[i - 1] !== '\\')) {
      inString = !inString;
    } else if (!inString) {
      if (char === '(') openCount++;
      else if (char === ')') openCount--;
    }
  }

  return openCount;
}

/**
 * Evaluate a formula string with the given cell value getter
 */
export function evaluateFormula(
  formula: string,
  getCellValue: CellValueGetter,
  contextOverrides: Partial<EvaluatorContext> = {},
): FormulaResult {
  if (!isFormula(formula)) {
    // Not a formula - return as-is or parse as number
    const trimmed = formula.trim();
    const num = parseFloat(trimmed);
    if (!isNaN(num) && trimmed === String(num)) {
      return num;
    }
    return trimmed;
  }

  // Unbalanced parentheses → malformed formula. Excel does NOT silently
  // repair a pasted/committed formula with mismatched parens; it stores it as
  // literal text. Return the raw formula string so the cell shows what was
  // entered instead of computing a (guessed) result.
  if (parenBalance(formula) !== 0) {
    return formula;
  }

  const ast = parse(formula);

  // Excel treats function calls with 0 args (when args are required) as text, not errors
  if (ast.type === ASTNodeType.FUNCTION_CALL && ast.args.length === 0) {
    const funcDef = getFunctionRegistry().get(ast.name.toUpperCase());
    if (funcDef && funcDef.minArgs > 0) {
      return formula;
    }
  }

  const context: EvaluatorContext = { getCellValue, ...contextOverrides };
  const cellPositionCtx =
    contextOverrides.currentRow !== undefined && contextOverrides.currentCol !== undefined
      ? { currentRow: contextOverrides.currentRow, currentCol: contextOverrides.currentCol }
      : undefined;
  return withCellPositionContext(cellPositionCtx, () =>
    withInformationRuntimeContext(contextOverrides.informationContext, () =>
      evaluate(ast, context),
    ),
  );
}

/**
 * Format a formula value for display
 */
export function formatFormulaValue(value: FormulaResult): string {
  if (isFormulaMatrix(value)) {
    if (value.rows === 0 || value.cols === 0) return '';
    return formatFormulaValue(value.values[0]?.[0] ?? null);
  }
  if (value === null) return '0';
  if (isFormulaError(value)) return formatError(value);
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  const cubeDisplay = formatCubeDisplayValue(value);
  if (cubeDisplay !== null) return cubeDisplay;
  if (typeof value === 'number') {
    if (!isFinite(value)) return value > 0 ? 'Infinity' : '-Infinity';
    // Excel treats values below ~2E-13 as zero (floating-point cancellation artifacts)
    if (value !== 0 && Math.abs(value) < 2.3e-13) return '0';
    if (Number.isInteger(value)) return String(value);
    // Excel General format: up to 10 significant digits, trailing zeros removed
    const formatted = String(parseFloat(value.toPrecision(10)));
    // Match Excel's scientific notation: uppercase E, sign, 2-digit exponent
    // e.g., 2.98e-9 → 2.98E-09, 1.5e+12 → 1.5E+12
    return formatted.replace(/e([+-])(\d)$/, 'E$10$2').replace(/e([+-])/, 'E$1');
  }
  return String(value);
}
