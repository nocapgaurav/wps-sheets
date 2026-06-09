export interface CellPositionContext {
  currentRow: number;
  currentCol: number;
}

let currentCellPositionContext: CellPositionContext | null = null;

export function withCellPositionContext<T>(
  context: CellPositionContext | undefined,
  callback: () => T,
): T {
  const previousContext = currentCellPositionContext;
  currentCellPositionContext = context ?? null;

  try {
    return callback();
  } finally {
    currentCellPositionContext = previousContext;
  }
}

export function getCellPositionContext(): CellPositionContext | null {
  return currentCellPositionContext;
}

export interface InformationRuntimeContext {
  currentSheetIndex: number;
  totalSheets: number;
  sheetNames: string[];
  hasFormulaAt?: (row: number, col: number) => boolean;
}

let currentInformationRuntimeContext: InformationRuntimeContext | null = null;

export function withInformationRuntimeContext<T>(
  context: InformationRuntimeContext | undefined,
  callback: () => T,
): T {
  const previousContext = currentInformationRuntimeContext;
  currentInformationRuntimeContext = context ?? null;

  try {
    return callback();
  } finally {
    currentInformationRuntimeContext = previousContext;
  }
}

export function getInformationRuntimeContext(): InformationRuntimeContext | null {
  return currentInformationRuntimeContext;
}
