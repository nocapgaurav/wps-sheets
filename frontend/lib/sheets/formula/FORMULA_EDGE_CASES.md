# Formula Edge Cases — Daily-User Functions

> Edge-case reference for the spreadsheet functions a **general / daily user** actually
> reaches for (SUM, IF, VLOOKUP, dates, text, …). For each function: a concrete
> **input** and the **expected output as per WPS Spreadsheet / Excel semantics**
> (the behaviour this clone targets).
>
> Companion to [`IMPLEMENTED_FORMULAS.md`](./IMPLEMENTED_FORMULAS.md) (full 476-function inventory).
> Scope here is intentionally narrow — the ~90 functions in everyday use, with the
> tricky inputs that trip people up — not the full catalogue.

## How to read this doc

- Formulas are **case-insensitive** (`=sum(...)` = `=SUM(...)`).
- "Expected" = what WPS/Excel returns. Error sentinels: `#DIV/0!`, `#VALUE!`,
  `#REF!`, `#NAME?`, `#NUM!`, `#N/A`, `#NULL!`, `#SPILL!`.
- Dates display as dates but are stored as **serial numbers** (1 = 1899-12-31 in the
  1900 system; e.g. 2024-01-01 = 45292). Times are the fractional part (0.5 = 12:00 PM).
- `TODAY()` / `NOW()` / `RAND()` are **volatile** — outputs shown are illustrative.

## Shared sample data

Several examples below assume this little table:

```
      A            B          C
1   Name         Score      Dept
2   Alice        85         Sales
3   Bob          (blank)    Sales
4   Carol        72         Ops
5   Dave         "N/A"      Ops
6   Eve          90         Sales
```

So `A2:A6` = names, `B2:B6` = scores (B3 empty, B5 is the **text** `"N/A"`), `C2:C6` = depts.

---

## Math & rounding

### SUM
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Text in a **range** is ignored | `=SUM(B2:B6)` | `247` | 85+72+90; blank B3 and text B5 skipped |
| Text **number literal** is coerced | `=SUM("3", 2)` | `5` | direct string args convert if numeric |
| Non-numeric literal errors | `=SUM("abc", 2)` | `#VALUE!` | literal text that isn't a number |
| Booleans as literals coerce | `=SUM(TRUE, 2)` | `3` | TRUE→1 (only as a literal arg, not in a range) |
| Empty range sums to zero | `=SUM(D2:D6)` | `0` | all blank → 0, not error |
| Negatives | `=SUM(10, -3, -2)` | `5` | |

### AVERAGE
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Blanks & text excluded from the divisor | `=AVERAGE(B2:B6)` | `82.333…` | (85+72+90)/**3**, not /5 |
| All-empty range | `=AVERAGE(D2:D6)` | `#DIV/0!` | no numbers to average |
| Zero counts (blank doesn't) | `=AVERAGE(0, 10)` | `5` | a real 0 is included; a blank cell is not |
| Text literal | `=AVERAGE("5", 5)` | `5` | string number coerces as a literal arg |

### MIN / MAX
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Ignore text/blanks in range | `=MAX(B2:B6)` | `90` | text "N/A" ignored |
| Empty range | `=MAX(D2:D6)` | `0` | returns 0, not error |
| Negatives only | `=MIN(-5, -1, -9)` | `-9` | |

### COUNT / COUNTA / COUNTBLANK
| Edge case | Input | Expected | Note |
|---|---|---|---|
| COUNT = numbers only | `=COUNT(B2:B6)` | `3` | text "N/A" + blank excluded |
| COUNTA = non-empty (any type) | `=COUNTA(B2:B6)` | `4` | counts "N/A" too; only true blank excluded |
| COUNTBLANK = empty only | `=COUNTBLANK(B2:B6)` | `1` | B3 |
| `""` counts as blank for COUNTBLANK | `=COUNTBLANK(A1)` where A1 has `=""` | `1` | empty string is treated as blank here |

### ROUND / ROUNDUP / ROUNDDOWN
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Half rounds **away from zero** | `=ROUND(2.5, 0)` | `3` | not banker's rounding |
| Negative half | `=ROUND(-2.5, 0)` | `-3` | away from zero |
| Negative digits round left of decimal | `=ROUND(1234, -2)` | `1200` | |
| Float gotcha | `=ROUND(1.005, 2)` | `1` (shown `1.00`) | 1.005 stored as 1.00499… → rounds down |
| ROUNDUP always away from zero | `=ROUNDUP(1.001, 0)` | `2` | |
| ROUNDDOWN always toward zero | `=ROUNDDOWN(1.999, 0)` | `1` | |

### INT vs TRUNC
| Edge case | Input | Expected | Note |
|---|---|---|---|
| INT floors toward −∞ | `=INT(-2.5)` | `-3` | |
| TRUNC chops toward 0 | `=TRUNC(-2.5)` | `-2` | key difference for negatives |
| TRUNC with digits | `=TRUNC(3.14159, 2)` | `3.14` | no rounding |

### MOD / QUOTIENT
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Sign follows the **divisor** | `=MOD(-3, 2)` | `1` | not −1 |
| Negative divisor | `=MOD(3, -2)` | `-1` | |
| Divide by zero | `=MOD(5, 0)` | `#DIV/0!` | |
| QUOTIENT drops remainder | `=QUOTIENT(7, 2)` | `3` | |

### ABS / SQRT / POWER
| Edge case | Input | Expected | Note |
|---|---|---|---|
| ABS of negative | `=ABS(-7)` | `7` | |
| SQRT of negative | `=SQRT(-4)` | `#NUM!` | use `IMSQRT` for complex |
| POWER fractional | `=POWER(8, 1/3)` | `2` | cube root |
| `^` operator parity | `=2^10` | `1024` | same as `POWER(2,10)` |
| 0^0 | `=0^0` | `1` | Excel/WPS convention |

### CEILING / FLOOR
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Round up to multiple | `=CEILING(23, 5)` | `25` | |
| Down to multiple | `=FLOOR(23, 5)` | `20` | |
| Negative number, positive significance | `=FLOOR(-2.5, 1)` | `-3` | rounds toward −∞ |
| Significance 0 | `=CEILING(5, 0)` | `0` | |

### SUMIF / SUMIFS
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Match a label | `=SUMIF(C2:C6, "Sales", B2:B6)` | `175` | 85+90 (Sales rows; B3 blank skipped) |
| Comparison operator in criteria | `=SUMIF(B2:B6, ">80")` | `175` | 85+90 |
| Wildcards | `=SUMIF(A2:A6, "A*", B2:B6)` | `85` | names starting with A |
| Sum range omitted = criteria range | `=SUMIF(B2:B6, ">=72")` | `247` | |
| SUMIFS criteria order is **sum-first** | `=SUMIFS(B2:B6, C2:C6, "Ops")` | `72` | note arg order differs from SUMIF |
| No matches | `=SUMIF(C2:C6, "HR", B2:B6)` | `0` | |

### SUMPRODUCT
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Element-wise then sum | `=SUMPRODUCT({1,2,3}, {4,5,6})` | `32` | 4+10+18 |
| Boolean trick (count Sales) | `=SUMPRODUCT((C2:C6="Sales")*1)` | `3` | |
| Mismatched sizes | `=SUMPRODUCT(A2:A6, B2:B3)` | `#VALUE!` | arrays must be same shape |

---

## Logical

### IF
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Basic | `=IF(B2>80, "Pass", "Fail")` | `Pass` | |
| Omitted false branch | `=IF(1>2, "yes")` | `FALSE` | missing value_if_false → FALSE |
| Empty string result | `=IF(B3="", "missing", B3)` | `missing` | blank compares equal to `""` |
| Nested | `=IF(B2>=90,"A",IF(B2>=80,"B","C"))` | `B` | |
| Blank cell in test is 0 | `=IF(B3, "y", "n")` | `n` | blank → 0 → FALSE |

### IFERROR / IFNA
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Trap any error | `=IFERROR(1/0, "n/a")` | `n/a` | |
| Passes through non-errors | `=IFERROR(10, "x")` | `10` | |
| IFNA only traps #N/A | `=IFNA(1/0, "x")` | `#DIV/0!` | other errors pass through |
| Common VLOOKUP guard | `=IFERROR(VLOOKUP("Zoe",A:B,2,FALSE), "Not found")` | `Not found` | |

### AND / OR / NOT / XOR
| Edge case | Input | Expected | Note |
|---|---|---|---|
| AND all true | `=AND(B2>50, C2="Sales")` | `TRUE` | |
| OR any true | `=OR(B4>80, C4="Sales")` | `FALSE` | Carol: 72 & Ops |
| NOT | `=NOT(ISBLANK(B3))` | `FALSE` | B3 is blank |
| XOR odd count of TRUEs | `=XOR(TRUE, TRUE, TRUE)` | `TRUE` | parity, not "exactly one" |
| Text in AND | `=AND("TRUE", 1)` | `TRUE` | "TRUE" string coerces |

### IFS / SWITCH
| Edge case | Input | Expected | Note |
|---|---|---|---|
| First true wins | `=IFS(B2>=90,"A", B2>=80,"B", TRUE,"C")` | `B` | use `TRUE` as the catch-all |
| No match | `=IFS(B4>=90,"A")` | `#N/A` | no default → error |
| SWITCH with default | `=SWITCH(C2,"Sales","S","Ops","O","?")` | `S` | last lone arg = default |
| SWITCH no match, no default | `=SWITCH(99,1,"a",2,"b")` | `#N/A` | |

---

## Text

### CONCAT / CONCATENATE / TEXTJOIN / `&`
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Operator join | `=A2 & " - " & C2` | `Alice - Sales` | |
| CONCAT a range | `=CONCAT(A2:A4)` | `AliceBobCarol` | CONCATENATE can't take ranges; CONCAT can |
| TEXTJOIN skips blanks | `=TEXTJOIN(", ", TRUE, A2:A6)` | `Alice, Bob, Carol, Dave, Eve` | 2nd arg TRUE = ignore empties |
| TEXTJOIN keeps blanks | `=TEXTJOIN("-", FALSE, "a", "", "b")` | `a--b` | |
| Number joins as text | `=B2 & "%"` | `85%` | result is text, not a number |

### LEFT / RIGHT / MID / LEN
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Count beyond length | `=LEFT("Hi", 10)` | `Hi` | no error, returns all |
| Zero chars | `=LEFT("Hi", 0)` | `` (empty) | |
| MID start past end | `=MID("Hello", 10, 3)` | `` (empty) | |
| MID start < 1 | `=MID("Hello", 0, 2)` | `#VALUE!` | start must be ≥ 1 |
| LEFT default count | `=LEFT("Hello")` | `H` | count defaults to 1 |
| LEN counts spaces | `=LEN("a b ")` | `4` | trailing space counts |

### TRIM / UPPER / LOWER / PROPER
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Collapse inner runs | `=TRIM("a    b")` | `a b` | inner multiples → single space; not all spaces removed |
| Leading/trailing | `=TRIM("  hi  ")` | `hi` | |
| PROPER capitalizes words | `=PROPER("john o'neil")` | `John O'Neil` | letter after apostrophe capitalized |
| UPPER on number | `=UPPER(123)` | `123` | number → text |

### FIND vs SEARCH
| Edge case | Input | Expected | Note |
|---|---|---|---|
| FIND is case-sensitive | `=FIND("a", "Banana")` | `2` | finds lowercase 'a' |
| FIND miss | `=FIND("z", "Banana")` | `#VALUE!` | not found = error (not 0) |
| SEARCH is case-insensitive | `=SEARCH("A", "banana")` | `2` | |
| SEARCH wildcards | `=SEARCH("b?n", "banana")` | `1` | `?` = any single char |
| Start position | `=FIND("a", "Banana", 3)` | `4` | search begins at index 3 |

### SUBSTITUTE / REPLACE / REPT
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Replace all occurrences | `=SUBSTITUTE("a-a-a", "-", "+")` | `a+a+a` | |
| Replace the Nth only | `=SUBSTITUTE("a-a-a", "-", "+", 2)` | `a-a+a` | |
| Case-sensitive match | `=SUBSTITUTE("Aa", "a", "x")` | `Ax` | only lowercase 'a' |
| REPLACE by position | `=REPLACE("2024", 3, 2, "99")` | `2099` | replace 2 chars from pos 3 |
| REPT | `=REPT("=", 5)` | `=====` | |
| REPT negative | `=REPT("x", -1)` | `#VALUE!` | |

### TEXT
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Thousands + decimals | `=TEXT(1234.5, "#,##0.00")` | `1,234.50` | |
| Percentage | `=TEXT(0.0825, "0.0%")` | `8.3%` | |
| Date format | `=TEXT(DATE(2024,3,9), "ddd, mmm d yyyy")` | `Sat, Mar 9 2024` | |
| Leading zeros | `=TEXT(7, "000")` | `007` | |
| Result is text | `=TEXT(5,"0")+1` | `6` | text-number still coerces in math |

### VALUE / NUMBERVALUE
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Text → number | `=VALUE("1,200")` | `1200` | |
| Non-numeric | `=VALUE("abc")` | `#VALUE!` | |
| Percent text | `=VALUE("50%")` | `0.5` | |
| Custom separators | `=NUMBERVALUE("1.234,56", ",", ".")` | `1234.56` | decimal=`,` group=`.` |

### EXACT / CHAR / CODE
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Case-sensitive compare | `=EXACT("abc","ABC")` | `FALSE` | `=` operator would be TRUE |
| CHAR | `=CHAR(65)` | `A` | |
| CODE | `=CODE("A")` | `65` | first char only |
| CHAR out of range | `=CHAR(0)` | `#VALUE!` | valid 1–255 |

---

## Lookup & reference

### VLOOKUP
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Exact match (always pass FALSE) | `=VLOOKUP("Carol", A2:B6, 2, FALSE)` | `72` | |
| Not found, exact | `=VLOOKUP("Zoe", A2:B6, 2, FALSE)` | `#N/A` | wrap in IFERROR |
| Approximate match needs **sorted** data | `=VLOOKUP(83, {70;80;90}, 1, TRUE)` | `80` | TRUE = largest ≤ lookup |
| Approx on unsorted data | (unsorted col) | unpredictable | classic bug — avoid TRUE unless sorted |
| col_index out of range | `=VLOOKUP("Bob", A2:B6, 3, FALSE)` | `#REF!` | only 2 columns |
| Case-insensitive | `=VLOOKUP("alice", A2:B6, 2, FALSE)` | `85` | matches "Alice" |
| Looks **only** in first column | — | — | lookup value must be in the leftmost column of the range |

### HLOOKUP
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Row lookup | `=HLOOKUP("Score", A1:C6, 3, FALSE)` | `(blank→0)` | returns row 3 of the matched col |
| Not found | `=HLOOKUP("XYZ", A1:C6, 2, FALSE)` | `#N/A` | |

### XLOOKUP
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Basic, no sort needed | `=XLOOKUP("Carol", A2:A6, B2:B6)` | `72` | exact by default |
| Built-in not-found | `=XLOOKUP("Zoe", A2:A6, B2:B6, "n/a")` | `n/a` | 4th arg replaces IFERROR |
| Search from bottom | `=XLOOKUP("Sales", C2:C6, A2:A6, , 0, -1)` | `Eve` | last match (reverse) |
| Wildcard mode | `=XLOOKUP("A*", A2:A6, B2:B6, , 2)` | `85` | match_mode 2 = wildcards |
| Returns a whole row | `=XLOOKUP("Bob", A2:A6, A2:C6)` | spills `Bob | (blank) | Sales` | return array can be multi-col |

### INDEX / MATCH
| Edge case | Input | Expected | Note |
|---|---|---|---|
| MATCH exact | `=MATCH("Carol", A2:A6, 0)` | `3` | 0 = exact; returns position |
| MATCH not found | `=MATCH("Zoe", A2:A6, 0)` | `#N/A` | |
| INDEX + MATCH (left lookup) | `=INDEX(A2:A6, MATCH(72, B2:B6, 0))` | `Carol` | looks up rightward-stored key |
| INDEX row 0 = whole column | `=INDEX(A2:C2, 0, 3)` | `Sales` | row 0 with a col index |
| INDEX out of range | `=INDEX(A2:A6, 99)` | `#REF!` | |
| MATCH approximate needs sort | `=MATCH(83, {70;80;90}, 1)` | `2` | 1 = largest ≤ value |

### CHOOSE / IFS-style picks
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Pick by index | `=CHOOSE(2, "a", "b", "c")` | `b` | |
| Index out of range | `=CHOOSE(4, "a", "b")` | `#VALUE!` | |
| Index < 1 | `=CHOOSE(0, "a")` | `#VALUE!` | |

### Dynamic arrays: UNIQUE / SORT / FILTER
| Edge case | Input | Expected | Note |
|---|---|---|---|
| UNIQUE | `=UNIQUE(C2:C6)` | spills `Sales`, `Ops` | dedup preserves first-seen order |
| SORT descending, mixed types | `=SORT(B2:B6, 1, -1)` | `"N/A";90;85;72` (blank last) | Excel type order: numbers < text < logical; blanks always sort last regardless of direction |
| FILTER | `=FILTER(A2:A6, C2:C6="Sales")` | `Alice;Bob;Eve` | |
| FILTER no rows | `=FILTER(A2:A6, B2:B6>100, "none")` | `none` | 3rd arg = if-empty |
| Spill blocked | (cell below occupied) | `#SPILL!` | clear the spill range |

### ROW / COLUMN / ROWS / COLUMNS / INDIRECT / OFFSET
| Edge case | Input | Expected | Note |
|---|---|---|---|
| ROW of a cell | `=ROW(A5)` | `5` | |
| ROW() in C3 | `=ROW()` | `3` | own row |
| ROWS counts | `=ROWS(A2:A6)` | `5` | |
| INDIRECT from text | `=INDIRECT("B" & 2)` | `85` | builds B2 |
| INDIRECT bad ref | `=INDIRECT("ZZ9999999")` | `#REF!` | |
| OFFSET | `=OFFSET(A1, 1, 1)` | `85` | 1 down, 1 right of A1 → B2 |

---

## Date & time

> Dates are serial numbers; format the cell as Date to see a calendar value.

### TODAY / NOW
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Date only | `=TODAY()` | today's date | volatile; midnight serial |
| Date + time | `=NOW()` | now | volatile |
| Days until a date | `=DATE(2026,12,31)-TODAY()` | integer days | format result as **Number**, not Date |

### DATE
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Normal | `=DATE(2024, 3, 9)` | `2024-03-09` | |
| Month overflow rolls year | `=DATE(2024, 13, 1)` | `2025-01-01` | |
| Day 0 = last day prev month | `=DATE(2024, 3, 0)` | `2024-02-29` | leap year |
| Negative month | `=DATE(2024, -1, 15)` | `2023-11-15` | |
| 2-digit year | `=DATE(24, 1, 1)` | `1924-01-01` | years 0–1899 add 1900 |

### YEAR / MONTH / DAY / WEEKDAY
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Extract parts | `=MONTH(DATE(2024,3,9))` | `3` | |
| WEEKDAY default (Sun=1) | `=WEEKDAY(DATE(2024,3,9))` | `7` | Saturday |
| WEEKDAY Mon=1 | `=WEEKDAY(DATE(2024,3,9), 2)` | `6` | type 2 |
| Of a blank cell | `=YEAR(D2)` | `1900` | blank = serial 0 |

### DATEDIF
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Whole years | `=DATEDIF(DATE(2020,1,1), DATE(2024,3,9), "Y")` | `4` | |
| Whole months | `=DATEDIF(DATE(2024,1,15), DATE(2024,3,9), "M")` | `1` | |
| Days | `=DATEDIF(DATE(2024,1,1), DATE(2024,3,9), "D")` | `68` | |
| Day-of-month diff | `…, "MD"` | varies | "MD"/"YM"/"YD" have known quirks — avoid for billing |
| Start > end | `=DATEDIF(DATE(2024,3,9), DATE(2024,1,1), "D")` | `#NUM!` | start must be ≤ end |

### EDATE / EOMONTH / DAYS
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Months ahead | `=EDATE(DATE(2024,1,31), 1)` | `2024-02-29` | clamps to month end |
| Months back | `=EDATE(DATE(2024,3,15), -2)` | `2024-01-15` | |
| End of month | `=EOMONTH(DATE(2024,2,10), 0)` | `2024-02-29` | |
| DAYS between | `=DAYS(DATE(2024,3,9), DATE(2024,1,1))` | `68` | end − start order |

### NETWORKDAYS / WORKDAY
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Workdays inclusive | `=NETWORKDAYS(DATE(2024,3,4), DATE(2024,3,8))` | `5` | Mon–Fri |
| Spanning a weekend | `=NETWORKDAYS(DATE(2024,3,8), DATE(2024,3,11))` | `2` | Fri + Mon |
| With holidays | `=NETWORKDAYS(D1, D2, holidaysRange)` | fewer | excludes listed dates |
| WORKDAY ahead | `=WORKDAY(DATE(2024,3,8), 1)` | `2024-03-11` | skips Sat/Sun |

### TIME
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Build a time | `=TIME(14, 30, 0)` | `0.604166…` (2:30 PM) | fraction of a day |
| Hour overflow wraps | `=TIME(25, 0, 0)` | `01:00` | mod 24 |

---

## Statistical (everyday)

### COUNTIF / COUNTIFS
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Count matches | `=COUNTIF(C2:C6, "Sales")` | `3` | |
| Numeric comparison | `=COUNTIF(B2:B6, ">=80")` | `2` | |
| Wildcards | `=COUNTIF(A2:A6, "*e")` | `3` | Alice, Dave, Eve all end in "e" |
| Count non-blank | `=COUNTIF(B2:B6, "<>")` | `4` | |
| Literal `*` (escape) | `=COUNTIF(A2:A6, "~*")` | `0` | `~` escapes the wildcard |
| Multi-criteria | `=COUNTIFS(C2:C6,"Sales", B2:B6,">80")` | `2` | Alice, Eve |

### AVERAGEIF / MAXIFS / MINIFS
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Conditional average | `=AVERAGEIF(C2:C6, "Sales", B2:B6)` | `87.5` | (85+90)/2 |
| No matches | `=AVERAGEIF(C2:C6, "HR", B2:B6)` | `#DIV/0!` | |
| MAXIFS | `=MAXIFS(B2:B6, C2:C6, "Ops")` | `72` | |
| MINIFS no match | `=MINIFS(B2:B6, C2:C6, "HR")` | `0` | returns 0, not error |

### MEDIAN / MODE / LARGE / SMALL / RANK
| Edge case | Input | Expected | Note |
|---|---|---|---|
| MEDIAN ignores text/blank | `=MEDIAN(B2:B6)` | `85` | of {85,72,90} |
| MEDIAN even count | `=MEDIAN(1,2,3,4)` | `2.5` | average of middle two |
| MODE single | `=MODE.SNGL(1,2,2,3)` | `2` | |
| MODE no repeats | `=MODE.SNGL(1,2,3)` | `#N/A` | |
| Nth largest | `=LARGE(B2:B6, 2)` | `85` | 2nd biggest |
| LARGE k too big | `=LARGE(B2:B6, 10)` | `#NUM!` | |
| SMALL | `=SMALL(B2:B6, 1)` | `72` | = MIN of numbers |
| RANK descending | `=RANK.EQ(85, B2:B6)` | `2` | 90 is rank 1 |

### STDEV / VAR
| Edge case | Input | Expected | Note |
|---|---|---|---|
| Sample stdev | `=STDEV.S(2,4,4,4,5,5,7,9)` | `2.138…` | n−1 divisor |
| Population stdev | `=STDEV.P(2,4,4,4,5,5,7,9)` | `2` | n divisor |
| Single value, sample | `=STDEV.S(5)` | `#DIV/0!` | needs ≥ 2 points |

---

## Information (type checks)

| Function | Input | Expected | Note |
|---|---|---|---|
| ISBLANK | `=ISBLANK(B3)` | `TRUE` | true blank only; `""` → FALSE |
| ISBLANK on `""` | `=ISBLANK(A1)` where A1 `=""` | `FALSE` | empty string isn't blank |
| ISNUMBER | `=ISNUMBER(B5)` | `FALSE` | B5 is text "N/A" |
| ISTEXT | `=ISTEXT(B5)` | `TRUE` | |
| ISERROR | `=ISERROR(1/0)` | `TRUE` | any error |
| ISNA | `=ISNA(NA())` | `TRUE` | only #N/A |
| ISERR vs ISERROR | `=ISERR(NA())` | `FALSE` | ISERR excludes #N/A |
| ISEVEN / ISODD | `=ISEVEN(3)` | `FALSE` | truncates toward 0 first |
| N coerces | `=N(TRUE)` | `1` | number/0 for text |

---

## Financial (common)

> `rate` is **per period**; for monthly loans use annual_rate/12 and years×12 periods.
> Sign convention: money **out** is negative, money **in** is positive.

| Function | Input | Expected | Note |
|---|---|---|---|
| PMT (loan payment) | `=PMT(0.05/12, 60, 20000)` | `-377.42` | negative = you pay out |
| PMT annual mismatch | `=PMT(0.05, 60, 20000)` | `-1056.02` | forgetting `/12` is the #1 mistake |
| FV (savings) | `=FV(0.04/12, 120, -100, 0)` | `14,725.16…` | deposits of 100/mo, 10 yrs |
| PV | `=PV(0.06, 10, -1000)` | `7,360.09` | |
| NPER | `=NPER(0.05/12, -200, 5000)` | `27.0…` | months to pay off |
| RATE | `=RATE(60, -377.42, 20000)` | `0.004166…` | per-period; ×12 for annual |
| NPV excludes period 0 | `=NPV(0.1, -1000, 500, 600) ` | `-43.7…` | add the initial outlay outside: `NPV(...)+(-1000)` if t0 |
| IRR | `=IRR({-1000, 300, 420, 680})` | `0.149…` | first value is the t0 outflow |
| IRR no sign change | `=IRR({100, 200, 300})` | `#NUM!` | needs at least one negative |

---

## Cross-cutting error rules (apply to most functions)

| Situation | Result | Note |
|---|---|---|
| Reference a deleted cell/column | `#REF!` | e.g. lookup col_index beyond the range |
| Text where a number is required (literal) | `#VALUE!` | `=1+"abc"` |
| Unknown function / mistyped name | `#NAME?` | `=SUMM(A1:A2)` |
| Math domain error | `#NUM!` | `=SQRT(-1)`, `=LOG(-1)` |
| Lookup/Match miss | `#N/A` | "not available" |
| Intersection of non-overlapping ranges | `#NULL!` | `=SUM(A1:A2 C1:C2)` (space operator) |
| Dynamic-array can't spill | `#SPILL!` | clear blocking cells |
| Error **propagates** | `=A1+1` where A1 is `#DIV/0!` → `#DIV/0!` | wrap with IFERROR to contain |
| Blank cell in arithmetic | treated as `0` | `=A1+5` with A1 blank → 5 |
| Blank cell in concatenation | treated as `""` | `=A1 & "x"` with A1 blank → `x` |

---

_Scope: everyday functions only. For the full 476-function list see
[`IMPLEMENTED_FORMULAS.md`](./IMPLEMENTED_FORMULAS.md). Expected outputs reflect WPS
Spreadsheet / Excel semantics; a handful (e.g. `DATEDIF` "MD", float-rounding of
`ROUND(1.005,2)`) are documented gotchas that behave identically in WPS._
