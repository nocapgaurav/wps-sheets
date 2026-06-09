/**
 * Formula Parser
 * Recursive descent parser that builds an AST from tokens
 * 
 * Grammar (simplified):
 * expression     -> comparison
 * comparison     -> concat (("=" | "<>" | "<" | ">" | "<=" | ">=") concat)*
 * concat         -> term ("&" term)*
 * term           -> factor (("+" | "-") factor)*
 * factor         -> power (("*" | "/") power)*
 * power          -> unary ("^" unary)*
 * unary          -> ("-" | "+") unary | postfix
 * postfix        -> primary "%"?
 * primary        -> NUMBER | STRING | BOOLEAN | cellRef | range | identifier | functionCall | "(" expression ")"
 * cellRef        -> CELL_REF
 * range          -> cellRef ":" cellRef
 * functionCall   -> FUNCTION "(" arguments? ")"
 * arguments      -> argument ("," argument)*
 * argument       -> expression | omitted
 * omitted        -> ""
 */

import {
  Token,
  TokenType,
  ASTNode,
  ASTNodeType,
  NumberNode,
  StringNode,
  BooleanNode,
  CellRefNode,
  IdentifierNode,
  RangeNode,
  BinaryOpNode,
  UnaryOpNode,
  FunctionCallNode,
  ArrayLiteralNode,
  OmittedNode,
  ErrorNode,
  LambdaInvokeNode,
  BinaryOperator,
  FormulaErrorType,
  createError,
  parseCellReference,
} from './types';
import { tokenize } from './tokenizer';

export class Parser {
  private tokens: Token[] = [];
  private position: number = 0;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  parse(): ASTNode {
    try {
      const result = this.expression();
      
      // Make sure we consumed all tokens (except EOF)
      if (!this.isAtEnd() && this.peek().type !== TokenType.EOF) {
        return this.createErrorNode(`Unexpected token: ${this.peek().value}`);
      }
      
      return result;
    } catch (error) {
      return this.createErrorNode(error instanceof Error ? error.message : 'Parse error');
    }
  }

  private createErrorNode(message: string): ErrorNode {
    return {
      type: ASTNodeType.ERROR,
      error: createError(FormulaErrorType.ERROR, message),
    };
  }

  private peek(): Token {
    return this.tokens[this.position] || { type: TokenType.EOF, value: '', position: -1 };
  }

  private peekNext(): Token {
    return this.tokens[this.position + 1] || { type: TokenType.EOF, value: '', position: -1 };
  }

  private advance(): Token {
    if (!this.isAtEnd()) {
      this.position++;
    }
    return this.tokens[this.position - 1];
  }

  private isAtEnd(): boolean {
    return this.peek().type === TokenType.EOF;
  }

  private check(type: TokenType): boolean {
    return this.peek().type === type;
  }

  private match(...types: TokenType[]): boolean {
    for (const type of types) {
      if (this.check(type)) {
        this.advance();
        return true;
      }
    }
    return false;
  }

  private consume(type: TokenType, message: string): Token {
    if (this.check(type)) {
      return this.advance();
    }
    throw new Error(message);
  }

  // expression -> comparison
  private expression(): ASTNode {
    return this.comparison();
  }

  // comparison -> concat (("=" | "<>" | "<" | ">" | "<=" | ">=") concat)*
  private comparison(): ASTNode {
    let left = this.concat();

    while (
      this.match(
        TokenType.EQUALS,
        TokenType.NOT_EQUALS,
        TokenType.LESS_THAN,
        TokenType.GREATER_THAN,
        TokenType.LESS_EQUAL,
        TokenType.GREATER_EQUAL
      )
    ) {
      const operator = this.tokens[this.position - 1].value as BinaryOperator;
      const right = this.concat();
      left = {
        type: ASTNodeType.BINARY_OP,
        operator,
        left,
        right,
      } as BinaryOpNode;
    }

    return left;
  }

  // concat -> term ("&" term)*
  private concat(): ASTNode {
    let left = this.term();

    while (this.match(TokenType.CONCAT)) {
      const right = this.term();
      left = {
        type: ASTNodeType.BINARY_OP,
        operator: '&',
        left,
        right,
      } as BinaryOpNode;
    }

    return left;
  }

  // term -> factor (("+" | "-") factor)*
  private term(): ASTNode {
    let left = this.factor();

    while (this.match(TokenType.PLUS, TokenType.MINUS)) {
      const operator = this.tokens[this.position - 1].value as BinaryOperator;
      const right = this.factor();
      left = {
        type: ASTNodeType.BINARY_OP,
        operator,
        left,
        right,
      } as BinaryOpNode;
    }

    return left;
  }

  // factor -> power (("*" | "/") power)*
  private factor(): ASTNode {
    let left = this.power();

    while (this.match(TokenType.MULTIPLY, TokenType.DIVIDE)) {
      const operator = this.tokens[this.position - 1].value as BinaryOperator;
      const right = this.power();
      left = {
        type: ASTNodeType.BINARY_OP,
        operator,
        left,
        right,
      } as BinaryOpNode;
    }

    return left;
  }

  // power -> unary ("^" unary)*
  private power(): ASTNode {
    let left = this.unary();

    while (this.match(TokenType.POWER)) {
      const right = this.unary();
      left = {
        type: ASTNodeType.BINARY_OP,
        operator: '^',
        left,
        right,
      } as BinaryOpNode;
    }

    return left;
  }

  // unary -> ("-" | "+") unary | postfix
  private unary(): ASTNode {
    if (this.match(TokenType.MINUS)) {
      const operand = this.unary();
      return {
        type: ASTNodeType.UNARY_OP,
        operator: '-',
        operand,
      } as UnaryOpNode;
    }

    if (this.match(TokenType.PLUS)) {
      const operand = this.unary();
      return {
        type: ASTNodeType.UNARY_OP,
        operator: '+',
        operand,
      } as UnaryOpNode;
    }

    return this.postfix();
  }

  // postfix -> primary ("%"? | "(" args ")")?
  private postfix(): ASTNode {
    let expr = this.primary();

    if (this.match(TokenType.PERCENT)) {
      expr = {
        type: ASTNodeType.UNARY_OP,
        operator: '%',
        operand: expr,
      } as UnaryOpNode;
    }

    // Chained invocation: LAMBDA(params, body)(args)
    if (
      expr.type === ASTNodeType.FUNCTION_CALL &&
      (expr as FunctionCallNode).name === 'LAMBDA' &&
      this.check(TokenType.LPAREN)
    ) {
      this.advance(); // consume '('
      const invokeArgs: ASTNode[] = [];
      if (!this.check(TokenType.RPAREN)) {
        do {
          if (this.check(TokenType.COMMA) || this.check(TokenType.RPAREN)) {
            invokeArgs.push({ type: ASTNodeType.OMITTED } as OmittedNode);
          } else {
            invokeArgs.push(this.expression());
          }
        } while (this.match(TokenType.COMMA));
      }
      this.consume(TokenType.RPAREN, 'Expected ")" after LAMBDA invocation arguments');
      expr = {
        type: ASTNodeType.LAMBDA_INVOKE,
        lambda: expr as FunctionCallNode,
        invokeArgs,
      } as LambdaInvokeNode;
    }

    return expr;
  }

  // primary -> NUMBER | STRING | BOOLEAN | cellRef | range | identifier | functionCall | "(" expression ")"
  private primary(): ASTNode {
    // Check for full-row range (e.g., 1:1, 1:5) BEFORE consuming number
    // Tokenizer emits row numbers as NUMBER, so detect NUMBER:NUMBER pattern
    if (this.check(TokenType.NUMBER) && this.peekNext().type === TokenType.COLON) {
      const afterColon = this.tokens[this.position + 2];
      if (afterColon?.type === TokenType.NUMBER) {
        const startRow = parseInt(this.peek().value, 10);
        const endRow = parseInt(afterColon.value, 10);
        if (Number.isInteger(startRow) && Number.isInteger(endRow) && startRow >= 1 && endRow >= 1) {
          this.advance(); // consume start row number
          this.advance(); // consume ':'
          this.advance(); // consume end row number
          const MAX_COL_LETTER = 'XFD'; // Excel max column
          return {
            type: ASTNodeType.RANGE,
            start: {
              type: ASTNodeType.CELL_REF,
              column: 'A',
              row: startRow,
              absoluteColumn: false,
              absoluteRow: false,
            },
            end: {
              type: ASTNodeType.CELL_REF,
              column: MAX_COL_LETTER,
              row: endRow,
              absoluteColumn: false,
              absoluteRow: false,
            },
          } as RangeNode;
        }
      }
    }

    // Number
    if (this.match(TokenType.NUMBER)) {
      const value = parseFloat(this.tokens[this.position - 1].value);
      return { type: ASTNodeType.NUMBER, value } as NumberNode;
    }

    // String
    if (this.match(TokenType.STRING)) {
      return { type: ASTNodeType.STRING, value: this.tokens[this.position - 1].value } as StringNode;
    }

    // Boolean
    if (this.match(TokenType.BOOLEAN)) {
      const value = this.tokens[this.position - 1].value.toUpperCase() === 'TRUE';
      return { type: ASTNodeType.BOOLEAN, value } as BooleanNode;
    }

    // Function call
    if (this.check(TokenType.FUNCTION)) {
      return this.functionCall();
    }

    // Cell reference (potentially a range)
    if (this.check(TokenType.CELL_REF)) {
      return this.cellRefOrRange();
    }

    // Sheet-qualified reference: 'Sheet'!A1, Sheet1!A1:B5, Sheet1!A:A, Sheet1!1:5
    if (this.check(TokenType.SHEET_REF)) {
      return this.sheetQualifiedRef();
    }

    // Check for full-column range (e.g., A:A, A:B, $A:$A)
    // Tokenizer emits column-only names as IDENTIFIER, so detect IDENT:IDENT pattern
    if (this.check(TokenType.IDENTIFIER) && this.peekNext().type === TokenType.COLON) {
      const startVal = this.peek().value;
      const afterColon = this.tokens[this.position + 2];
      if (afterColon?.type === TokenType.IDENTIFIER &&
          this.isColumnName(startVal) && this.isColumnName(afterColon.value)) {
        this.advance(); // consume start column
        this.advance(); // consume ':'
        this.advance(); // consume end column
        const startCol = this.parseColumnName(startVal);
        const endCol = this.parseColumnName(afterColon.value);
        const MAX_ROW = 10000;
        return {
          type: ASTNodeType.RANGE,
          start: {
            type: ASTNodeType.CELL_REF,
            column: startCol.column,
            row: 1,
            absoluteColumn: startCol.absolute,
            absoluteRow: false,
          },
          end: {
            type: ASTNodeType.CELL_REF,
            column: endCol.column,
            row: MAX_ROW,
            absoluteColumn: endCol.absolute,
            absoluteRow: false,
          },
        } as RangeNode;
      }
    }

    if (this.match(TokenType.IDENTIFIER)) {
      return {
        type: ASTNodeType.IDENTIFIER,
        name: this.tokens[this.position - 1].value,
      } as IdentifierNode;
    }

    // Error literal (#DIV/0!, #VALUE!, etc.)
    if (this.check(TokenType.ERROR)) {
      const errorToken = this.advance();
      const errorValue = errorToken.value.toUpperCase();
      const errorType = Object.values(FormulaErrorType).find((e) => e === errorValue);
      if (errorType) {
        return {
          type: ASTNodeType.ERROR,
          error: createError(errorType),
        } as ErrorNode;
      }
      return this.createErrorNode(`Unknown error: ${errorToken.value}`);
    }

    // Array literal: { element, element ; element, element }
    if (this.match(TokenType.LBRACE)) {
      return this.arrayLiteral();
    }

    // Parenthesized expression — may contain comma-separated union references
    // e.g. (A1:A5, C1:C5) for AREAS function
    if (this.match(TokenType.LPAREN)) {
      const expr = this.expression();
      if (this.check(TokenType.COMMA)) {
        // Union reference: (range1, range2, ...) — wrap as __UNION function call
        const unionArgs: ASTNode[] = [expr];
        while (this.match(TokenType.COMMA)) {
          unionArgs.push(this.expression());
        }
        this.consume(TokenType.RPAREN, 'Expected ")" after union reference');
        return {
          type: ASTNodeType.FUNCTION_CALL,
          name: '__UNION',
          args: unionArgs,
        } as FunctionCallNode;
      }
      this.consume(TokenType.RPAREN, 'Expected ")" after expression');
      return expr;
    }

    // Error
    return this.createErrorNode(`Unexpected token: ${this.peek().value}`);
  }

  // sheetQualifiedRef -> SHEET_REF (cellRef | range | colRange | rowRange)
  // Handles: 'Sheet'!A1, Sheet1!A1:B5, Sheet1!A:A, Sheet1!1:5
  // The sheet name is attached to the resulting CellRef/Range AST node.
  private sheetQualifiedRef(): ASTNode {
    const sheetToken = this.advance(); // consume SHEET_REF
    const sheetName = sheetToken.value;

    // Single cell or A1:B5 range
    if (this.check(TokenType.CELL_REF)) {
      const node = this.cellRefOrRange();
      this.attachSheet(node, sheetName);
      return node;
    }

    // Column range: Sheet1!A:A — IDENTIFIER COLON IDENTIFIER
    if (this.check(TokenType.IDENTIFIER) && this.peekNext().type === TokenType.COLON) {
      const startVal = this.peek().value;
      const afterColon = this.tokens[this.position + 2];
      if (afterColon?.type === TokenType.IDENTIFIER &&
          this.isColumnName(startVal) && this.isColumnName(afterColon.value)) {
        this.advance();
        this.advance();
        this.advance();
        const startCol = this.parseColumnName(startVal);
        const endCol = this.parseColumnName(afterColon.value);
        const MAX_ROW = 10000;
        return {
          type: ASTNodeType.RANGE,
          sheet: sheetName,
          start: {
            type: ASTNodeType.CELL_REF,
            column: startCol.column,
            row: 1,
            absoluteColumn: startCol.absolute,
            absoluteRow: false,
            sheet: sheetName,
          },
          end: {
            type: ASTNodeType.CELL_REF,
            column: endCol.column,
            row: MAX_ROW,
            absoluteColumn: endCol.absolute,
            absoluteRow: false,
            sheet: sheetName,
          },
        } as RangeNode;
      }
    }

    // Row range: Sheet1!1:5 — NUMBER COLON NUMBER
    if (this.check(TokenType.NUMBER) && this.peekNext().type === TokenType.COLON) {
      const afterColon = this.tokens[this.position + 2];
      if (afterColon?.type === TokenType.NUMBER) {
        const startRow = parseInt(this.peek().value, 10);
        const endRow = parseInt(afterColon.value, 10);
        if (Number.isInteger(startRow) && Number.isInteger(endRow) && startRow >= 1 && endRow >= 1) {
          this.advance();
          this.advance();
          this.advance();
          const MAX_COL_LETTER = 'XFD';
          return {
            type: ASTNodeType.RANGE,
            sheet: sheetName,
            start: {
              type: ASTNodeType.CELL_REF,
              column: 'A',
              row: startRow,
              absoluteColumn: false,
              absoluteRow: false,
              sheet: sheetName,
            },
            end: {
              type: ASTNodeType.CELL_REF,
              column: MAX_COL_LETTER,
              row: endRow,
              absoluteColumn: false,
              absoluteRow: false,
              sheet: sheetName,
            },
          } as RangeNode;
        }
      }
    }

    return this.createErrorNode(`Expected cell reference after sheet '${sheetName}!'`);
  }

  /** Attach a sheet name to a CellRef or Range AST node (in place). */
  private attachSheet(node: ASTNode, sheetName: string): void {
    if (node.type === ASTNodeType.CELL_REF) {
      (node as CellRefNode).sheet = sheetName;
    } else if (node.type === ASTNodeType.RANGE) {
      const r = node as RangeNode;
      r.sheet = sheetName;
      r.start.sheet = sheetName;
      r.end.sheet = sheetName;
    }
  }

  // cellRefOrRange -> cellRef (":" cellRef)?
  private cellRefOrRange(): ASTNode {
    const startToken = this.advance(); // consume CELL_REF
    const startRef = this.parseCellRef(startToken.value);

    if (!startRef) {
      return this.createErrorNode(`Invalid cell reference: ${startToken.value}`);
    }

    // Check for range
    if (this.match(TokenType.COLON)) {
      if (!this.check(TokenType.CELL_REF)) {
        return this.createErrorNode('Expected cell reference after ":"');
      }
      const endToken = this.advance();
      const endRef = this.parseCellRef(endToken.value);

      if (!endRef) {
        return this.createErrorNode(`Invalid cell reference: ${endToken.value}`);
      }

      return {
        type: ASTNodeType.RANGE,
        start: startRef,
        end: endRef,
      } as RangeNode;
    }

    return startRef;
  }

  /** Check if a token value is a valid column name (letters only, with optional $ prefix) */
  private isColumnName(value: string): boolean {
    return /^\$?[A-Z]+$/i.test(value);
  }

  /** Parse a column name like "A", "$B", "AA" into column letter and absolute flag */
  private parseColumnName(value: string): { column: string; absolute: boolean } {
    const absolute = value.startsWith('$');
    const column = absolute ? value.slice(1).toUpperCase() : value.toUpperCase();
    return { column, absolute };
  }

  private parseCellRef(value: string): CellRefNode | null {
    const parsed = parseCellReference(value);
    if (!parsed) return null;

    return {
      type: ASTNodeType.CELL_REF,
      column: parsed.column,
      row: parsed.row,
      absoluteColumn: parsed.absoluteColumn,
      absoluteRow: parsed.absoluteRow,
    };
  }

  // functionCall -> FUNCTION "(" arguments? ")"
  private functionCall(): ASTNode {
    const nameToken = this.advance(); // consume FUNCTION
    const name = nameToken.value;

    this.consume(TokenType.LPAREN, `Expected "(" after function name "${name}"`);

    const args: ASTNode[] = [];

    // Parse arguments
    if (!this.check(TokenType.RPAREN)) {
      do {
        if (this.check(TokenType.COMMA) || this.check(TokenType.RPAREN)) {
          args.push({ type: ASTNodeType.OMITTED } as OmittedNode);
        } else {
          const arg = this.expression();
          // Space intersection operator: if a CELL_REF follows the argument without a comma,
          // this is the Excel intersection operator (space between two references).
          // Excel produces #NULL! when ranges don't intersect.
          if (this.check(TokenType.CELL_REF)) {
            // Consume all remaining space-separated cell refs — produce a #NULL! error node
            while (this.check(TokenType.CELL_REF)) {
              this.advance();
            }
            args.push({
              type: ASTNodeType.ERROR,
              error: createError(FormulaErrorType.NULL, 'Intersection of ranges is empty'),
            } as ErrorNode);
          } else {
            args.push(arg);
          }
        }
      } while (this.match(TokenType.COMMA));
    }

    this.consume(TokenType.RPAREN, `Expected ")" after function arguments`);

    return {
      type: ASTNodeType.FUNCTION_CALL,
      name,
      args,
    } as FunctionCallNode;
  }

  /**
   * arrayLiteral -> "{" already consumed. Parse rows separated by ";" and
   * columns within each row separated by ",". Each element is a scalar
   * literal (number, string, boolean) optionally preceded by a unary sign.
   *
   * Examples:
   *   {1,2,3}         -> [[1,2,3]]
   *   {1;2;3}         -> [[1],[2],[3]]
   *   {1,2;3,4}       -> [[1,2],[3,4]]
   *   {"a","b"}       -> [["a","b"]]
   *   {-1000,200}     -> [[-1000,200]]
   */
  private arrayLiteral(): ASTNode {
    const rows: ASTNode[][] = [];
    let currentRow: ASTNode[] = [];

    // Handle empty array {}
    if (this.check(TokenType.RBRACE)) {
      this.advance();
      return {
        type: ASTNodeType.ARRAY_LITERAL,
        rows: [[]],
      } as ArrayLiteralNode;
    }

    while (true) {
      // Parse one scalar element (with optional leading sign)
      const element = this.arrayElement();
      currentRow.push(element);

      if (this.match(TokenType.COMMA)) {
        // Next column in the same row
        continue;
      } else if (this.match(TokenType.SEMICOLON)) {
        // Start a new row
        rows.push(currentRow);
        currentRow = [];
      } else if (this.match(TokenType.RBRACE)) {
        // End of array
        rows.push(currentRow);
        break;
      } else {
        // Unexpected token — terminate gracefully
        rows.push(currentRow);
        break;
      }
    }

    return {
      type: ASTNodeType.ARRAY_LITERAL,
      rows,
    } as ArrayLiteralNode;
  }

  /**
   * Parse a single scalar element inside an array literal.
   * Supports optional leading + / - for numbers.
   */
  private arrayElement(): ASTNode {
    let sign = 1;

    if (this.match(TokenType.MINUS)) {
      sign = -1;
    } else if (this.match(TokenType.PLUS)) {
      sign = 1;
    }

    if (this.match(TokenType.NUMBER)) {
      const raw = parseFloat(this.tokens[this.position - 1].value);
      const value = sign * raw;
      return { type: ASTNodeType.NUMBER, value } as NumberNode;
    }

    if (sign !== 1) {
      // A sign was consumed but no number followed — try to recover
      return this.createErrorNode('Expected number after sign in array literal');
    }

    if (this.match(TokenType.STRING)) {
      return { type: ASTNodeType.STRING, value: this.tokens[this.position - 1].value } as StringNode;
    }

    if (this.match(TokenType.BOOLEAN)) {
      const value = this.tokens[this.position - 1].value.toUpperCase() === 'TRUE';
      return { type: ASTNodeType.BOOLEAN, value } as BooleanNode;
    }

    if (this.match(TokenType.ERROR)) {
      const rawValue = this.tokens[this.position - 1].value.toUpperCase();
      const errorType = Object.values(FormulaErrorType).find((e) => e === rawValue);
      if (errorType) {
        return { type: ASTNodeType.ERROR, error: createError(errorType) } as ErrorNode;
      }
      return this.createErrorNode(`Invalid error literal in array: ${rawValue}`);
    }

    return this.createErrorNode(`Unexpected token in array literal: ${this.peek().value}`);
  }
}

/**
 * Parse a formula string into an AST
 */
export function parse(formula: string): ASTNode {
  const tokens = tokenize(formula);
  const parser = new Parser(tokens);
  return parser.parse();
}
