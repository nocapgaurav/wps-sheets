import { describe, expect, it } from 'vitest';

import { rewriteFormulaForOp, RefOp } from '../refRewrite';

const deleteRow = (sheet: string, index: number): RefOp => ({ kind: 'deleteRow', sheet, index });
const insertRow = (sheet: string, index: number): RefOp => ({ kind: 'insertRow', sheet, index });
const deleteCol = (sheet: string, index: number): RefOp => ({ kind: 'deleteCol', sheet, index });
const insertCol = (sheet: string, index: number): RefOp => ({ kind: 'insertCol', sheet, index });

describe('rewriteFormulaForOp — same-sheet refs', () => {
  it('shifts a single ref past the deleted row up by one', () => {
    expect(rewriteFormulaForOp('=A5', 'Sheet1', deleteRow('Sheet1', 1))).toBe('=A4');
    // Row before the deletion is untouched
    expect(rewriteFormulaForOp('=A1', 'Sheet1', deleteRow('Sheet1', 4))).toBe('=A1');
  });

  it('emits #REF! when the referenced row is the deleted one', () => {
    expect(rewriteFormulaForOp('=A5', 'Sheet1', deleteRow('Sheet1', 4))).toBe('=#REF!');
  });

  it('keeps absolute refs in sync the same way ($ does not protect against row delete)', () => {
    expect(rewriteFormulaForOp('=$A$5', 'Sheet1', deleteRow('Sheet1', 1))).toBe('=$A$4');
    expect(rewriteFormulaForOp('=$A$5', 'Sheet1', deleteRow('Sheet1', 4))).toBe('=#REF!');
  });

  it('shrinks a range when the deleted row is inside', () => {
    expect(rewriteFormulaForOp('=SUM(A2:A7)', 'Sheet1', deleteRow('Sheet1', 4))).toBe('=SUM(A2:A6)');
  });

  it('collapses a single-row range to #REF!', () => {
    expect(rewriteFormulaForOp('=SUM(A5:A5)', 'Sheet1', deleteRow('Sheet1', 4))).toBe('=SUM(#REF!)');
  });

  it('shifts both endpoints when range lies past the deletion', () => {
    expect(rewriteFormulaForOp('=SUM(A6:A8)', 'Sheet1', deleteRow('Sheet1', 1))).toBe('=SUM(A5:A7)');
  });

  it('inserts a row: shifts refs at-or-past the insertion down', () => {
    expect(rewriteFormulaForOp('=A2', 'Sheet1', insertRow('Sheet1', 1))).toBe('=A3');
    expect(rewriteFormulaForOp('=A1', 'Sheet1', insertRow('Sheet1', 1))).toBe('=A1');
  });

  it('column delete: shifts refs past the deleted col left by one', () => {
    expect(rewriteFormulaForOp('=C5', 'Sheet1', deleteCol('Sheet1', 0))).toBe('=B5');
  });

  it('column delete on referenced col: #REF!', () => {
    expect(rewriteFormulaForOp('=C5', 'Sheet1', deleteCol('Sheet1', 2))).toBe('=#REF!');
  });

  it('column insert: shifts at-or-past the insertion right by one', () => {
    expect(rewriteFormulaForOp('=C5', 'Sheet1', insertCol('Sheet1', 1))).toBe('=D5');
  });

  it('column-only range A:A shifts on column ops', () => {
    expect(rewriteFormulaForOp('=SUM(A:A)', 'Sheet1', insertCol('Sheet1', 0))).toBe('=SUM(B:B)');
    expect(rewriteFormulaForOp('=SUM(A:A)', 'Sheet1', deleteCol('Sheet1', 0))).toBe('=SUM(#REF!)');
  });

  it('row-only range 1:5 shifts on row ops', () => {
    expect(rewriteFormulaForOp('=SUM(2:5)', 'Sheet1', deleteRow('Sheet1', 1))).toBe('=SUM(2:4)');
  });
});

describe('rewriteFormulaForOp — cross-sheet refs', () => {
  it("rewrites 'Sheet1'!A5 when row 1 is deleted on Sheet1 (quotes drop when not needed)", () => {
    // Excel-style: quotes are only emitted when the sheet name requires them
    expect(rewriteFormulaForOp("='Sheet1'!A5", 'Sheet2', deleteRow('Sheet1', 1))).toBe("=Sheet1!A4");
  });

  it("ignores 'OtherSheet'!A5 when the op targets Sheet1", () => {
    expect(rewriteFormulaForOp("='OtherSheet'!A5", 'Sheet2', deleteRow('Sheet1', 1))).toBe("='OtherSheet'!A5");
  });

  it('rewrites bare Sheet1!A5 (no quotes)', () => {
    expect(rewriteFormulaForOp('=Sheet1!A5', 'Sheet2', deleteRow('Sheet1', 1))).toBe('=Sheet1!A4');
  });

  it('preserves quoting when sheet name has spaces', () => {
    expect(rewriteFormulaForOp("='AR Detail'!G9", 'Aging Pivot', deleteRow('AR Detail', 0)))
      .toBe("='AR Detail'!G8");
  });

  it('case-insensitive sheet match (preserves the original-token sheet casing)', () => {
    expect(rewriteFormulaForOp("='sheet1'!A5", 'Sheet2', deleteRow('Sheet1', 1))).toBe("=sheet1!A4");
  });

  it('does not touch unqualified refs when home sheet differs from op sheet', () => {
    // Formula on Sheet2 references unqualified A5 — those are Sheet2!A5, not affected by op on Sheet1.
    expect(rewriteFormulaForOp('=A5', 'Sheet2', deleteRow('Sheet1', 1))).toBe('=A5');
  });

  it('rewrites a SUMIFS with cross-sheet ranges', () => {
    const f = "=SUMIFS('AR Detail'!G2:G11,'AR Detail'!B2:B11,1,'AR Detail'!I2:I11,\"0-30\")";
    const expected = "=SUMIFS('AR Detail'!G2:G10,'AR Detail'!B2:B10,1,'AR Detail'!I2:I10,\"0-30\")";
    expect(rewriteFormulaForOp(f, 'Aging Pivot', deleteRow('AR Detail', 5))).toBe(expected);
  });
});

describe('rewriteFormulaForOp — passthrough cases', () => {
  it('returns plain non-formula strings unchanged', () => {
    expect(rewriteFormulaForOp('hello', 'Sheet1', deleteRow('Sheet1', 0))).toBe('hello');
  });

  it('returns the original formula when nothing matches', () => {
    expect(rewriteFormulaForOp('=A1+1', 'Sheet1', deleteRow('Sheet1', 5))).toBe('=A1+1');
  });

  it('preserves arithmetic and string literals intact', () => {
    expect(rewriteFormulaForOp('=A2 + "x" * 3', 'Sheet1', deleteRow('Sheet1', 0)))
      .toBe('=A1 + "x" * 3');
  });
});
