/**
 * Function Metadata
 * Definitions for all supported functions with descriptions and categories
 */

import { cubeFunctionMetadata } from './cubeFunctionMetadata';
import { engineeringFunctionMetadata } from './engineeringFunctionMetadata';
import { additionalStatisticalMetadata } from './statisticalFunctionMetadata';

export type FunctionCategory =
  | 'Math & Trig'
  | 'Statistical'
  | 'Logical'
  | 'Text'
  | 'Date & Time'
  | 'Lookup & Reference'
  | 'Financial'
  | 'Information'
  | 'Database'
  | 'Engineering'
  | 'Cube';

export interface FunctionParameter {
  name: string;
  description: string;
  optional?: boolean;
}

export interface FunctionSignature {
  label: string;
  syntax: string;
  parameters: FunctionParameter[];
}

export interface FunctionMetadata {
  name: string;
  category: FunctionCategory;
  description: string;
  syntax: string;
  example?: string;
  parameters?: FunctionParameter[];
  signatures?: FunctionSignature[];
  learnMoreUrl?: string;
}

/**
 * All supported functions with metadata
 */
export const FUNCTION_METADATA: FunctionMetadata[] = [
  // Math & Trig
  {
    name: 'SUM',
    category: 'Math & Trig',
    description: 'Adds all the numbers in a range of cells.',
    syntax: 'SUM(number1, [number2], ...)',
    example: '=SUM(A1:A3)',
    parameters: [
      {
        name: 'number1',
        description: 'number1,number2,... are 1 to 255 numbers to sum. Logical values and text are ignored in cells, included if typed as arguments',
        optional: false,
      },
      {
        name: '[number2]',
        description: 'number1,number2,... are 1 to 255 numbers to sum. Logical values and text are ignored in cells, included if typed as arguments',
        optional: true,
      },
    ],
  },
  {
    name: 'SUMIF',
    category: 'Math & Trig',
    description: 'Adds the cells specified by a given condition or criteria',
    syntax: 'SUMIF(range, criteria, [sum_range])',
    example: '=SUMIF(A2:A5, ">160000")',
    parameters: [
      { name: 'range', description: 'is the range of cells you want evaluated', optional: false },
      { name: 'criteria', description: 'is the condition or criteria in the form of a number, expression, or text that defines which cells will be added', optional: false },
      { name: '[sum_range]', description: 'are the actual cells to sum. If omitted, the cells in range are used', optional: true },
    ],
  },
  {
    name: 'SUMIFS',
    category: 'Math & Trig',
    description: 'Adds the cells specified by a given set of conditions or criteria',
    syntax: 'SUMIFS(sum_range, criteria_range1, criteria1, [criteria_range2, criteria2], ...)',
    example: '=SUMIFS(A2:A9, B2:B9, "<>Bananas", C2:C9, "Tom")',
    parameters: [
      { name: 'sum_range', description: 'is the range of cells to sum', optional: false },
      { name: 'criteria_range1', description: 'is the range of cells you want evaluated for the particular condition', optional: false },
      { name: 'criteria1', description: 'is the condition or criteria that defines which cells will be added', optional: false },
      { name: '[criteria_range2]', description: 'additional ranges to evaluate for more conditions', optional: true },
      { name: '[criteria2]', description: 'additional conditions that define which cells will be added', optional: true },
    ],
  },
  {
    name: 'SUMPRODUCT',
    category: 'Math & Trig',
    description: 'Returns the sum of the products of corresponding ranges or arrays',
    syntax: 'SUMPRODUCT(array1, [array2], ...)',
    example: '=SUMPRODUCT(A2:A5, B2:B5)',
    parameters: [
      { name: 'array1', description: 'The first array argument whose components you want to multiply and then add', optional: false },
      { name: '[array2]', description: 'Additional array arguments, up to 255', optional: true },
    ],
  },
  {
    name: 'SUMSQ',
    category: 'Math & Trig',
    description: 'Returns the sum of the squares of the arguments',
    syntax: 'SUMSQ(number1, [number2], ...)',
    example: '=SUMSQ(3, 4)',
    parameters: [
      { name: 'number1', description: 'The first number argument for which you want the sum of the squares', optional: false },
      { name: '[number2]', description: 'Additional number arguments, up to 255', optional: true },
    ],
  },
  {
    name: 'SUMX2MY2',
    category: 'Math & Trig',
    description: 'Returns the sum of the difference of squares of corresponding values in two arrays',
    syntax: 'SUMX2MY2(array_x, array_y)',
    example: '=SUMX2MY2(A2:A5, B2:B5)',
    parameters: [
      { name: 'array_x', description: 'The first array or range of values', optional: false },
      { name: 'array_y', description: 'The second array or range of values', optional: false },
    ],
  },
  {
    name: 'SUMX2PY2',
    category: 'Math & Trig',
    description: 'Returns the sum of the sum of squares of corresponding values in two arrays',
    syntax: 'SUMX2PY2(array_x, array_y)',
    example: '=SUMX2PY2(A2:A5, B2:B5)',
    parameters: [
      { name: 'array_x', description: 'The first array or range of values', optional: false },
      { name: 'array_y', description: 'The second array or range of values', optional: false },
    ],
  },
  {
    name: 'SUMXMY2',
    category: 'Math & Trig',
    description: 'Sums the squares of differences in two ranges',
    syntax: 'SUMXMY2(array_x, array_y)',
    example: '=SUMXMY2(A2:A5, B2:B5)',
    parameters: [
      { name: 'array_x', description: 'The first array or range of values', optional: false },
      { name: 'array_y', description: 'The second array or range of values', optional: false },
    ],
  },
  {
    name: 'DSUM',
    category: 'Database',
    description: 'Adds the numbers in a column in a database that match conditions',
    syntax: 'DSUM(database, field, criteria)',
    example: '=DSUM(A1:C10, "Sales", E1:F2)',
    parameters: [
      {
        name: 'database',
        description: 'The range of cells that makes up the database, including the header row',
        optional: false,
      },
      {
        name: 'field',
        description: 'The column used in the function, specified by label or index',
        optional: false,
      },
      {
        name: 'criteria',
        description: 'The range of cells that contains the conditions you specify',
        optional: false,
      },
    ],
  },
  {
    name: 'IMSUM',
    category: 'Engineering',
    description: 'Returns the sum of complex numbers',
    syntax: 'IMSUM(inumber1, [inumber2], ...)',
    example: '=IMSUM("3+4i", "5-2i")',
    parameters: [
      {
        name: 'inumber1',
        description: 'The first complex number to add',
        optional: false,
      },
      {
        name: '[inumber2]',
        description: 'Additional complex numbers to add',
        optional: true,
      },
    ],
  },
  {
    name: 'SERIESSUM',
    category: 'Math & Trig',
    description: 'Returns the sum of a power series based on a formula',
    syntax: 'SERIESSUM(x, n, m, coefficients)',
    example: '=SERIESSUM(PI()/4, 0, 2, A1:A5)',
    parameters: [
      {
        name: 'x',
        description: 'The input value for the power series',
        optional: false,
      },
      {
        name: 'n',
        description: 'The initial power to which x is raised',
        optional: false,
      },
      {
        name: 'm',
        description: 'The step by which the power increases for each term',
        optional: false,
      },
      {
        name: 'coefficients',
        description: 'The coefficients that define the series terms',
        optional: false,
      },
    ],
  },
  {
    name: 'AVERAGE',
    category: 'Statistical',
    description: 'Returns the average of its arguments',
    syntax: 'AVERAGE(number1, [number2], ...)',
    example: '=AVERAGE(A1:A10)',
    parameters: [
      {
        name: 'number1',
        description: 'The first number, cell reference, or range for which you want the average',
        optional: false,
      },
      {
        name: '[number2]',
        description: 'Additional numbers, cell references or ranges for which you want the average, up to a maximum of 255',
        optional: true,
      },
    ],
  },
  {
    name: 'MIN',
    category: 'Statistical',
    description: 'Returns the smallest value, ignoring logical values',
    syntax: 'MIN(number1, [number2], ...)',
    example: '=MIN(A1:A10)',
    parameters: [
      {
        name: 'number1',
        description: 'The first number or range for which you want to find the minimum value',
        optional: false,
      },
      {
        name: '[number2]',
        description: 'Additional numbers or ranges, up to 255. Empty cells, logical values, or text are ignored',
        optional: true,
      },
    ],
  },
  {
    name: 'MINA',
    category: 'Statistical',
    description: 'Returns the smallest value in a list of arguments, including logical values and text',
    syntax: 'MINA(value1, [value2], ...)',
    example: '=MINA(A1:A10)',
    parameters: [
      {
        name: 'value1',
        description: 'The first value, cell reference, or range for which you want the minimum',
        optional: false,
      },
      {
        name: '[value2]',
        description: 'Additional values, cell references, or ranges, up to 255. TRUE evaluates as 1, FALSE as 0, and text as 0',
        optional: true,
      },
    ],
  },
  {
    name: 'MINIFS',
    category: 'Statistical',
    description: 'Returns the minimum value among cells specified by a given set of conditions or criteria',
    syntax: 'MINIFS(min_range, criteria_range1, criteria1, [criteria_range2, criteria2], ...)',
    example: '=MINIFS(A2:A9, B2:B9, "A", C2:C9, ">0")',
    parameters: [
      {
        name: 'min_range',
        description: 'The actual range of cells in which the minimum value will be determined',
        optional: false,
      },
      {
        name: 'criteria_range1',
        description: 'The range of cells you want evaluated by the associated criteria',
        optional: false,
      },
      {
        name: 'criteria1',
        description: 'The condition in the form of a number, expression, or text that defines which cells will be evaluated',
        optional: false,
      },
    ],
  },
  {
    name: 'DMIN',
    category: 'Database',
    description: 'Returns smallest number in a column in a database',
    syntax: 'DMIN(database, field, criteria)',
    example: '=DMIN(A1:C10, "Sales", E1:F2)',
    parameters: [
      {
        name: 'database',
        description: 'The range of cells that makes up the database, including the header row',
        optional: false,
      },
      {
        name: 'field',
        description: 'The column used in the function, specified by label or index',
        optional: false,
      },
      {
        name: 'criteria',
        description: 'The range of cells that contains the conditions you specify',
        optional: false,
      },
    ],
  },
  {
    name: 'MAX',
    category: 'Statistical',
    description: 'Returns the largest value, ignoring logical values',
    syntax: 'MAX(number1, [number2], ...)',
    example: '=MAX(A1:A10)',
    parameters: [
      {
        name: 'number1',
        description: 'The first number or range for which you want to find the maximum value',
        optional: false,
      },
      {
        name: '[number2]',
        description: 'Additional numbers or ranges, up to 255. Empty cells, logical values, or text are ignored',
        optional: true,
      },
    ],
  },
  {
    name: 'MAXA',
    category: 'Statistical',
    description: 'Returns the largest value in a list of arguments, including logical values and text',
    syntax: 'MAXA(value1, [value2], ...)',
    example: '=MAXA(A1:A10)',
    parameters: [
      {
        name: 'value1',
        description: 'The first value, cell reference, or range for which you want the maximum',
        optional: false,
      },
      {
        name: '[value2]',
        description: 'Additional values, cell references, or ranges, up to 255. TRUE evaluates as 1, FALSE as 0, and text as 0',
        optional: true,
      },
    ],
  },
  {
    name: 'MAXIFS',
    category: 'Statistical',
    description: 'Returns the maximum value among cells specified by a given set of conditions or criteria',
    syntax: 'MAXIFS(max_range, criteria_range1, criteria1, [criteria_range2, criteria2], ...)',
    example: '=MAXIFS(A2:A9, B2:B9, "A", C2:C9, ">0")',
    parameters: [
      {
        name: 'max_range',
        description: 'The actual range of cells in which the maximum value will be determined',
        optional: false,
      },
      {
        name: 'criteria_range1',
        description: 'The range of cells you want evaluated by the associated criteria',
        optional: false,
      },
      {
        name: 'criteria1',
        description: 'The condition in the form of a number, expression, or text that defines which cells will be evaluated',
        optional: false,
      },
    ],
  },
  {
    name: 'DMAX',
    category: 'Database',
    description: 'Returns largest number in a column in a database',
    syntax: 'DMAX(database, field, criteria)',
    example: '=DMAX(A1:C10, "Sales", E1:F2)',
    parameters: [
      {
        name: 'database',
        description: 'The range of cells that makes up the database, including the header row',
        optional: false,
      },
      {
        name: 'field',
        description: 'The column used in the function, specified by label or index',
        optional: false,
      },
      {
        name: 'criteria',
        description: 'The range of cells that contains the conditions you specify',
        optional: false,
      },
    ],
  },
  {
    name: 'COUNT',
    category: 'Statistical',
    description: 'Counts cells with numbers',
    syntax: 'COUNT(value1, [value2], ...)',
    example: '=COUNT(A1:A10)',
    parameters: [
      {
        name: 'value1',
        description: 'The first item, cell reference, or range to count numbers',
        optional: false,
      },
      {
        name: '[value2]',
        description: 'Additional items, cell references, or ranges, up to 255. Only numbers are counted',
        optional: true,
      },
    ],
  },
  {
    name: 'COUNTA',
    category: 'Statistical',
    description: 'Counts non-empty cells',
    syntax: 'COUNTA(value1, [value2], ...)',
    example: '=COUNTA(A1:A10)',
    parameters: [
      {
        name: 'value1',
        description: 'The first argument representing the values to count',
        optional: false,
      },
      {
        name: '[value2]',
        description: 'Additional arguments representing values to count, up to 255. Counts all non-empty cells',
        optional: true,
      },
    ],
  },
  {
    name: 'ABS',
    category: 'Math & Trig',
    description: 'Returns the absolute value',
    syntax: 'ABS(number)',
    example: '=ABS(-5)',
    parameters: [
      {
        name: 'number',
        description: 'The real number for which you want the absolute value',
        optional: false,
      },
    ],
  },
  {
    name: 'SQRT',
    category: 'Math & Trig',
    description: 'Returns the square root',
    syntax: 'SQRT(number)',
    example: '=SQRT(16)',
    parameters: [
      {
        name: 'number',
        description: 'The number for which you want the square root. Must be positive',
        optional: false,
      },
    ],
  },
  {
    name: 'POWER',
    category: 'Math & Trig',
    description: 'Returns a number raised to a power',
    syntax: 'POWER(number, power)',
    example: '=POWER(2, 3)',
    parameters: [
      {
        name: 'number',
        description: 'The base number. Can be any real number',
        optional: false,
      },
      {
        name: 'power',
        description: 'The exponent to which the base number is raised',
        optional: false,
      },
    ],
  },
  {
    name: 'ROUND',
    category: 'Math & Trig',
    description: 'Rounds a number to specified digits',
    syntax: 'ROUND(number, num_digits)',
    example: '=ROUND(2.567, 2)',
    parameters: [
      {
        name: 'number',
        description: 'The number you want to round',
        optional: false,
      },
      {
        name: 'num_digits',
        description: 'The number of digits to which you want to round. Positive rounds right of decimal, negative rounds left',
        optional: false,
      },
    ],
  },
  {
    name: 'FLOOR',
    category: 'Math & Trig',
    description: 'Rounds down toward zero',
    syntax: 'FLOOR(number, [significance])',
    example: '=FLOOR(2.5, 1)',
    parameters: [
      {
        name: 'number',
        description: 'The numeric value you want to round',
        optional: false,
      },
      {
        name: '[significance]',
        description: 'The multiple to which you want to round. Default is 1',
        optional: true,
      },
    ],
  },
  {
    name: 'CEILING',
    category: 'Math & Trig',
    description: 'Rounds up away from zero',
    syntax: 'CEILING(number, [significance])',
    example: '=CEILING(2.5, 1)',
    parameters: [
      {
        name: 'number',
        description: 'The value you want to round',
        optional: false,
      },
      {
        name: '[significance]',
        description: 'The multiple to which you want to round. Default is 1',
        optional: true,
      },
    ],
  },
  {
    name: 'MOD',
    category: 'Math & Trig',
    description: 'Returns the division remainder',
    syntax: 'MOD(number, divisor)',
    example: '=MOD(7, 3)',
    parameters: [
      {
        name: 'number',
        description: 'The number for which you want to find the remainder',
        optional: false,
      },
      {
        name: 'divisor',
        description: 'The number by which you want to divide. Cannot be zero',
        optional: false,
      },
    ],
  },
  {
    name: 'PI',
    category: 'Math & Trig',
    description: 'Returns the value of pi',
    syntax: 'PI()',
    example: '=PI()',
    parameters: [],
  },
  {
    name: 'RAND',
    category: 'Math & Trig',
    description: 'Returns a random number between 0 and 1',
    syntax: 'RAND()',
    example: '=RAND()',
    parameters: [],
  },
  {
    name: 'RANDBETWEEN',
    category: 'Math & Trig',
    description: 'Returns a random integer between two numbers',
    syntax: 'RANDBETWEEN(bottom, top)',
    example: '=RANDBETWEEN(1, 100)',
    parameters: [
      {
        name: 'bottom',
        description: 'The smallest integer the function will return',
        optional: false,
      },
      {
        name: 'top',
        description: 'The largest integer the function will return',
        optional: false,
      },
    ],
  },
  // Logical functions
  {
    name: 'FALSE',
    category: 'Logical',
    description: 'Returns the logical value FALSE',
    syntax: 'FALSE()',
    example: '=FALSE()',
    parameters: [],
  },
  {
    name: 'IF',
    category: 'Logical',
    description: 'Returns TRUE or FALSE based on a condition',
    syntax: 'IF(logical_test, value_if_true, [value_if_false])',
    example: '=IF(A1>10, "Yes", "No")',
    parameters: [
      {
        name: 'logical_test',
        description: 'Any value or expression that can be evaluated to TRUE or FALSE',
        optional: false,
      },
      {
        name: 'value_if_true',
        description: 'The value that you want returned if the logical test is TRUE',
        optional: false,
      },
      {
        name: '[value_if_false]',
        description: 'The value that you want returned if the logical test is FALSE',
        optional: true,
      },
    ],
  },
  {
    name: 'AND',
    category: 'Logical',
    description: 'Returns TRUE if all arguments are TRUE',
    syntax: 'AND(logical1, [logical2], ...)',
    example: '=AND(A1>0, B1>0)',
    parameters: [
      {
        name: 'logical1',
        description: 'The first condition that you want to test that can evaluate to TRUE or FALSE',
        optional: false,
      },
      {
        name: '[logical2]',
        description: 'Additional conditions to test, up to 255. All must be TRUE for the function to return TRUE',
        optional: true,
      },
    ],
  },
  {
    name: 'BYCOL',
    category: 'Logical',
    description: 'Applies a LAMBDA function to each column and returns an array of the results.',
    syntax: 'BYCOL(array, [function])',
    parameters: [
      { name: 'array', description: 'is an array to be separated by column', optional: false },
      { name: 'function', description: 'is a LAMBDA that is called to scan each column', optional: true },
    ],
  },
  {
    name: 'BYROW',
    category: 'Logical',
    description: 'Applies a LAMBDA function to each row and returns an array of the results.',
    syntax: 'BYROW(array, [function])',
    parameters: [
      { name: 'array', description: 'is an array to be separated by row', optional: false },
      { name: 'function', description: 'is a LAMBDA that is called to scan each row', optional: true },
    ],
  },
  {
    name: 'LAMBDA',
    category: 'Logical',
    description: 'Creates a custom reusable function.',
    syntax: 'LAMBDA(parameter1, calculation)',
    parameters: [
      { name: 'parameter1', description: 'A parameter name used inside the calculation', optional: false },
      { name: 'calculation', description: 'The formula that uses the parameter names', optional: false },
    ],
  },
  {
    name: 'LET',
    category: 'Logical',
    description: 'Assigns names to calculation results.',
    syntax: 'LET(name1, value1, calculation_or_name2, [value2], ...)',
    parameters: [
      { name: 'name1', description: 'The first name to assign inside the formula', optional: false },
      { name: 'value1', description: 'The value or calculation assigned to name1', optional: false },
      { name: 'calculation_or_name2', description: 'The final calculation or the next variable name', optional: false },
      { name: '[value2]', description: 'The value assigned to the optional second variable name', optional: true },
    ],
  },
  {
    name: 'MAKEARRAY',
    category: 'Logical',
    description: 'Applies a LAMBDA to each row/column index pair',
    syntax: 'MAKEARRAY(rows, columns, lambda)',
    parameters: [
      { name: 'rows', description: 'The number of rows to create', optional: false },
      { name: 'columns', description: 'The number of columns to create', optional: false },
      { name: 'lambda', description: 'A LAMBDA called with row and column indexes', optional: false },
    ],
  },
  {
    name: 'MAP',
    category: 'Logical',
    description: 'Applies a LAMBDA to each value of an array',
    syntax: 'MAP(array1, lambda_or_array2, [array3], ...)',
    parameters: [
      { name: 'array1', description: 'The first array to map over', optional: false },
      { name: 'lambda_or_array2', description: 'Additional arrays followed by a LAMBDA', optional: false },
    ],
  },
  {
    name: 'OR',
    category: 'Logical',
    description: 'Returns TRUE if any of the arguments are TRUE',
    syntax: 'OR(logical1, [logical2], ...)',
    example: '=OR(A1>0, B1>0)',
    parameters: [
      {
        name: 'logical1',
        description: 'The first condition to test that can evaluate to TRUE or FALSE',
        optional: false,
      },
      {
        name: '[logical2]',
        description: 'Additional conditions to test, up to 255. Returns TRUE if any argument is TRUE',
        optional: true,
      },
    ],
  },
  {
    name: 'NOT',
    category: 'Logical',
    description: 'Changes FALSE to TRUE, or TRUE to FALSE',
    syntax: 'NOT(logical)',
    example: '=NOT(A1>10)',
    parameters: [
      {
        name: 'logical',
        description: 'A value or expression that can be evaluated to TRUE or FALSE',
        optional: false,
      },
    ],
  },
  {
    name: 'REDUCE',
    category: 'Logical',
    description: 'Reduces an array to a single value using a LAMBDA.',
    syntax: 'REDUCE([initial_value], array, lambda)',
    parameters: [
      { name: '[initial_value]', description: 'The starting value for the accumulator', optional: true },
      { name: 'array', description: 'The array to reduce', optional: false },
      { name: 'lambda', description: 'A LAMBDA with accumulator and value parameters', optional: false },
    ],
  },
  {
    name: 'SCAN',
    category: 'Logical',
    description: 'Returns each step of a LAMBDA accumulation',
    syntax: 'SCAN([initial_value], array, lambda)',
    parameters: [
      { name: '[initial_value]', description: 'The starting value for the accumulator', optional: true },
      { name: 'array', description: 'The array to scan', optional: false },
      { name: 'lambda', description: 'A LAMBDA with accumulator and value parameters', optional: false },
    ],
  },
  {
    name: 'TRUE',
    category: 'Logical',
    description: 'Returns the logical value TRUE',
    syntax: 'TRUE()',
    parameters: [],
  },
  {
    name: 'XOR',
    category: 'Logical',
    description: "Returns a logical 'Exclusive Or' of all arguments",
    syntax: 'XOR(logical1, [logical2], ...)',
    parameters: [
      { name: 'logical1', description: 'The first logical value to test', optional: false },
      { name: '[logical2]', description: 'Additional logical values to test', optional: true },
    ],
  },
  {
    name: 'BITXOR',
    category: 'Engineering',
    description: 'Returns a bitwise XOR of two numbers',
    syntax: 'BITXOR(number1, number2)',
    parameters: [
      { name: 'number1', description: 'The first non-negative integer', optional: false },
      { name: 'number2', description: 'The second non-negative integer', optional: false },
    ],
  },
  {
    name: 'LEN',
    category: 'Text',
    description: 'Returns the number of characters',
    syntax: 'LEN(text)',
    example: '=LEN("Hello")',
    parameters: [
      {
        name: 'text',
        description: 'The text whose length you want to find. Spaces count as characters',
        optional: false,
      },
    ],
  },
  {
    name: 'LEFT',
    category: 'Text',
    description: 'Returns the leftmost characters',
    syntax: 'LEFT(text, [num_chars])',
    example: '=LEFT("Hello", 2)',
    parameters: [
      {
        name: 'text',
        description: 'The text string that contains the characters you want to extract',
        optional: false,
      },
      {
        name: '[num_chars]',
        description: 'The number of characters to extract. Default is 1. Must be greater than or equal to zero',
        optional: true,
      },
    ],
  },
  {
    name: 'RIGHT',
    category: 'Text',
    description: 'Returns the rightmost characters',
    syntax: 'RIGHT(text, [num_chars])',
    example: '=RIGHT("Hello", 2)',
    parameters: [
      {
        name: 'text',
        description: 'The text string containing the characters you want to extract',
        optional: false,
      },
      {
        name: '[num_chars]',
        description: 'The number of characters to extract. Default is 1. Must be greater than or equal to zero',
        optional: true,
      },
    ],
  },
  {
    name: 'MID',
    category: 'Text',
    description: 'Returns characters from the middle of text',
    syntax: 'MID(text, start_num, num_chars)',
    example: '=MID("Hello", 2, 3)',
    parameters: [
      {
        name: 'text',
        description: 'The text string containing the characters you want to extract',
        optional: false,
      },
      {
        name: 'start_num',
        description: 'The position of the first character to extract. First character is 1',
        optional: false,
      },
      {
        name: 'num_chars',
        description: 'The number of characters to return',
        optional: false,
      },
    ],
  },
  {
    name: 'TRIM',
    category: 'Text',
    description: 'Removes extra spaces from text',
    syntax: 'TRIM(text)',
    example: '=TRIM(" Hello ")',
    parameters: [
      {
        name: 'text',
        description: 'The text from which you want spaces removed',
        optional: false,
      },
    ],
  },
  {
    name: 'UPPER',
    category: 'Text',
    description: 'Converts text to uppercase',
    syntax: 'UPPER(text)',
    example: '=UPPER("hello")',
    parameters: [
      {
        name: 'text',
        description: 'The text you want to convert to uppercase',
        optional: false,
      },
    ],
  },
  {
    name: 'LOWER',
    category: 'Text',
    description: 'Converts text to lowercase',
    syntax: 'LOWER(text)',
    example: '=LOWER("HELLO")',
    parameters: [
      {
        name: 'text',
        description: 'The text you want to convert to lowercase',
        optional: false,
      },
    ],
  },
  {
    name: 'CONCAT',
    category: 'Text',
    description: 'Joins text strings together',
    syntax: 'CONCAT(text1, [text2], ...)',
    example: '=CONCAT("Hello", " ", "World")',
    parameters: [
      {
        name: 'text1',
        description: 'The first text item to be joined. Can be a text value, number, or cell reference',
        optional: false,
      },
      {
        name: '[text2]',
        description: 'Additional text items to join, up to 255. Items are joined in the order provided',
        optional: true,
      },
    ],
  },
  {
    name: 'ARRAYTOTEXT',
    category: 'Text',
    description: 'Returns a text representation of an array.',
    syntax: 'ARRAYTOTEXT(array, [format])',
    parameters: [
      { name: 'array', description: 'the array to represent as text', optional: false },
      { name: 'format', description: 'determines whether text values are quoted in the result', optional: true },
    ],
  },
  {
    name: 'BAHTTEXT',
    category: 'Text',
    description: 'Converts a number to Thai text and adds a suffix of Baht.',
    syntax: 'BAHTTEXT(number)',
    parameters: [
      { name: 'number', description: 'The number you want to convert to Thai text', optional: false },
    ],
  },
  {
    name: 'CHAR',
    category: 'Text',
    description: 'Returns the character specified by a number.',
    syntax: 'CHAR(number)',
    parameters: [
      { name: 'number', description: 'A number between 1 and 1114111 specifying a character code', optional: false },
    ],
  },
  {
    name: 'CLEAN',
    category: 'Text',
    description: 'Removes nonprintable characters from text.',
    syntax: 'CLEAN(text)',
    parameters: [
      { name: 'text', description: 'The text from which you want to remove nonprintable characters', optional: false },
    ],
  },
  {
    name: 'CODE',
    category: 'Text',
    description: 'Returns a numeric code for the first character in a text string.',
    syntax: 'CODE(text)',
    parameters: [
      { name: 'text', description: 'The text for which you want the numeric code of the first character', optional: false },
    ],
  },
  {
    name: 'DETECTLANGUAGE',
    category: 'Text',
    description: 'Returns a heuristic language code for the supplied text.',
    syntax: 'DETECTLANGUAGE(text)',
    parameters: [
      { name: 'text', description: 'The text whose language you want to detect', optional: false },
    ],
  },
  {
    name: 'DOLLAR',
    category: 'Text',
    description: 'Converts a number to text using currency format.',
    syntax: 'DOLLAR(number, [decimals])',
    parameters: [
      { name: 'number', description: 'The number, cell reference, or formula you want to format', optional: false },
      { name: '[decimals]', description: 'The number of digits to the right of the decimal point', optional: true },
    ],
  },
  {
    name: 'FIXED',
    category: 'Text',
    description: 'Rounds a number and formats it as text.',
    syntax: 'FIXED(number, [decimals], [no_commas])',
    parameters: [
      { name: 'number', description: 'The number you want to round and convert to text', optional: false },
      { name: '[decimals]', description: 'The number of digits to the right of the decimal point', optional: true },
      { name: '[no_commas]', description: 'TRUE to suppress commas in the returned text, FALSE to include them', optional: true },
    ],
  },
  {
    name: 'NUMBERVALUE',
    category: 'Text',
    description: 'Converts text to a number in a locale-independent way.',
    syntax: 'NUMBERVALUE(text, [decimal_separator], [group_separator])',
    parameters: [
      { name: 'text', description: 'The text to convert to a number', optional: false },
      { name: '[decimal_separator]', description: 'The character used as the decimal separator in text', optional: true },
      { name: '[group_separator]', description: 'The character used to separate groups in text', optional: true },
    ],
  },
  {
    name: 'NOW',
    category: 'Date & Time',
    description: 'Returns the current date and time',
    syntax: 'NOW()',
    example: '=NOW()',
    parameters: [],
  },
  {
    name: 'TODAY',
    category: 'Date & Time',
    description: 'Returns the current date',
    syntax: 'TODAY()',
    example: '=TODAY()',
    parameters: [],
  },
  {
    name: 'VLOOKUP',
    category: 'Lookup & Reference',
    description: 'Looks in the first column and returns a value',
    syntax: 'VLOOKUP(lookup_value, table_array, col_index_num, [range_lookup])',
    example: '=VLOOKUP(A1, B1:D10, 2, FALSE)',
    parameters: [
      {
        name: 'lookup_value',
        description: 'The value to search for in the first column of the table',
        optional: false,
      },
      {
        name: 'table_array',
        description: 'The table of information in which data is looked up',
        optional: false,
      },
      {
        name: 'col_index_num',
        description: 'The column number in table_array from which the matching value should be returned',
        optional: false,
      },
      {
        name: '[range_lookup]',
        description: 'TRUE for approximate match (default), FALSE for exact match',
        optional: true,
      },
    ],
  },
  {
    name: 'HLOOKUP',
    category: 'Lookup & Reference',
    description: 'Looks in the first row and returns a value',
    syntax: 'HLOOKUP(lookup_value, table_array, row_index_num, [range_lookup])',
    example: '=HLOOKUP(A1, B1:J3, 2, FALSE)',
    parameters: [
      {
        name: 'lookup_value',
        description: 'The value to search for in the first row of the table',
        optional: false,
      },
      {
        name: 'table_array',
        description: 'The table of information in which data is looked up',
        optional: false,
      },
      {
        name: 'row_index_num',
        description: 'The row number in table_array from which the matching value should be returned',
        optional: false,
      },
      {
        name: '[range_lookup]',
        description: 'TRUE for approximate match (default), FALSE for exact match',
        optional: true,
      },
    ],
  },
  {
    name: 'INDEX',
    category: 'Lookup & Reference',
    description: 'Returns a value or reference of the cell at the intersection of a particular row and column, in a given range.',
    syntax: 'INDEX(array, row_num, [column_num])',
    example: '=INDEX(A1:C3, 2, 2)',
    parameters: [
      {
        name: 'array',
        description: 'A range of cells or an array constant',
        optional: false,
      },
      {
        name: 'row_num',
        description: 'The row number in array from which to return a value',
        optional: false,
      },
      {
        name: '[column_num]',
        description: 'The column number in array from which to return a value. Required if array has multiple columns',
        optional: true,
      },
    ],
    signatures: [
      {
        label: 'array, row_num, [column_num]',
        syntax: 'INDEX(array, row_num, [column_num])',
        parameters: [
          {
            name: 'array',
            description: 'is a range of cells or an array constant.',
            optional: false,
          },
          {
            name: 'row_num',
            description: 'selects the row in array from which to return a value. If row_num is omitted, column_num is required.',
            optional: false,
          },
          {
            name: 'column_num',
            description: 'selects the column in array from which to return a value. If column_num is omitted, row_num is required.',
            optional: true,
          },
        ],
      },
      {
        label: 'reference, row_num, [column_num], [area_num]',
        syntax: 'INDEX(reference, row_num, [column_num], [area_num])',
        parameters: [
          {
            name: 'reference',
            description: 'is a reference to one or more cell ranges.',
            optional: false,
          },
          {
            name: 'row_num',
            description: 'selects the row in reference from which to return a reference.',
            optional: false,
          },
          {
            name: 'column_num',
            description: 'selects the column in reference from which to return a reference.',
            optional: true,
          },
          {
            name: 'area_num',
            description: 'selects a range in reference from which to return the intersection.',
            optional: true,
          },
        ],
      },
    ],
  },
  {
    name: 'MATCH',
    category: 'Lookup & Reference',
    description: 'Searches for a value and returns its position',
    syntax: 'MATCH(lookup_value, lookup_array, [match_type])',
    example: '=MATCH("Apple", A1:A10, 0)',
    parameters: [
      {
        name: 'lookup_value',
        description: 'The value you want to search for',
        optional: false,
      },
      {
        name: 'lookup_array',
        description: 'The range of cells being searched',
        optional: false,
      },
      {
        name: '[match_type]',
        description: '1 (less than, default), 0 (exact match), or -1 (greater than)',
        optional: true,
      },
    ],
  },
  // Additional Statistical functions
  {
    name: 'STDEV.S',
    category: 'Statistical',
    description: 'Estimates standard deviation based on a sample.',
    syntax: 'STDEV.S(number1, [number2], ...)',
    example: '=STDEV.S(A1:A10)',
    parameters: [
      { name: 'number1', description: 'The first number argument corresponding to a sample of a population', optional: false },
      { name: '[number2]', description: 'Additional number arguments, up to 255', optional: true },
    ],
  },
  {
    name: 'STDEV.P',
    category: 'Statistical',
    description: 'Calculates standard deviation based on the entire population.',
    syntax: 'STDEV.P(number1, [number2], ...)',
    parameters: [
      { name: 'number1', description: 'The first number argument corresponding to a population', optional: false },
      { name: '[number2]', description: 'Additional number arguments, up to 255', optional: true },
    ],
  },
  {
    name: 'MEDIAN',
    category: 'Statistical',
    description: 'Returns the median of the given numbers.',
    syntax: 'MEDIAN(number1, [number2], ...)',
    example: '=MEDIAN(A1:A10)',
    parameters: [
      { name: 'number1', description: 'The first number for which you want the median', optional: false },
      { name: '[number2]', description: 'Additional numbers, up to 255', optional: true },
    ],
  },
  {
    name: 'COUNTIF',
    category: 'Statistical',
    description: 'Counts the number of cells that meet a criterion.',
    syntax: 'COUNTIF(range, criteria)',
    example: '=COUNTIF(A1:A10, ">5")',
    parameters: [
      { name: 'range', description: 'The group of cells you want to count', optional: false },
      { name: 'criteria', description: 'A condition that defines which cells will be counted', optional: false },
    ],
  },
  {
    name: 'COUNTIFS',
    category: 'Statistical',
    description: 'Counts the number of cells that meet multiple criteria.',
    syntax: 'COUNTIFS(criteria_range1, criteria1, [criteria_range2, criteria2], ...)',
    parameters: [
      { name: 'criteria_range1', description: 'The first range to evaluate', optional: false },
      { name: 'criteria1', description: 'The criteria for the first range', optional: false },
      { name: '[criteria_range2]', description: 'Additional range to evaluate', optional: true },
      { name: '[criteria2]', description: 'The criteria for the additional range', optional: true },
    ],
  },
  {
    name: 'AVERAGEA',
    category: 'Statistical',
    description: 'Returns the average of its arguments, including numbers, text, and logicals',
    syntax: 'AVERAGEA(value1, [value2], ...)',
    example: '=AVERAGEA(A1:A10)',
    parameters: [
      { name: 'value1', description: 'The first value, cell reference, or range for which you want the average', optional: false },
      { name: '[value2]', description: 'Additional values, cell references or ranges, up to 255', optional: true },
    ],
  },
  {
    name: 'AVERAGEIF',
    category: 'Statistical',
    description: 'Returns the average of cells that meet a criterion.',
    syntax: 'AVERAGEIF(range, criteria, [average_range])',
    example: '=AVERAGEIF(A1:A10, ">5")',
    parameters: [
      { name: 'range', description: 'The cells to evaluate with the criteria', optional: false },
      { name: 'criteria', description: 'The condition that defines which cells to average', optional: false },
      { name: '[average_range]', description: 'The actual cells to average. If omitted, range is used', optional: true },
    ],
  },
  {
    name: 'AVERAGEIFS',
    category: 'Statistical',
    description: 'Returns the average of cells that meet multiple criteria',
    syntax: 'AVERAGEIFS(average_range, criteria_range1, criteria1, [criteria_range2, criteria2], ...)',
    example: '=AVERAGEIFS(A2:A9, B2:B9, ">5", C2:C9, "<10")',
    parameters: [
      { name: 'average_range', description: 'The range of cells to average', optional: false },
      { name: 'criteria_range1', description: 'The first range to evaluate', optional: false },
      { name: 'criteria1', description: 'The criteria for the first range', optional: false },
      { name: '[criteria_range2]', description: 'Additional ranges to evaluate', optional: true },
      { name: '[criteria2]', description: 'Additional criteria', optional: true },
    ],
  },
  {
    name: 'DAVERAGE',
    category: 'Database',
    description: 'Averages the values in a field of records that match conditions',
    syntax: 'DAVERAGE(database, field, criteria)',
    example: '=DAVERAGE(A1:C7, "Yield", A9:B10)',
    parameters: [
      { name: 'database', description: 'The range that makes up the list or database', optional: false },
      { name: 'field', description: 'The column to average, as a number or column label', optional: false },
      { name: 'criteria', description: 'The range containing conditions', optional: false },
    ],
  },
  {
    name: 'COUNTBLANK',
    category: 'Statistical',
    description: 'Counts the number of empty cells in a range.',
    syntax: 'COUNTBLANK(range)',
    example: '=COUNTBLANK(A1:A10)',
    parameters: [
      { name: 'range', description: 'The range from which you want to count the blank cells', optional: false },
    ],
  },
  {
    name: 'CUBESETCOUNT',
    category: 'Cube',
    description: 'Returns the number of items in a set.',
    syntax: 'CUBESETCOUNT(set)',
    example: '=CUBESETCOUNT(A1)',
    parameters: [
      { name: 'set', description: 'A text string of a Multidimensional Expressions (MDX) set expression', optional: false },
    ],
  },
  {
    name: 'DCOUNT',
    category: 'Database',
    description: 'Counts the cells containing numbers in a field of records that match conditions.',
    syntax: 'DCOUNT(database, field, criteria)',
    example: '=DCOUNT(A1:C7, "Age", A9:B10)',
    parameters: [
      { name: 'database', description: 'The range that makes up the list or database', optional: false },
      { name: 'field', description: 'The column to count, as a number or column label', optional: false },
      { name: 'criteria', description: 'The range containing conditions', optional: false },
    ],
  },
  {
    name: 'DCOUNTA',
    category: 'Database',
    description: 'Counts the nonblank cells in a field of records that match conditions.',
    syntax: 'DCOUNTA(database, field, criteria)',
    example: '=DCOUNTA(A1:C7, "Name", A9:B10)',
    parameters: [
      { name: 'database', description: 'The range that makes up the list or database', optional: false },
      { name: 'field', description: 'The column to count, as a number or column label', optional: false },
      { name: 'criteria', description: 'The range containing conditions', optional: false },
    ],
  },
  {
    name: 'LARGE',
    category: 'Statistical',
    description: 'Returns the k-th largest value in a data set.',
    syntax: 'LARGE(array, k)',
    example: '=LARGE(A1:A10, 2)',
    parameters: [
      { name: 'array', description: 'The array or range of data', optional: false },
      { name: 'k', description: 'The position (from the largest) in the array', optional: false },
    ],
  },
  {
    name: 'SMALL',
    category: 'Statistical',
    description: 'Returns the k-th smallest value in a data set.',
    syntax: 'SMALL(array, k)',
    example: '=SMALL(A1:A10, 2)',
    parameters: [
      { name: 'array', description: 'The array or range of data', optional: false },
      { name: 'k', description: 'The position (from the smallest) in the array', optional: false },
    ],
  },
  ...additionalStatisticalMetadata,
  // Additional Math & Trig
  {
    name: 'FACTDOUBLE',
    category: 'Math & Trig',
    description: 'Returns the double factorial of a number.',
    syntax: 'FACTDOUBLE(number)',
    parameters: [
      { name: 'number', description: 'is the nonnegative number for which you want the double factorial', optional: false },
    ],
  },
  {
    name: 'FLOOR.MATH',
    category: 'Math & Trig',
    description: 'Rounds a number down to the nearest integer or nearest multiple of significance.',
    syntax: 'FLOOR.MATH(number, [significance], [mode])',
    parameters: [
      { name: 'number', description: 'is the number you want to round', optional: false },
      { name: 'significance', description: 'is the multiple to which you want to round', optional: true },
      { name: 'mode', description: 'controls rounding direction for negative numbers', optional: true },
    ],
  },
  {
    name: 'GCD',
    category: 'Math & Trig',
    description: 'Returns the greatest common divisor.',
    syntax: 'GCD(number1, [number2], ...)',
    parameters: [
      { name: 'number1', description: 'is the first value', optional: false },
      { name: '[number2]', description: 'additional values', optional: true },
    ],
  },
  {
    name: 'INT',
    category: 'Math & Trig',
    description: 'Rounds a number down to the nearest integer.',
    syntax: 'INT(number)',
    example: '=INT(8.9)',
    parameters: [
      { name: 'number', description: 'The real number you want to round down to an integer', optional: false },
    ],
  },
  {
    name: 'LCM',
    category: 'Math & Trig',
    description: 'Returns the least common multiple.',
    syntax: 'LCM(number1, [number2], ...)',
    parameters: [
      { name: 'number1', description: 'is the first value', optional: false },
      { name: '[number2]', description: 'additional values', optional: true },
    ],
  },
  {
    name: 'LN',
    category: 'Math & Trig',
    description: 'Returns the natural logarithm of a number.',
    syntax: 'LN(number)',
    parameters: [
      { name: 'number', description: 'is the positive real number for which you want the natural logarithm', optional: false },
    ],
  },
  {
    name: 'LOG',
    category: 'Math & Trig',
    description: 'Returns the logarithm of a number to the base you specify.',
    syntax: 'LOG(number, [base])',
    parameters: [
      { name: 'number', description: 'is the positive real number for which you want the logarithm', optional: false },
      { name: 'base', description: 'is the base of the logarithm; if omitted, base 10 is used', optional: true },
    ],
  },
  {
    name: 'LOG10',
    category: 'Math & Trig',
    description: 'Returns the base-10 logarithm of a number.',
    syntax: 'LOG10(number)',
    parameters: [
      { name: 'number', description: 'is the positive real number for which you want the base-10 logarithm', optional: false },
    ],
  },
  {
    name: 'MDETERM',
    category: 'Math & Trig',
    description: 'Returns the matrix determinant of an array.',
    syntax: 'MDETERM(array)',
    parameters: [
      { name: 'array', description: 'is an array of numbers with an equal number of rows and columns', optional: false },
    ],
  },
  {
    name: 'MMULT',
    category: 'Math & Trig',
    description: 'Returns the matrix product of two arrays.',
    syntax: 'MMULT(array1, array2)',
    parameters: [
      { name: 'array1', description: 'is the first array you want to multiply', optional: false },
      { name: 'array2', description: 'is the second array you want to multiply', optional: false },
    ],
  },
  {
    name: 'MROUND',
    category: 'Math & Trig',
    description: 'Returns a number rounded to the desired multiple.',
    syntax: 'MROUND(number, multiple)',
    parameters: [
      { name: 'number', description: 'is the value to round', optional: false },
      { name: 'multiple', description: 'is the multiple to which you want to round', optional: false },
    ],
  },
  {
    name: 'MULTINOMIAL',
    category: 'Math & Trig',
    description: 'Returns the ratio of the factorial of a sum of values to the product of the factorials.',
    syntax: 'MULTINOMIAL(number1, [number2], ...)',
    parameters: [
      { name: 'number1', description: 'is the first value', optional: false },
      { name: '[number2]', description: 'additional values', optional: true },
    ],
  },
  {
    name: 'MUNIT',
    category: 'Math & Trig',
    description: 'Returns the unit matrix for the specified dimension.',
    syntax: 'MUNIT(dimension)',
    parameters: [
      { name: 'dimension', description: 'is the dimension of the unit matrix to return', optional: false },
    ],
  },
  {
    name: 'ODD',
    category: 'Math & Trig',
    description: 'Rounds a number up to the nearest odd integer.',
    syntax: 'ODD(number)',
    parameters: [
      { name: 'number', description: 'is the value to round', optional: false },
    ],
  },
  {
    name: 'PERCENTOF',
    category: 'Math & Trig',
    description: 'Returns the percentage of a subset of a given data set.',
    syntax: 'PERCENTOF(data_subset, data_all)',
    parameters: [
      { name: 'data_subset', description: 'is the subset', optional: false },
      { name: 'data_all', description: 'is the full data set', optional: false },
    ],
  },
  {
    name: 'ACOS',
    category: 'Math & Trig',
    description: 'Returns the arccosine of a number.',
    syntax: 'ACOS(number)',
    parameters: [
      { name: 'number', description: 'A value between -1 and 1', optional: false },
    ],
  },
  {
    name: 'ACOSH',
    category: 'Math & Trig',
    description: 'Returns the inverse hyperbolic cosine of a number.',
    syntax: 'ACOSH(number)',
    parameters: [
      { name: 'number', description: 'A value greater than or equal to 1', optional: false },
    ],
  },
  {
    name: 'ACOT',
    category: 'Math & Trig',
    description: 'Returns the arccotangent of a number.',
    syntax: 'ACOT(number)',
    parameters: [
      { name: 'number', description: 'The cotangent you want', optional: false },
    ],
  },
  {
    name: 'ACOTH',
    category: 'Math & Trig',
    description: 'Returns the inverse hyperbolic cotangent of a number.',
    syntax: 'ACOTH(number)',
    parameters: [
      { name: 'number', description: 'A value with absolute value greater than 1', optional: false },
    ],
  },
  {
    name: 'AGGREGATE',
    category: 'Math & Trig',
    description: 'Returns an aggregate in a list or database.',
    syntax: 'AGGREGATE(function_num, options, ref1, [ref2], ...)',
    parameters: [
      { name: 'function_num', description: 'The aggregate function to perform', optional: false },
      { name: 'options', description: 'The options indicating which values to ignore', optional: false },
      { name: 'ref1', description: 'The first numeric argument or reference', optional: false },
      { name: '[ref2]', description: 'Additional numeric arguments or references', optional: true },
    ],
  },
  {
    name: 'ARABIC',
    category: 'Math & Trig',
    description: 'Converts a Roman numeral to an Arabic number.',
    syntax: 'ARABIC(text)',
    parameters: [
      { name: 'text', description: 'The Roman numeral you want to convert', optional: false },
    ],
  },
  {
    name: 'BASE',
    category: 'Math & Trig',
    description: 'Converts a number into a text representation with the given radix.',
    syntax: 'BASE(number, radix, [min_length])',
    parameters: [
      { name: 'number', description: 'The number to convert', optional: false },
      { name: 'radix', description: 'The base radix between 2 and 36', optional: false },
      { name: '[min_length]', description: 'The minimum length of the returned string', optional: true },
    ],
  },
  {
    name: 'CEILING.MATH',
    category: 'Math & Trig',
    description: 'Rounds a number up to the nearest integer or multiple.',
    syntax: 'CEILING.MATH(number, [significance], [mode])',
    parameters: [
      { name: 'number', description: 'The value you want to round', optional: false },
      { name: '[significance]', description: 'The multiple to which you want to round', optional: true },
      { name: '[mode]', description: 'Controls rounding direction for negative numbers', optional: true },
    ],
  },
  {
    name: 'COMBIN',
    category: 'Math & Trig',
    description: 'Returns the number of combinations for a given number of objects.',
    syntax: 'COMBIN(number, number_chosen)',
    parameters: [
      { name: 'number', description: 'The total number of items', optional: false },
      { name: 'number_chosen', description: 'The number of items in each combination', optional: false },
    ],
  },
  {
    name: 'COMBINA',
    category: 'Math & Trig',
    description: 'Returns the number of combinations with repetitions.',
    syntax: 'COMBINA(number, number_chosen)',
    parameters: [
      { name: 'number', description: 'The total number of items', optional: false },
      { name: 'number_chosen', description: 'The number of items in each combination', optional: false },
    ],
  },
  {
    name: 'COS',
    category: 'Math & Trig',
    description: 'Returns the cosine of an angle.',
    syntax: 'COS(number)',
    parameters: [
      { name: 'number', description: 'The angle in radians', optional: false },
    ],
  },
  {
    name: 'COSH',
    category: 'Math & Trig',
    description: 'Returns the hyperbolic cosine of a number.',
    syntax: 'COSH(number)',
    parameters: [
      { name: 'number', description: 'Any real number', optional: false },
    ],
  },
  {
    name: 'COT',
    category: 'Math & Trig',
    description: 'Returns the cotangent of an angle.',
    syntax: 'COT(number)',
    parameters: [
      { name: 'number', description: 'The angle in radians', optional: false },
    ],
  },
  {
    name: 'COTH',
    category: 'Math & Trig',
    description: 'Returns the hyperbolic cotangent of a number.',
    syntax: 'COTH(number)',
    parameters: [
      { name: 'number', description: 'Any real number', optional: false },
    ],
  },
  {
    name: 'CSC',
    category: 'Math & Trig',
    description: 'Returns the cosecant of an angle.',
    syntax: 'CSC(number)',
    parameters: [
      { name: 'number', description: 'The angle in radians', optional: false },
    ],
  },
  {
    name: 'CSCH',
    category: 'Math & Trig',
    description: 'Returns the hyperbolic cosecant of a number.',
    syntax: 'CSCH(number)',
    parameters: [
      { name: 'number', description: 'Any real number', optional: false },
    ],
  },
  {
    name: 'DECIMAL',
    category: 'Math & Trig',
    description: 'Converts text in a given base into decimal.',
    syntax: 'DECIMAL(text, radix)',
    parameters: [
      { name: 'text', description: 'The text representation of the number', optional: false },
      { name: 'radix', description: 'The base radix between 2 and 36', optional: false },
    ],
  },
  {
    name: 'DEGREES',
    category: 'Math & Trig',
    description: 'Converts radians to degrees.',
    syntax: 'DEGREES(angle)',
    parameters: [
      { name: 'angle', description: 'The angle in radians', optional: false },
    ],
  },
  {
    name: 'EVEN',
    category: 'Math & Trig',
    description: 'Rounds a number up to the nearest even integer.',
    syntax: 'EVEN(number)',
    parameters: [
      { name: 'number', description: 'The value you want to round', optional: false },
    ],
  },
  {
    name: 'EXP',
    category: 'Math & Trig',
    description: 'Returns e raised to the power of a number.',
    syntax: 'EXP(number)',
    parameters: [
      { name: 'number', description: 'The exponent applied to e', optional: false },
    ],
  },
  {
    name: 'FACT',
    category: 'Math & Trig',
    description: 'Returns the factorial of a number.',
    syntax: 'FACT(number)',
    parameters: [
      { name: 'number', description: 'The non-negative number for which you want the factorial', optional: false },
    ],
  },
  {
    name: 'SIGN',
    category: 'Math & Trig',
    description: 'Returns the sign of a number.',
    syntax: 'SIGN(number)',
    example: '=SIGN(-5)',
    parameters: [
      { name: 'number', description: 'Any real number', optional: false },
    ],
  },
  // Additional Logical functions
  {
    name: 'IFERROR',
    category: 'Logical',
    description: 'Returns a value you specify if a formula evaluates to an error.',
    syntax: 'IFERROR(value, value_if_error)',
    example: '=IFERROR(A1/B1, "Error")',
    parameters: [
      { name: 'value', description: 'The argument that is checked for an error', optional: false },
      { name: 'value_if_error', description: 'The value to return if the formula evaluates to an error', optional: false },
    ],
  },
  {
    name: 'IFNA',
    category: 'Logical',
    description: 'Returns the value you specify if the formula returns the #N/A error value.',
    syntax: 'IFNA(value, value_if_na)',
    example: '=IFNA(VLOOKUP(A1, B:C, 2, FALSE), "Not found")',
    parameters: [
      { name: 'value', description: 'The argument that is checked for the #N/A error value', optional: false },
      { name: 'value_if_na', description: 'The value to return if the formula evaluates to #N/A', optional: false },
    ],
  },
  {
    name: 'IFS',
    category: 'Logical',
    description: 'Returns a first TRUE value of multiple Ifs',
    syntax: 'IFS(logical_test1, value_if_true1, [logical_test2, value_if_true2], ...)',
    parameters: [
      { name: 'logical_test1', description: 'First condition that evaluates to TRUE or FALSE', optional: false },
      { name: 'value_if_true1', description: 'Value returned if logical_test1 is TRUE', optional: false },
      { name: '[logical_test2]', description: 'Second condition', optional: true },
      { name: '[value_if_true2]', description: 'Value returned if logical_test2 is TRUE', optional: true },
    ],
  },
  {
    name: 'SWITCH',
    category: 'Logical',
    description: 'Evaluates an expression against a list of values and returns the corresponding result.',
    syntax: 'SWITCH(expression, value1, result1, [default_or_value2, result2], ...)',
    parameters: [
      { name: 'expression', description: 'The value to be compared against value1..valueN', optional: false },
      { name: 'value1', description: 'First value to compare against expression', optional: false },
      { name: 'result1', description: 'Result returned when the corresponding value matches expression', optional: false },
    ],
  },
  // Additional Text functions
  {
    name: 'SUBSTITUTE',
    category: 'Text',
    description: 'Substitutes new text for old text in a text string.',
    syntax: 'SUBSTITUTE(text, old_text, new_text, [instance_num])',
    example: '=SUBSTITUTE("Hello World", "World", "Excel")',
    parameters: [
      { name: 'text', description: 'The text in which you want to substitute characters', optional: false },
      { name: 'old_text', description: 'The text you want to replace', optional: false },
      { name: 'new_text', description: 'The text you want to replace old_text with', optional: false },
      { name: '[instance_num]', description: 'Which occurrence to replace. If omitted, all occurrences are replaced', optional: true },
    ],
  },
  {
    name: 'TEXT',
    category: 'Text',
    description: 'Formats a number and converts it to text.',
    syntax: 'TEXT(value, format_text)',
    example: '=TEXT(1234.567, "#,##0.00")',
    parameters: [
      { name: 'value', description: 'A numeric value to format', optional: false },
      { name: 'format_text', description: 'A text string that defines the formatting', optional: false },
    ],
  },
  {
    name: 'FIND',
    category: 'Text',
    description: 'Finds one text value within another (case-sensitive).',
    syntax: 'FIND(find_text, within_text, [start_num])',
    example: '=FIND("e", "Hello")',
    parameters: [
      { name: 'find_text', description: 'The text you want to find', optional: false },
      { name: 'within_text', description: 'The text containing the text you want to find', optional: false },
      { name: '[start_num]', description: 'Character position to start searching. Default is 1', optional: true },
    ],
  },
  {
    name: 'SEARCH',
    category: 'Text',
    description: 'Finds one text value within another (not case-sensitive).',
    syntax: 'SEARCH(find_text, within_text, [start_num])',
    parameters: [
      { name: 'find_text', description: 'The text you want to find', optional: false },
      { name: 'within_text', description: 'The text in which to search', optional: false },
      { name: '[start_num]', description: 'Character position to start searching. Default is 1', optional: true },
    ],
  },
  {
    name: 'REPLACE',
    category: 'Text',
    description: 'Replaces part of a text string with a different text string.',
    syntax: 'REPLACE(old_text, start_num, num_chars, new_text)',
    parameters: [
      { name: 'old_text', description: 'Text in which you want to replace some characters', optional: false },
      { name: 'start_num', description: 'Position of the character in old_text to start replacing', optional: false },
      { name: 'num_chars', description: 'Number of characters to replace', optional: false },
      { name: 'new_text', description: 'The text that will replace characters in old_text', optional: false },
    ],
  },
  {
    name: 'PROPER',
    category: 'Text',
    description: 'Capitalizes the first letter in each word of a text value.',
    syntax: 'PROPER(text)',
    example: '=PROPER("hello world")',
    parameters: [
      { name: 'text', description: 'Text to partially capitalize', optional: false },
    ],
  },
  {
    name: 'REPT',
    category: 'Text',
    description: 'Repeats text a given number of times.',
    syntax: 'REPT(text, number_times)',
    example: '=REPT("*", 5)',
    parameters: [
      { name: 'text', description: 'The text you want to repeat', optional: false },
      { name: 'number_times', description: 'The number of times to repeat the text', optional: false },
    ],
  },
  {
    name: 'VALUE',
    category: 'Text',
    description: 'Converts a text argument to a number.',
    syntax: 'VALUE(text)',
    example: '=VALUE("123")',
    parameters: [
      { name: 'text', description: 'The text enclosed in quotation marks or a reference to a cell', optional: false },
    ],
  },
  {
    name: 'EXACT',
    category: 'Text',
    description: 'Checks whether two text values are identical.',
    syntax: 'EXACT(text1, text2)',
    parameters: [
      { name: 'text1', description: 'The first text string', optional: false },
      { name: 'text2', description: 'The second text string', optional: false },
    ],
  },
  {
    name: 'REGEXEXTRACT',
    category: 'Text',
    description: 'Extracts matching substrings using a regular expression.',
    syntax: 'REGEXEXTRACT(text, pattern, [return_mode], [case_sensitivity])',
    parameters: [
      { name: 'text', description: 'The text to search', optional: false },
      { name: 'pattern', description: 'The regular expression pattern to match', optional: false },
      { name: '[return_mode]', description: '0 returns the whole match, 1 returns the first captured group', optional: true },
      { name: '[case_sensitivity]', description: '1 for case-sensitive matching, 0 for case-insensitive matching', optional: true },
    ],
  },
  {
    name: 'REGEXREPLACE',
    category: 'Text',
    description: 'Replaces text using a regular expression.',
    syntax: 'REGEXREPLACE(text, pattern, replacement, [occurrence], [case_sensitivity])',
    parameters: [
      { name: 'text', description: 'The text in which to replace matches', optional: false },
      { name: 'pattern', description: 'The regular expression pattern to replace', optional: false },
      { name: 'replacement', description: 'The replacement text', optional: false },
      { name: '[occurrence]', description: '0 replaces all matches, otherwise only the specified match occurrence', optional: true },
      { name: '[case_sensitivity]', description: '1 for case-sensitive matching, 0 for case-insensitive matching', optional: true },
    ],
  },
  {
    name: 'REGEXTEST',
    category: 'Text',
    description: 'Tests whether text matches a regular expression.',
    syntax: 'REGEXTEST(text, pattern, [case_sensitivity])',
    parameters: [
      { name: 'text', description: 'The text to test', optional: false },
      { name: 'pattern', description: 'The regular expression pattern to test', optional: false },
      { name: '[case_sensitivity]', description: '1 for case-sensitive matching, 0 for case-insensitive matching', optional: true },
    ],
  },
  {
    name: 'T',
    category: 'Text',
    description: 'Returns the text referred to by value.',
    syntax: 'T(value)',
    parameters: [
      { name: 'value', description: 'The value to test and return if it is text', optional: false },
    ],
  },
  {
    name: 'TEXTAFTER',
    category: 'Text',
    description: 'Returns text that occurs after a given delimiter.',
    syntax: 'TEXTAFTER(text, delimiter, [instance_num], [match_mode], [match_end], [if_not_found])',
    parameters: [
      { name: 'text', description: 'The text to search within', optional: false },
      { name: 'delimiter', description: 'The text that marks where the returned text begins', optional: false },
      { name: '[instance_num]', description: 'Which occurrence of delimiter to use. Negative values search from the end', optional: true },
      { name: '[match_mode]', description: '0 for case-sensitive matching, 1 for case-insensitive matching', optional: true },
      { name: '[match_end]', description: 'TRUE to treat the end of text as a delimiter', optional: true },
      { name: '[if_not_found]', description: 'The value to return if the delimiter is not found', optional: true },
    ],
  },
  {
    name: 'TEXTBEFORE',
    category: 'Text',
    description: 'Returns text that occurs before a given delimiter.',
    syntax: 'TEXTBEFORE(text, delimiter, [instance_num], [match_mode], [match_end], [if_not_found])',
    parameters: [
      { name: 'text', description: 'The text to search within', optional: false },
      { name: 'delimiter', description: 'The text that marks where the returned text ends', optional: false },
      { name: '[instance_num]', description: 'Which occurrence of delimiter to use. Negative values search from the end', optional: true },
      { name: '[match_mode]', description: '0 for case-sensitive matching, 1 for case-insensitive matching', optional: true },
      { name: '[match_end]', description: 'TRUE to treat the end of text as a delimiter', optional: true },
      { name: '[if_not_found]', description: 'The value to return if the delimiter is not found', optional: true },
    ],
  },
  {
    name: 'TEXTJOIN',
    category: 'Text',
    description: 'Combines text from multiple ranges or strings.',
    syntax: 'TEXTJOIN(delimiter, ignore_empty, text1, [text2], ...)',
    parameters: [
      { name: 'delimiter', description: 'A text string, empty string, or reference used between each text item', optional: false },
      { name: 'ignore_empty', description: 'TRUE to ignore empty cells and empty strings, FALSE to include them', optional: false },
      { name: 'text1', description: 'The first text item or range to join', optional: false },
      { name: '[text2]', description: 'Additional text items or ranges to join', optional: true },
    ],
  },
  {
    name: 'TEXTSPLIT',
    category: 'Text',
    description: 'Splits text strings by row and column delimiters.',
    syntax: 'TEXTSPLIT(text, col_delimiter, [row_delimiter], [ignore_empty], [match_mode], [pad_with])',
    parameters: [
      { name: 'text', description: 'The text to split', optional: false },
      { name: 'col_delimiter', description: 'The character or string used to split columns', optional: false },
      { name: '[row_delimiter]', description: 'The character or string used to split rows', optional: true },
      { name: '[ignore_empty]', description: 'TRUE to ignore empty results created by adjacent delimiters', optional: true },
      { name: '[match_mode]', description: 'Reserved argument for compatibility with Excel', optional: true },
      { name: '[pad_with]', description: 'The value used to pad shorter rows in the returned array', optional: true },
    ],
  },
  {
    name: 'TRANSLATE',
    category: 'Text',
    description: 'Replaces characters in text using a one-to-one mapping.',
    syntax: 'TRANSLATE(text, old_text, new_text)',
    parameters: [
      { name: 'text', description: 'The text in which characters will be replaced', optional: false },
      { name: 'old_text', description: 'The characters to replace', optional: false },
      { name: 'new_text', description: 'The replacement characters', optional: false },
    ],
  },
  {
    name: 'UNICHAR',
    category: 'Text',
    description: 'Returns the Unicode character referenced by the given value.',
    syntax: 'UNICHAR(number)',
    parameters: [
      { name: 'number', description: 'A valid Unicode code point', optional: false },
    ],
  },
  {
    name: 'UNICODE',
    category: 'Text',
    description: 'Returns the number corresponding to the first character of the text.',
    syntax: 'UNICODE(text)',
    parameters: [
      { name: 'text', description: 'The text whose first character code you want', optional: false },
    ],
  },
  {
    name: 'VALUETOTEXT',
    category: 'Text',
    description: 'Returns text from any specified value.',
    syntax: 'VALUETOTEXT(value, [format])',
    parameters: [
      { name: 'value', description: 'The value to convert to text', optional: false },
      { name: '[format]', description: '1 includes quotes around text values, 0 leaves text unquoted', optional: true },
    ],
  },
  // Additional Date & Time functions
  {
    name: 'DATE',
    category: 'Date & Time',
    description: 'Returns the serial number of a particular date.',
    syntax: 'DATE(year, month, day)',
    example: '=DATE(2024, 1, 15)',
    parameters: [
      { name: 'year', description: 'The year argument', optional: false },
      { name: 'month', description: 'The month argument (1-12)', optional: false },
      { name: 'day', description: 'The day argument (1-31)', optional: false },
    ],
  },
  {
    name: 'DATEVALUE',
    category: 'Date & Time',
    description: 'Converts a date in the form of text to a serial number.',
    syntax: 'DATEVALUE(date_text)',
    example: '=DATEVALUE("2024-01-15")',
    parameters: [
      { name: 'date_text', description: 'Text that represents a valid Excel date', optional: false },
    ],
  },
  {
    name: 'YEAR',
    category: 'Date & Time',
    description: 'Returns the year of a date.',
    syntax: 'YEAR(serial_number)',
    example: '=YEAR(TODAY())',
    parameters: [
      { name: 'serial_number', description: 'The date of which you want the year', optional: false },
    ],
  },
  {
    name: 'MONTH',
    category: 'Date & Time',
    description: 'Returns the month of a date.',
    syntax: 'MONTH(serial_number)',
    example: '=MONTH(TODAY())',
    parameters: [
      { name: 'serial_number', description: 'The date of which you want the month', optional: false },
    ],
  },
  {
    name: 'DAY',
    category: 'Date & Time',
    description: 'Returns the day of a date.',
    syntax: 'DAY(serial_number)',
    example: '=DAY(TODAY())',
    parameters: [
      { name: 'serial_number', description: 'The date of which you want the day', optional: false },
    ],
  },
  {
    name: 'HOUR',
    category: 'Date & Time',
    description: 'Returns the hour of a time value.',
    syntax: 'HOUR(serial_number)',
    parameters: [
      { name: 'serial_number', description: 'The time that contains the hour you want to find', optional: false },
    ],
  },
  {
    name: 'MINUTE',
    category: 'Date & Time',
    description: 'Returns the minute of a time value.',
    syntax: 'MINUTE(serial_number)',
    parameters: [
      { name: 'serial_number', description: 'The time that contains the minute you want to find', optional: false },
    ],
  },
  {
    name: 'MINVERSE',
    category: 'Math & Trig',
    description: 'Returns the matrix inverse of an array.',
    syntax: 'MINVERSE(array)',
    parameters: [
      { name: 'array', description: 'A numeric array with an equal number of rows and columns', optional: false },
    ],
  },
  {
    name: 'SECOND',
    category: 'Date & Time',
    description: 'Returns the second of a time value.',
    syntax: 'SECOND(serial_number)',
    parameters: [
      { name: 'serial_number', description: 'The time that contains the seconds you want to find', optional: false },
    ],
  },
  {
    name: 'TIME',
    category: 'Date & Time',
    description: 'Converts numerical time to a serial number.',
    syntax: 'TIME(hour, minute, second)',
    example: '=TIME(13, 30, 0)',
    parameters: [
      { name: 'hour', description: 'A number from 0 to 32767 representing the hour', optional: false },
      { name: 'minute', description: 'A number from 0 to 32767 representing the minute', optional: false },
      { name: 'second', description: 'A number from 0 to 32767 representing the second', optional: false },
    ],
  },
  {
    name: 'TIMEVALUE',
    category: 'Date & Time',
    description: 'Converts a time in the form of text to a serial number.',
    syntax: 'TIMEVALUE(time_text)',
    example: '=TIMEVALUE("13:30:00")',
    parameters: [
      { name: 'time_text', description: 'Text that represents a time or date-time', optional: false },
    ],
  },
  {
    name: 'DAYS',
    category: 'Date & Time',
    description: 'Returns the number of days between two dates.',
    syntax: 'DAYS(end_date, start_date)',
    example: '=DAYS("2024-12-31", "2024-01-01")',
    parameters: [
      { name: 'end_date', description: 'The end date', optional: false },
      { name: 'start_date', description: 'The start date', optional: false },
    ],
  },
  {
    name: 'DAYS360',
    category: 'Date & Time',
    description: 'Calculates the number of days between two dates based on a 360-day year.',
    syntax: 'DAYS360(start_date, end_date, [method])',
    example: '=DAYS360("2024-01-01", "2024-12-31")',
    parameters: [
      { name: 'start_date', description: 'The start date', optional: false },
      { name: 'end_date', description: 'The end date', optional: false },
      { name: '[method]', description: 'FALSE uses the U.S. method, TRUE uses the European method', optional: true },
    ],
  },
  {
    name: 'EDATE',
    category: 'Date & Time',
    description: 'Returns the serial number of the date that is the indicated number of months before or after the start date.',
    syntax: 'EDATE(start_date, months)',
    parameters: [
      { name: 'start_date', description: 'A date that represents the start date', optional: false },
      { name: 'months', description: 'The number of months before or after start_date', optional: false },
    ],
  },
  {
    name: 'EOMONTH',
    category: 'Date & Time',
    description: 'Returns the serial number for the last day of the month before or after a specified number of months.',
    syntax: 'EOMONTH(start_date, months)',
    example: '=EOMONTH("2024-01-15", 1)',
    parameters: [
      { name: 'start_date', description: 'A date that represents the start date', optional: false },
      { name: 'months', description: 'The number of months before or after start_date', optional: false },
    ],
  },
  {
    name: 'ISOWEEKNUM',
    category: 'Date & Time',
    description: 'Returns the ISO week number for a given date.',
    syntax: 'ISOWEEKNUM(date)',
    example: '=ISOWEEKNUM("2024-01-15")',
    parameters: [
      { name: 'date', description: 'The date for which you want the ISO week number', optional: false },
    ],
  },
  {
    name: 'NETWORKDAYS',
    category: 'Date & Time',
    description: 'Returns the number of whole workdays between two dates.',
    syntax: 'NETWORKDAYS(start_date, end_date, [holidays])',
    example: '=NETWORKDAYS("2024-01-01", "2024-01-31")',
    parameters: [
      { name: 'start_date', description: 'is a serial date number that represents the start date', optional: false },
      { name: 'end_date', description: 'is a serial date number that represents the end date', optional: false },
      { name: '[holidays]', description: 'is an optional list or range of dates to exclude from workday counting', optional: true },
    ],
  },
  {
    name: 'NETWORKDAYS.INTL',
    category: 'Date & Time',
    description: 'Returns the number of whole workdays between two dates with custom weekend parameters.',
    syntax: 'NETWORKDAYS.INTL(start_date, end_date, [weekend], [holidays])',
    example: '=NETWORKDAYS.INTL("2024-01-01", "2024-01-31", 1)',
    parameters: [
      { name: 'start_date', description: 'is a serial date number that represents the start date', optional: false },
      { name: 'end_date', description: 'is a serial date number that represents the end date', optional: false },
      { name: 'weekend', description: 'specifies which days are treated as weekends', optional: true },
      { name: '[holidays]', description: 'is an optional list or range of dates to exclude from workday counting', optional: true },
    ],
  },
  {
    name: 'WEEKDAY',
    category: 'Date & Time',
    description: 'Returns the day of the week corresponding to a date.',
    syntax: 'WEEKDAY(serial_number, [return_type])',
    parameters: [
      { name: 'serial_number', description: 'A sequential number that represents the date', optional: false },
      { name: '[return_type]', description: 'A number that determines the type of return value', optional: true },
    ],
  },
  {
    name: 'WEEKNUM',
    category: 'Date & Time',
    description: 'Returns the week number in the year.',
    syntax: 'WEEKNUM(serial_number, [return_type])',
    example: '=WEEKNUM("2024-01-15")',
    parameters: [
      { name: 'serial_number', description: 'The date from which you want the week number', optional: false },
      { name: '[return_type]', description: 'Determines which day begins the week', optional: true },
    ],
  },
  {
    name: 'WORKDAY',
    category: 'Date & Time',
    description: 'Returns a date from a number of workdays.',
    syntax: 'WORKDAY(start_date, days, [holidays])',
    example: '=WORKDAY("2024-01-01", 10)',
    parameters: [
      { name: 'start_date', description: 'A date that represents the start date', optional: false },
      { name: 'days', description: 'The number of workdays before or after start_date', optional: false },
      { name: '[holidays]', description: 'Optional dates to exclude from the workday count', optional: true },
    ],
  },
  {
    name: 'WORKDAY.INTL',
    category: 'Date & Time',
    description: 'Returns a date from a number of workdays with custom weekend parameters.',
    syntax: 'WORKDAY.INTL(start_date, days, [weekend], [holidays])',
    example: '=WORKDAY.INTL("2024-01-01", 10, 1)',
    parameters: [
      { name: 'start_date', description: 'A date that represents the start date', optional: false },
      { name: 'days', description: 'The number of workdays before or after start_date', optional: false },
      { name: '[weekend]', description: 'Specifies which days are treated as weekends', optional: true },
      { name: '[holidays]', description: 'Optional dates to exclude from the workday count', optional: true },
    ],
  },
  {
    name: 'YEARFRAC',
    category: 'Date & Time',
    description: 'Returns the fraction of the year represented by the number of whole days between two dates.',
    syntax: 'YEARFRAC(start_date, end_date, [basis])',
    example: '=YEARFRAC("2024-01-01", "2024-07-01")',
    parameters: [
      { name: 'start_date', description: 'A date that represents the start date', optional: false },
      { name: 'end_date', description: 'A date that represents the end date', optional: false },
      { name: '[basis]', description: 'The day count basis to use', optional: true },
    ],
  },
  // Financial functions
  {
    name: 'ACCRINT',
    category: 'Financial',
    description: 'Returns the accrued interest for a security that pays periodic interest.',
    syntax: 'ACCRINT(issue, first_interest, settlement, rate, [par], frequency, [basis], [calc_method])',
    parameters: [
      { name: 'issue', description: "is the security's issue date, expressed as a serial date number", optional: false },
      { name: 'first_interest', description: 'is the security first interest date, expressed as a serial date number', optional: false },
      { name: 'settlement', description: 'is the security settlement date, expressed as a serial date number', optional: false },
      { name: 'rate', description: 'is the security annual coupon rate', optional: false },
      { name: 'par', description: 'is the security par value. If omitted, ACCRINT uses 1000', optional: true },
      { name: 'frequency', description: 'is the number of coupon payments per year', optional: false },
      { name: 'basis', description: 'is the day count basis to use', optional: true },
      { name: 'calc_method', description: 'specifies whether to accrue from the issue date or from the last coupon date', optional: true },
    ],
  },
  {
    name: 'ACCRINTM',
    category: 'Financial',
    description: 'Returns the accrued interest for a security that pays interest at maturity.',
    syntax: 'ACCRINTM(issue, settlement, rate, par, [basis])',
    parameters: [
      { name: 'issue', description: "is the security's issue date, expressed as a serial date number", optional: false },
      { name: 'settlement', description: 'is the security maturity date, expressed as a serial date number', optional: false },
      { name: 'rate', description: 'is the security annual coupon rate', optional: false },
      { name: 'par', description: 'is the security par value', optional: false },
      { name: 'basis', description: 'is the day count basis to use', optional: true },
    ],
  },
  {
    name: 'AMORLINC',
    category: 'Financial',
    description: 'Returns the depreciation for each accounting period.',
    syntax: 'AMORLINC(cost, date_purchased, first_period, salvage, period, rate, [basis])',
    parameters: [
      { name: 'cost', description: 'is the cost of the asset', optional: false },
      { name: 'date_purchased', description: 'is the date of the purchase of the asset', optional: false },
      { name: 'first_period', description: 'is the date of the end of the first period', optional: false },
      { name: 'salvage', description: 'is the salvage value at the end of the life of the asset', optional: false },
      { name: 'period', description: 'is the period for which you want to calculate the depreciation', optional: false },
      { name: 'rate', description: 'is the rate of depreciation', optional: false },
      { name: 'basis', description: 'is the year basis to be used', optional: true },
    ],
  },
  {
    name: 'COUPDAYBS',
    category: 'Financial',
    description: 'Returns the number of days from the beginning of the coupon period to the settlement date.',
    syntax: 'COUPDAYBS(settlement, maturity, frequency, [basis])',
    parameters: [
      { name: 'settlement', description: 'is the security settlement date', optional: false },
      { name: 'maturity', description: 'is the security maturity date', optional: false },
      { name: 'frequency', description: 'is the number of coupon payments per year', optional: false },
      { name: 'basis', description: 'is the day count basis to use', optional: true },
    ],
  },
  {
    name: 'COUPDAYS',
    category: 'Financial',
    description: 'Returns the number of days in the coupon period that contains the settlement date.',
    syntax: 'COUPDAYS(settlement, maturity, frequency, [basis])',
    parameters: [
      { name: 'settlement', description: 'is the security settlement date', optional: false },
      { name: 'maturity', description: 'is the security maturity date', optional: false },
      { name: 'frequency', description: 'is the number of coupon payments per year', optional: false },
      { name: 'basis', description: 'is the day count basis to use', optional: true },
    ],
  },
  {
    name: 'COUPDAYSNC',
    category: 'Financial',
    description: 'Returns the number of days from the settlement date to the next coupon date.',
    syntax: 'COUPDAYSNC(settlement, maturity, frequency, [basis])',
    parameters: [
      { name: 'settlement', description: 'is the security settlement date', optional: false },
      { name: 'maturity', description: 'is the security maturity date', optional: false },
      { name: 'frequency', description: 'is the number of coupon payments per year', optional: false },
      { name: 'basis', description: 'is the day count basis to use', optional: true },
    ],
  },
  {
    name: 'COUPNCD',
    category: 'Financial',
    description: 'Returns the next coupon date after the settlement date.',
    syntax: 'COUPNCD(settlement, maturity, frequency, [basis])',
    parameters: [
      { name: 'settlement', description: 'is the security settlement date', optional: false },
      { name: 'maturity', description: 'is the security maturity date', optional: false },
      { name: 'frequency', description: 'is the number of coupon payments per year', optional: false },
      { name: 'basis', description: 'is the day count basis to use', optional: true },
    ],
  },
  {
    name: 'COUPNUM',
    category: 'Financial',
    description: 'Returns the number of coupons payable between the settlement date and maturity date.',
    syntax: 'COUPNUM(settlement, maturity, frequency, [basis])',
    parameters: [
      { name: 'settlement', description: 'is the security settlement date', optional: false },
      { name: 'maturity', description: 'is the security maturity date', optional: false },
      { name: 'frequency', description: 'is the number of coupon payments per year', optional: false },
      { name: 'basis', description: 'is the day count basis to use', optional: true },
    ],
  },
  {
    name: 'COUPPCD',
    category: 'Financial',
    description: 'Returns the previous coupon date before the settlement date.',
    syntax: 'COUPPCD(settlement, maturity, frequency, [basis])',
    parameters: [
      { name: 'settlement', description: 'is the security settlement date', optional: false },
      { name: 'maturity', description: 'is the security maturity date', optional: false },
      { name: 'frequency', description: 'is the number of coupon payments per year', optional: false },
      { name: 'basis', description: 'is the day count basis to use', optional: true },
    ],
  },
  {
    name: 'CUMIPMT',
    category: 'Financial',
    description: 'Returns the cumulative interest paid on a loan between two periods.',
    syntax: 'CUMIPMT(rate, nper, pv, start_period, end_period, type)',
    parameters: [
      { name: 'rate', description: 'is the interest rate', optional: false },
      { name: 'nper', description: 'is the total number of payment periods', optional: false },
      { name: 'pv', description: 'is the present value', optional: false },
      { name: 'start_period', description: 'is the first period in the calculation', optional: false },
      { name: 'end_period', description: 'is the last period in the calculation', optional: false },
      { name: 'type', description: 'is the timing of the payment: 0 = end of period, 1 = beginning', optional: false },
    ],
  },
  {
    name: 'CUMPRINC',
    category: 'Financial',
    description: 'Returns the cumulative principal paid on a loan between two periods.',
    syntax: 'CUMPRINC(rate, nper, pv, start_period, end_period, type)',
    parameters: [
      { name: 'rate', description: 'is the interest rate', optional: false },
      { name: 'nper', description: 'is the total number of payment periods', optional: false },
      { name: 'pv', description: 'is the present value', optional: false },
      { name: 'start_period', description: 'is the first period in the calculation', optional: false },
      { name: 'end_period', description: 'is the last period in the calculation', optional: false },
      { name: 'type', description: 'is the timing of the payment: 0 = end of period, 1 = beginning', optional: false },
    ],
  },
  {
    name: 'DB',
    category: 'Financial',
    description: 'Returns the depreciation of an asset for a specified period by using the fixed-declining balance method.',
    syntax: 'DB(cost, salvage, life, period, [month])',
    parameters: [
      { name: 'cost', description: 'is the initial cost of the asset', optional: false },
      { name: 'salvage', description: 'is the value at the end of the depreciation', optional: false },
      { name: 'life', description: 'is the number of periods over which the asset is being depreciated', optional: false },
      { name: 'period', description: 'is the period for which you want to calculate the depreciation', optional: false },
      { name: 'month', description: 'is the number of months in the first year. If omitted, 12 is assumed', optional: true },
    ],
  },
  {
    name: 'DDB',
    category: 'Financial',
    description: 'Returns the depreciation of an asset for a specified period using the double-declining balance method or another factor.',
    syntax: 'DDB(cost, salvage, life, period, [factor])',
    parameters: [
      { name: 'cost', description: 'is the initial cost of the asset', optional: false },
      { name: 'salvage', description: 'is the value at the end of the depreciation', optional: false },
      { name: 'life', description: 'is the number of periods over which the asset is being depreciated', optional: false },
      { name: 'period', description: 'is the period for which you want to calculate the depreciation', optional: false },
      { name: 'factor', description: 'is the rate at which the balance declines. If omitted, 2 is assumed', optional: true },
    ],
  },
  {
    name: 'DISC',
    category: 'Financial',
    description: 'Returns the discount rate for a security.',
    syntax: 'DISC(settlement, maturity, pr, redemption, [basis])',
    parameters: [
      { name: 'settlement', description: 'is the security settlement date', optional: false },
      { name: 'maturity', description: 'is the security maturity date', optional: false },
      { name: 'pr', description: 'is the security price per $100 face value', optional: false },
      { name: 'redemption', description: 'is the security redemption value per $100 face value', optional: false },
      { name: 'basis', description: 'is the day count basis to use', optional: true },
    ],
  },
  {
    name: 'DOLLARDE',
    category: 'Financial',
    description: 'Converts a dollar price expressed as a fraction into a decimal number.',
    syntax: 'DOLLARDE(fractional_dollar, fraction)',
    parameters: [
      { name: 'fractional_dollar', description: 'is a number expressed as a fraction', optional: false },
      { name: 'fraction', description: 'is the integer to use in the denominator of the fraction', optional: false },
    ],
  },
  {
    name: 'DOLLARFR',
    category: 'Financial',
    description: 'Converts a dollar price expressed as a decimal number into a fraction.',
    syntax: 'DOLLARFR(decimal_dollar, fraction)',
    parameters: [
      { name: 'decimal_dollar', description: 'is a decimal number', optional: false },
      { name: 'fraction', description: 'is the integer to use in the denominator of the fraction', optional: false },
    ],
  },
  {
    name: 'DURATION',
    category: 'Financial',
    description: 'Returns the annual duration of a security with periodic interest payments.',
    syntax: 'DURATION(settlement, maturity, coupon, yld, frequency, [basis])',
    parameters: [
      { name: 'settlement', description: 'is the security settlement date', optional: false },
      { name: 'maturity', description: 'is the security maturity date', optional: false },
      { name: 'coupon', description: 'is the annual coupon rate of the security', optional: false },
      { name: 'yld', description: 'is the annual yield of the security', optional: false },
      { name: 'frequency', description: 'is the number of coupon payments per year', optional: false },
      { name: 'basis', description: 'is the day count basis to use', optional: true },
    ],
  },
  {
    name: 'EFFECT',
    category: 'Financial',
    description: 'Returns the effective annual interest rate.',
    syntax: 'EFFECT(nominal_rate, npery)',
    parameters: [
      { name: 'nominal_rate', description: 'is the nominal annual interest rate', optional: false },
      { name: 'npery', description: 'is the number of compounding periods per year', optional: false },
    ],
  },
  {
    name: 'NOMINAL',
    category: 'Financial',
    description: 'Returns the annual nominal interest rate.',
    syntax: 'NOMINAL(effect_rate, npery)',
    parameters: [
      { name: 'effect_rate', description: 'The effective annual interest rate', optional: false },
      { name: 'npery', description: 'The number of compounding periods per year', optional: false },
    ],
  },
  {
    name: 'NORMINV',
    category: 'Statistical',
    description: 'Returns the inverse of the normal cumulative distribution.',
    syntax: 'NORMINV(probability, mean, standard_dev)',
    parameters: [
      { name: 'probability', description: 'A probability corresponding to the normal distribution', optional: false },
      { name: 'mean', description: 'The arithmetic mean of the distribution', optional: false },
      { name: 'standard_dev', description: 'The standard deviation of the distribution', optional: false },
    ],
  },
  {
    name: 'PMT',
    category: 'Financial',
    description: 'Calculates the payment for a loan based on constant payments and a constant interest rate.',
    syntax: 'PMT(rate, nper, pv, [fv], [type])',
    example: '=PMT(0.05/12, 360, -200000)',
    parameters: [
      { name: 'rate', description: 'The interest rate for the loan', optional: false },
      { name: 'nper', description: 'The total number of payments for the loan', optional: false },
      { name: 'pv', description: 'The present value (total amount the loan is worth now)', optional: false },
      { name: '[fv]', description: 'The future value, or balance after the last payment. Default is 0', optional: true },
      { name: '[type]', description: 'When payments are due: 0 = end of period, 1 = beginning', optional: true },
    ],
  },
  {
    name: 'FV',
    category: 'Financial',
    description: 'Returns the future value of an investment.',
    syntax: 'FV(rate, nper, pmt, [pv], [type])',
    parameters: [
      { name: 'rate', description: 'The interest rate per period', optional: false },
      { name: 'nper', description: 'The total number of payment periods', optional: false },
      { name: 'pmt', description: 'The payment made each period', optional: false },
      { name: '[pv]', description: 'The present value. Default is 0', optional: true },
      { name: '[type]', description: 'When payments are due: 0 = end, 1 = beginning', optional: true },
    ],
  },
  {
    name: 'FVSCHEDULE',
    category: 'Financial',
    description: 'Returns the future value of an initial principal after applying a series of compound interest rates.',
    syntax: 'FVSCHEDULE(principal, schedule)',
    parameters: [
      { name: 'principal', description: 'The present value', optional: false },
      { name: 'schedule', description: 'An array or range of interest rates to apply', optional: false },
    ],
  },
  {
    name: 'INTRATE',
    category: 'Financial',
    description: 'Returns the interest rate for a fully invested security.',
    syntax: 'INTRATE(settlement, maturity, investment, redemption, [basis])',
    parameters: [
      { name: 'settlement', description: 'The security settlement date', optional: false },
      { name: 'maturity', description: 'The security maturity date', optional: false },
      { name: 'investment', description: 'The amount invested in the security', optional: false },
      { name: 'redemption', description: 'The amount to be received at maturity', optional: false },
      { name: '[basis]', description: 'The day count basis to use', optional: true },
    ],
  },
  {
    name: 'IPMT',
    category: 'Financial',
    description: 'Returns the interest payment for an investment for a given period.',
    syntax: 'IPMT(rate, per, nper, pv, [fv], [type])',
    parameters: [
      { name: 'rate', description: 'The interest rate per period', optional: false },
      { name: 'per', description: 'The period for which you want to find the interest', optional: false },
      { name: 'nper', description: 'The total number of payment periods', optional: false },
      { name: 'pv', description: 'The present value', optional: false },
      { name: '[fv]', description: 'The future value. Default is 0', optional: true },
      { name: '[type]', description: 'When payments are due: 0 = end, 1 = beginning', optional: true },
    ],
  },
  {
    name: 'PV',
    category: 'Financial',
    description: 'Returns the present value of an investment.',
    syntax: 'PV(rate, nper, pmt, [fv], [type])',
    parameters: [
      { name: 'rate', description: 'The interest rate per period', optional: false },
      { name: 'nper', description: 'The total number of payment periods', optional: false },
      { name: 'pmt', description: 'The payment made each period', optional: false },
      { name: '[fv]', description: 'The future value. Default is 0', optional: true },
      { name: '[type]', description: 'When payments are due: 0 = end, 1 = beginning', optional: true },
    ],
  },
  {
    name: 'NPV',
    category: 'Financial',
    description: 'Returns the net present value of an investment.',
    syntax: 'NPV(rate, value1, [value2], ...)',
    parameters: [
      { name: 'rate', description: 'The rate of discount over the length of one period', optional: false },
      { name: 'value1', description: 'The first cash flow value', optional: false },
      { name: '[value2]', description: 'Additional cash flows, up to 254', optional: true },
    ],
  },
  {
    name: 'IRR',
    category: 'Financial',
    description: 'Returns the internal rate of return for a series of cash flows.',
    syntax: 'IRR(values, [guess])',
    parameters: [
      { name: 'values', description: 'An array containing values for which to calculate the IRR', optional: false },
      { name: '[guess]', description: 'A number you guess is close to the result. Default is 0.1', optional: true },
    ],
  },
  {
    name: 'ISPMT',
    category: 'Financial',
    description: 'Returns the interest paid during a specific period of an investment.',
    syntax: 'ISPMT(rate, per, nper, pv)',
    parameters: [
      { name: 'rate', description: 'The interest rate per period', optional: false },
      { name: 'per', description: 'The period for which you want the interest', optional: false },
      { name: 'nper', description: 'The total number of payment periods', optional: false },
      { name: 'pv', description: 'The present value', optional: false },
    ],
  },
  {
    name: 'MDURATION',
    category: 'Financial',
    description: 'Returns the modified Macaulay duration for a security.',
    syntax: 'MDURATION(settlement, maturity, coupon, yld, frequency, [basis])',
    parameters: [
      { name: 'settlement', description: 'The security settlement date', optional: false },
      { name: 'maturity', description: 'The security maturity date', optional: false },
      { name: 'coupon', description: 'The annual coupon rate', optional: false },
      { name: 'yld', description: 'The annual yield', optional: false },
      { name: 'frequency', description: 'The number of coupon payments per year', optional: false },
      { name: '[basis]', description: 'The day count basis to use', optional: true },
    ],
  },
  {
    name: 'MIRR',
    category: 'Financial',
    description: 'Returns the modified internal rate of return for a series of periodic cash flows.',
    syntax: 'MIRR(values, finance_rate, reinvest_rate)',
    parameters: [
      { name: 'values', description: 'An array or range containing cash flows', optional: false },
      { name: 'finance_rate', description: 'The interest rate paid on the money used in the cash flows', optional: false },
      { name: 'reinvest_rate', description: 'The interest rate received on cash flows as they are reinvested', optional: false },
    ],
  },
  {
    name: 'NPER',
    category: 'Financial',
    description: 'Returns the number of periods for an investment.',
    syntax: 'NPER(rate, pmt, pv, [fv], [type])',
    parameters: [
      { name: 'rate', description: 'The interest rate per period', optional: false },
      { name: 'pmt', description: 'The payment made each period', optional: false },
      { name: 'pv', description: 'The present value', optional: false },
      { name: '[fv]', description: 'The future value. Default is 0', optional: true },
      { name: '[type]', description: 'When payments are due: 0 = end, 1 = beginning', optional: true },
    ],
  },
  {
    name: 'RATE',
    category: 'Financial',
    description: 'Returns the interest rate per period of an annuity.',
    syntax: 'RATE(nper, pmt, pv, [fv], [type], [guess])',
    parameters: [
      { name: 'nper', description: 'The total number of payment periods', optional: false },
      { name: 'pmt', description: 'The payment made each period', optional: false },
      { name: 'pv', description: 'The present value', optional: false },
      { name: '[fv]', description: 'The future value. Default is 0', optional: true },
      { name: '[type]', description: 'When payments are due: 0 = end, 1 = beginning', optional: true },
      { name: '[guess]', description: 'Your guess for what the rate will be', optional: true },
    ],
  },
  {
    name: 'ODDFPRICE',
    category: 'Financial',
    description: 'Returns the price per $100 face value of a security with an odd first period.',
    syntax: 'ODDFPRICE(settlement, maturity, issue, first_coupon, rate, yld, redemption, frequency, [basis])',
    parameters: [
      { name: 'settlement', description: 'The security settlement date', optional: false },
      { name: 'maturity', description: 'The security maturity date', optional: false },
      { name: 'issue', description: 'The security issue date', optional: false },
      { name: 'first_coupon', description: 'The first coupon date', optional: false },
      { name: 'rate', description: 'The annual coupon rate', optional: false },
      { name: 'yld', description: 'The annual yield', optional: false },
      { name: 'redemption', description: 'The redemption value per $100 face value', optional: false },
      { name: 'frequency', description: 'The number of coupon payments per year', optional: false },
      { name: '[basis]', description: 'The day count basis to use', optional: true },
    ],
  },
  {
    name: 'ODDFYIELD',
    category: 'Financial',
    description: 'Returns the yield of a security with an odd first period.',
    syntax: 'ODDFYIELD(settlement, maturity, issue, first_coupon, rate, pr, redemption, frequency, [basis])',
    parameters: [
      { name: 'settlement', description: 'The security settlement date', optional: false },
      { name: 'maturity', description: 'The security maturity date', optional: false },
      { name: 'issue', description: 'The security issue date', optional: false },
      { name: 'first_coupon', description: 'The first coupon date', optional: false },
      { name: 'rate', description: 'The annual coupon rate', optional: false },
      { name: 'pr', description: 'The price per $100 face value', optional: false },
      { name: 'redemption', description: 'The redemption value per $100 face value', optional: false },
      { name: 'frequency', description: 'The number of coupon payments per year', optional: false },
      { name: '[basis]', description: 'The day count basis to use', optional: true },
    ],
  },
  {
    name: 'ODDLPRICE',
    category: 'Financial',
    description: 'Returns the price per $100 face value of a security with an odd last period.',
    syntax: 'ODDLPRICE(settlement, maturity, last_interest, rate, yld, redemption, frequency, [basis])',
    parameters: [
      { name: 'settlement', description: 'The security settlement date', optional: false },
      { name: 'maturity', description: 'The security maturity date', optional: false },
      { name: 'last_interest', description: 'The last coupon date before maturity', optional: false },
      { name: 'rate', description: 'The annual coupon rate', optional: false },
      { name: 'yld', description: 'The annual yield', optional: false },
      { name: 'redemption', description: 'The redemption value per $100 face value', optional: false },
      { name: 'frequency', description: 'The number of coupon payments per year', optional: false },
      { name: '[basis]', description: 'The day count basis to use', optional: true },
    ],
  },
  {
    name: 'ODDLYIELD',
    category: 'Financial',
    description: 'Returns the yield of a security with an odd last period.',
    syntax: 'ODDLYIELD(settlement, maturity, last_interest, rate, pr, redemption, frequency, [basis])',
    parameters: [
      { name: 'settlement', description: 'The security settlement date', optional: false },
      { name: 'maturity', description: 'The security maturity date', optional: false },
      { name: 'last_interest', description: 'The last coupon date before maturity', optional: false },
      { name: 'rate', description: 'The annual coupon rate', optional: false },
      { name: 'pr', description: 'The price per $100 face value', optional: false },
      { name: 'redemption', description: 'The redemption value per $100 face value', optional: false },
      { name: 'frequency', description: 'The number of coupon payments per year', optional: false },
      { name: '[basis]', description: 'The day count basis to use', optional: true },
    ],
  },
  {
    name: 'PDURATION',
    category: 'Financial',
    description: 'Returns the number of periods required for an investment to reach a specified value.',
    syntax: 'PDURATION(rate, pv, fv)',
    parameters: [
      { name: 'rate', description: 'The interest rate per period', optional: false },
      { name: 'pv', description: 'The present value', optional: false },
      { name: 'fv', description: 'The future value', optional: false },
    ],
  },
  {
    name: 'PPMT',
    category: 'Financial',
    description: 'Returns the payment on the principal for an investment for a given period.',
    syntax: 'PPMT(rate, per, nper, pv, [fv], [type])',
    parameters: [
      { name: 'rate', description: 'The interest rate per period', optional: false },
      { name: 'per', description: 'The period for which you want the principal payment', optional: false },
      { name: 'nper', description: 'The total number of payment periods', optional: false },
      { name: 'pv', description: 'The present value', optional: false },
      { name: '[fv]', description: 'The future value. Default is 0', optional: true },
      { name: '[type]', description: 'When payments are due: 0 = end, 1 = beginning', optional: true },
    ],
  },
  {
    name: 'PRICE',
    category: 'Financial',
    description: 'Returns the price per $100 face value of a security that pays periodic interest.',
    syntax: 'PRICE(settlement, maturity, rate, yld, redemption, frequency, [basis])',
    parameters: [
      { name: 'settlement', description: 'The security settlement date', optional: false },
      { name: 'maturity', description: 'The security maturity date', optional: false },
      { name: 'rate', description: 'The annual coupon rate', optional: false },
      { name: 'yld', description: 'The annual yield', optional: false },
      { name: 'redemption', description: 'The redemption value per $100 face value', optional: false },
      { name: 'frequency', description: 'The number of coupon payments per year', optional: false },
      { name: '[basis]', description: 'The day count basis to use', optional: true },
    ],
  },
  {
    name: 'PRICEDISC',
    category: 'Financial',
    description: 'Returns the price per $100 face value of a discounted security.',
    syntax: 'PRICEDISC(settlement, maturity, discount, redemption, [basis])',
    parameters: [
      { name: 'settlement', description: 'The security settlement date', optional: false },
      { name: 'maturity', description: 'The security maturity date', optional: false },
      { name: 'discount', description: 'The discount rate of the security', optional: false },
      { name: 'redemption', description: 'The redemption value per $100 face value', optional: false },
      { name: '[basis]', description: 'The day count basis to use', optional: true },
    ],
  },
  {
    name: 'PRICEMAT',
    category: 'Financial',
    description: 'Returns the price per $100 face value of a security that pays interest at maturity.',
    syntax: 'PRICEMAT(settlement, maturity, issue, rate, yld, [basis])',
    parameters: [
      { name: 'settlement', description: 'The security settlement date', optional: false },
      { name: 'maturity', description: 'The security maturity date', optional: false },
      { name: 'issue', description: 'The issue date', optional: false },
      { name: 'rate', description: 'The annual interest rate', optional: false },
      { name: 'yld', description: 'The annual yield', optional: false },
      { name: '[basis]', description: 'The day count basis to use', optional: true },
    ],
  },
  {
    name: 'RECEIVED',
    category: 'Financial',
    description: 'Returns the amount received at maturity for a fully invested security.',
    syntax: 'RECEIVED(settlement, maturity, investment, discount, [basis])',
    parameters: [
      { name: 'settlement', description: 'The security settlement date', optional: false },
      { name: 'maturity', description: 'The security maturity date', optional: false },
      { name: 'investment', description: 'The amount invested in the security', optional: false },
      { name: 'discount', description: 'The discount rate of the security', optional: false },
      { name: '[basis]', description: 'The day count basis to use', optional: true },
    ],
  },
  {
    name: 'RRI',
    category: 'Financial',
    description: 'Returns an equivalent interest rate for the growth of an investment.',
    syntax: 'RRI(nper, pv, fv)',
    parameters: [
      { name: 'nper', description: 'The number of periods', optional: false },
      { name: 'pv', description: 'The present value', optional: false },
      { name: 'fv', description: 'The future value', optional: false },
    ],
  },
  {
    name: 'SLN',
    category: 'Financial',
    description: 'Returns the straight-line depreciation of an asset for one period.',
    syntax: 'SLN(cost, salvage, life)',
    parameters: [
      { name: 'cost', description: 'The initial cost of the asset', optional: false },
      { name: 'salvage', description: 'The value at the end of the depreciation', optional: false },
      { name: 'life', description: 'The number of periods over which the asset is depreciated', optional: false },
    ],
  },
  {
    name: 'STOCKHISTORY',
    category: 'Financial',
    description: 'Returns historical data about a financial instrument.',
    syntax: 'STOCKHISTORY(stock, start_date)',
    parameters: [
      { name: 'stock', description: 'The stock ticker symbol or linked stock data type', optional: false },
      { name: 'start_date', description: 'The first date for which to retrieve data', optional: false },
    ],
  },
  {
    name: 'SYD',
    category: 'Financial',
    description: 'Returns the sum-of-years digits depreciation of an asset for a specified period.',
    syntax: 'SYD(cost, salvage, life, per)',
    parameters: [
      { name: 'cost', description: 'The initial cost of the asset', optional: false },
      { name: 'salvage', description: 'The value at the end of the depreciation', optional: false },
      { name: 'life', description: 'The number of periods over which the asset is depreciated', optional: false },
      { name: 'per', description: 'The period for which you want to calculate the depreciation', optional: false },
    ],
  },
  {
    name: 'TBILLEQ',
    category: 'Financial',
    description: 'Returns the bond-equivalent yield for a Treasury bill.',
    syntax: 'TBILLEQ(settlement, maturity, discount)',
    parameters: [
      { name: 'settlement', description: 'The Treasury bill settlement date', optional: false },
      { name: 'maturity', description: 'The Treasury bill maturity date', optional: false },
      { name: 'discount', description: 'The discount rate of the Treasury bill', optional: false },
    ],
  },
  {
    name: 'TBILLPRICE',
    category: 'Financial',
    description: 'Returns the price per $100 face value for a Treasury bill.',
    syntax: 'TBILLPRICE(settlement, maturity, discount)',
    parameters: [
      { name: 'settlement', description: 'The Treasury bill settlement date', optional: false },
      { name: 'maturity', description: 'The Treasury bill maturity date', optional: false },
      { name: 'discount', description: 'The discount rate of the Treasury bill', optional: false },
    ],
  },
  {
    name: 'TBILLYIELD',
    category: 'Financial',
    description: 'Returns the yield for a Treasury bill.',
    syntax: 'TBILLYIELD(settlement, maturity, pr)',
    parameters: [
      { name: 'settlement', description: 'The Treasury bill settlement date', optional: false },
      { name: 'maturity', description: 'The Treasury bill maturity date', optional: false },
      { name: 'pr', description: 'The price per $100 face value', optional: false },
    ],
  },
  {
    name: 'VDB',
    category: 'Financial',
    description: 'Returns the depreciation of an asset using the variable declining balance method.',
    syntax: 'VDB(cost, salvage, life, start_period, end_period, [factor], [no_switch])',
    parameters: [
      { name: 'cost', description: 'The initial cost of the asset', optional: false },
      { name: 'salvage', description: 'The value at the end of the depreciation', optional: false },
      { name: 'life', description: 'The number of periods over which the asset is depreciated', optional: false },
      { name: 'start_period', description: 'The starting period for which you want to calculate the depreciation', optional: false },
      { name: 'end_period', description: 'The ending period for which you want to calculate the depreciation', optional: false },
      { name: '[factor]', description: 'The rate at which the balance declines. If omitted, 2 is assumed', optional: true },
      { name: '[no_switch]', description: 'TRUE to not switch to straight-line depreciation; FALSE or omitted to switch when beneficial', optional: true },
    ],
  },
  {
    name: 'XIRR',
    category: 'Financial',
    description: 'Returns the internal rate of return for a schedule of cash flows that is not necessarily periodic.',
    syntax: 'XIRR(values, dates, [guess])',
    parameters: [
      { name: 'values', description: 'A series of cash flows', optional: false },
      { name: 'dates', description: 'A schedule of payment dates corresponding to the cash flows', optional: false },
      { name: '[guess]', description: 'A number you guess is close to the result. Default is 0.1', optional: true },
    ],
  },
  {
    name: 'XNPV',
    category: 'Financial',
    description: 'Returns the net present value for a schedule of cash flows that is not necessarily periodic.',
    syntax: 'XNPV(rate, values, dates)',
    parameters: [
      { name: 'rate', description: 'The discount rate', optional: false },
      { name: 'values', description: 'A series of cash flows', optional: false },
      { name: 'dates', description: 'A schedule of payment dates corresponding to the cash flows', optional: false },
    ],
  },
  {
    name: 'YIELD',
    category: 'Financial',
    description: 'Returns the yield on a security that pays periodic interest.',
    syntax: 'YIELD(settlement, maturity, rate, pr, redemption, frequency, [basis])',
    parameters: [
      { name: 'settlement', description: 'The security settlement date', optional: false },
      { name: 'maturity', description: 'The security maturity date', optional: false },
      { name: 'rate', description: 'The annual coupon rate', optional: false },
      { name: 'pr', description: 'The price per $100 face value', optional: false },
      { name: 'redemption', description: 'The redemption value per $100 face value', optional: false },
      { name: 'frequency', description: 'The number of coupon payments per year', optional: false },
      { name: '[basis]', description: 'The day count basis to use', optional: true },
    ],
  },
  {
    name: 'YIELDDISC',
    category: 'Financial',
    description: 'Returns the annual yield for a discounted security.',
    syntax: 'YIELDDISC(settlement, maturity, pr, redemption, [basis])',
    parameters: [
      { name: 'settlement', description: 'The security settlement date', optional: false },
      { name: 'maturity', description: 'The security maturity date', optional: false },
      { name: 'pr', description: 'The price per $100 face value', optional: false },
      { name: 'redemption', description: 'The redemption value per $100 face value', optional: false },
      { name: '[basis]', description: 'The day count basis to use', optional: true },
    ],
  },
  {
    name: 'YIELDMAT',
    category: 'Financial',
    description: 'Returns the annual yield of a security that pays interest at maturity.',
    syntax: 'YIELDMAT(settlement, maturity, issue, rate, pr, [basis])',
    parameters: [
      { name: 'settlement', description: 'The security settlement date', optional: false },
      { name: 'maturity', description: 'The security maturity date', optional: false },
      { name: 'issue', description: 'The issue date', optional: false },
      { name: 'rate', description: 'The annual interest rate', optional: false },
      { name: 'pr', description: 'The price per $100 face value', optional: false },
      { name: '[basis]', description: 'The day count basis to use', optional: true },
    ],
  },
  // Information functions
  {
    name: 'ERROR.TYPE',
    category: 'Information',
    description: 'Returns a number that corresponds to an error type.',
    syntax: 'ERROR.TYPE(error_val)',
    parameters: [
      { name: 'error_val', description: 'The error value you want to identify', optional: false },
    ],
  },
  {
    name: 'ISBLANK',
    category: 'Information',
    description: 'Returns TRUE if the value is blank.',
    syntax: 'ISBLANK(value)',
    example: '=ISBLANK(A1)',
    parameters: [
      { name: 'value', description: 'The value you want tested', optional: false },
    ],
  },
  {
    name: 'ISERR',
    category: 'Information',
    description: 'Returns TRUE if the value is any error except #N/A.',
    syntax: 'ISERR(value)',
    parameters: [
      { name: 'value', description: 'The value you want tested', optional: false },
    ],
  },
  {
    name: 'ISERROR',
    category: 'Information',
    description: 'Returns TRUE if the value is any error value.',
    syntax: 'ISERROR(value)',
    example: '=ISERROR(A1/0)',
    parameters: [
      { name: 'value', description: 'The value you want tested', optional: false },
    ],
  },
  {
    name: 'ISEVEN',
    category: 'Information',
    description: 'Returns TRUE if the number is even.',
    syntax: 'ISEVEN(number)',
    parameters: [
      { name: 'number', description: 'The value to test for evenness', optional: false },
    ],
  },
  {
    name: 'ISFORMULA',
    category: 'Information',
    description: 'Returns TRUE if there is a reference to a cell that contains a formula.',
    syntax: 'ISFORMULA(reference)',
    parameters: [
      { name: 'reference', description: 'The reference you want to test', optional: false },
    ],
  },
  {
    name: 'ISLOGICAL',
    category: 'Information',
    description: 'Returns TRUE if the value is a logical value.',
    syntax: 'ISLOGICAL(value)',
    parameters: [
      { name: 'value', description: 'The value you want tested', optional: false },
    ],
  },
  {
    name: 'ISNA',
    category: 'Information',
    description: 'Returns TRUE if the value is the #N/A error value.',
    syntax: 'ISNA(value)',
    parameters: [
      { name: 'value', description: 'The value you want tested', optional: false },
    ],
  },
  {
    name: 'ISNONTEXT',
    category: 'Information',
    description: 'Returns TRUE if the value is not text.',
    syntax: 'ISNONTEXT(value)',
    parameters: [
      { name: 'value', description: 'The value you want tested', optional: false },
    ],
  },
  {
    name: 'ISNUMBER',
    category: 'Information',
    description: 'Returns TRUE if the value is a number.',
    syntax: 'ISNUMBER(value)',
    parameters: [
      { name: 'value', description: 'The value you want tested', optional: false },
    ],
  },
  {
    name: 'ISODD',
    category: 'Information',
    description: 'Returns TRUE if the number is odd.',
    syntax: 'ISODD(number)',
    parameters: [
      { name: 'number', description: 'The value to test for oddness', optional: false },
    ],
  },
  {
    name: 'ISOMITTED',
    category: 'Information',
    description: 'Checks whether the value in a LAMBDA is missing.',
    syntax: 'ISOMITTED(value)',
    parameters: [
      { name: 'value', description: 'The omitted argument you want to test', optional: false },
    ],
  },
  {
    name: 'ISREF',
    category: 'Information',
    description: 'Returns TRUE if the value is a reference.',
    syntax: 'ISREF(value)',
    parameters: [
      { name: 'value', description: 'The value you want tested', optional: false },
    ],
  },
  {
    name: 'ISTEXT',
    category: 'Information',
    description: 'Returns TRUE if the value is text.',
    syntax: 'ISTEXT(value)',
    parameters: [
      { name: 'value', description: 'The value you want tested', optional: false },
    ],
  },
  {
    name: 'N',
    category: 'Information',
    description: 'Converts non-number value to a number, dates to serial numbers, TRUE to 1, anything else to 0 (zero).',
    syntax: 'N(value)',
    parameters: [
      { name: 'value', description: 'is the value you want converted', optional: false },
    ],
  },
  {
    name: 'NA',
    category: 'Information',
    description: 'Returns the error value #N/A.',
    syntax: 'NA()',
    parameters: [],
  },
  {
    name: 'SHEET',
    category: 'Information',
    description: 'Returns the sheet number of the reference sheet.',
    syntax: 'SHEET([value])',
    parameters: [
      { name: '[value]', description: 'The sheet name or reference whose sheet number you want', optional: true },
    ],
  },
  {
    name: 'SHEETS',
    category: 'Information',
    description: 'Returns the number of sheets in a reference.',
    syntax: 'SHEETS([reference])',
    parameters: [
      { name: '[reference]', description: 'The reference or sheet name whose sheet count you want', optional: true },
    ],
  },
  {
    name: 'TYPE',
    category: 'Information',
    description: 'Returns an integer representing a data type',
    syntax: 'TYPE(value)',
    parameters: [
      { name: 'value', description: 'Can be any value', optional: false },
    ],
  },
  // Lookup & Reference additional
  {
    name: 'XLOOKUP',
    category: 'Lookup & Reference',
    description: 'Searches a range or an array and returns an item corresponding to the first match.',
    syntax: 'XLOOKUP(lookup_value, lookup_array, return_array, [if_not_found], [match_mode], [search_mode])',
    parameters: [
      { name: 'lookup_value', description: 'The value to search for', optional: false },
      { name: 'lookup_array', description: 'The array or range to search', optional: false },
      { name: 'return_array', description: 'The array or range to return', optional: false },
      { name: '[if_not_found]', description: 'Value to return if no match is found', optional: true },
      { name: '[match_mode]', description: '0=exact match, -1=exact or next smaller, 1=exact or next larger, 2=wildcard', optional: true },
      { name: '[search_mode]', description: '1=search first to last, -1=last to first, 2=binary ascending, -2=binary descending', optional: true },
    ],
  },
  {
    name: 'XMATCH',
    category: 'Lookup & Reference',
    description: 'Returns the relative position of an item in an array or range of cells.',
    syntax: 'XMATCH(lookup_value, lookup_array, [match_mode], [search_mode])',
    parameters: [
      { name: 'lookup_value', description: 'The value to search for', optional: false },
      { name: 'lookup_array', description: 'The array or range to search', optional: false },
      { name: '[match_mode]', description: '0=exact, -1=exact or next smaller, 1=exact or next larger, 2=wildcard', optional: true },
      { name: '[search_mode]', description: '1=first to last, -1=last to first', optional: true },
    ],
  },
  {
    name: 'CHOOSE',
    category: 'Lookup & Reference',
    description: 'Chooses a value from a list of values.',
    syntax: 'CHOOSE(index_num, value1, [value2], ...)',
    example: '=CHOOSE(2, "a", "b", "c")',
    parameters: [
      { name: 'index_num', description: 'Which value argument is selected (1 to 254)', optional: false },
      { name: 'value1', description: 'The first value', optional: false },
      { name: '[value2]', description: 'Additional values, up to 254', optional: true },
    ],
  },
  {
    name: 'INDIRECT',
    category: 'Lookup & Reference',
    description: 'Returns the reference indicated by a text value.',
    syntax: 'INDIRECT(ref_text, [a1])',
    example: '=INDIRECT("A1")',
    parameters: [
      { name: 'ref_text', description: 'A reference to a cell that contains an A1-style reference', optional: false },
      { name: '[a1]', description: 'TRUE for A1-style reference, FALSE for R1C1-style', optional: true },
    ],
  },
  {
    name: 'ROW',
    category: 'Lookup & Reference',
    description: 'Returns the row number of a reference.',
    syntax: 'ROW([reference])',
    example: '=ROW(A5)',
    parameters: [
      { name: '[reference]', description: 'The cell or range of cells for which you want the row number', optional: true },
    ],
  },
  {
    name: 'COLUMN',
    category: 'Lookup & Reference',
    description: 'Returns the column number of a reference.',
    syntax: 'COLUMN([reference])',
    example: '=COLUMN(C1)',
    parameters: [
      { name: '[reference]', description: 'The cell or range of cells for which you want the column number', optional: true },
    ],
  },
  {
    name: 'TRANSPOSE',
    category: 'Lookup & Reference',
    description: 'Returns the transpose of an array.',
    syntax: 'TRANSPOSE(array)',
    parameters: [
      { name: 'array', description: 'An array or range of cells to transpose', optional: false },
    ],
  },
  {
    name: 'ADDRESS',
    category: 'Lookup & Reference',
    description: 'Creates a cell reference as text, given specified row and column numbers.',
    syntax: 'ADDRESS(row_num, column_num, [abs_num], [a1], [sheet_text])',
    parameters: [
      { name: 'row_num', description: 'is the row number to use in the cell reference', optional: false },
      { name: 'column_num', description: 'is the column number to use in the cell reference', optional: false },
      { name: 'abs_num', description: 'specifies the reference type to return', optional: true },
      { name: 'a1', description: 'TRUE returns an A1-style reference and FALSE returns an R1C1-style reference', optional: true },
      { name: 'sheet_text', description: 'is the sheet name to use in the external reference', optional: true },
    ],
  },
  {
    name: 'AREAS',
    category: 'Lookup & Reference',
    description: 'Returns the number of areas in a reference.',
    syntax: 'AREAS(reference)',
    parameters: [
      { name: 'reference', description: 'is a reference to a cell or range of cells and can refer to multiple areas', optional: false },
    ],
  },
  {
    name: 'CHOOSECOLS',
    category: 'Lookup & Reference',
    description: 'Returns the specified columns from an array.',
    syntax: 'CHOOSECOLS(array, col_num1, [col_num2], ...)',
    parameters: [
      { name: 'array', description: 'is the source array or range', optional: false },
      { name: 'col_num1', description: 'is the first column number to return from array', optional: false },
      { name: '[col_num2]', description: 'additional column numbers to return from array', optional: true },
    ],
  },
  {
    name: 'CHOOSEROWS',
    category: 'Lookup & Reference',
    description: 'Returns the specified rows from an array.',
    syntax: 'CHOOSEROWS(array, row_num1, [row_num2], ...)',
    parameters: [
      { name: 'array', description: 'is the source array or range', optional: false },
      { name: 'row_num1', description: 'is the first row number to return from array', optional: false },
      { name: '[row_num2]', description: 'additional row numbers to return from array', optional: true },
    ],
  },
  {
    name: 'COLUMNS',
    category: 'Lookup & Reference',
    description: 'Returns the number of columns in an array or reference.',
    syntax: 'COLUMNS(array)',
    parameters: [
      { name: 'array', description: 'is the array, formula, or reference whose number of columns you want', optional: false },
    ],
  },
  {
    name: 'DROP',
    category: 'Lookup & Reference',
    description: 'Excludes a specified number of rows or columns from the start or end of an array.',
    syntax: 'DROP(array, rows, [columns])',
    parameters: [
      { name: 'array', description: 'is the array or range from which to drop rows or columns', optional: false },
      { name: 'rows', description: 'is the number of rows to exclude from the start or end of the array', optional: false },
      { name: 'columns', description: 'is the number of columns to exclude from the start or end of the array', optional: true },
    ],
  },
  {
    name: 'EXPAND',
    category: 'Lookup & Reference',
    description: 'Expands or pads an array to the specified dimensions.',
    syntax: 'EXPAND(array, rows, columns, [pad_with])',
    parameters: [
      { name: 'array', description: 'is the array or range to expand', optional: false },
      { name: 'rows', description: 'is the number of rows in the expanded array', optional: false },
      { name: 'columns', description: 'is the number of columns in the expanded array', optional: false },
      { name: 'pad_with', description: 'is the value to use when padding empty cells', optional: true },
    ],
  },
  {
    name: 'FIELDVALUE',
    category: 'Lookup & Reference',
    description: 'Returns the requested field from a linked data type.',
    syntax: 'FIELDVALUE(field_value, field_name)',
    parameters: [
      { name: 'field_value', description: 'is the linked data type value', optional: false },
      { name: 'field_name', description: 'is the field name to extract from the data type', optional: false },
    ],
  },
  {
    name: 'FILTER',
    category: 'Lookup & Reference',
    description: 'Filters a range or array using a Boolean include array.',
    syntax: 'FILTER(array, include, [if_empty])',
    parameters: [
      { name: 'array', description: 'is the range or array to filter', optional: false },
      { name: 'include', description: 'is the Boolean array whose height or width matches array', optional: false },
      { name: 'if_empty', description: 'is the value to return when no rows or columns match', optional: true },
    ],
  },
  {
    name: 'FORMULATEXT',
    category: 'Lookup & Reference',
    description: 'Returns a formula as a string.',
    syntax: 'FORMULATEXT(reference)',
    parameters: [
      { name: 'reference', description: 'is a reference to a cell or range of cells containing a formula', optional: false },
    ],
  },
  {
    name: 'GETPIVOTDATA',
    category: 'Lookup & Reference',
    description: 'Returns data stored in a PivotTable report.',
    syntax: 'GETPIVOTDATA(data_field, pivot_table, [field1, item1], ...)',
    parameters: [
      { name: 'data_field', description: 'is the name of the data field to retrieve', optional: false },
      { name: 'pivot_table', description: 'is a reference to any cell in the PivotTable', optional: false },
      { name: '[field1]', description: 'is the first field that contains the item you want', optional: true },
      { name: '[item1]', description: 'is the first item whose data you want to retrieve', optional: true },
    ],
  },
  {
    name: 'GROUPBY',
    category: 'Lookup & Reference',
    description: 'Groups rows of data and returns an aggregated result.',
    syntax: 'GROUPBY(row_fields, values, function, [field_headers], [total_depth], [sort_order], [filter_array], [field_relationship])',
    parameters: [
      { name: 'row_fields', description: 'is the array or range whose rows define the grouping', optional: false },
      { name: 'values', description: 'is the array or range to aggregate', optional: false },
      { name: 'function', description: 'is the aggregation LAMBDA or function to apply', optional: false },
      { name: 'field_headers', description: 'controls how field headers are displayed', optional: true },
    ],
  },
  {
    name: 'HSTACK',
    category: 'Lookup & Reference',
    description: 'Appends arrays horizontally and in sequence to return a larger array.',
    syntax: 'HSTACK(array1, [array2], ...)',
    parameters: [
      { name: 'array1', description: 'is the first array to append', optional: false },
      { name: '[array2]', description: 'additional arrays to append horizontally', optional: true },
    ],
  },
  {
    name: 'HYPERLINK',
    category: 'Lookup & Reference',
    description: 'Creates a shortcut that jumps to another location.',
    syntax: 'HYPERLINK(link_location, [friendly_name])',
    parameters: [
      { name: 'link_location', description: 'is the path and file name to the document to open', optional: false },
      { name: 'friendly_name', description: 'is the jump text or numeric value displayed in the cell', optional: true },
    ],
  },
  {
    name: 'IMAGE',
    category: 'Lookup & Reference',
    description: 'Inserts an image inside a cell.',
    syntax: 'IMAGE(source, [alt_text], [sizing], [height], [width])',
    parameters: [
      { name: 'source', description: 'is the URL or source of the image', optional: false },
      { name: 'alt_text', description: 'is the alternative text to describe the image', optional: true },
      { name: 'sizing', description: 'controls how the image fits inside the cell', optional: true },
      { name: 'height', description: 'is the custom height for the image', optional: true },
      { name: 'width', description: 'is the custom width for the image', optional: true },
    ],
  },
  {
    name: 'LOOKUP',
    category: 'Lookup & Reference',
    description: 'Looks up a value in a one-row or one-column range or array.',
    syntax: 'LOOKUP(lookup_value, lookup_vector, [result_vector])',
    parameters: [
      { name: 'lookup_value', description: 'is the value to search for', optional: false },
      { name: 'lookup_vector', description: 'is the one-row or one-column range to search', optional: false },
      { name: 'result_vector', description: 'is the one-row or one-column range containing the return values', optional: true },
    ],
  },
  {
    name: 'OFFSET',
    category: 'Lookup & Reference',
    description: 'Returns a reference offset from a given reference.',
    syntax: 'OFFSET(reference, rows, cols, [height], [width])',
    parameters: [
      { name: 'reference', description: 'is the reference from which you want to base the offset', optional: false },
      { name: 'rows', description: 'is the number of rows up or down from the starting reference', optional: false },
      { name: 'cols', description: 'is the number of columns left or right from the starting reference', optional: false },
      { name: 'height', description: 'is the height, in rows, of the returned reference', optional: true },
      { name: 'width', description: 'is the width, in columns, of the returned reference', optional: true },
    ],
  },
  {
    name: 'PIVOTBY',
    category: 'Lookup & Reference',
    description: 'Creates a pivoted summary from row and column fields.',
    syntax: 'PIVOTBY(row_fields, col_fields, values, function, [field_headers], [row_total_depth], [row_sort_order], [col_total_depth], [col_sort_order], [filter_array], [field_relationship])',
    parameters: [
      { name: 'row_fields', description: 'is the array or range that defines the row groups', optional: false },
      { name: 'col_fields', description: 'is the array or range that defines the column groups', optional: false },
      { name: 'values', description: 'is the array or range to aggregate', optional: false },
      { name: 'function', description: 'is the aggregation LAMBDA or function to apply', optional: false },
    ],
  },
  {
    name: 'PY',
    category: 'Lookup & Reference',
    description: 'Creates Python formulas.',
    syntax: 'PY(code)',
    parameters: [
      { name: 'UseCtrl+EntertocommitPythoncode', description: 'Enter the Python code to run in the cell.', optional: false },
    ],
    signatures: [
      {
        label: 'Use Ctrl+Enter to commit Python code',
        syntax: 'PY(code)',
        parameters: [
          { name: 'UseCtrl+EntertocommitPythoncode', description: 'Enter the Python code to run in the cell.', optional: false },
        ],
      },
      {
        label: 'Creates Python formulas',
        syntax: 'PY(code)',
        parameters: [
          { name: 'CreatesPythonformulas', description: 'Enter the Python formula or code to evaluate.', optional: false },
        ],
      },
    ],
  },
  {
    name: 'ROWS',
    category: 'Lookup & Reference',
    description: 'Returns the number of rows in an array or reference.',
    syntax: 'ROWS(array)',
    parameters: [
      { name: 'array', description: 'is an array, formula, or reference whose number of rows you want', optional: false },
    ],
  },
  {
    name: 'SORT',
    category: 'Lookup & Reference',
    description: 'Sorts the contents of a range or array.',
    syntax: 'SORT(array, [sort_index], [sort_order], [by_col])',
    parameters: [
      { name: 'array', description: 'is the range or array to sort', optional: false },
      { name: 'sort_index', description: 'is the row or column number to sort by', optional: true },
      { name: 'sort_order', description: '1 sorts ascending and -1 sorts descending', optional: true },
      { name: 'by_col', description: 'FALSE sorts by row and TRUE sorts by column', optional: true },
    ],
  },
  {
    name: 'SORTBY',
    category: 'Lookup & Reference',
    description: 'Sorts the contents of a range or array based on values in a corresponding range or array.',
    syntax: 'SORTBY(array, by_array1, [sort_order1], [by_array2, sort_order2], ...)',
    parameters: [
      { name: 'array', description: 'is the range or array to sort', optional: false },
      { name: 'by_array1', description: 'is the first range or array to sort on', optional: false },
      { name: '[sort_order1]', description: '1 sorts ascending and -1 sorts descending', optional: true },
      { name: '[by_array2]', description: 'is an additional range or array to sort on', optional: true },
      { name: '[sort_order2]', description: 'is the sort order for the additional range or array', optional: true },
    ],
  },
  {
    name: 'TAKE',
    category: 'Lookup & Reference',
    description: 'Returns a specified number of contiguous rows or columns from the start or end of an array.',
    syntax: 'TAKE(array, rows, [columns])',
    parameters: [
      { name: 'array', description: 'is the array or range from which to return rows or columns', optional: false },
      { name: 'rows', description: 'is the number of rows to return from the start or end of the array', optional: false },
      { name: 'columns', description: 'is the number of columns to return from the start or end of the array', optional: true },
    ],
  },
  {
    name: 'TOCOL',
    category: 'Lookup & Reference',
    description: 'Returns an array in a single column.',
    syntax: 'TOCOL(array, [ignore], [scan_by_column])',
    parameters: [
      { name: 'array', description: 'is the source array or range', optional: false },
      { name: 'ignore', description: 'controls whether blanks or errors are ignored', optional: true },
      { name: 'scan_by_column', description: 'TRUE scans by column and FALSE scans by row', optional: true },
    ],
  },
  {
    name: 'TOROW',
    category: 'Lookup & Reference',
    description: 'Returns an array in a single row.',
    syntax: 'TOROW(array, [ignore], [scan_by_column])',
    parameters: [
      { name: 'array', description: 'is the source array or range', optional: false },
      { name: 'ignore', description: 'controls whether blanks or errors are ignored', optional: true },
      { name: 'scan_by_column', description: 'TRUE scans by column and FALSE scans by row', optional: true },
    ],
  },
  {
    name: 'TRIMRANGE',
    category: 'Lookup & Reference',
    description: 'Removes empty rows and columns from the outer edges of a range or array.',
    syntax: 'TRIMRANGE(array)',
    parameters: [
      { name: 'array', description: 'is the range or array to trim', optional: false },
    ],
  },
  {
    name: 'UNIQUE',
    category: 'Lookup & Reference',
    description: 'Returns the unique rows or columns in a range or array.',
    syntax: 'UNIQUE(array, [by_col], [exactly_once])',
    parameters: [
      { name: 'array', description: 'is the range or array from which to return unique rows or columns', optional: false },
      { name: 'by_col', description: 'TRUE compares columns and FALSE compares rows', optional: true },
      { name: 'exactly_once', description: 'TRUE returns only values that occur once', optional: true },
    ],
  },
  {
    name: 'VSTACK',
    category: 'Lookup & Reference',
    description: 'Appends arrays vertically and in sequence to return a larger array.',
    syntax: 'VSTACK(array1, [array2], ...)',
    parameters: [
      { name: 'array1', description: 'is the first array to append', optional: false },
      { name: '[array2]', description: 'additional arrays to append vertically', optional: true },
    ],
  },
  {
    name: 'WRAPCOLS',
    category: 'Lookup & Reference',
    description: 'Wraps a row or column vector into columns after a specified number of values.',
    syntax: 'WRAPCOLS(vector, wrap_count, [pad_with])',
    parameters: [
      { name: 'vector', description: 'is the row or column vector to wrap', optional: false },
      { name: 'wrap_count', description: 'is the maximum number of values in each column', optional: false },
      { name: 'pad_with', description: 'is the value used to fill empty cells in the result', optional: true },
    ],
  },
  {
    name: 'WRAPROWS',
    category: 'Lookup & Reference',
    description: 'Wraps a row or column vector into rows after a specified number of values.',
    syntax: 'WRAPROWS(vector, wrap_count, [pad_with])',
    parameters: [
      { name: 'vector', description: 'is the row or column vector to wrap', optional: false },
      { name: 'wrap_count', description: 'is the maximum number of values in each row', optional: false },
      { name: 'pad_with', description: 'is the value used to fill empty cells in the result', optional: true },
    ],
  },
  {
    name: 'PRODUCT',
    category: 'Math & Trig',
    description: 'Multiplies all the numbers given as arguments',
    syntax: 'PRODUCT(number1, [number2], ...)',
    parameters: [
      { name: 'number1', description: 'is the first number or range to multiply', optional: false },
      { name: '[number2]', description: 'are additional numbers or ranges to multiply', optional: true },
    ],
  },
  {
    name: 'QUOTIENT',
    category: 'Math & Trig',
    description: 'Returns the integer portion of a division',
    syntax: 'QUOTIENT(numerator, denominator)',
    parameters: [
      { name: 'numerator', description: 'is the dividend', optional: false },
      { name: 'denominator', description: 'is the divisor', optional: false },
    ],
  },
  {
    name: 'RADIANS',
    category: 'Math & Trig',
    description: 'Converts degrees to radians',
    syntax: 'RADIANS(angle)',
    parameters: [{ name: 'angle', description: 'is an angle in degrees', optional: false }],
  },
  {
    name: 'RANDARRAY',
    category: 'Math & Trig',
    description: 'Returns an array of random numbers',
    syntax: 'RANDARRAY([rows], [columns], [min], [max], [whole_number])',
    parameters: [
      { name: 'rows', description: 'is the number of rows to return', optional: true },
      { name: 'columns', description: 'is the number of columns to return', optional: true },
      { name: 'min', description: 'is the minimum value to return', optional: true },
      { name: 'max', description: 'is the maximum value to return', optional: true },
      { name: 'whole_number', description: 'returns whole numbers when TRUE', optional: true },
    ],
  },
  {
    name: 'ROMAN',
    category: 'Math & Trig',
    description: 'Converts an Arabic numeral to Roman text',
    syntax: 'ROMAN(number, [form])',
    parameters: [
      { name: 'number', description: 'is the Arabic numeral you want converted', optional: false },
      { name: 'form', description: 'specifies the conciseness of the result', optional: true },
    ],
  },
  {
    name: 'ROUNDDOWN',
    category: 'Math & Trig',
    description: 'Rounds a number down, toward zero',
    syntax: 'ROUNDDOWN(number, num_digits)',
    parameters: [
      { name: 'number', description: 'is the number to round', optional: false },
      { name: 'num_digits', description: 'is the number of digits to keep', optional: false },
    ],
  },
  {
    name: 'ROUNDUP',
    category: 'Math & Trig',
    description: 'Rounds a number up, away from zero',
    syntax: 'ROUNDUP(number, num_digits)',
    parameters: [
      { name: 'number', description: 'is the number to round', optional: false },
      { name: 'num_digits', description: 'is the number of digits to keep', optional: false },
    ],
  },
  {
    name: 'SEC',
    category: 'Math & Trig',
    description: 'Returns the secant of an angle',
    syntax: 'SEC(number)',
    parameters: [{ name: 'number', description: 'is the angle in radians', optional: false }],
  },
  {
    name: 'SECH',
    category: 'Math & Trig',
    description: 'Returns the hyperbolic secant of an angle',
    syntax: 'SECH(number)',
    parameters: [{ name: 'number', description: 'is the value for which you want the hyperbolic secant', optional: false }],
  },
  {
    name: 'SEQUENCE',
    category: 'Math & Trig',
    description: 'Generates a list or array of sequential numbers',
    syntax: 'SEQUENCE(rows, [columns], [start], [step])',
    parameters: [
      { name: 'rows', description: 'is the number of rows to return', optional: false },
      { name: 'columns', description: 'is the number of columns to return', optional: true },
      { name: 'start', description: 'is the first number in the sequence', optional: true },
      { name: 'step', description: 'is the amount to increment each value', optional: true },
    ],
  },
  {
    name: 'SIN',
    category: 'Math & Trig',
    description: 'Returns the sine of an angle',
    syntax: 'SIN(number)',
    parameters: [{ name: 'number', description: 'is the angle in radians', optional: false }],
  },
  {
    name: 'SINH',
    category: 'Math & Trig',
    description: 'Returns the hyperbolic sine of a number',
    syntax: 'SINH(number)',
    parameters: [{ name: 'number', description: 'is any real number', optional: false }],
  },
  {
    name: 'SQRTPI',
    category: 'Math & Trig',
    description: 'Returns the square root of a number multiplied by pi',
    syntax: 'SQRTPI(number)',
    parameters: [{ name: 'number', description: 'is the number by which pi is multiplied', optional: false }],
  },
  {
    name: 'SUBTOTAL',
    category: 'Math & Trig',
    description: 'Returns a subtotal in a list or database',
    syntax: 'SUBTOTAL(function_num, ref1, [ref2], ...)',
    parameters: [
      { name: 'function_num', description: 'is the subtotal function to use', optional: false },
      { name: 'ref1', description: 'is the first named range or reference', optional: false },
      { name: '[ref2]', description: 'are additional ranges or references', optional: true },
    ],
  },
  {
    name: 'TAN',
    category: 'Math & Trig',
    description: 'Returns the tangent of an angle',
    syntax: 'TAN(number)',
    parameters: [{ name: 'number', description: 'is the angle in radians', optional: false }],
  },
  {
    name: 'TANH',
    category: 'Math & Trig',
    description: 'Returns the hyperbolic tangent of a number',
    syntax: 'TANH(number)',
    parameters: [{ name: 'number', description: 'is any real number', optional: false }],
  },
  {
    name: 'TRUNC',
    category: 'Math & Trig',
    description: 'Truncates a number to an integer',
    syntax: 'TRUNC(number, [num_digits])',
    parameters: [
      { name: 'number', description: 'is the number you want to truncate', optional: false },
      { name: 'num_digits', description: 'is the precision of the truncation', optional: true },
    ],
  },
  {
    name: 'DPRODUCT',
    category: 'Database',
    description: 'Multiplies the values in a column in a database that match conditions',
    syntax: 'DPRODUCT(database, field, criteria)',
    parameters: [
      { name: 'database', description: 'is the range of cells that makes up the database', optional: false },
      { name: 'field', description: 'indicates which column is used in the function', optional: false },
      { name: 'criteria', description: 'is the range of cells that contains the conditions', optional: false },
    ],
  },
  {
    name: 'ASIN',
    category: 'Math & Trig',
    description: 'Returns the arcsine of a number',
    syntax: 'ASIN(number)',
    parameters: [{ name: 'number', description: 'is the sine of the angle you want', optional: false }],
  },
  {
    name: 'ASINH',
    category: 'Math & Trig',
    description: 'Returns the inverse hyperbolic sine of a number',
    syntax: 'ASINH(number)',
    parameters: [{ name: 'number', description: 'is any real number', optional: false }],
  },
  {
    name: 'ATAN',
    category: 'Math & Trig',
    description: 'Returns the arctangent of a number',
    syntax: 'ATAN(number)',
    parameters: [{ name: 'number', description: 'is the tangent of the angle you want', optional: false }],
  },
  {
    name: 'ATAN2',
    category: 'Math & Trig',
    description: 'Returns the arctangent from x- and y-coordinates',
    syntax: 'ATAN2(x_num, y_num)',
    parameters: [
      { name: 'x_num', description: 'is the x-coordinate', optional: false },
      { name: 'y_num', description: 'is the y-coordinate', optional: false },
    ],
  },
  {
    name: 'ATANH',
    category: 'Math & Trig',
    description: 'Returns the inverse hyperbolic tangent of a number',
    syntax: 'ATANH(number)',
    parameters: [{ name: 'number', description: 'is any real number between -1 and 1', optional: false }],
  },
  {
    name: 'BITAND',
    category: 'Engineering',
    description: 'Returns a bitwise AND of two numbers',
    syntax: 'BITAND(number1, number2)',
    parameters: [
      { name: 'number1', description: 'is the first operand', optional: false },
      { name: 'number2', description: 'is the second operand', optional: false },
    ],
  },
  {
    name: 'IMPOWER',
    category: 'Engineering',
    description: 'Returns a complex number raised to an integer power',
    syntax: 'IMPOWER(inumber, number)',
    parameters: [
      { name: 'inumber', description: 'is the complex number to raise', optional: false },
      { name: 'number', description: 'is the exponent', optional: false },
    ],
  },
  {
    name: 'IMPRODUCT',
    category: 'Engineering',
    description: 'Returns the product of complex numbers',
    syntax: 'IMPRODUCT(inumber1, [inumber2], ...)',
    parameters: [
      { name: 'inumber1', description: 'is the first complex number to multiply', optional: false },
      { name: 'inumber2', description: 'are additional complex numbers to multiply', optional: true },
    ],
  },
  {
    name: 'IMSEC',
    category: 'Engineering',
    description: 'Returns the secant of a complex number',
    syntax: 'IMSEC(inumber)',
    parameters: [{ name: 'inumber', description: 'is a complex number', optional: false }],
  },
  {
    name: 'IMSECH',
    category: 'Engineering',
    description: 'Returns the hyperbolic secant of a complex number',
    syntax: 'IMSECH(inumber)',
    parameters: [{ name: 'inumber', description: 'is a complex number', optional: false }],
  },
  {
    name: 'IMSIN',
    category: 'Engineering',
    description: 'Returns the sine of a complex number',
    syntax: 'IMSIN(inumber)',
    parameters: [{ name: 'inumber', description: 'is a complex number', optional: false }],
  },
  {
    name: 'IMSINH',
    category: 'Engineering',
    description: 'Returns the hyperbolic sine of a complex number',
    syntax: 'IMSINH(inumber)',
    parameters: [{ name: 'inumber', description: 'is a complex number', optional: false }],
  },
  {
    name: 'IMSQRT',
    category: 'Engineering',
    description: 'Returns the square root of a complex number',
    syntax: 'IMSQRT(inumber)',
    parameters: [{ name: 'inumber', description: 'is a complex number', optional: false }],
  },
  {
    name: 'IMTAN',
    category: 'Engineering',
    description: 'Returns the tangent of a complex number',
    syntax: 'IMTAN(inumber)',
    parameters: [{ name: 'inumber', description: 'is a complex number', optional: false }],
  },
  {
    name: 'NORMSINV',
    category: 'Statistical',
    description: 'Returns the inverse of the standard normal cumulative distribution',
    syntax: 'NORMSINV(probability)',
    parameters: [{ name: 'probability', description: 'is a probability corresponding to the normal distribution', optional: false }],
  },
  {
    name: 'STANDARDIZE',
    category: 'Statistical',
    description: 'Returns a normalized value from a distribution characterized by mean and standard deviation',
    syntax: 'STANDARDIZE(x, mean, standard_dev)',
    parameters: [
      { name: 'x', description: 'is the value to normalize', optional: false },
      { name: 'mean', description: 'is the arithmetic mean of the distribution', optional: false },
      { name: 'standard_dev', description: 'is the standard deviation of the distribution', optional: false },
    ],
  },
  ...engineeringFunctionMetadata,
  ...cubeFunctionMetadata,
];

/**
 * Search functions by name prefix (case-insensitive)
 */
export function searchFunctions(query: string): FunctionMetadata[] {
  if (!query) return [];
  const upperQuery = query.toUpperCase();

  const exactFamilies: Record<string, string[]> = {
    AND: ['AND'],
    BY: ['BYCOL', 'BYROW'],
    FALSE: ['FALSE'],
    IF: ['IF', 'IFERROR', 'IFNA', 'IFS'],
    LAMBDA: ['LAMBDA'],
    LET: ['LET'],
    MAKEARRAY: ['MAKEARRAY'],
    MAP: ['MAP'],
    NOT: ['NOT'],
    OR: ['OR'],
    POWER: ['POWER', 'IMPOWER'],
    PRODUCT: ['PRODUCT', 'DPRODUCT', 'IMPRODUCT', 'SUMPRODUCT'],
    REDUCE: ['REDUCE'],
    ROUND: ['ROUND', 'ROUNDDOWN', 'ROUNDUP', 'MROUND'],
    SCAN: ['SCAN'],
    SEC: ['SEC', 'SECH', 'SECOND', 'CHOOSECOLS', 'IMSEC', 'IMSECH'],
    SECH: ['SECH', 'IMSECH'],
    SIN: ['SIN', 'SINH', 'ASIN', 'ASINH', 'IMSIN', 'IMSINH', 'NORMSINV'],
    SINH: ['SINH', 'ASINH', 'IMSINH'],
    SQRT: ['SQRT', 'SQRTPI', 'IMSQRT'],
    SWITCH: ['SWITCH'],
    SUMIF: ['SUMIF', 'SUMIFS'],
    TAN: ['TAN', 'TANH', 'ATAN', 'ATAN2', 'ATANH', 'BITAND', 'IMTAN', 'STANDARDIZE'],
    TIME: ['TIME', 'TIMEVALUE'],
    TRUE: ['TRUE'],
    TYPE: ['TYPE', 'ERROR.TYPE'],
    WEEKNUM: ['WEEKNUM', 'ISOWEEKNUM'],
    WORKDAY: ['WORKDAY', 'WORKDAY.INTL', 'NETWORKDAYS', 'NETWORKDAYS.INTL'],
    XOR: ['XOR', 'BITXOR'],
    YEAR: ['YEAR', 'YEARFRAC'],
  };

  if (exactFamilies[upperQuery]) {
    return exactFamilies[upperQuery]
      .map((name) => FUNCTION_METADATA.find((fn) => fn.name === name))
      .filter((fn): fn is FunctionMetadata => Boolean(fn));
  }

  if (upperQuery === 'IFS') {
    const family = ['IFS', 'AVERAGEIFS', 'COUNTIFS', 'MAXIFS', 'MINIFS', 'SUMIFS'];
    return family
      .map((name) => FUNCTION_METADATA.find((fn) => fn.name === name))
      .filter((fn): fn is FunctionMetadata => Boolean(fn));
  }

  // Prefix matches first, then contains matches (e.g. "AVERAGE" also finds "DAVERAGE")
  const prefixMatches: FunctionMetadata[] = [];
  const containsMatches: FunctionMetadata[] = [];
  for (const fn of FUNCTION_METADATA) {
    if (fn.name.startsWith(upperQuery)) {
      prefixMatches.push(fn);
    } else if (fn.name.includes(upperQuery)) {
      containsMatches.push(fn);
    }
  }

  return [...prefixMatches, ...containsMatches].slice(0, 20);
}

/**
 * Get function metadata by exact name
 */
export function getFunctionMetadata(name: string): FunctionMetadata | undefined {
  return FUNCTION_METADATA.find(fn => fn.name === name.toUpperCase());
}

/**
 * Get all function names
 */
export function getAllFunctionNames(): string[] {
  return FUNCTION_METADATA.map(fn => fn.name);
}
