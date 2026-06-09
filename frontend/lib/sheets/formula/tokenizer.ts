/**
 * Formula Tokenizer
 * Converts formula strings into tokens for parsing
 */

import { Token, TokenType } from './types';

export class Tokenizer {
  private formula: string;
  private position: number = 0;
  private tokens: Token[] = [];

  constructor(formula: string) {
    // Remove leading = if present
    this.formula = formula.startsWith('=') ? formula.slice(1) : formula;
  }

  tokenize(): Token[] {
    this.position = 0;
    this.tokens = [];

    while (this.position < this.formula.length) {
      this.skipWhitespace();
      if (this.position >= this.formula.length) break;

      const token = this.nextToken();
      if (token) {
        this.tokens.push(token);
      }
    }

    this.tokens.push({ type: TokenType.EOF, value: '', position: this.position });
    return this.tokens;
  }

  private skipWhitespace(): void {
    while (this.position < this.formula.length && /\s/.test(this.formula[this.position])) {
      this.position++;
    }
  }

  private peek(offset: number = 0): string {
    return this.formula[this.position + offset] || '';
  }

  private advance(): string {
    return this.formula[this.position++] || '';
  }

  private nextToken(): Token | null {
    const startPos = this.position;
    const char = this.peek();

    // String literal
    if (char === '"') {
      return this.readString();
    }

    // Quoted sheet reference: 'Sheet name'!
    // Excel quotes sheet names that contain spaces or special chars; '' is an escaped apostrophe.
    if (char === "'") {
      return this.readQuotedSheetRef();
    }

    // Number
    if (/\d/.test(char) || (char === '.' && /\d/.test(this.peek(1)))) {
      return this.readNumber();
    }

    // Cell reference, range, function name, or boolean
    if (/[A-Za-z$_]/.test(char)) {
      return this.readIdentifier();
    }

    // Error literals (#DIV/0!, #VALUE!, #REF!, #NAME?, #N/A, #NULL!, #NUM!)
    if (char === '#') {
      return this.readErrorLiteral();
    }

    // Operators and punctuation
    switch (char) {
      case '+':
        this.advance();
        return { type: TokenType.PLUS, value: '+', position: startPos };
      case '-':
        this.advance();
        return { type: TokenType.MINUS, value: '-', position: startPos };
      case '*':
        this.advance();
        return { type: TokenType.MULTIPLY, value: '*', position: startPos };
      case '/':
        this.advance();
        return { type: TokenType.DIVIDE, value: '/', position: startPos };
      case '^':
        this.advance();
        return { type: TokenType.POWER, value: '^', position: startPos };
      case '%':
        this.advance();
        return { type: TokenType.PERCENT, value: '%', position: startPos };
      case '&':
        this.advance();
        return { type: TokenType.CONCAT, value: '&', position: startPos };
      case '(':
        this.advance();
        return { type: TokenType.LPAREN, value: '(', position: startPos };
      case ')':
        this.advance();
        return { type: TokenType.RPAREN, value: ')', position: startPos };
      case ',':
        this.advance();
        return { type: TokenType.COMMA, value: ',', position: startPos };
      case '{':
        this.advance();
        return { type: TokenType.LBRACE, value: '{', position: startPos };
      case '}':
        this.advance();
        return { type: TokenType.RBRACE, value: '}', position: startPos };
      case ';':
        this.advance();
        return { type: TokenType.SEMICOLON, value: ';', position: startPos };
      case ':':
        this.advance();
        return { type: TokenType.COLON, value: ':', position: startPos };
      case '=':
        this.advance();
        return { type: TokenType.EQUALS, value: '=', position: startPos };
      case '<':
        this.advance();
        if (this.peek() === '=') {
          this.advance();
          return { type: TokenType.LESS_EQUAL, value: '<=', position: startPos };
        }
        if (this.peek() === '>') {
          this.advance();
          return { type: TokenType.NOT_EQUALS, value: '<>', position: startPos };
        }
        return { type: TokenType.LESS_THAN, value: '<', position: startPos };
      case '>':
        this.advance();
        if (this.peek() === '=') {
          this.advance();
          return { type: TokenType.GREATER_EQUAL, value: '>=', position: startPos };
        }
        return { type: TokenType.GREATER_THAN, value: '>', position: startPos };
      default:
        // Unknown character - skip it
        this.advance();
        return { type: TokenType.ERROR, value: char, position: startPos };
    }
  }

  private static readonly ERROR_LITERALS: string[] = [
    '#DIV/0!', '#VALUE!', '#REF!', '#NAME?', '#N/A', '#NULL!', '#NUM!', '#ERROR!',
    '#SPILL!', '#CALC!', '#GETTING_DATA!',
  ];

  private readErrorLiteral(): Token {
    const startPos = this.position;
    const remaining = this.formula.slice(this.position).toUpperCase();
    for (const errorLit of Tokenizer.ERROR_LITERALS) {
      if (remaining.startsWith(errorLit)) {
        this.position += errorLit.length;
        return { type: TokenType.ERROR, value: errorLit, position: startPos };
      }
    }
    // Unknown # sequence — skip the # character
    this.advance();
    return { type: TokenType.ERROR, value: '#', position: startPos };
  }

  /**
   * Read a quoted sheet reference like 'Sheet name'! or 'Bob''s Sheet'!.
   * Apostrophes inside the name are escaped by doubling ('').
   * Must be followed by `!` to be a valid sheet reference; otherwise emits ERROR.
   */
  private readQuotedSheetRef(): Token {
    const startPos = this.position;
    this.advance(); // consume opening quote
    let name = '';
    while (this.position < this.formula.length) {
      const ch = this.peek();
      if (ch === "'") {
        // Escaped apostrophe: ''
        if (this.peek(1) === "'") {
          name += "'";
          this.advance();
          this.advance();
        } else {
          this.advance(); // closing quote
          // Must be followed by ! to be a sheet ref
          if (this.peek() === '!') {
            this.advance();
            return { type: TokenType.SHEET_REF, value: name, position: startPos };
          }
          // Lone quoted string without `!` — not a valid formula token
          return { type: TokenType.ERROR, value: `'${name}'`, position: startPos };
        }
      } else {
        name += this.advance();
      }
    }
    // Unterminated quoted string
    return { type: TokenType.ERROR, value: `'${name}`, position: startPos };
  }

  private readString(): Token {
    const startPos = this.position;
    this.advance(); // Skip opening quote
    let value = '';

    while (this.position < this.formula.length) {
      const char = this.peek();
      if (char === '"') {
        // Check for escaped quote
        if (this.peek(1) === '"') {
          value += '"';
          this.advance();
          this.advance();
        } else {
          this.advance(); // Skip closing quote
          break;
        }
      } else {
        value += this.advance();
      }
    }

    return { type: TokenType.STRING, value, position: startPos };
  }

  private readNumber(): Token {
    const startPos = this.position;
    let value = '';

    // Integer part
    while (/\d/.test(this.peek())) {
      value += this.advance();
    }

    // Decimal part (allow trailing dot like "0." which Excel treats as 0)
    if (this.peek() === '.' && (!/[A-Za-z]/.test(this.peek(1) ?? ''))) {
      value += this.advance(); // .
      while (/\d/.test(this.peek())) {
        value += this.advance();
      }
    }

    // Scientific notation
    if (/[eE]/.test(this.peek())) {
      value += this.advance(); // e or E
      if (/[+-]/.test(this.peek())) {
        value += this.advance();
      }
      while (/\d/.test(this.peek())) {
        value += this.advance();
      }
    }

    return { type: TokenType.NUMBER, value, position: startPos };
  }

  private readIdentifier(): Token {
    const startPos = this.position;
    const remaining = this.formula.slice(this.position);
    const cellRefMatch = remaining.match(/^\$?[A-Za-z]+\$?\d+(?![A-Za-z0-9_])/);

    if (cellRefMatch) {
      const value = cellRefMatch[0];
      this.position += value.length;
      const upperValue = value.toUpperCase();
      // Bare sheet ref: e.g. A1!B2 (sheet named "A1" — rare but valid in Excel).
      // We don't skip whitespace here; sheet refs have no space before `!`.
      if (this.peek() === '!') {
        this.advance(); // consume '!'
        return { type: TokenType.SHEET_REF, value, position: startPos };
      }
      this.skipWhitespace();
      if (this.peek() === '(') {
        return { type: TokenType.FUNCTION, value: upperValue, position: startPos };
      }
      return { type: TokenType.CELL_REF, value: upperValue, position: startPos };
    }

    const identifierMatch = remaining.match(/^\$?[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+)*/);
    if (!identifierMatch) {
      const value = this.advance();
      return { type: TokenType.ERROR, value, position: startPos };
    }

    const value = identifierMatch[0];
    this.position += value.length;

    const upperValue = value.toUpperCase();

    // Bare sheet ref: e.g. Sheet1!A1, Data!B2:C3
    // Check before whitespace skip — sheet refs have no space before `!`.
    if (this.peek() === '!') {
      this.advance(); // consume '!'
      return { type: TokenType.SHEET_REF, value, position: startPos };
    }

    this.skipWhitespace();
    const isFunctionCall = this.peek() === '(';

    // Check for boolean
    if (upperValue === 'TRUE' && !isFunctionCall) {
      return { type: TokenType.BOOLEAN, value: 'TRUE', position: startPos };
    }
    if (upperValue === 'FALSE' && !isFunctionCall) {
      return { type: TokenType.BOOLEAN, value: 'FALSE', position: startPos };
    }

    // Check if it's a function (followed by parenthesis)
    if (isFunctionCall) {
      return { type: TokenType.FUNCTION, value: upperValue, position: startPos };
    }

    return { type: TokenType.IDENTIFIER, value: upperValue, position: startPos };
  }
}

/**
 * Tokenize a formula string
 */
export function tokenize(formula: string): Token[] {
  const tokenizer = new Tokenizer(formula);
  return tokenizer.tokenize();
}
