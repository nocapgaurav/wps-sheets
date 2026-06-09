# Implemented Spreadsheet Formulas

> Auto-generated inventory of every formula function wired into the Sheets formula engine.
> **As of 2026-06-03** — **476 function definitions** across **13 categories** (458 unique names).

## How it works

- **Engine location:** `frontend/lib/sheets/formula/`
  - Functions live in `functions/<category>.ts`, each exporting a `FunctionDefinition[]`.
  - `functions/registry.ts` registers every category array; `evaluator.ts` + `parser.ts` + `tokenizer.ts` evaluate cell formulas.
- **Usage:** type `=FUNCTION(args)` in any cell (e.g. `=SUM(A1:A10)`, `=VLOOKUP("x", A:B, 2, FALSE)`). Function names are case-insensitive.
- **Args column:** number of arguments. `n–m` = min–max; `∞` = unlimited (variadic).
- **Errors returned:** `#DIV/0!`, `#VALUE!`, `#REF!`, `#NAME?`, `#NUM!`, `#N/A`, `#NULL!`, `#SPILL!`, `#CALC!`, `#ERROR!`.

## Summary

| Category | Functions |
|---|---:|
| [Math & Trigonometry](#math-trigonometry) | 97 |
| [Statistical](#statistical) | 19 |
| [Statistical (Extended)](#statistical-extended) | 90 |
| [Distribution](#distribution) | 3 |
| [Text](#text) | 39 |
| [Logical & Lambda](#logical-lambda) | 23 |
| [Lookup & Reference](#lookup-reference) | 41 |
| [Date & Time](#date-time) | 25 |
| [Financial](#financial) | 55 |
| [Engineering](#engineering) | 54 |
| [Information](#information) | 20 |
| [Matrix](#matrix) | 4 |
| [Cube](#cube) | 6 |
| **Total** | **476** |

## Math & Trigonometry

_97 functions._

| Function | Args | Description |
|---|:--:|---|
| `ABS` | 1 | Returns the absolute value of a number |
| `ACOS` | 1 | Returns the arccosine of a number |
| `ACOSH` | 1 | Returns the inverse hyperbolic cosine of a number |
| `ACOT` | 1 | Returns the arccotangent of a number |
| `ACOTH` | 1 | Returns the inverse hyperbolic cotangent of a number |
| `AGGREGATE` | 3–∞ | Returns an aggregate from a list of values while ignoring specified options |
| `ARABIC` | 1 | Converts a Roman numeral to Arabic form |
| `ASIN` | 1 | Returns the arcsine of a number |
| `ASINH` | 1 | Returns the inverse hyperbolic sine of a number |
| `ATAN` | 1 | Returns the arctangent of a number |
| `ATAN2` | 2 | Returns the arctangent from x- and y-coordinates |
| `ATANH` | 1 | Returns the inverse hyperbolic tangent of a number |
| `AVERAGE` | 1–∞ | Returns the average (arithmetic mean) of the arguments |
| `BASE` | 2–3 | Converts a number into a text representation with the given radix |
| `BITAND` | 2 | Returns a bitwise AND of two numbers |
| `BITLSHIFT` | 2 | Returns a number shifted left by the specified number of bits |
| `BITOR` | 2 | Returns a bitwise OR of two numbers |
| `BITRSHIFT` | 2 | Returns a number shifted right by the specified number of bits |
| `BITXOR` | 2 | Returns a bitwise XOR of two numbers |
| `CEILING` | 1–2 | Rounds a number up, away from zero |
| `CEILING.MATH` | 1–3 | Rounds a number up to the nearest integer or nearest multiple |
| `CEILING.PRECISE` | 1–2 | Rounds a number up to the nearest integer or multiple of significance, regardless of sign |
| `COMBIN` | 2 | Returns the number of combinations for a given number of items |
| `COMBINA` | 2 | Returns the number of combinations with repetitions for a given number of items |
| `COS` | 1 | Returns the cosine of an angle |
| `COSH` | 1 | Returns the hyperbolic cosine of a number |
| `COT` | 1 | Returns the cotangent of an angle |
| `COTH` | 1 | Returns the hyperbolic cotangent of a number |
| `COUNT` | 1–∞ | Counts the number of cells that contain numbers |
| `COUNTA` | 1–∞ | Counts the number of cells that are not empty |
| `CSC` | 1 | Returns the cosecant of an angle |
| `CSCH` | 1 | Returns the hyperbolic cosecant of an angle |
| `DECIMAL` | 2 | Converts a text representation of a number in a given base to decimal |
| `DEGREES` | 1 | Converts radians to degrees |
| `EVEN` | 1 | Rounds a number up to the nearest even integer |
| `EXP` | 1 | Returns e raised to the power of a number |
| `FACT` | 1 | Returns the factorial of a number |
| `FACTDOUBLE` | 1 | Returns the double factorial of a number |
| `FLOOR` | 1–2 | Rounds a number down, toward zero |
| `FLOOR.MATH` | 1–3 | Rounds a number down to the nearest integer or nearest multiple |
| `FLOOR.PRECISE` | 1–2 | Rounds a number down to the nearest integer or multiple of significance, regardless of sign |
| `GCD` | 1–∞ | Returns the greatest common divisor |
| `IMPOWER` | 2 | Returns a complex number raised to an integer power |
| `IMPRODUCT` | 1–∞ | Returns the product of complex numbers |
| `IMSEC` | 1 | Returns the secant of a complex number |
| `IMSECH` | 1 | Returns the hyperbolic secant of a complex number |
| `IMSIN` | 1 | Returns the sine of a complex number |
| `IMSINH` | 1 | Returns the hyperbolic sine of a complex number |
| `IMSQRT` | 1 | Returns the square root of a complex number |
| `IMSUM` | 1–∞ | Returns the sum of complex numbers |
| `IMTAN` | 1 | Returns the tangent of a complex number |
| `INT` | 1 | Rounds a number down to the nearest integer |
| `ISO.CEILING` | 1–2 | Rounds a number up to the nearest integer or multiple of significance, toward positive infinity |
| `LCM` | 1–∞ | Returns the least common multiple |
| `LN` | 1 | Returns the natural logarithm of a number |
| `LOG` | 1–2 | Returns the logarithm of a number to the base you specify |
| `LOG10` | 1 | Returns the base-10 logarithm of a number |
| `MAX` | 1–∞ | Returns the largest value in a set of values |
| `MIN` | 1–∞ | Returns the smallest number in a set of values |
| `MOD` | 2 | Returns the remainder from division |
| `MROUND` | 2 | Returns a number rounded to the desired multiple |
| `MULTINOMIAL` | 1–∞ | Returns the ratio of the factorial of a sum to the product of factorials |
| `ODD` | 1 | Rounds a number up to the nearest odd integer |
| `PERCENTOF` | 2 | Returns the percentage of a subset of a given data set |
| `PI` | 0 | Returns the value of pi |
| `POWER` | 2 | Returns the result of a number raised to a power |
| `PRODUCT` | 1–∞ | Multiplies all the numbers given as arguments |
| `QUOTIENT` | 2 | Returns the integer portion of a division |
| `RADIANS` | 1 | Converts degrees to radians |
| `RAND` | 0 | Returns a random number between 0 and 1 |
| `RANDARRAY` | 0–5 | Returns an array of random numbers |
| `RANDBETWEEN` | 2 | Returns a random integer between two values |
| `ROMAN` | 1–2 | Converts an Arabic numeral to Roman text |
| `ROUND` | 2 | Rounds a number to a specified number of digits |
| `ROUNDDOWN` | 2 | Rounds a number down, toward zero |
| `ROUNDUP` | 2 | Rounds a number up, away from zero |
| `SEC` | 1 | Returns the secant of an angle |
| `SECH` | 1 | Returns the hyperbolic secant of an angle |
| `SEQUENCE` | 1–4 | Generates a list or array of sequential numbers |
| `SERIESSUM` | 4–∞ | Returns the sum of a power series based on a formula |
| `SIGN` | 1 | Returns the sign of a number |
| `SIN` | 1 | Returns the sine of an angle |
| `SINH` | 1 | Returns the hyperbolic sine of a number |
| `SQRT` | 1 | Returns the square root of a number |
| `SQRTPI` | 1 | Returns the square root of a number multiplied by pi |
| `SUBTOTAL` | 2–∞ | Returns a subtotal in a list or database |
| `SUM` | 1–∞ | Adds all the numbers in a range of cells |
| `SUMIF` | 2–3 | Adds the cells specified by a given condition or criteria |
| `SUMIFS` | 3–∞ | Adds the cells specified by a given set of conditions or criteria |
| `SUMPRODUCT` | 1–∞ | Returns the sum of the products of corresponding ranges or arrays |
| `SUMSQ` | 1–∞ | Returns the sum of the squares of the arguments |
| `SUMX2MY2` | 2 | Returns the sum of the difference of squares of corresponding values in two arrays |
| `SUMX2PY2` | 2 | Returns the sum of the sum of squares of corresponding values in two arrays |
| `SUMXMY2` | 2 | Returns the sum of squares of differences of corresponding values in two arrays |
| `TAN` | 1 | Returns the tangent of an angle |
| `TANH` | 1 | Returns the hyperbolic tangent of a number |
| `TRUNC` | 1–2 | Truncates a number to an integer or a specified number of digits |

## Statistical

_19 functions._

| Function | Args | Description |
|---|:--:|---|
| `AVERAGEA` | 1–∞ | Returns the average of its arguments, including numbers, text, and logicals |
| `AVERAGEIF` | 2–3 | Returns the average of cells that meet a criterion |
| `AVERAGEIFS` | 3–∞ | Returns the average of cells that meet multiple criteria |
| `COUNTBLANK` | 1 | Counts the number of empty cells in a range |
| `COUNTIF` | 2 | Counts the number of cells that meet a criterion |
| `COUNTIFS` | 2–∞ | Counts the number of cells that meet multiple criteria |
| `CUBESETCOUNT` | 1 | Returns the number of items in a set |
| `DAVERAGE` | 3 | Averages the values in a field of records that match conditions |
| `DCOUNT` | 3 | Counts cells containing numbers in a field of records that match conditions |
| `DCOUNTA` | 3 | Counts nonblank cells in a field of records that match conditions |
| `DGET` | 3 | Extracts a single value from a column in a database that matches conditions |
| `DMAX` | 3 | Returns the largest number in a column in a database that matches conditions |
| `DMIN` | 3 | Returns the smallest number in a column in a database that matches conditions |
| `DPRODUCT` | 3 | Multiplies the values in a column in a database that match conditions |
| `DSUM` | 3 | Adds the numbers in a column in a database that match conditions |
| `MAXA` | 1–∞ | Returns the largest value in a list of arguments, including numbers, text, and logicals |
| `MAXIFS` | 3–∞ | Returns the maximum value of cells that meet multiple criteria |
| `MINA` | 1–∞ | Returns the smallest value in a list of arguments, including numbers, text, and logicals |
| `MINIFS` | 3–∞ | Returns the minimum value of cells that meet multiple criteria |

## Statistical (Extended)

_90 functions._

| Function | Args | Description |
|---|:--:|---|
| `AVEDEV` | 1–Number.POSITIVE_INFINITY | — |
| `BETA.DIST` | 4–6 | — |
| `BETA.INV` | 3–5 | — |
| `BINOM.DIST` | 4 | — |
| `BINOM.DIST.RANGE` | 3–4 | — |
| `BINOM.INV` | 3 | — |
| `CHISQ.DIST` | 3 | — |
| `CHISQ.DIST.RT` | 2 | — |
| `CHISQ.INV` | 2 | — |
| `CHISQ.INV.RT` | 2 | — |
| `CHISQ.TEST` | 2 | — |
| `CONFIDENCE.NORM` | 3 | — |
| `CONFIDENCE.T` | 3 | — |
| `CORREL` | 2 | — |
| `COVARIANCE.P` | 2 | — |
| `COVARIANCE.S` | 2 | — |
| `DEVSQ` | 1–Number.POSITIVE_INFINITY | — |
| `EXPON.DIST` | 3 | — |
| `F.DIST` | 4 | — |
| `F.DIST.RT` | 3 | — |
| `F.INV` | 3 | — |
| `F.INV.RT` | 3 | — |
| `F.TEST` | 2 | — |
| `FISHER` | 1 | — |
| `FISHERINV` | 1 | — |
| `FORECAST.LINEAR` | 3 | — |
| `FREQUENCY` | 2 | — |
| `GAMMA` | 1 | — |
| `GAMMA.DIST` | 4 | — |
| `GAMMA.INV` | 3 | — |
| `GAMMALN` | 1 | — |
| `GAMMALN.PRECISE` | 1 | — |
| `GAUSS` | 1 | — |
| `GEOMEAN` | 1–Number.POSITIVE_INFINITY | — |
| `GROWTH` | 1–4 | — |
| `HARMEAN` | 1–Number.POSITIVE_INFINITY | — |
| `HYPGEOM.DIST` | 5 | — |
| `INTERCEPT` | 2 | — |
| `KURT` | 1–Number.POSITIVE_INFINITY | — |
| `LARGE` | 2 | — |
| `LINEST` | 1–4 | — |
| `LOGEST` | 1–4 | — |
| `LOGNORM.DIST` | 4 | — |
| `LOGNORM.INV` | 3 | — |
| `MEDIAN` | 1–Number.POSITIVE_INFINITY | — |
| `MODE.MULT` | 1–Number.POSITIVE_INFINITY | — |
| `MODE.SNGL` | 1–Number.POSITIVE_INFINITY | — |
| `NEGBINOM.DIST` | 4 | — |
| `NORM.DIST` | 4 | — |
| `NORM.INV` | 3 | — |
| `NORM.S.DIST` | 2 | — |
| `NORM.S.INV` | 1 | — |
| `PEARSON` | 2 | — |
| `PERCENTILE.EXC` | 2 | — |
| `PERCENTILE.INC` | 2 | — |
| `PERCENTRANK.EXC` | 2–3 | — |
| `PERCENTRANK.INC` | 2–3 | — |
| `PERMUT` | 2 | — |
| `PERMUTATIONA` | 2 | — |
| `PHI` | 1 | — |
| `POISSON.DIST` | 3 | — |
| `PROB` | 3–4 | — |
| `QUARTILE.EXC` | 2 | — |
| `QUARTILE.INC` | 2 | — |
| `RANK.AVG` | 2–3 | — |
| `RANK.EQ` | 2–3 | — |
| `RSQ` | 2 | — |
| `SKEW` | 1–Number.POSITIVE_INFINITY | — |
| `SKEW.P` | 1–Number.POSITIVE_INFINITY | — |
| `SLOPE` | 2 | — |
| `SMALL` | 2 | — |
| `STDEV.P` | 1–Number.POSITIVE_INFINITY | — |
| `STDEV.S` | 1–Number.POSITIVE_INFINITY | — |
| `STDEVA` | 1–Number.POSITIVE_INFINITY | — |
| `STDEVPA` | 1–Number.POSITIVE_INFINITY | — |
| `STEYX` | 2 | — |
| `T.DIST` | 3 | — |
| `T.DIST.2T` | 2 | — |
| `T.DIST.RT` | 2 | — |
| `T.INV` | 2 | — |
| `T.INV.2T` | 2 | — |
| `T.TEST` | 4 | — |
| `TREND` | 1–4 | — |
| `TRIMMEAN` | 2 | — |
| `VAR.P` | 1–Number.POSITIVE_INFINITY | — |
| `VAR.S` | 1–Number.POSITIVE_INFINITY | — |
| `VARA` | 1–Number.POSITIVE_INFINITY | — |
| `VARPA` | 1–Number.POSITIVE_INFINITY | — |
| `WEIBULL.DIST` | 4 | — |
| `Z.TEST` | 2–3 | — |

## Distribution

_3 functions._

| Function | Args | Description |
|---|:--:|---|
| `NORMINV` | 3 | Returns the inverse of the normal cumulative distribution |
| `NORMSINV` | 1 | Returns the inverse of the standard normal cumulative distribution |
| `STANDARDIZE` | 3 | Returns a normalized value from a distribution characterized by mean and standard deviation |

## Text

_39 functions._

| Function | Args | Description |
|---|:--:|---|
| `ARRAYTOTEXT` | 1–2 | Returns a text representation of an array |
| `BAHTTEXT` | 1 | Converts a number to Thai text and adds a suffix of Baht |
| `CHAR` | 1 | Returns the character specified by a number |
| `CLEAN` | 1 | Removes nonprintable characters from text |
| `CODE` | 1 | Returns a numeric code for the first character in a text string |
| `CONCAT` | 1–∞ | Joins text strings together |
| `CONCATENATE` | 1–∞ | Joins several text strings into one text string |
| `DETECTLANGUAGE` | 1 | Returns a heuristic language code for the supplied text |
| `DOLLAR` | 1–2 | Converts a number to text using currency format |
| `EXACT` | 2 | Checks whether two text values are identical |
| `FIND` | 2–3 | Finds one text value within another (case-sensitive) |
| `FIXED` | 1–3 | Rounds a number and formats it as text |
| `LEFT` | 1–2 | Returns the leftmost characters |
| `LEN` | 1 | Returns the number of characters |
| `LOWER` | 1 | Converts text to lowercase |
| `MID` | 3 | Returns characters from the middle of text |
| `NUMBERVALUE` | 1–3 | Converts text to number in a locale-independent way |
| `PROPER` | 1 | Capitalizes the first letter in each word |
| `REGEXEXTRACT` | 2–4 | Extracts matching substrings using a regular expression |
| `REGEXREPLACE` | 3–5 | Replaces text using a regular expression |
| `REGEXTEST` | 2–3 | Tests whether text matches a regular expression |
| `REPLACE` | 4 | Replaces part of a text string with a different text string |
| `REPT` | 2 | Repeats text a given number of times |
| `RIGHT` | 1–2 | Returns the rightmost characters |
| `SEARCH` | 2–3 | Finds one text value within another (not case-sensitive) |
| `SUBSTITUTE` | 3–4 | Substitutes new text for old text in a text string |
| `T` | 1 | Returns text referred to by value |
| `TEXT` | 2 | Formats a number and converts it to text |
| `TEXTAFTER` | 2–6 | Returns text that occurs after a given delimiter |
| `TEXTBEFORE` | 2–6 | Returns text that occurs before a given delimiter |
| `TEXTJOIN` | 3–∞ | Combines text from multiple ranges or strings |
| `TEXTSPLIT` | 2–6 | Splits text strings by row and column delimiters |
| `TRANSLATE` | 3 | Replaces characters in text using a one-to-one mapping |
| `TRIM` | 1 | Removes extra spaces from text |
| `UNICHAR` | 1 | Returns the Unicode character referenced by the given value |
| `UNICODE` | 1 | Returns the number corresponding to the first character of the text |
| `UPPER` | 1 | Converts text to uppercase |
| `VALUE` | 1 | Converts a text argument to a number |
| `VALUETOTEXT` | 1–2 | Returns text from any specified value |

## Logical & Lambda

_23 functions._

| Function | Args | Description |
|---|:--:|---|
| `AND` | 1–255 | Returns TRUE if all arguments are TRUE |
| `BITLSHIFT` | 2 | Returns a number shifted left by a specified number of bits |
| `BITOR` | 2 | Returns a bitwise OR of two numbers |
| `BITRSHIFT` | 2 | Returns a number shifted right by a specified number of bits |
| `BITXOR` | 2 | Returns a bitwise XOR of two numbers |
| `BYCOL` | 1–2 | Applies a LAMBDA function to each column and returns an array of the results |
| `BYROW` | 1–2 | Applies a LAMBDA function to each row and returns an array of the results |
| `FALSE` | 0 | Returns the logical value FALSE |
| `IF` | 2–3 | Returns one value if a condition is TRUE and another if it is FALSE |
| `IFERROR` | 2 | Returns a fallback value when the first expression evaluates to an error |
| `IFNA` | 2 | Returns a fallback value only when the first expression evaluates to #N/A |
| `IFS` | 2–254 | Returns the value for the first TRUE condition |
| `LAMBDA` | 2–255 | Creates a custom reusable function |
| `LET` | 3–255 | Assigns names to calculation results |
| `MAKEARRAY` | 3 | Applies a LAMBDA to each row/column index pair |
| `MAP` | 2–254 | Applies a LAMBDA to each value of an array |
| `NOT` | 1 | Changes FALSE to TRUE, or TRUE to FALSE |
| `OR` | 1–255 | Returns TRUE if any of the arguments are TRUE |
| `REDUCE` | 2–3 | Reduces an array to a single value using a LAMBDA |
| `SCAN` | 2–3 | Returns each step of a LAMBDA accumulation |
| `SWITCH` | 3–255 | Evaluates an expression against a list of values |
| `TRUE` | 0 | Returns the logical value TRUE |
| `XOR` | 1–255 | Returns a logical |

## Lookup & Reference

_41 functions._

| Function | Args | Description |
|---|:--:|---|
| `ADDRESS` | 2–5 | Creates a cell reference as text |
| `AREAS` | 1–255 | Returns the number of areas in a reference |
| `CHOOSE` | 2–255 | Chooses a value from a list |
| `CHOOSECOLS` | 2–255 | Returns selected columns from an array |
| `CHOOSEROWS` | 2–255 | Returns selected rows from an array |
| `COLUMN` | 0–1 | Returns the column number of a reference |
| `COLUMNS` | 1 | Returns the number of columns in an array or reference |
| `DROP` | 2–3 | Drops rows or columns from an array |
| `EXPAND` | 3–4 | Expands an array to the specified dimensions |
| `FIELDVALUE` | 2 | Returns a field from a linked data type |
| `FILTER` | 2–3 | Filters an array using a Boolean include array |
| `FORMULATEXT` | 1 | Returns a formula as text |
| `GETPIVOTDATA` | 2–255 | Returns data stored in a PivotTable |
| `GROUPBY` | 3–255 | Groups an array by one or more columns |
| `HLOOKUP` | 3–4 | Looks in the first row and returns a value |
| `HSTACK` | 1–255 | Stacks arrays horizontally |
| `HYPERLINK` | 1–2 | Creates a hyperlink |
| `IMAGE` | 1–5 | Embeds an image inside a cell |
| `INDEX` | 2–4 | Returns a value or reference from a range |
| `INDIRECT` | 1–2 | Returns the reference specified by a text string |
| `LOOKUP` | 2–3 | Looks up a value in a one-row or one-column range |
| `MATCH` | 2–3 | Returns the position of a lookup value |
| `OFFSET` | 3–5 | Returns a reference offset from a starting reference |
| `PIVOTBY` | 4–255 | Creates a pivoted summary from array data |
| `PY` | 1–255 | Creates Python formulas |
| `ROW` | 0–1 | Returns the row number of a reference |
| `ROWS` | 1 | Returns the number of rows in an array or reference |
| `SORT` | 1–4 | Sorts the contents of an array |
| `SORTBY` | 2–255 | Sorts the contents of a range based on values in another range |
| `TAKE` | 2–3 | Returns a specified number of rows or columns from the start or end of an array |
| `TOCOL` | 1–3 | Returns the array in a single column |
| `TOROW` | 1–3 | Returns the array in a single row |
| `TRANSPOSE` | 1 | Returns the transpose of an array |
| `TRIMRANGE` | 1 | Removes empty outer rows and columns from a range |
| `UNIQUE` | 1–3 | Returns unique rows or columns from an array |
| `VLOOKUP` | 3–4 | Looks in the first column and returns a value |
| `VSTACK` | 1–255 | Stacks arrays vertically |
| `WRAPCOLS` | 2–3 | Wraps a row or column vector after a specified number of elements |
| `WRAPROWS` | 2–3 | Wraps a row or column vector after a specified number of elements |
| `XLOOKUP` | 3–6 | Searches a range or array and returns a matching item |
| `XMATCH` | 2–4 | Searches for a specified item and returns its position |

## Date & Time

_25 functions._

| Function | Args | Description |
|---|:--:|---|
| `DATE` | 3 | Returns the serial number of a particular date |
| `DATEDIF` | 3 | Calculates the number of days, months, or years between two dates |
| `DATEVALUE` | 1 | Converts a date in the form of text to a serial number |
| `DAY` | 1 | Returns the day of a date |
| `DAYS` | 2 | Returns the number of days between two dates |
| `DAYS360` | 2–3 | Calculates the number of days between two dates based on a 360-day year |
| `EDATE` | 2 | Returns the serial number of the date that is the indicated number of months before or after the start date |
| `EOMONTH` | 2 | Returns the serial number for the last day of the month before or after a specified number of months |
| `HOUR` | 1 | Returns the hour of a time value |
| `ISOWEEKNUM` | 1 | Returns the ISO week number for a given date |
| `MINUTE` | 1 | Returns the minute of a time value |
| `MONTH` | 1 | Returns the month of a date |
| `NETWORKDAYS` | 2–3 | Returns the number of whole workdays between two dates |
| `NETWORKDAYS.INTL` | 2–4 | Returns the number of whole workdays between two dates with custom weekend parameters |
| `NOW` | 0 | Returns the current date and time |
| `SECOND` | 1 | Returns the second of a time value |
| `TIME` | 3 | Converts numerical time to a serial number |
| `TIMEVALUE` | 1 | Converts a time in the form of text to a serial number |
| `TODAY` | 0 | Returns the current date |
| `WEEKDAY` | 1–2 | Returns the day of the week corresponding to a date |
| `WEEKNUM` | 1–2 | Returns the week number in the year |
| `WORKDAY` | 2–3 | Returns a date from a number of workdays |
| `WORKDAY.INTL` | 2–4 | Returns a date from a number of workdays with custom weekend parameters |
| `YEAR` | 1 | Returns the year of a date |
| `YEARFRAC` | 2–3 | Returns the fraction of the year represented by the number of whole days between two dates |

## Financial

_55 functions._

| Function | Args | Description |
|---|:--:|---|
| `ACCRINT` | 6–8 | Returns the accrued interest for a security that pays periodic interest |
| `ACCRINTM` | 3–5 | Returns the accrued interest for a security that pays interest at maturity |
| `AMORLINC` | 6–7 | Returns the depreciation for each accounting period |
| `COUPDAYBS` | 3–4 | Returns the number of days from the beginning of the coupon period to the settlement date |
| `COUPDAYS` | 3–4 | Returns the number of days in the coupon period that contains the settlement date |
| `COUPDAYSNC` | 3–4 | Returns the number of days from the settlement date to the next coupon date |
| `COUPNCD` | 3–4 | Returns the next coupon date after the settlement date |
| `COUPNUM` | 3–4 | Returns the number of coupons payable between settlement and maturity |
| `COUPPCD` | 3–4 | Returns the previous coupon date before the settlement date |
| `CUMIPMT` | 6 | Returns the cumulative interest paid between two payment periods |
| `CUMPRINC` | 6 | Returns the cumulative principal paid on a loan between two payment periods |
| `DB` | 4–5 | Returns the depreciation of an asset for a specified period using the fixed-declining balance method |
| `DDB` | 4–5 | Returns the depreciation of an asset for a specified period using the double-declining balance method or another factor |
| `DISC` | 4–5 | Returns the discount rate for a security |
| `DOLLARDE` | 2 | Converts a dollar price expressed as a fraction into a decimal number |
| `DOLLARFR` | 2 | Converts a dollar price expressed as a decimal number into a fraction |
| `DURATION` | 6–7 | Returns the annual duration of a security with periodic interest payments |
| `EFFECT` | 2 | Returns the effective annual interest rate |
| `FV` | 3–5 | Returns the future value of an investment |
| `FVSCHEDULE` | 2–∞ | Returns the future value of an initial principal after applying a series of compound interest rates |
| `INTRATE` | 4–5 | Returns the interest rate for a fully invested security |
| `IPMT` | 4–6 | Returns the interest payment for an investment for a given period |
| `IRR` | 1–2 | Returns the internal rate of return for a series of cash flows |
| `ISPMT` | 4 | Returns the interest paid during a specific period of an investment |
| `MDURATION` | 6–7 | Returns the modified Macaulay duration for a security |
| `MIRR` | 3 | Returns the modified internal rate of return for a series of periodic cash flows |
| `NOMINAL` | 2 | Returns the annual nominal interest rate |
| `NPER` | 3–5 | Returns the number of periods for an investment |
| `NPV` | 2–∞ | Returns the net present value of an investment |
| `ODDFPRICE` | 8–9 | Returns the price per $100 face value of a security with an odd first period |
| `ODDFYIELD` | 8–9 | Returns the yield of a security with an odd first period |
| `ODDLPRICE` | 7–8 | Returns the price per $100 face value of a security with an odd last period |
| `ODDLYIELD` | 7–8 | Returns the yield of a security with an odd last period |
| `PDURATION` | 3 | Returns the number of periods required for an investment to reach a specified value |
| `PMT` | 3–5 | Calculates the payment for a loan based on constant payments and a constant interest rate |
| `PPMT` | 4–6 | Returns the payment on the principal for an investment for a given period |
| `PRICE` | 6–7 | Returns the price per $100 face value of a security that pays periodic interest |
| `PRICEDISC` | 4–5 | Returns the price per $100 face value of a discounted security |
| `PRICEMAT` | 5–6 | Returns the price per $100 face value of a security that pays interest at maturity |
| `PV` | 3–5 | Returns the present value of an investment |
| `RATE` | 3–6 | Returns the interest rate per period of an annuity |
| `RECEIVED` | 4–5 | Returns the amount received at maturity for a fully invested security |
| `RRI` | 3 | Returns an equivalent interest rate for the growth of an investment |
| `SLN` | 3 | Returns the straight-line depreciation of an asset for one period |
| `STOCKHISTORY` | 2–∞ | Returns historical data about a financial instrument |
| `SYD` | 4 | Returns the sum-of-years digits depreciation of an asset for a specified period |
| `TBILLEQ` | 3 | Returns the bond-equivalent yield for a Treasury bill |
| `TBILLPRICE` | 3 | Returns the price per $100 face value for a Treasury bill |
| `TBILLYIELD` | 3 | Returns the yield for a Treasury bill |
| `VDB` | 5–7 | Returns the depreciation of an asset using the variable declining balance method |
| `XIRR` | 2–3 | Returns the internal rate of return for a schedule of cash flows that is not necessarily periodic |
| `XNPV` | 3 | Returns the net present value for a schedule of cash flows that is not necessarily periodic |
| `YIELD` | 6–7 | Returns the yield on a security that pays periodic interest |
| `YIELDDISC` | 4–5 | Returns the annual yield for a discounted security |
| `YIELDMAT` | 5–6 | Returns the annual yield of a security that pays interest at maturity |

## Engineering

_54 functions._

| Function | Args | Description |
|---|:--:|---|
| `BESSELI` | 2 | Returns the modified Bessel function In(x) |
| `BESSELJ` | 2 | Returns the Bessel function Jn(x) |
| `BESSELK` | 2 | Returns the modified Bessel function Kn(x) |
| `BESSELY` | 2 | Returns the Bessel function Yn(x) |
| `BIN2DEC` | 1 | Converts a binary number to decimal |
| `BIN2HEX` | 1–2 | Converts a binary number to hexadecimal |
| `BIN2OCT` | 1–2 | Converts a binary number to octal |
| `BITAND` | 2 | Returns a bitwise AND of two numbers |
| `BITLSHIFT` | 2 | Returns a number shifted left by shift_amount bits |
| `BITOR` | 2 | Returns a bitwise OR of two numbers |
| `BITRSHIFT` | 2 | Returns a number shifted right by shift_amount bits |
| `BITXOR` | 2 | Returns a bitwise XOR of two numbers |
| `COMPLEX` | 2–3 | Converts real and imaginary coefficients into a complex number |
| `CONVERT` | 3 | Converts a number from one measurement system to another |
| `DEC2BIN` | 1–2 | Converts a decimal number to binary |
| `DEC2HEX` | 1–2 | Converts a decimal number to hexadecimal |
| `DEC2OCT` | 1–2 | Converts a decimal number to octal |
| `DELTA` | 1–2 | Tests whether two values are equal |
| `ERF` | 1–2 | Returns the error function |
| `ERF.PRECISE` | 1 | Returns the error function |
| `ERFC` | 1 | Returns the complementary error function |
| `ERFC.PRECISE` | 1 | Returns the complementary error function |
| `GESTEP` | 1–2 | Tests whether a number is greater than or equal to a threshold value |
| `HEX2BIN` | 1–2 | Converts a hexadecimal number to binary |
| `HEX2DEC` | 1 | Converts a hexadecimal number to decimal |
| `HEX2OCT` | 1–2 | Converts a hexadecimal number to octal |
| `IMABS` | 1 | Returns the absolute value of a complex number |
| `IMAGINARY` | 1 | Returns the imaginary coefficient of a complex number |
| `IMARGUMENT` | 1 | Returns the theta argument of a complex number |
| `IMCONJUGATE` | 1 | Returns the complex conjugate of a complex number |
| `IMCOS` | 1 | Returns the cosine of a complex number |
| `IMCOSH` | 1 | Returns the hyperbolic cosine of a complex number |
| `IMCOT` | 1 | Returns the cotangent of a complex number |
| `IMCSC` | 1 | Returns the cosecant of a complex number |
| `IMCSCH` | 1 | Returns the hyperbolic cosecant of a complex number |
| `IMDIV` | 2 | Returns the quotient of two complex numbers |
| `IMEXP` | 1 | Returns e raised to the power of a complex number |
| `IMLN` | 1 | Returns the natural logarithm of a complex number |
| `IMLOG10` | 1 | Returns the base-10 logarithm of a complex number |
| `IMLOG2` | 1 | Returns the base-2 logarithm of a complex number |
| `IMPOWER` | 2 | Returns a complex number raised to a power |
| `IMPRODUCT` | 1–255 | Returns the product of complex numbers |
| `IMREAL` | 1 | Returns the real coefficient of a complex number |
| `IMSEC` | 1 | Returns the secant of a complex number |
| `IMSECH` | 1 | Returns the hyperbolic secant of a complex number |
| `IMSIN` | 1 | Returns the sine of a complex number |
| `IMSINH` | 1 | Returns the hyperbolic sine of a complex number |
| `IMSQRT` | 1 | Returns the square root of a complex number |
| `IMSUB` | 2 | Returns the difference of two complex numbers |
| `IMSUM` | 1–255 | Returns the sum of complex numbers |
| `IMTAN` | 1 | Returns the tangent of a complex number |
| `OCT2BIN` | 1–2 | Converts an octal number to binary |
| `OCT2DEC` | 1 | Converts an octal number to decimal |
| `OCT2HEX` | 1–2 | Converts an octal number to hexadecimal |

## Information

_20 functions._

| Function | Args | Description |
|---|:--:|---|
| `CELL` | 1–2 | — |
| `ERROR.TYPE` | 1 | — |
| `ISBLANK` | 1 | — |
| `ISERR` | 1 | — |
| `ISERROR` | 1 | — |
| `ISEVEN` | 1 | — |
| `ISFORMULA` | 1 | — |
| `ISLOGICAL` | 1 | — |
| `ISNA` | 1 | — |
| `ISNONTEXT` | 1 | — |
| `ISNUMBER` | 1 | — |
| `ISODD` | 1 | — |
| `ISOMITTED` | 1 | — |
| `ISREF` | 1 | — |
| `ISTEXT` | 1 | — |
| `N` | 1 | — |
| `NA` | 0 | — |
| `SHEET` | 0–1 | — |
| `SHEETS` | 0–1 | — |
| `TYPE` | 1 | — |

## Matrix

_4 functions._

| Function | Args | Description |
|---|:--:|---|
| `MDETERM` | 1 | Returns the matrix determinant of an array |
| `MINVERSE` | 1 | Returns the matrix inverse of an array |
| `MMULT` | 2 | Returns the matrix product of two arrays |
| `MUNIT` | 1 | Returns the unit matrix for the dimension specified |

## Cube

_6 functions._

| Function | Args | Description |
|---|:--:|---|
| `CUBEKPIMEMBER` | 3–4 | Returns a key performance indicator property and displays the KPI name in the cell |
| `CUBEMEMBER` | 2–3 | Returns a member or tuple from the cube |
| `CUBEMEMBERPROPERTY` | 3 | Returns the value of a member property from the cube |
| `CUBERANKEDMEMBER` | 3–4 | Returns the nth, or ranked, member in a set |
| `CUBESET` | 2–5 | Defines a calculated set of members or tuples by sending a set expression to the cube |
| `CUBEVALUE` | 2–∞ | Returns an aggregated value from the cube |

---

_This file is hand-maintainable but was generated by inspecting the `FunctionDefinition` exports. When you add a function to a `functions/*.ts` category array, add a matching row here (or regenerate)._
