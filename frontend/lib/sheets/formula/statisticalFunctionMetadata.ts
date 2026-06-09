const req = (name: string, description: string) => ({ name, description, optional: false });
const opt = (name: string, description: string) => ({ name, description, optional: true });

const stat = (
  name: string,
  description: string,
  syntax: string,
  parameters: Array<{ name: string; description: string; optional?: boolean }>,
  example?: string,
) => ({
  name,
  category: 'Statistical' as const,
  description,
  syntax,
  ...(example ? { example } : {}),
  parameters,
});

export const additionalStatisticalMetadata = [
  stat('AVEDEV', 'Returns the average of absolute deviations from the mean.', 'AVEDEV(number1, [number2], ...)', [
    req('number1', 'The first number or range to evaluate'),
    opt('[number2]', 'Additional numbers or ranges'),
  ]),
  stat('BETA.DIST', 'Returns the beta cumulative distribution function.', 'BETA.DIST(x, alpha, beta, cumulative, [A], [B])', [
    req('x', 'The value between A and B'),
    req('alpha', 'The alpha parameter of the distribution'),
    req('beta', 'The beta parameter of the distribution'),
    req('cumulative', 'TRUE for the cumulative distribution, FALSE for density'),
    opt('A', 'The lower bound of the interval'),
    opt('B', 'The upper bound of the interval'),
  ]),
  stat('BETA.INV', 'Returns the inverse of the beta cumulative distribution function.', 'BETA.INV(probability, alpha, beta, [A], [B])', [
    req('probability', 'The probability associated with the beta distribution'),
    req('alpha', 'The alpha parameter'),
    req('beta', 'The beta parameter'),
    opt('A', 'The lower bound of the interval'),
    opt('B', 'The upper bound of the interval'),
  ]),
  stat('BINOM.DIST', 'Returns the individual term binomial distribution probability.', 'BINOM.DIST(number_s, trials, probability_s, cumulative)', [
    req('number_s', 'The number of successes in trials'),
    req('trials', 'The number of independent trials'),
    req('probability_s', 'The probability of success on each trial'),
    req('cumulative', 'TRUE for cumulative probability, FALSE for point probability'),
  ]),
  stat('BINOM.DIST.RANGE', 'Returns the probability of a trial result using a binomial distribution.', 'BINOM.DIST.RANGE(trials, probability_s, number_s, [number_s2])', [
    req('trials', 'The number of independent trials'),
    req('probability_s', 'The probability of success on each trial'),
    req('number_s', 'The lower bound on the number of successes'),
    opt('number_s2', 'The upper bound on the number of successes'),
  ]),
  stat('BINOM.INV', 'Returns the smallest value for which the cumulative binomial distribution is greater than or equal to a criterion.', 'BINOM.INV(trials, probability_s, alpha)', [
    req('trials', 'The number of Bernoulli trials'),
    req('probability_s', 'The probability of success on each trial'),
    req('alpha', 'The criterion value'),
  ]),
  stat('CHISQ.DIST', 'Returns the left-tailed probability of the chi-squared distribution.', 'CHISQ.DIST(x, deg_freedom, cumulative)', [
    req('x', 'The value at which to evaluate the distribution'),
    req('deg_freedom', 'The number of degrees of freedom'),
    req('cumulative', 'TRUE for cumulative distribution, FALSE for density'),
  ]),
  stat('CHISQ.DIST.RT', 'Returns the right-tailed probability of the chi-squared distribution.', 'CHISQ.DIST.RT(x, deg_freedom)', [
    req('x', 'The value at which to evaluate the distribution'),
    req('deg_freedom', 'The number of degrees of freedom'),
  ]),
  stat('CHISQ.INV', 'Returns the left-tailed inverse of the chi-squared distribution.', 'CHISQ.INV(probability, deg_freedom)', [
    req('probability', 'The probability associated with the chi-squared distribution'),
    req('deg_freedom', 'The number of degrees of freedom'),
  ]),
  stat('CHISQ.INV.RT', 'Returns the right-tailed inverse of the chi-squared distribution.', 'CHISQ.INV.RT(probability, deg_freedom)', [
    req('probability', 'The probability associated with the right tail'),
    req('deg_freedom', 'The number of degrees of freedom'),
  ]),
  stat('CHISQ.TEST', 'Returns the test for independence.', 'CHISQ.TEST(actual_range, expected_range)', [
    req('actual_range', 'The range containing observed frequencies'),
    req('expected_range', 'The range containing expected frequencies'),
  ]),
  stat('CONFIDENCE.NORM', 'Returns the confidence interval for a population mean using a normal distribution.', 'CONFIDENCE.NORM(alpha, standard_dev, size)', [
    req('alpha', 'The significance level'),
    req('standard_dev', 'The population standard deviation'),
    req('size', 'The sample size'),
  ]),
  stat('CONFIDENCE.T', 'Returns the confidence interval for a population mean using a Student t-distribution.', 'CONFIDENCE.T(alpha, standard_dev, size)', [
    req('alpha', 'The significance level'),
    req('standard_dev', 'The sample standard deviation'),
    req('size', 'The sample size'),
  ]),
  stat('CORREL', 'Returns the correlation coefficient between two data sets.', 'CORREL(array1, array2)', [
    req('array1', 'The first range of values'),
    req('array2', 'The second range of values'),
  ]),
  stat('COVARIANCE.P', 'Returns population covariance, the average of the products of paired deviations.', 'COVARIANCE.P(array1, array2)', [
    req('array1', 'The first range of values'),
    req('array2', 'The second range of values'),
  ]),
  stat('COVARIANCE.S', 'Returns sample covariance, the average of the products of paired deviations.', 'COVARIANCE.S(array1, array2)', [
    req('array1', 'The first range of values'),
    req('array2', 'The second range of values'),
  ]),
  stat('DEVSQ', 'Returns the sum of squares of deviations.', 'DEVSQ(number1, [number2], ...)', [
    req('number1', 'The first number or range'),
    opt('[number2]', 'Additional numbers or ranges'),
  ]),
  stat('EXPON.DIST', 'Returns the exponential distribution.', 'EXPON.DIST(x, lambda, cumulative)', [
    req('x', 'The value of the function'),
    req('lambda', 'The parameter value'),
    req('cumulative', 'TRUE for cumulative distribution, FALSE for density'),
  ]),
  stat('F.DIST', 'Returns the F probability distribution.', 'F.DIST(x, deg_freedom1, deg_freedom2, cumulative)', [
    req('x', 'The value of the function'),
    req('deg_freedom1', 'The numerator degrees of freedom'),
    req('deg_freedom2', 'The denominator degrees of freedom'),
    req('cumulative', 'TRUE for cumulative distribution, FALSE for density'),
  ]),
  stat('F.DIST.RT', 'Returns the right-tailed F probability distribution.', 'F.DIST.RT(x, deg_freedom1, deg_freedom2)', [
    req('x', 'The value of the function'),
    req('deg_freedom1', 'The numerator degrees of freedom'),
    req('deg_freedom2', 'The denominator degrees of freedom'),
  ]),
  stat('F.INV', 'Returns the inverse of the F probability distribution.', 'F.INV(probability, deg_freedom1, deg_freedom2)', [
    req('probability', 'The probability associated with the F distribution'),
    req('deg_freedom1', 'The numerator degrees of freedom'),
    req('deg_freedom2', 'The denominator degrees of freedom'),
  ]),
  stat('F.INV.RT', 'Returns the inverse of the right-tailed F probability distribution.', 'F.INV.RT(probability, deg_freedom1, deg_freedom2)', [
    req('probability', 'The probability associated with the F distribution'),
    req('deg_freedom1', 'The numerator degrees of freedom'),
    req('deg_freedom2', 'The denominator degrees of freedom'),
  ]),
  stat('F.TEST', 'Returns the result of an F-test.', 'F.TEST(array1, array2)', [
    req('array1', 'The first array or range of data'),
    req('array2', 'The second array or range of data'),
  ]),
  stat('FISHER', 'Returns the Fisher transformation.', 'FISHER(x)', [
    req('x', 'A value between -1 and 1'),
  ]),
  stat('FISHERINV', 'Returns the inverse of the Fisher transformation.', 'FISHERINV(y)', [
    req('y', 'The value for which you want the inverse transformation'),
  ]),
  stat('FORECAST.LINEAR', 'Returns a value along a linear trend.', 'FORECAST.LINEAR(x, known_y\'s, known_x\'s)', [
    req('x', 'The data point for which to predict a value'),
    req('known_y\'s', 'The dependent data set'),
    req('known_x\'s', 'The independent data set'),
  ]),
  stat('FREQUENCY', 'Returns a frequency distribution as a vertical array.', 'FREQUENCY(data_array, bins_array)', [
    req('data_array', 'The set of values to count'),
    req('bins_array', 'The set of bins into which to group values'),
  ]),
  stat('GAMMA', 'Returns the gamma function value.', 'GAMMA(number)', [
    req('number', 'The value for which to calculate gamma'),
  ]),
  stat('GAMMA.DIST', 'Returns the gamma distribution.', 'GAMMA.DIST(x, alpha, beta, cumulative)', [
    req('x', 'The value at which to evaluate the function'),
    req('alpha', 'A parameter to the distribution'),
    req('beta', 'A scale parameter to the distribution'),
    req('cumulative', 'TRUE for cumulative distribution, FALSE for density'),
  ]),
  stat('GAMMA.INV', 'Returns the inverse of the gamma cumulative distribution.', 'GAMMA.INV(probability, alpha, beta)', [
    req('probability', 'The probability associated with the gamma distribution'),
    req('alpha', 'A parameter to the distribution'),
    req('beta', 'A scale parameter to the distribution'),
  ]),
  stat('GAMMALN', 'Returns the natural logarithm of the gamma function.', 'GAMMALN(x)', [
    req('x', 'The value for which to calculate the logarithm'),
  ]),
  stat('GAMMALN.PRECISE', 'Returns the natural logarithm of the gamma function.', 'GAMMALN.PRECISE(x)', [
    req('x', 'The value for which to calculate the logarithm'),
  ]),
  stat('GAUSS', 'Returns the probability that a standard normal random variable is between the mean and z.', 'GAUSS(z)', [
    req('z', 'The value for which you want the probability'),
  ]),
  stat('GEOMEAN', 'Returns the geometric mean.', 'GEOMEAN(number1, [number2], ...)', [
    req('number1', 'The first positive number or range'),
    opt('[number2]', 'Additional positive numbers or ranges'),
  ]),
  stat('GROWTH', 'Returns values along an exponential trend.', 'GROWTH(known_y\'s, [known_x\'s], [new_x\'s], [const])', [
    req('known_y\'s', 'The set of known y-values'),
    opt('known_x\'s', 'The set of known x-values'),
    opt('new_x\'s', 'The x-values for which to return predictions'),
    opt('const', 'TRUE to force the constant to 1, FALSE otherwise'),
  ]),
  stat('HARMEAN', 'Returns the harmonic mean.', 'HARMEAN(number1, [number2], ...)', [
    req('number1', 'The first positive number or range'),
    opt('[number2]', 'Additional positive numbers or ranges'),
  ]),
  stat('HYPGEOM.DIST', 'Returns the hypergeometric distribution.', 'HYPGEOM.DIST(sample_s, number_sample, population_s, number_pop, cumulative)', [
    req('sample_s', 'The number of successes in the sample'),
    req('number_sample', 'The size of the sample'),
    req('population_s', 'The number of successes in the population'),
    req('number_pop', 'The population size'),
    req('cumulative', 'TRUE for cumulative distribution, FALSE for density'),
  ]),
  stat('INTERCEPT', 'Returns the intercept of the linear regression line.', 'INTERCEPT(known_y\'s, known_x\'s)', [
    req('known_y\'s', 'The dependent data set'),
    req('known_x\'s', 'The independent data set'),
  ]),
  stat('KURT', 'Returns the kurtosis of a data set.', 'KURT(number1, [number2], ...)', [
    req('number1', 'The first number or range'),
    opt('[number2]', 'Additional numbers or ranges'),
  ]),
  stat('LINEST', 'Returns statistics for a linear trend.', 'LINEST(known_y\'s, [known_x\'s], [const], [stats])', [
    req('known_y\'s', 'The set of known y-values'),
    opt('known_x\'s', 'The set of known x-values'),
    opt('const', 'TRUE to calculate the intercept normally, FALSE to force it to zero'),
    opt('stats', 'TRUE to return additional regression statistics'),
  ]),
  stat('LOGEST', 'Returns statistics for an exponential curve.', 'LOGEST(known_y\'s, [known_x\'s], [const], [stats])', [
    req('known_y\'s', 'The set of known y-values'),
    opt('known_x\'s', 'The set of known x-values'),
    opt('const', 'TRUE to calculate the intercept normally, FALSE to force it to 1'),
    opt('stats', 'TRUE to return additional regression statistics'),
  ]),
  stat('LOGNORM.DIST', 'Returns the lognormal distribution.', 'LOGNORM.DIST(x, mean, standard_dev, cumulative)', [
    req('x', 'The value at which to evaluate the function'),
    req('mean', 'The mean of ln(x)'),
    req('standard_dev', 'The standard deviation of ln(x)'),
    req('cumulative', 'TRUE for cumulative distribution, FALSE for density'),
  ]),
  stat('LOGNORM.INV', 'Returns the inverse of the lognormal cumulative distribution.', 'LOGNORM.INV(probability, mean, standard_dev)', [
    req('probability', 'The probability associated with the lognormal distribution'),
    req('mean', 'The mean of ln(x)'),
    req('standard_dev', 'The standard deviation of ln(x)'),
  ]),
  stat('MODE.MULT', 'Returns a vertical array of the most frequently occurring values.', 'MODE.MULT(number1, [number2], ...)', [
    req('number1', 'The first number or range'),
    opt('[number2]', 'Additional numbers or ranges'),
  ]),
  stat('MODE.SNGL', 'Returns the most commonly occurring value in a data set.', 'MODE.SNGL(number1, [number2], ...)', [
    req('number1', 'The first number or range'),
    opt('[number2]', 'Additional numbers or ranges'),
  ]),
  stat('NEGBINOM.DIST', 'Returns the negative binomial distribution.', 'NEGBINOM.DIST(number_f, number_s, probability_s, cumulative)', [
    req('number_f', 'The number of failures'),
    req('number_s', 'The threshold number of successes'),
    req('probability_s', 'The probability of success'),
    req('cumulative', 'TRUE for cumulative distribution, FALSE for density'),
  ]),
  stat('NORM.DIST', 'Returns the normal cumulative distribution.', 'NORM.DIST(x, mean, standard_dev, cumulative)', [
    req('x', 'The value for which you want the distribution'),
    req('mean', 'The arithmetic mean of the distribution'),
    req('standard_dev', 'The standard deviation of the distribution'),
    req('cumulative', 'TRUE for cumulative distribution, FALSE for density'),
  ]),
  stat('NORM.INV', 'Returns the inverse of the normal cumulative distribution.', 'NORM.INV(probability, mean, standard_dev)', [
    req('probability', 'The probability associated with the normal distribution'),
    req('mean', 'The arithmetic mean of the distribution'),
    req('standard_dev', 'The standard deviation of the distribution'),
  ]),
  stat('NORM.S.DIST', 'Returns the standard normal cumulative distribution.', 'NORM.S.DIST(z, cumulative)', [
    req('z', 'The value for which you want the distribution'),
    req('cumulative', 'TRUE for cumulative distribution, FALSE for density'),
  ]),
  stat('NORM.S.INV', 'Returns the inverse of the standard normal cumulative distribution.', 'NORM.S.INV(probability)', [
    req('probability', 'The probability associated with the distribution'),
  ]),
  stat('PEARSON', 'Returns the Pearson product moment correlation coefficient.', 'PEARSON(array1, array2)', [
    req('array1', 'The first range of values'),
    req('array2', 'The second range of values'),
  ]),
  stat('PERCENTILE.EXC', 'Returns the k-th percentile of values in a range, where k is in the range 0..1 exclusive.', 'PERCENTILE.EXC(array, k)', [
    req('array', 'The array or range of values'),
    req('k', 'The percentile value between 0 and 1'),
  ]),
  stat('PERCENTILE.INC', 'Returns the k-th percentile of values in a range, where k is in the range 0..1 inclusive.', 'PERCENTILE.INC(array, k)', [
    req('array', 'The array or range of values'),
    req('k', 'The percentile value between 0 and 1'),
  ]),
  stat('PERCENTRANK.EXC', 'Returns the rank of a value in a data set as a percentage exclusive of endpoints.', 'PERCENTRANK.EXC(array, x, [significance])', [
    req('array', 'The array or range of values'),
    req('x', 'The value whose rank to compute'),
    opt('significance', 'The number of significant digits in the return value'),
  ]),
  stat('PERCENTRANK.INC', 'Returns the rank of a value in a data set as a percentage inclusive of endpoints.', 'PERCENTRANK.INC(array, x, [significance])', [
    req('array', 'The array or range of values'),
    req('x', 'The value whose rank to compute'),
    opt('significance', 'The number of significant digits in the return value'),
  ]),
  stat('PERMUT', 'Returns the number of permutations for a given number of objects.', 'PERMUT(number, number_chosen)', [
    req('number', 'The number of items'),
    req('number_chosen', 'The number of items in each permutation'),
  ]),
  stat('PERMUTATIONA', 'Returns the number of permutations for a given number of objects with repetitions.', 'PERMUTATIONA(number, number_chosen)', [
    req('number', 'The number of items'),
    req('number_chosen', 'The number of items in each permutation'),
  ]),
  stat('PHI', 'Returns the density value for a standard normal distribution.', 'PHI(x)', [
    req('x', 'The value at which to evaluate the density'),
  ]),
  stat('POISSON.DIST', 'Returns the Poisson distribution.', 'POISSON.DIST(x, mean, cumulative)', [
    req('x', 'The number of events'),
    req('mean', 'The expected numeric value'),
    req('cumulative', 'TRUE for cumulative distribution, FALSE for density'),
  ]),
  stat('PROB', 'Returns the probability that values in a range are between two limits.', 'PROB(x_range, prob_range, lower_limit, [upper_limit])', [
    req('x_range', 'The range of numeric values'),
    req('prob_range', 'The range of probabilities associated with x_range'),
    req('lower_limit', 'The lower bound of the interval'),
    opt('upper_limit', 'The upper bound of the interval'),
  ]),
  stat('QUARTILE.EXC', 'Returns the quartile of a data set, based on percentile values from 0..1 exclusive.', 'QUARTILE.EXC(array, quart)', [
    req('array', 'The array or range of values'),
    req('quart', 'Which quartile value to return'),
  ]),
  stat('QUARTILE.INC', 'Returns the quartile of a data set, based on percentile values from 0..1 inclusive.', 'QUARTILE.INC(array, quart)', [
    req('array', 'The array or range of values'),
    req('quart', 'Which quartile value to return'),
  ]),
  stat('RANK.AVG', 'Returns the rank of a number in a list of numbers using average rank for ties.', 'RANK.AVG(number, ref, [order])', [
    req('number', 'The number whose rank to find'),
    req('ref', 'The array or range of numbers'),
    opt('order', '0 or omitted for descending order, nonzero for ascending order'),
  ]),
  stat('RANK.EQ', 'Returns the rank of a number in a list of numbers.', 'RANK.EQ(number, ref, [order])', [
    req('number', 'The number whose rank to find'),
    req('ref', 'The array or range of numbers'),
    opt('order', '0 or omitted for descending order, nonzero for ascending order'),
  ]),
  stat('RSQ', 'Returns the square of the Pearson product moment correlation coefficient.', 'RSQ(array1, array2)', [
    req('array1', 'The first range of values'),
    req('array2', 'The second range of values'),
  ]),
  stat('SKEW', 'Returns the skewness of a distribution.', 'SKEW(number1, [number2], ...)', [
    req('number1', 'The first number or range'),
    opt('[number2]', 'Additional numbers or ranges'),
  ]),
  stat('SKEW.P', 'Returns the skewness of a distribution based on a population.', 'SKEW.P(number1, [number2], ...)', [
    req('number1', 'The first number or range'),
    opt('[number2]', 'Additional numbers or ranges'),
  ]),
  stat('SLOPE', 'Returns the slope of the linear regression line.', 'SLOPE(known_y\'s, known_x\'s)', [
    req('known_y\'s', 'The dependent data set'),
    req('known_x\'s', 'The independent data set'),
  ]),
  stat('STDEVA', 'Estimates standard deviation based on a sample, including text and logical values.', 'STDEVA(value1, [value2], ...)', [
    req('value1', 'The first value or range'),
    opt('[value2]', 'Additional values or ranges'),
  ]),
  stat('STDEVPA', 'Calculates standard deviation based on an entire population, including text and logical values.', 'STDEVPA(value1, [value2], ...)', [
    req('value1', 'The first value or range'),
    opt('[value2]', 'Additional values or ranges'),
  ]),
  stat('STEYX', 'Returns the standard error of the predicted y-value for each x in the regression.', 'STEYX(known_y\'s, known_x\'s)', [
    req('known_y\'s', 'The dependent data set'),
    req('known_x\'s', 'The independent data set'),
  ]),
  stat('T.DIST', 'Returns the left-tailed Student t-distribution.', 'T.DIST(x, deg_freedom, cumulative)', [
    req('x', 'The numeric value at which to evaluate'),
    req('deg_freedom', 'The number of degrees of freedom'),
    req('cumulative', 'TRUE for cumulative distribution, FALSE for density'),
  ]),
  stat('T.DIST.2T', 'Returns the two-tailed Student t-distribution.', 'T.DIST.2T(x, deg_freedom)', [
    req('x', 'The numeric value at which to evaluate'),
    req('deg_freedom', 'The number of degrees of freedom'),
  ]),
  stat('T.DIST.RT', 'Returns the right-tailed Student t-distribution.', 'T.DIST.RT(x, deg_freedom)', [
    req('x', 'The numeric value at which to evaluate'),
    req('deg_freedom', 'The number of degrees of freedom'),
  ]),
  stat('T.INV', 'Returns the left-tailed inverse of the Student t-distribution.', 'T.INV(probability, deg_freedom)', [
    req('probability', 'The probability associated with the distribution'),
    req('deg_freedom', 'The number of degrees of freedom'),
  ]),
  stat('T.INV.2T', 'Returns the inverse of the two-tailed Student t-distribution.', 'T.INV.2T(probability, deg_freedom)', [
    req('probability', 'The probability associated with the two-tailed distribution'),
    req('deg_freedom', 'The number of degrees of freedom'),
  ]),
  stat('T.TEST', 'Returns the probability associated with a Student t-test.', 'T.TEST(array1, array2, tails, type)', [
    req('array1', 'The first array or range of data'),
    req('array2', 'The second array or range of data'),
    req('tails', 'The number of distribution tails to return'),
    req('type', 'The kind of t-test to perform'),
  ]),
  stat('TREND', 'Returns values along a linear trend.', 'TREND(known_y\'s, [known_x\'s], [new_x\'s], [const])', [
    req('known_y\'s', 'The set of known y-values'),
    opt('known_x\'s', 'The set of known x-values'),
    opt('new_x\'s', 'The x-values for which to return predictions'),
    opt('const', 'TRUE to calculate the intercept normally, FALSE to force it to zero'),
  ]),
  stat('TRIMMEAN', 'Returns the mean of the interior portion of a data set.', 'TRIMMEAN(array, percent)', [
    req('array', 'The array or range of values'),
    req('percent', 'The fractional number of data points to exclude'),
  ]),
  stat('VAR.P', 'Calculates variance based on the entire population.', 'VAR.P(number1, [number2], ...)', [
    req('number1', 'The first number or range'),
    opt('[number2]', 'Additional numbers or ranges'),
  ]),
  stat('VAR.S', 'Estimates variance based on a sample.', 'VAR.S(number1, [number2], ...)', [
    req('number1', 'The first number or range'),
    opt('[number2]', 'Additional numbers or ranges'),
  ]),
  stat('VARA', 'Estimates variance based on a sample, including text and logical values.', 'VARA(value1, [value2], ...)', [
    req('value1', 'The first value or range'),
    opt('[value2]', 'Additional values or ranges'),
  ]),
  stat('VARPA', 'Calculates variance based on the entire population, including text and logical values.', 'VARPA(value1, [value2], ...)', [
    req('value1', 'The first value or range'),
    opt('[value2]', 'Additional values or ranges'),
  ]),
  stat('WEIBULL.DIST', 'Returns the Weibull distribution.', 'WEIBULL.DIST(x, alpha, beta, cumulative)', [
    req('x', 'The value at which to evaluate'),
    req('alpha', 'A parameter to the distribution'),
    req('beta', 'A parameter to the distribution'),
    req('cumulative', 'TRUE for cumulative distribution, FALSE for density'),
  ]),
  stat('Z.TEST', 'Returns the one-tailed probability-value of a z-test.', 'Z.TEST(array, x, [sigma])', [
    req('array', 'The array or range of data'),
    req('x', 'The value to test'),
    opt('sigma', 'The population standard deviation, if known'),
  ]),
];
