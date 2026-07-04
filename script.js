// ==========================================
// Safe Mathematical Expression Parser
// ==========================================

function tokenize(expressionString) {
    // Replace visual symbols with standard arithmetic operators
    let s = expressionString
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/−/g, '-')
        .replace(/mod/g, '%')
        .replace(/π/g, 'pi')
        .replace(/sin⁻¹/g, 'asin')
        .replace(/cos⁻¹/g, 'acos')
        .replace(/tan⁻¹/g, 'atan');
        
    const tokens = [];
    let i = 0;
    
    while (i < s.length) {
        let char = s[i];
        
        // Skip whitespace
        if (/\s/.test(char)) {
            i++;
            continue;
        }
        
        // Parentheses
        if (char === '(') {
            tokens.push({ type: 'LPAR' });
            i++;
            continue;
        }
        if (char === ')') {
            tokens.push({ type: 'RPAR' });
            i++;
            continue;
        }
        
        // Postfix Factorial
        if (char === '!') {
            tokens.push({ type: 'POST_OP', value: '!' });
            i++;
            continue;
        }
        
        // Numbers (including decimals and scientific notation exponent 'e')
        const numMatch = s.substring(i).match(/^(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/);
        if (numMatch) {
            const numStr = numMatch[0];
            tokens.push({ type: 'NUM', value: parseFloat(numStr) });
            i += numStr.length;
            continue;
        }
        
        // Identifiers (functions or constants)
        if (/[a-zA-Z]/.test(char)) {
            let id = '';
            while (i < s.length && /[a-zA-Z0-9]/.test(s[i])) {
                id += s[i];
                i++;
            }
            
            if (id === 'pi') {
                tokens.push({ type: 'CONST', value: Math.PI });
            } else if (id === 'e') {
                tokens.push({ type: 'CONST', value: Math.E });
            } else if (['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'log', 'ln', 'sqrt', 'cbrt'].includes(id)) {
                tokens.push({ type: 'FN', value: id });
            } else {
                throw new Error('Unknown element: ' + id);
            }
            continue;
        }
        
        // Basic Operators
        if (['+', '-', '*', '/', '^', '%'].includes(char)) {
            tokens.push({ type: 'OP', value: char });
            i++;
            continue;
        }
        
        throw new Error('Unexpected character: ' + char);
    }
    
    return tokens;
}

// Intercepts implicit multiplication e.g., 2pi -> 2 * pi, 5(2+3) -> 5 * (2+3)
function preprocessTokens(tokens) {
    const processed = [];
    for (let i = 0; i < tokens.length; i++) {
        processed.push(tokens[i]);
        if (i < tokens.length - 1) {
            const curr = tokens[i];
            const next = tokens[i + 1];
            
            const isCurrOperand = ['NUM', 'CONST', 'RPAR', 'POST_OP'].includes(curr.type);
            const isNextOperand = ['NUM', 'CONST', 'FN', 'LPAR'].includes(next.type);
            
            if (isCurrOperand && isNextOperand) {
                processed.push({ type: 'OP', value: '*' });
            }
        }
    }
    return processed;
}

// Recursive Descent Mathematical Expression Parser
class Parser {
    constructor(tokens) {
        this.tokens = tokens;
        this.index = 0;
    }
    
    peek() {
        return this.tokens[this.index];
    }
    
    consume() {
        return this.tokens[this.index++];
    }
    
    parse() {
        if (this.tokens.length === 0) return 0;
        const result = this.expression();
        if (this.index < this.tokens.length) {
            throw new Error('Malformed expression syntax');
        }
        return result;
    }
    
    expression() {
        let val = this.term();
        while (true) {
            const token = this.peek();
            if (token && token.type === 'OP' && (token.value === '+' || token.value === '-')) {
                this.consume();
                const right = this.term();
                if (token.value === '+') {
                    val += right;
                } else {
                    val -= right;
                }
            } else {
                break;
            }
        }
        return val;
    }
    
    term() {
        let val = this.factor();
        while (true) {
            const token = this.peek();
            if (token && token.type === 'OP' && (token.value === '*' || token.value === '/' || token.value === '%')) {
                this.consume();
                const right = this.factor();
                if (token.value === '*') {
                    val *= right;
                } else if (token.value === '/') {
                    if (right === 0) throw new Error('Cannot divide by zero');
                    val /= right;
                } else {
                    val %= right;
                }
            } else {
                break;
            }
        }
        return val;
    }
    
    factor() {
        let val = this.power();
        while (true) {
            const token = this.peek();
            if (token && token.type === 'OP' && token.value === '^') {
                this.consume();
                const right = this.power();
                val = Math.pow(val, right);
            } else {
                break;
            }
        }
        return val;
    }
    
    power() {
        const token = this.peek();
        // Unary sign checking (+/- prefix)
        if (token && token.type === 'OP' && (token.value === '-' || token.value === '+')) {
            this.consume();
            const val = this.power();
            return token.value === '-' ? -val : val;
        }
        
        let val = this.primary();
        
        // Postfix operations (like factorial)
        const next = this.peek();
        if (next && next.type === 'POST_OP' && next.value === '!') {
            this.consume();
            val = factorial(val);
        }
        
        return val;
    }
    
    primary() {
        const token = this.peek();
        if (!token) {
            throw new Error('Incomplete expression');
        }
        
        if (token.type === 'NUM') {
            this.consume();
            return token.value;
        }
        
        if (token.type === 'CONST') {
            this.consume();
            return token.value;
        }
        
        if (token.type === 'FN') {
            this.consume();
            const next = this.peek();
            if (!next || next.type !== 'LPAR') {
                throw new Error(`Expected '(' after ${token.value}`);
            }
            this.consume(); // Consume LPAR
            const arg = this.expression();
            const close = this.consume(); // Consume RPAR
            if (!close || close.type !== 'RPAR') {
                throw new Error(`Unmatched parenthesis in ${token.value}`);
            }
            
            // Function definitions
            switch (token.value) {
                case 'sin': return Math.sin(arg);
                case 'cos': return Math.cos(arg);
                case 'tan': return Math.tan(arg);
                case 'asin': 
                    if (arg < -1 || arg > 1) throw new Error('Domain Error');
                    return Math.asin(arg);
                case 'acos': 
                    if (arg < -1 || arg > 1) throw new Error('Domain Error');
                    return Math.acos(arg);
                case 'atan': return Math.atan(arg);
                case 'log': 
                    if (arg <= 0) throw new Error('Domain Error');
                    return Math.log10(arg);
                case 'ln': 
                    if (arg <= 0) throw new Error('Domain Error');
                    return Math.log(arg);
                case 'sqrt': 
                    if (arg < 0) throw new Error('Imaginary number');
                    return Math.sqrt(arg);
                case 'cbrt': return Math.cbrt(arg);
                default: throw new Error(`Unknown function: ${token.value}`);
            }
        }
        
        if (token.type === 'LPAR') {
            this.consume();
            const val = this.expression();
            const close = this.consume();
            if (!close || close.type !== 'RPAR') {
                throw new Error("Unmatched parenthesis");
            }
            return val;
        }
        
        throw new Error('Invalid syntax element');
    }
}

function factorial(n) {
    if (n < 0 || !Number.isInteger(n)) {
        throw new Error('Factorial requires positive integer');
    }
    if (n > 170) return Infinity; // Limit to prevent JavaScript infinity float lock
    let result = 1;
    for (let i = 2; i <= n; i++) {
        result *= i;
    }
    return result;
}

function evaluateExpression(exprStr) {
    try {
        const rawTokens = tokenize(exprStr);
        const tokens = preprocessTokens(rawTokens);
        const parser = new Parser(tokens);
        const value = parser.parse();
        
        // Handle floating point precision anomalies cleanly (e.g. 0.1 + 0.2)
        if (typeof value === 'number' && !isNaN(value) && isFinite(value)) {
            // Keep up to 10 decimal digits, but strip trailing zeros
            return parseFloat(value.toFixed(10));
        }
        return value;
    } catch (e) {
        return e.message;
    }
}

// ==========================================
// Interactive Web App Controller & UI logic
// ==========================================

// Global state variables
let expression = '';
let currentValue = '0';
let resultMode = false;
let mode = localStorage.getItem('calc-mode') || 'standard';
let theme = localStorage.getItem('calc-theme') || 'dark';
let muted = localStorage.getItem('calc-muted') === 'true';
let history = JSON.parse(localStorage.getItem('calc-history')) || [];

// DOM Element Selections
const resultScreen = document.getElementById('result-screen');
const expressionScreen = document.getElementById('expression-screen');
const calcCard = document.getElementById('calc-card');
const themeToggle = document.getElementById('theme-toggle');
const audioToggle = document.getElementById('audio-toggle');
const historyToggle = document.getElementById('history-toggle');
const historyDrawer = document.getElementById('history-drawer');
const closeHistory = document.getElementById('close-history');
const historyList = document.getElementById('history-list');
const clearHistory = document.getElementById('clear-history');
const modeTabs = document.querySelectorAll('.tab-btn');

// Web Audio API click synthesis
let audioCtx = null;
function playClickSound() {
    if (muted) return;
    try {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.type = 'sine';
        // Short high-pitch mechanical dynamic snap frequency
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(150, audioCtx.currentTime + 0.04);
        
        gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.04);
        
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.04);
    } catch (err) {
        console.warn('Web Audio blocked or uninitialized:', err);
    }
}

// Update displays
function updateScreen() {
    // Trim expressions for display limits
    expressionScreen.textContent = expression;
    resultScreen.textContent = currentValue;
}

// Load themes
function applyTheme() {
    document.documentElement.setAttribute('data-theme', theme);
    const sunIcon = document.querySelector('.theme-sun');
    const moonIcon = document.querySelector('.theme-moon');
    
    if (theme === 'light') {
        sunIcon.style.display = 'none';
        moonIcon.style.display = 'block';
    } else {
        sunIcon.style.display = 'block';
        moonIcon.style.display = 'none';
    }
}

// Setup audio controls
function applyAudioSetting() {
    if (muted) {
        audioToggle.classList.add('muted');
    } else {
        audioToggle.classList.remove('muted');
    }
}

// Apply scientific panel activation
function applyMode() {
    calcCard.className = `calculator-card ${mode === 'scientific' ? 'scientific-active' : ''}`;
    modeTabs.forEach(tab => {
        if (tab.getAttribute('data-mode') === mode) {
            tab.classList.add('active');
        } else {
            tab.classList.remove('active');
        }
    });
}

// Render history records
function renderHistory() {
    historyList.innerHTML = '';
    if (history.length === 0) {
        historyList.innerHTML = '<div class="empty-history">No history yet</div>';
        return;
    }
    
    history.forEach((item, idx) => {
        const div = document.createElement('div');
        div.className = 'history-item';
        const exprDiv = document.createElement('div');
        exprDiv.className = 'history-expr';
        exprDiv.textContent = item.expr;
        const resDiv = document.createElement('div');
        resDiv.className = 'history-res';
        resDiv.textContent = item.res;
        div.appendChild(exprDiv);
        div.appendChild(resDiv);
        div.addEventListener('click', () => {
            playClickSound();
            currentValue = String(item.res);
            expression = '';
            resultMode = false;
            updateScreen();
            closeHistoryDrawer();
        });
        historyList.appendChild(div);
    });
}

function openHistoryDrawer() {
    historyDrawer.classList.add('open');
    renderHistory();
}

function closeHistoryDrawer() {
    historyDrawer.classList.remove('open');
}

// Add history result
function addHistoryItem(expr, res) {
    history.unshift({ expr, res });
    if (history.length > 50) history.pop(); // Cap history limit
    localStorage.setItem('calc-history', JSON.stringify(history));
    renderHistory();
}

// Interactive button parser routing
function handleInput(type, val) {
    playClickSound();
    
    // Reset output display if evaluating on fresh result
    if (resultMode && type !== 'op' && type !== 'action') {
        currentValue = '';
        expression = '';
        resultMode = false;
    }

    switch (type) {
        case 'num':
            if (currentValue === '0' && val !== '.') {
                currentValue = val;
            } else if (val === '.' && currentValue.includes('.')) {
                // Prevent multi decimals
                return;
            } else {
                currentValue += val;
            }
            break;
            
        case 'op':
            if (resultMode) {
                expression = currentValue + ' ' + val + ' ';
                currentValue = '0';
                resultMode = false;
            } else {
                if (currentValue !== '') {
                    expression += currentValue + ' ' + val + ' ';
                    currentValue = '0';
                } else if (expression !== '') {
                    // Overwrite trailing operational symbol if operator double-clicked
                    const trimmed = expression.trim();
                    const lastChar = trimmed[trimmed.length - 1];
                    if (['+', '-', '*', '/', '^', '%'].includes(lastChar)) {
                        expression = trimmed.substring(0, trimmed.length - 1) + val + ' ';
                    } else {
                        expression += ' ' + val + ' ';
                    }
                }
            }
            break;
            
        case 'action':
            switch (val) {
                case 'clear':
                    expression = '';
                    currentValue = '0';
                    resultMode = false;
                    break;
                    
                case 'backspace':
                    if (resultMode) {
                        expression = '';
                        resultMode = false;
                    } else if (currentValue.length > 1) {
                        currentValue = currentValue.slice(0, -1);
                    } else {
                        currentValue = '0';
                    }
                    break;
                    
                case 'negate':
                    if (currentValue !== '0' && currentValue !== '') {
                        if (resultMode) {
                            expression = '';
                            resultMode = false;
                        }
                        if (currentValue.startsWith('-')) {
                            currentValue = currentValue.substring(1);
                        } else {
                            currentValue = '-' + currentValue;
                        }
                    }
                    break;
                    
                case 'sin':
                case 'cos':
                case 'tan':
                case 'asin':
                case 'acos':
                case 'atan':
                case 'log':
                case 'ln':
                case 'sqrt':
                case 'cbrt':
                    if (resultMode) {
                        expression = val + '(' + currentValue + ')';
                        currentValue = '0';
                        resultMode = false;
                    } else {
                        if (currentValue === '0' || currentValue === '') {
                            expression += val + '(';
                        } else {
                            expression += currentValue + ' * ' + val + '(';
                            currentValue = '0';
                        }
                    }
                    break;
                    
                case 'pow-2':
                    if (resultMode) {
                        expression = currentValue + '^2 ';
                        currentValue = '';
                        resultMode = false;
                    } else if (currentValue !== '') {
                        expression += currentValue + '^2 ';
                        currentValue = '';
                    } else if (expression !== '') {
                        expression += '^2 ';
                    }
                    break;
                    
                case 'pow-y':
                    if (resultMode) {
                        expression = currentValue + '^';
                        currentValue = '0';
                        resultMode = false;
                    } else if (currentValue !== '') {
                        expression += currentValue + '^';
                        currentValue = '0';
                    } else if (expression !== '') {
                        expression += '^';
                    }
                    break;
                    
                case 'fact':
                    if (resultMode) {
                        expression = currentValue + '! ';
                        currentValue = '';
                        resultMode = false;
                    } else if (currentValue !== '') {
                        expression += currentValue + '! ';
                        currentValue = '';
                    }
                    break;
                    
                case 'exp':
                    if (resultMode) {
                        expression = '';
                        resultMode = false;
                    }
                    if (currentValue !== '') {
                        currentValue += 'e';
                    }
                    break;
                    
                case 'mod':
                    if (resultMode) {
                        expression = currentValue + ' mod ';
                        currentValue = '0';
                        resultMode = false;
                    } else if (currentValue !== '') {
                        expression += currentValue + ' mod ';
                        currentValue = '0';
                    }
                    break;
                    
                case 'equals':
                    let finalExpr = expression + currentValue;
                    if (finalExpr.trim() === '') return;
                    
                    // Close open parenthesis automatically if user forgot
                    const openParens = (finalExpr.match(/\(/g) || []).length;
                    const closeParens = (finalExpr.match(/\)/g) || []).length;
                    if (openParens > closeParens) {
                        finalExpr += ')'.repeat(openParens - closeParens);
                    }
                    
                    const res = evaluateExpression(finalExpr);
                    
                    if (typeof res === 'number') {
                        addHistoryItem(finalExpr, res);
                        currentValue = String(res);
                        expression = finalExpr + ' =';
                        resultMode = true;
                    } else {
                        // Display error messages safely
                        currentValue = res; 
                        expression = finalExpr + ' =';
                        resultMode = true;
                    }
                    break;
            }
            break;
            
        case 'constant':
            if (currentValue === '0' || currentValue === '') {
                currentValue = val === 'Math.PI' ? 'π' : 'e';
            } else {
                expression += currentValue + ' * ';
                currentValue = val === 'Math.PI' ? 'π' : 'e';
            }
            break;
    }
    
    updateScreen();
}

// Keyboard Mapping Handlers
function setupKeyboardListeners() {
    window.addEventListener('keydown', (e) => {
        let key = e.key;
        let btn = null;
        
        // Number matching
        if (/\d/.test(key)) {
            handleInput('num', key);
            btn = document.querySelector(`.num-key[data-val="${key}"]`);
        }
        // Decimals
        else if (key === '.' || key === ',') {
            handleInput('num', '.');
            btn = document.querySelector('.num-key[data-val="."]');
        }
        // Basic operators
        else if (key === '+') {
            handleInput('op', '+');
            btn = document.getElementById('key-add');
        }
        else if (key === '-') {
            handleInput('op', '-');
            btn = document.getElementById('key-subtract');
        }
        else if (key === '*') {
            handleInput('op', '×');
            btn = document.getElementById('key-multiply');
        }
        else if (key === '/') {
            e.preventDefault();
            handleInput('op', '÷');
            btn = document.getElementById('key-divide');
        }
        // Actions
        else if (key === 'Enter' || key === '=') {
            handleInput('action', 'equals');
            btn = document.getElementById('key-equals');
        }
        else if (key === 'Backspace') {
            handleInput('action', 'backspace');
            btn = document.getElementById('key-backspace');
        }
        else if (key === 'Escape') {
            handleInput('action', 'clear');
            btn = document.getElementById('key-clear');
        }
        else if (key === '(' || key === ')') {
            handleInput('num', key);
            btn = document.querySelector(`[data-val="${key}"]`);
        }
        else if (key === '%') {
            handleInput('num', '%');
            btn = document.querySelector('[data-val="%"]');
        }
        
        // Add animated click-flash state to physical button
        if (btn) {
            btn.classList.add('keyboard-active');
            setTimeout(() => btn.classList.remove('keyboard-active'), 100);
        }
    });
}

// Setup click handlers for markup keys
function setupDOMListeners() {
    // Dynamic mapping of button datasets
    document.querySelectorAll('.key').forEach(button => {
        button.addEventListener('click', () => {
            const val = button.getAttribute('data-val');
            const op = button.getAttribute('data-op');
            const action = button.getAttribute('data-action');
            
            if (val) {
                if (button.classList.contains('math-constant')) {
                    handleInput('constant', val);
                } else {
                    handleInput('num', val);
                }
            } else if (op) {
                // Convert symbols to visual operators for display formatting
                let symbol = op;
                if (op === '*') symbol = '×';
                if (op === '/') symbol = '÷';
                if (op === '-') symbol = '−';
                handleInput('op', symbol);
            } else if (action) {
                handleInput('action', action);
            }
        });
    });

    // Theme toggler click event
    themeToggle.addEventListener('click', () => {
        theme = theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('calc-theme', theme);
        applyTheme();
        playClickSound();
    });

    // Audio toggler click event
    audioToggle.addEventListener('click', () => {
        muted = !muted;
        localStorage.setItem('calc-muted', muted);
        applyAudioSetting();
        playClickSound();
    });

    // History drawer togglers
    historyToggle.addEventListener('click', () => {
        playClickSound();
        if (historyDrawer.classList.contains('open')) {
            closeHistoryDrawer();
        } else {
            openHistoryDrawer();
        }
    });
    
    closeHistory.addEventListener('click', () => {
        playClickSound();
        closeHistoryDrawer();
    });
    
    clearHistory.addEventListener('click', () => {
        playClickSound();
        history = [];
        localStorage.removeItem('calc-history');
        renderHistory();
    });

    // Mode switching tabs setup
    modeTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            mode = tab.getAttribute('data-mode');
            localStorage.setItem('calc-mode', mode);
            applyMode();
            playClickSound();
        });
    });
}

// Initial App Bootstrapping
function initializeApp() {
    applyTheme();
    applyAudioSetting();
    applyMode();
    setupKeyboardListeners();
    setupDOMListeners();
    updateScreen();
}

// Start app
initializeApp();
