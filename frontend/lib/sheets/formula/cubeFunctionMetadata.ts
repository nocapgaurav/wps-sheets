import type { FunctionMetadata } from './function-metadata';

const required = (name: string, description: string) => ({
  name,
  description,
  optional: false,
});

const optional = (name: string, description: string) => ({
  name,
  description,
  optional: true,
});

export const cubeFunctionMetadata: FunctionMetadata[] = [
  {
    name: 'CUBEKPIMEMBER',
    category: 'Cube',
    description: 'Returns a key performance indicator property and displays the KPI name in the cell.',
    syntax: 'CUBEKPIMEMBER(connection, kpi_name, kpi_property, [caption])',
    parameters: [
      required('connection', 'The name of the connection to the cube'),
      required('kpi_name', 'The KPI name in the cube'),
      required('kpi_property', 'The KPI property to return'),
      optional('caption', 'The caption to show in the cell instead of the KPI name'),
    ],
  },
  {
    name: 'CUBEMEMBER',
    category: 'Cube',
    description: 'Returns a member or tuple from the cube.',
    syntax: 'CUBEMEMBER(connection, member_expression, [caption])',
    parameters: [
      required('connection', 'The name of a connection to an OLAP cube'),
      required('member_expression', 'A text string of a multidimensional expression that evaluates to a member or tuple'),
      optional('caption', 'The caption to show in the cell instead of the member expression'),
    ],
  },
  {
    name: 'CUBEMEMBERPROPERTY',
    category: 'Cube',
    description: 'Returns the value of a member property from the cube.',
    syntax: 'CUBEMEMBERPROPERTY(connection, member_expression, property)',
    parameters: [
      required('connection', 'The name of the connection to the cube'),
      required('member_expression', 'A text string of a multidimensional expression that evaluates to a member'),
      required('property', 'The property to return'),
    ],
  },
  {
    name: 'CUBERANKEDMEMBER',
    category: 'Cube',
    description: 'Returns the nth, or ranked, member in a set.',
    syntax: 'CUBERANKEDMEMBER(connection, set_expression, rank, [caption])',
    parameters: [
      required('connection', 'The name of the connection to the cube'),
      required('set_expression', 'A text string of a multidimensional expression that evaluates to a set'),
      required('rank', 'The rank of the member to return'),
      optional('caption', 'The caption to show in the cell instead of the member caption'),
    ],
  },
  {
    name: 'CUBESET',
    category: 'Cube',
    description: 'Defines a calculated set of members or tuples by sending a set expression to the cube.',
    syntax: 'CUBESET(connection, set_expression, [caption], [sort_order], [sort_by])',
    parameters: [
      required('connection', 'The name of the connection to the cube'),
      required('set_expression', 'A text string of a multidimensional expression that evaluates to a set'),
      optional('caption', 'The caption to show in the cell instead of the set expression'),
      optional('sort_order', 'The sort order to apply to the set'),
      optional('sort_by', 'The value to use for sorting'),
    ],
  },
  {
    name: 'CUBEVALUE',
    category: 'Cube',
    description: 'Returns an aggregated value from the cube.',
    syntax: 'CUBEVALUE(connection, member_expression1, [member_expression2], ...)',
    parameters: [
      required('connection', 'The name of the connection to the cube'),
      required('member_expression1', 'The first member or tuple expression'),
      optional('member_expression2', 'Additional member or tuple expressions'),
    ],
  },
];
