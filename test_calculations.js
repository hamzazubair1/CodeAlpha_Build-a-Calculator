const fs = require('fs');
const path = require('path');

// Colors for output
const colors = {
    reset: "\x1b[0m",
    green: "\x1b[32m",
    red: "\x1b[31m",
    cyan: "\x1b[36m",
    yellow: "\x1b[33m",
    bold: "\x1b[1m"
};

console.log(`${colors.cyan}${colors.bold}=== ZenithCalc Calculation Test Runner ===${colors.reset}\n`);

// 1. Read script.js and extract the parser section
const scriptPath = path.join(__dirname, 'script.js');
let scriptContent;
try {
    scriptContent = fs.readFileSync(scriptPath, 'utf8');
} catch (e) {
    console.error(`${colors.red}Error: Could not read script.js at ${scriptPath}${colors.reset}`);
    process.exit(1);
}

// Extract content up to the UI logic comment
const markerText = '// Interactive Web App Controller';
const parserCodeEndIndex = scriptContent.indexOf(markerText);
if (parserCodeEndIndex === -1) {
    console.error(`${colors.red}Error: Could not find marker "${markerText}" in script.js to extract parser logic.${colors.reset}`);
    process.exit(1);
}

const parserCode = scriptContent.substring(0, parserCodeEndIndex);

// 2. Evaluate the parser code in current context
try {
    eval(parserCode);
    console.log(`${colors.green}✓ Parser logic successfully extracted and loaded from script.js.${colors.reset}\n`);
} catch (e) {
    console.error(`${colors.red}Error: Failed to evaluate parser logic. Error message: ${e.message}${colors.reset}`);
    process.exit(1);
}

// Helper to check if two floats are very close
function closeTo(a, b, epsilon = 1e-9) {
    if (typeof a === 'number' && typeof b === 'number') {
        return Math.abs(a - b) < epsilon;
    }
    return a === b;
}

// 3. Define Test Cases
const testCases = [
    // --- Basic Arithmetic ---
    { expr: "5 + 3", expected: 8, category: "Basic Arithmetic" },
    { expr: "10 - 4", expected: 6, category: "Basic Arithmetic" },
    { expr: "4 * 3", expected: 12, category: "Basic Arithmetic" },
    { expr: "15 / 3", expected: 5, category: "Basic Arithmetic" },
    { expr: "10 % 3", expected: 1, category: "Basic Arithmetic" },
    { expr: "-5 + 3", expected: -2, category: "Basic Arithmetic" },
    { expr: "5 - -3", expected: 8, category: "Basic Arithmetic" },
    { expr: "+8 + +2", expected: 10, category: "Basic Arithmetic" },

    // --- Operator Precedence ---
    { expr: "2 + 3 * 4", expected: 14, category: "Precedence" },
    { expr: "(2 + 3) * 4", expected: 20, category: "Precedence" },
    { expr: "2 * 3^2", expected: 18, category: "Precedence" },
    { expr: "2^3^2", expected: 64, category: "Precedence" }, // Left-associative check ((2^3)^2)
    { expr: "10 - 2 * 3 + 4 / 2", expected: 6, category: "Precedence" },

    // --- Constants ---
    { expr: "pi", expected: parseFloat(Math.PI.toFixed(10)), category: "Constants" },
    { expr: "e", expected: parseFloat(Math.E.toFixed(10)), category: "Constants" },

    // --- Implicit Multiplication ---
    { expr: "2pi", expected: parseFloat((2 * Math.PI).toFixed(10)), category: "Implicit Multiplication" },
    { expr: "5(2+3)", expected: 25, category: "Implicit Multiplication" },
    { expr: "(2+3)5", expected: 25, category: "Implicit Multiplication" },
    { expr: "(2+3)(4+5)", expected: 45, category: "Implicit Multiplication" },
    { expr: "2e", expected: parseFloat((2 * Math.E).toFixed(10)), category: "Implicit Multiplication" },

    // --- Scientific Functions ---
    { expr: "sin(0)", expected: 0, category: "Scientific Functions" },
    { expr: "cos(0)", expected: 1, category: "Scientific Functions" },
    { expr: "tan(0)", expected: 0, category: "Scientific Functions" },
    { expr: "sqrt(16)", expected: 4, category: "Scientific Functions" },
    { expr: "cbrt(27)", expected: 3, category: "Scientific Functions" },
    { expr: "cbrt(-8)", expected: -2, category: "Scientific Functions" },
    { expr: "log(100)", expected: 2, category: "Scientific Functions" },
    { expr: "ln(e)", expected: 1, category: "Scientific Functions" },
    { expr: "asin(0)", expected: 0, category: "Scientific Functions" },
    { expr: "acos(1)", expected: 0, category: "Scientific Functions" },

    // --- Factorials ---
    { expr: "5!", expected: 120, category: "Factorials" },
    { expr: "0!", expected: 1, category: "Factorials" },
    { expr: "1!", expected: 1, category: "Factorials" },
    { expr: "6! / 5!", expected: 6, category: "Factorials" },

    // --- Scientific Notation (Fix Verified) ---
    { expr: "1e5", expected: 100000, category: "Scientific Notation" },
    { expr: "1.5e3", expected: 1500, category: "Scientific Notation" },
    { expr: "1e-5", expected: 0.00001, category: "Scientific Notation" },
    { expr: "1.2e+3", expected: 1200, category: "Scientific Notation" },
    { expr: "3.5e-2 * 100", expected: 3.5, category: "Scientific Notation" },

    // --- Error Conditions ---
    { expr: "1 / 0", expected: "Cannot divide by zero", category: "Errors" },
    { expr: "log(0)", expected: "Domain Error", category: "Errors" },
    { expr: "log(-5)", expected: "Domain Error", category: "Errors" },
    { expr: "ln(-2)", expected: "Domain Error", category: "Errors" },
    { expr: "sqrt(-4)", expected: "Imaginary number", category: "Errors" },
    { expr: "5.5!", expected: "Factorial requires positive integer", category: "Errors" },
    { expr: "-3!", expected: -6, category: "Errors" },  // -(3!) = -6 per math convention
    { expr: "(5 + 3", expected: "Unmatched parenthesis", category: "Errors" }
];

// 4. Execute Tests
let passedCount = 0;
let failedCount = 0;
let currentCategory = "";

testCases.forEach((tc, index) => {
    if (tc.category !== currentCategory) {
        currentCategory = tc.category;
        console.log(`\n${colors.bold}--- Category: ${currentCategory} ---${colors.reset}`);
    }

    const actual = evaluateExpression(tc.expr);
    const passed = (typeof tc.expected === 'number') 
        ? closeTo(actual, tc.expected) 
        : (actual === tc.expected);

    if (passed) {
        passedCount++;
        console.log(`  ${colors.green}✓ PASS${colors.reset} [${index + 1}]: "${tc.expr}" => ${actual}`);
    } else {
        failedCount++;
        console.log(`  ${colors.red}✗ FAIL${colors.reset} [${index + 1}]: "${tc.expr}"`);
        console.log(`    Expected: ${tc.expected} (${typeof tc.expected})`);
        console.log(`    Actual:   ${actual} (${typeof actual})`);
    }
});

// 5. Final Report
console.log(`\n${colors.cyan}${colors.bold}=== Test Summary ===${colors.reset}`);
console.log(`Total Tests Run: ${testCases.length}`);
console.log(`Passed:          ${colors.green}${passedCount}${colors.reset}`);
console.log(`Failed:          ${failedCount > 0 ? colors.red : colors.green}${failedCount}${colors.reset}`);

if (failedCount > 0) {
    console.log(`\n${colors.red}${colors.bold}Test suite failed! Please check failures above.${colors.reset}`);
    process.exit(1);
} else {
    console.log(`\n${colors.green}${colors.bold}All tests passed successfully! Calculations verified.${colors.reset}`);
    process.exit(0);
}
