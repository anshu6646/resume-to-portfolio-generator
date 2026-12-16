// Runs before the tests: always use the rule-based parser so tests are
// fast, free and give the same result every time.
process.env.PARSER_MODE = 'heuristic';
