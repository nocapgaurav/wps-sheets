import {
  FormulaError,
  FormulaErrorType,
  FormulaValue,
  createError,
} from '../types';

const CUBE_PREFIX = '__RLMS_CUBE__:';

export type CubeTokenKind = 'member' | 'set' | 'kpi';

export interface CubeMemberToken {
  kind: 'member';
  connection: string;
  expression: string;
  caption: string;
  uniqueName: string;
  name: string;
  numericValue: number | null;
}

export interface CubeSetToken {
  kind: 'set';
  connection: string;
  expression: string;
  caption: string;
  members: CubeMemberToken[];
}

export interface CubeKpiToken {
  kind: 'kpi';
  connection: string;
  kpiName: string;
  kpiProperty: string;
  caption: string;
  numericValue: number | null;
}

export type CubeToken = CubeMemberToken | CubeSetToken | CubeKpiToken;

function isFormulaError(value: unknown): value is FormulaError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    Object.values(FormulaErrorType).includes((value as FormulaError).type)
  );
}

function decodePayload(value: string): CubeToken | null {
  if (!value.startsWith(CUBE_PREFIX)) return null;

  try {
    const parsed = JSON.parse(value.slice(CUBE_PREFIX.length)) as CubeToken;
    if (!parsed || typeof parsed !== 'object' || !('kind' in parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function encodeCubeToken(token: CubeToken): string {
  return `${CUBE_PREFIX}${JSON.stringify(token)}`;
}

export function decodeCubeToken(value: FormulaValue): CubeToken | null {
  return typeof value === 'string' ? decodePayload(value) : null;
}

export function formatCubeDisplayValue(value: FormulaValue): string | null {
  const token = decodeCubeToken(value);
  if (!token) return null;

  switch (token.kind) {
    case 'member':
      return token.caption;
    case 'set':
      return token.caption || token.members.map((member) => member.caption).join(', ');
    case 'kpi':
      return token.caption;
    default:
      return null;
  }
}

function deriveCaption(expression: string): string {
  const trimmed = expression.trim();
  if (!trimmed) return '';

  const segments = [...trimmed.matchAll(/\[([^\]]+)\]/g)];
  if (segments.length > 0) {
    return segments[segments.length - 1][1];
  }

  return trimmed;
}

function extractNumericValue(text: string): number | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const direct = Number(trimmed);
  if (Number.isFinite(direct)) return direct;

  const ampMatch = trimmed.match(/&\[(-?\d+(?:\.\d+)?)\]/);
  if (ampMatch) {
    const parsed = Number(ampMatch[1]);
    return Number.isFinite(parsed) ? parsed : null;
  }

  const bracketMatch = trimmed.match(/\[(-?\d+(?:\.\d+)?)\]$/);
  if (bracketMatch) {
    const parsed = Number(bracketMatch[1]);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function normalizeConnection(value: FormulaValue): string {
  if (value === null) return '';
  return String(value);
}

function normalizeTextArg(value: FormulaValue, argName: string): string | FormulaError {
  if (isFormulaError(value)) return value;
  if (value === null || value === '') {
    return createError(FormulaErrorType.VALUE, `${argName} is required`);
  }
  return String(value);
}

function splitSetMembers(expression: string): string[] {
  const trimmed = expression.trim();
  const unwrapped =
    trimmed.startsWith('{') && trimmed.endsWith('}')
      ? trimmed.slice(1, -1)
      : trimmed;

  const members: string[] = [];
  let current = '';
  let bracketDepth = 0;
  let parenDepth = 0;
  let inString = false;

  for (let index = 0; index < unwrapped.length; index += 1) {
    const char = unwrapped[index];

    if (char === '"') {
      inString = !inString;
      current += char;
      continue;
    }

    if (!inString) {
      if (char === '[') bracketDepth += 1;
      if (char === ']') bracketDepth = Math.max(0, bracketDepth - 1);
      if (char === '(') parenDepth += 1;
      if (char === ')') parenDepth = Math.max(0, parenDepth - 1);

      if (char === ',' && bracketDepth === 0 && parenDepth === 0) {
        if (current.trim()) members.push(current.trim());
        current = '';
        continue;
      }
    }

    current += char;
  }

  if (current.trim()) members.push(current.trim());
  return members;
}

export function createCubeMemberToken(
  connectionValue: FormulaValue,
  memberExpressionValue: FormulaValue,
  captionValue?: FormulaValue,
): CubeMemberToken | FormulaError {
  const connection = normalizeConnection(connectionValue);
  const memberExpression = normalizeTextArg(memberExpressionValue, 'member_expression');
  if (isFormulaError(memberExpression)) return memberExpression;

  const captionText =
    captionValue === undefined || captionValue === null || captionValue === ''
      ? deriveCaption(memberExpression)
      : String(captionValue);

  return {
    kind: 'member',
    connection,
    expression: memberExpression,
    caption: captionText,
    uniqueName: memberExpression,
    name: deriveCaption(memberExpression),
    numericValue: extractNumericValue(memberExpression),
  };
}

export function createCubeSetToken(
  connectionValue: FormulaValue,
  setExpressionValue: FormulaValue,
  captionValue?: FormulaValue,
): CubeSetToken | FormulaError {
  const connection = normalizeConnection(connectionValue);
  const setExpression = normalizeTextArg(setExpressionValue, 'set_expression');
  if (isFormulaError(setExpression)) return setExpression;

  const memberResults = splitSetMembers(setExpression).map((expression) =>
    createCubeMemberToken(connection, expression),
  );
  const memberError = memberResults.find(
    (member): member is FormulaError => isFormulaError(member),
  );
  if (memberError) return memberError;
  const members = memberResults as CubeMemberToken[];

  const captionText =
    captionValue === undefined || captionValue === null || captionValue === ''
      ? members.map((member) => member.caption).join(', ')
      : String(captionValue);

  return {
    kind: 'set',
    connection,
    expression: setExpression,
    caption: captionText,
    members,
  };
}

export function createCubeKpiToken(
  connectionValue: FormulaValue,
  kpiNameValue: FormulaValue,
  kpiPropertyValue: FormulaValue,
  captionValue?: FormulaValue,
): CubeKpiToken | FormulaError {
  const connection = normalizeConnection(connectionValue);
  const kpiName = normalizeTextArg(kpiNameValue, 'kpi_name');
  if (isFormulaError(kpiName)) return kpiName;
  const kpiProperty = normalizeTextArg(kpiPropertyValue, 'kpi_property');
  if (isFormulaError(kpiProperty)) return kpiProperty;

  return {
    kind: 'kpi',
    connection,
    kpiName,
    kpiProperty,
    caption:
      captionValue === undefined || captionValue === null || captionValue === ''
        ? kpiName
        : String(captionValue),
    numericValue: extractNumericValue(kpiName) ?? extractNumericValue(kpiProperty),
  };
}

export function coerceCubeMember(value: FormulaValue): CubeMemberToken | FormulaError {
  const decoded = decodeCubeToken(value);
  if (decoded?.kind === 'member') return decoded;
  if (decoded?.kind === 'kpi') {
    return {
      kind: 'member',
      connection: decoded.connection,
      expression: decoded.kpiName,
      caption: decoded.caption,
      uniqueName: decoded.kpiName,
      name: decoded.kpiName,
      numericValue: decoded.numericValue,
    };
  }
  if (typeof value === 'string' && value.trim()) {
    return createCubeMemberToken('', value);
  }
  return createError(FormulaErrorType.VALUE, 'Expected a cube member');
}

export function coerceCubeSet(value: FormulaValue): CubeSetToken | FormulaError {
  const decoded = decodeCubeToken(value);
  if (decoded?.kind === 'set') return decoded;
  if (decoded?.kind === 'member') {
    return {
      kind: 'set',
      connection: decoded.connection,
      expression: decoded.expression,
      caption: decoded.caption,
      members: [decoded],
    };
  }
  if (decoded?.kind === 'kpi') {
    const member = coerceCubeMember(value);
    if (isFormulaError(member)) return member;
    return {
      kind: 'set',
      connection: member.connection,
      expression: member.expression,
      caption: member.caption,
      members: [member],
    };
  }
  if (typeof value === 'string' && value.trim()) {
    return createCubeSetToken('', value);
  }
  return createError(FormulaErrorType.VALUE, 'Expected a cube set');
}

export function getCubeMemberProperty(
  member: CubeMemberToken,
  propertyValue: FormulaValue,
): FormulaValue {
  if (isFormulaError(propertyValue)) return propertyValue;
  const property = String(propertyValue ?? '').trim().toUpperCase();

  switch (property) {
    case 'CAPTION':
    case 'MEMBER_CAPTION':
      return member.caption;
    case 'NAME':
    case 'MEMBER_NAME':
      return member.name;
    case 'UNIQUE_NAME':
    case 'UNIQUENAME':
    case 'MEMBER_UNIQUE_NAME':
      return member.uniqueName;
    case 'VALUE':
    case 'MEMBER_VALUE':
      return member.numericValue ?? createError(FormulaErrorType.NA, 'Member has no numeric value');
    default:
      return createError(FormulaErrorType.NA, `Unsupported member property: ${property}`);
  }
}

export function aggregateCubeValues(values: FormulaValue[]): number | FormulaError {
  let total = 0;
  let foundNumeric = false;

  for (const value of values) {
    if (isFormulaError(value)) return value;

    const decoded = decodeCubeToken(value);
    if (decoded?.kind === 'set') {
      for (const member of decoded.members) {
        if (member.numericValue !== null) {
          total += member.numericValue;
          foundNumeric = true;
        }
      }
      continue;
    }

    if (decoded?.kind === 'member' || decoded?.kind === 'kpi') {
      if (decoded.numericValue !== null) {
        total += decoded.numericValue;
        foundNumeric = true;
      }
      continue;
    }

    if (typeof value === 'number') {
      total += value;
      foundNumeric = true;
      continue;
    }

    if (typeof value === 'boolean') {
      total += value ? 1 : 0;
      foundNumeric = true;
      continue;
    }

    if (typeof value === 'string') {
      const numeric = extractNumericValue(value);
      if (numeric !== null) {
        total += numeric;
        foundNumeric = true;
      }
    }
  }

  if (!foundNumeric) {
    return createError(
      FormulaErrorType.NA,
      'CUBEVALUE requires numeric cube members, sets, or scalar values',
    );
  }

  return total;
}
