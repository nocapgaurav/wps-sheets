/**
 * Formula Function Registry
 * Central registry for all formula functions
 */

import { FunctionDefinition } from '../types';
import { dateFunctions } from './date';
import { distributionFunctions } from './distribution';
import { engineeringFunctions } from './engineering';
import { financialFunctions } from './financial';
import { informationFunctions } from './information';
import { logicalFunctions } from './logical';
import { lookupFunctions } from './lookup';
import { mathFunctions } from './math';
import { matrixFunctions } from './matrix';
import { cubeFunctions } from './cube';
import { statFunctions } from './stat';
import { statisticalExtendedFunctions } from './statisticalExtended';
import { textFunctions } from './text';

// Global function registry
const functionRegistry = new Map<string, FunctionDefinition>();

/**
 * Register a function in the registry
 */
export function registerFunction(func: FunctionDefinition): void {
  functionRegistry.set(func.name.toUpperCase(), func);
}

/**
 * Register multiple functions
 */
export function registerFunctions(funcs: FunctionDefinition[]): void {
  for (const func of funcs) {
    registerFunction(func);
  }
}

/**
 * Get a function definition by name
 */
export function getFunction(name: string): FunctionDefinition | undefined {
  return functionRegistry.get(name.toUpperCase());
}

/**
 * Check if a function exists
 */
export function hasFunction(name: string): boolean {
  return functionRegistry.has(name.toUpperCase());
}

/**
 * Get all registered function names
 */
export function getFunctionNames(): string[] {
  return Array.from(functionRegistry.keys());
}

/**
 * Get the function registry map
 */
export function getFunctionRegistry(): Map<string, FunctionDefinition> {
  return functionRegistry;
}

// Initialize with built-in functions
function initializeRegistry(): void {
  registerFunctions(dateFunctions);
  registerFunctions(distributionFunctions);
  registerFunctions(engineeringFunctions);
  registerFunctions(financialFunctions);
  registerFunctions(informationFunctions);
  registerFunctions(logicalFunctions);
  registerFunctions(lookupFunctions);
  registerFunctions(mathFunctions);
  registerFunctions(matrixFunctions);
  registerFunctions(cubeFunctions);
  registerFunctions(statFunctions);
  registerFunctions(statisticalExtendedFunctions);
  registerFunctions(textFunctions);
}

// Auto-initialize when module loads
initializeRegistry();
