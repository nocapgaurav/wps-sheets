import {
  FunctionDefinition,
  FormulaValue,
  FormulaErrorType,
  createError,
} from '../types';
import {
  aggregateCubeValues,
  coerceCubeMember,
  coerceCubeSet,
  createCubeKpiToken,
  createCubeMemberToken,
  createCubeSetToken,
  encodeCubeToken,
  getCubeMemberProperty,
} from './cubeHelpers';

const CUBEKPIMEMBER: FunctionDefinition = {
  name: 'CUBEKPIMEMBER',
  minArgs: 3,
  maxArgs: 4,
  description:
    'Returns a key performance indicator property and displays the KPI name in the cell',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const token = createCubeKpiToken(args[0], args[1], args[2], args[3]);
    return 'type' in token ? token : encodeCubeToken(token);
  },
};

const CUBEMEMBER: FunctionDefinition = {
  name: 'CUBEMEMBER',
  minArgs: 2,
  maxArgs: 3,
  description: 'Returns a member or tuple from the cube',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const token = createCubeMemberToken(args[0], args[1], args[2]);
    return 'type' in token ? token : encodeCubeToken(token);
  },
};

const CUBEMEMBERPROPERTY: FunctionDefinition = {
  name: 'CUBEMEMBERPROPERTY',
  minArgs: 3,
  maxArgs: 3,
  description: 'Returns the value of a member property from the cube',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const member = coerceCubeMember(args[1]);
    if ('type' in member) return member;
    return getCubeMemberProperty(member, args[2]);
  },
};

const CUBERANKEDMEMBER: FunctionDefinition = {
  name: 'CUBERANKEDMEMBER',
  minArgs: 3,
  maxArgs: 4,
  description: 'Returns the nth, or ranked, member in a set',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const set =
      typeof args[1] === 'string' && args[1].startsWith('__RLMS_CUBE__:')
        ? coerceCubeSet(args[1])
        : createCubeSetToken(args[0], args[1]);
    if ('type' in set) return set;

    const rankValue = typeof args[2] === 'number' ? args[2] : Number(args[2]);
    if (!Number.isFinite(rankValue) || rankValue < 1 || !Number.isInteger(rankValue)) {
      return createError(FormulaErrorType.VALUE, 'rank must be a positive integer');
    }

    const member = set.members[rankValue - 1];
    if (!member) {
      return createError(FormulaErrorType.NA, 'rank is outside the set');
    }

    const caption =
      args[3] === undefined || args[3] === null || args[3] === ''
        ? member.caption
        : String(args[3]);

    return encodeCubeToken({
      ...member,
      caption,
    });
  },
};

const CUBESET: FunctionDefinition = {
  name: 'CUBESET',
  minArgs: 2,
  maxArgs: 5,
  description:
    'Defines a calculated set of members or tuples by sending a set expression to the cube',
  calculate: (args: FormulaValue[]): FormulaValue => {
    const token = createCubeSetToken(args[0], args[1], args[2]);
    if ('type' in token) return token;

    const sortOrder = args[3] === undefined || args[3] === null || args[3] === '' ? 0 : Number(args[3]);
    if (Number.isFinite(sortOrder) && sortOrder !== 0) {
      const direction = sortOrder === 2 || sortOrder === 4 ? -1 : 1;
      token.members = [...token.members].sort((left, right) =>
        direction * left.caption.localeCompare(right.caption),
      );
    }

    return encodeCubeToken(token);
  },
};

const CUBEVALUE: FunctionDefinition = {
  name: 'CUBEVALUE',
  minArgs: 2,
  maxArgs: Infinity,
  description: 'Returns an aggregated value from the cube',
  calculate: (args: FormulaValue[]): FormulaValue => {
    return aggregateCubeValues(args.slice(1));
  },
};

export const cubeFunctions: FunctionDefinition[] = [
  CUBEKPIMEMBER,
  CUBEMEMBER,
  CUBEMEMBERPROPERTY,
  CUBERANKEDMEMBER,
  CUBESET,
  CUBEVALUE,
];
