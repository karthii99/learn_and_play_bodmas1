/**
 * BODMAS Quest - Interactive Math Puzzle Game
 * Teaches order of operations through engaging gameplay
 */

// ============================================
// GAME CONFIGURATION
// ============================================

const CONFIG = {
    levels: {
        easy: {
            name: 'Easy',
            rounds: 5,
            timer: 90,
            operators: ['+', '-'],
            minNumbers: 3,
            maxNumbers: 4,
            numberRange: { min: 1, max: 20 },
            includeBrackets: false,
            includePowers: false
        },
        medium: {
            name: 'Medium',
            rounds: 7,
            timer: 75,
            operators: ['+', '-', '×', '÷'],
            minNumbers: 3,
            maxNumbers: 5,
            numberRange: { min: 1, max: 15 },
            includeBrackets: false,
            includePowers: false
        },
        hard: {
            name: 'Hard',
            rounds: 10,
            timer: 60,
            operators: ['+', '-', '×', '÷'],
            minNumbers: 4,
            maxNumbers: 6,
            numberRange: { min: 1, max: 12 },
            includeBrackets: true,
            includePowers: false
        }
    },
    scoring: {
        correctStep: 100,
        wrongStep: -50,
        timeBonus: 5,
        streakThresholds: [
            { streak: 3, multiplier: 2 },
            { streak: 5, multiplier: 3 },
            { streak: 8, multiplier: 4 }
        ]
    },
    sounds: {
        enabled: true,
        volume: 0.3
    }
};

// ============================================
// GAME STATE
// ============================================

const GameState = {
    currentScreen: 'menu',
    difficulty: null,
    score: 0,
    round: 1,
    totalRounds: 5,
    timer: 90,
    timerInterval: null,
    streak: 0,
    bestStreak: 0,
    correctAnswers: 0,
    wrongAnswers: 0,
    expression: [],
    originalExpression: [],
    stepNumber: 1,
    isPaused: false,
    isAnimating: false,
    highScores: {
        easy: [],
        medium: [],
        hard: []
    }
};

// ============================================
// DOM ELEMENTS
// ============================================

const Elements = {
    // Screens
    menuScreen: document.getElementById('menu-screen'),
    levelScreen: document.getElementById('level-screen'),
    tutorialScreen: document.getElementById('tutorial-screen'),
    highscoresScreen: document.getElementById('highscores-screen'),
    gameScreen: document.getElementById('game-screen'),
    resultScreen: document.getElementById('result-screen'),
    
    // Menu
    playBtn: document.getElementById('play-btn'),
    tutorialBtn: document.getElementById('tutorial-btn'),
    highscoresBtn: document.getElementById('highscores-btn'),
    
    // Level Select
    levelBackBtn: document.getElementById('level-back-btn'),
    levelCards: document.querySelectorAll('.level-card'),
    
    // Tutorial
    tutorialBackBtn: document.getElementById('tutorial-back-btn'),
    tutorialPlayBtn: document.getElementById('tutorial-play-btn'),
    
    // High Scores
    scoresBackBtn: document.getElementById('scores-back-btn'),
    scoreTabs: document.querySelectorAll('.score-tab'),
    scoresList: document.getElementById('scores-list'),
    
    // Game
    scoreDisplay: document.getElementById('score-display'),
    timerDisplay: document.getElementById('timer-display'),
    roundDisplay: document.getElementById('round-display'),
    totalRoundsDisplay: document.getElementById('total-rounds'),
    streakContainer: document.getElementById('streak-container'),
    streakCount: document.getElementById('streak-count'),
    streakMultiplier: document.getElementById('streak-multiplier'),
    expressionDisplay: document.getElementById('expression-display'),
    feedbackContainer: document.getElementById('feedback-container'),
    stepNumber: document.getElementById('step-number'),
    stepsList: document.getElementById('steps-list'),
    pauseBtn: document.getElementById('pause-btn'),
    
    // Pause Modal
    pauseModal: document.getElementById('pause-modal'),
    pauseScore: document.getElementById('pause-score'),
    pauseRound: document.getElementById('pause-round'),
    resumeBtn: document.getElementById('resume-btn'),
    quitBtn: document.getElementById('quit-btn'),
    
    // Result
    resultTitle: document.getElementById('result-title'),
    resultStars: document.getElementById('result-stars'),
    finalScore: document.getElementById('final-score'),
    accuracy: document.getElementById('accuracy'),
    bestStreakDisplay: document.getElementById('best-streak'),
    timeBonus: document.getElementById('time-bonus'),
    correctBar: document.getElementById('correct-bar'),
    wrongBar: document.getElementById('wrong-bar'),
    correctCount: document.getElementById('correct-count'),
    wrongCount: document.getElementById('wrong-count'),
    newHighscore: document.getElementById('new-highscore'),
    playerName: document.getElementById('player-name'),
    saveScoreBtn: document.getElementById('save-score-btn'),
    playAgainBtn: document.getElementById('play-again-btn'),
    menuBtn: document.getElementById('menu-btn'),
    
    // Effects
    particles: document.getElementById('particles'),
    confettiContainer: document.getElementById('confetti-container')
};

// ============================================
// AUDIO SYSTEM
// ============================================

const AudioSystem = {
    context: null,
    
    init() {
        try {
            this.context = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    },
    
    play(type) {
        if (!CONFIG.sounds.enabled || !this.context) return;
        
        const oscillator = this.context.createOscillator();
        const gainNode = this.context.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.context.destination);
        
        gainNode.gain.value = CONFIG.sounds.volume;
        
        switch (type) {
            case 'correct':
                oscillator.frequency.setValueAtTime(523.25, this.context.currentTime); // C5
                oscillator.frequency.setValueAtTime(659.25, this.context.currentTime + 0.1); // E5
                oscillator.frequency.setValueAtTime(783.99, this.context.currentTime + 0.2); // G5
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.4);
                oscillator.start(this.context.currentTime);
                oscillator.stop(this.context.currentTime + 0.4);
                break;
                
            case 'wrong':
                oscillator.frequency.setValueAtTime(200, this.context.currentTime);
                oscillator.frequency.setValueAtTime(150, this.context.currentTime + 0.15);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.3);
                oscillator.start(this.context.currentTime);
                oscillator.stop(this.context.currentTime + 0.3);
                break;
                
            case 'click':
                oscillator.frequency.setValueAtTime(800, this.context.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.05);
                oscillator.start(this.context.currentTime);
                oscillator.stop(this.context.currentTime + 0.05);
                break;
                
            case 'levelComplete':
                const notes = [523.25, 659.25, 783.99, 1046.50];
                notes.forEach((freq, i) => {
                    const osc = this.context.createOscillator();
                    const gain = this.context.createGain();
                    osc.connect(gain);
                    gain.connect(this.context.destination);
                    gain.gain.value = CONFIG.sounds.volume;
                    osc.frequency.setValueAtTime(freq, this.context.currentTime + i * 0.15);
                    gain.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + i * 0.15 + 0.3);
                    osc.start(this.context.currentTime + i * 0.15);
                    osc.stop(this.context.currentTime + i * 0.15 + 0.3);
                });
                break;
                
            case 'streak':
                oscillator.type = 'triangle';
                oscillator.frequency.setValueAtTime(880, this.context.currentTime);
                oscillator.frequency.setValueAtTime(1100, this.context.currentTime + 0.1);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.2);
                oscillator.start(this.context.currentTime);
                oscillator.stop(this.context.currentTime + 0.2);
                break;
        }
    }
};

// ============================================
// PARTICLE SYSTEM
// ============================================

const ParticleSystem = {
    init() {
        for (let i = 0; i < 30; i++) {
            this.createParticle();
        }
    },
    
    createParticle() {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDuration = (Math.random() * 10 + 10) + 's';
        particle.style.animationDelay = Math.random() * 10 + 's';
        particle.style.opacity = Math.random() * 0.5 + 0.2;
        
        const colors = ['#00d4ff', '#b347ff', '#ff47ab', '#47ff8a'];
        particle.style.background = colors[Math.floor(Math.random() * colors.length)];
        particle.style.width = (Math.random() * 4 + 2) + 'px';
        particle.style.height = particle.style.width;
        
        Elements.particles.appendChild(particle);
    }
};

// ============================================
// CONFETTI SYSTEM
// ============================================

const ConfettiSystem = {
    colors: ['#00d4ff', '#b347ff', '#ff47ab', '#47ff8a', '#ffeb3b', '#ff9447'],
    
    launch(count = 100) {
        for (let i = 0; i < count; i++) {
            setTimeout(() => this.createPiece(), i * 20);
        }
    },
    
    createPiece() {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.left = Math.random() * 100 + '%';
        confetti.style.background = this.colors[Math.floor(Math.random() * this.colors.length)];
        confetti.style.transform = `rotate(${Math.random() * 360}deg)`;
        confetti.style.animationDuration = (Math.random() * 2 + 2) + 's';
        
        const shapes = ['50%', '0'];
        confetti.style.borderRadius = shapes[Math.floor(Math.random() * shapes.length)];
        
        Elements.confettiContainer.appendChild(confetti);
        
        setTimeout(() => confetti.remove(), 3000);
    }
};

// ============================================
// EXPRESSION GENERATOR
// ============================================

const ExpressionGenerator = {
    generate(level) {
        const config = CONFIG.levels[level];
        const numCount = this.randomInt(config.minNumbers, config.maxNumbers);
        let expression = [];
        
        // Generate numbers and operators
        for (let i = 0; i < numCount; i++) {
            // Add number
            let num = this.randomInt(config.numberRange.min, config.numberRange.max);
            expression.push({ type: 'number', value: num });
            
            // Add operator (except after last number)
            if (i < numCount - 1) {
                const op = config.operators[Math.floor(Math.random() * config.operators.length)];
                expression.push({ type: 'operator', value: op });
            }
        }
        
        // Handle division to avoid decimals
        expression = this.fixDivision(expression);
        
        // Add brackets for hard mode
        if (config.includeBrackets && Math.random() > 0.3) {
            expression = this.addBrackets(expression);
        }
        
        return expression;
    },
    
    fixDivision(expression) {
        for (let i = 0; i < expression.length; i++) {
            if (expression[i].type === 'operator' && expression[i].value === '÷') {
                const leftNum = expression[i - 1].value;
                // Find a divisor that gives a whole number
                const divisors = this.getDivisors(leftNum);
                if (divisors.length > 0) {
                    expression[i + 1].value = divisors[Math.floor(Math.random() * divisors.length)];
                } else {
                    // Change to multiplication if no good divisor
                    expression[i].value = '×';
                }
            }
        }
        return expression;
    },
    
    getDivisors(n) {
        const divisors = [];
        for (let i = 1; i <= Math.min(n, 12); i++) {
            if (n % i === 0) divisors.push(i);
        }
        return divisors.filter(d => d > 1);
    },
    
    addBrackets(expression) {
        // Find a good position for brackets
        const opIndices = [];
        for (let i = 0; i < expression.length; i++) {
            if (expression[i].type === 'operator') {
                opIndices.push(i);
            }
        }
        
        if (opIndices.length < 2) return expression;
        
        // Find positions where brackets would change the order
        let bracketStart = -1;
        let bracketEnd = -1;
        
        for (let i = 0; i < opIndices.length - 1; i++) {
            const op1 = expression[opIndices[i]].value;
            const op2 = expression[opIndices[i + 1]].value;
            
            // Add brackets around lower precedence operation followed by higher
            if ((op1 === '+' || op1 === '-') && (op2 === '×' || op2 === '÷')) {
                bracketStart = opIndices[i] - 1;
                bracketEnd = opIndices[i] + 2;
                break;
            }
        }
        
        if (bracketStart >= 0 && bracketEnd < expression.length) {
            expression.splice(bracketEnd, 0, { type: 'bracket', value: ')' });
            expression.splice(bracketStart, 0, { type: 'bracket', value: '(' });
        }
        
        return expression;
    },
    
    randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }
};

// ============================================
// BODMAS SOLVER
// ============================================

const BODMASSolver = {
    // Get priority of operator (higher = should be done first)
    getPriority(op) {
        switch (op) {
            case '×':
            case '÷':
                return 2;
            case '+':
            case '-':
                return 1;
            default:
                return 0;
        }
    },
    
    // Find the correct next operation to perform
    findNextOperation(expression) {
        // First, check for brackets
        let bracketStart = -1;
        let bracketEnd = -1;
        let depth = 0;
        
        for (let i = 0; i < expression.length; i++) {
            if (expression[i].type === 'bracket') {
                if (expression[i].value === '(') {
                    if (depth === 0) bracketStart = i;
                    depth++;
                } else if (expression[i].value === ')') {
                    depth--;
                    if (depth === 0) {
                        bracketEnd = i;
                        break;
                    }
                }
            }
        }
        
        // If we have brackets, find operation inside them
        if (bracketStart !== -1 && bracketEnd !== -1) {
            const innerExpr = expression.slice(bracketStart + 1, bracketEnd);
            const innerOp = this.findOperationInRange(innerExpr);
            if (innerOp !== -1) {
                return bracketStart + 1 + innerOp;
            }
            // If only one number in brackets, the brackets need to be removed
            return -2; // Signal to remove brackets
        }
        
        // No brackets, find highest priority operation (left to right for same priority)
        return this.findOperationInRange(expression);
    },
    
    findOperationInRange(expression) {
        let highestPriority = 0;
        let operationIndex = -1;
        
        for (let i = 0; i < expression.length; i++) {
            if (expression[i].type === 'operator') {
                const priority = this.getPriority(expression[i].value);
                if (priority > highestPriority) {
                    highestPriority = priority;
                    operationIndex = i;
                }
            }
        }
        
        // If highest priority is multiplication/division, find leftmost one
        if (highestPriority === 2) {
            for (let i = 0; i < expression.length; i++) {
                if (expression[i].type === 'operator' && 
                    (expression[i].value === '×' || expression[i].value === '÷')) {
                    return i;
                }
            }
        }
        
        // For addition/subtraction, find leftmost
        if (highestPriority === 1) {
            for (let i = 0; i < expression.length; i++) {
                if (expression[i].type === 'operator' && 
                    (expression[i].value === '+' || expression[i].value === '-')) {
                    return i;
                }
            }
        }
        
        return operationIndex;
    },
    
    // Perform a calculation
    calculate(left, operator, right) {
        switch (operator) {
            case '+': return left + right;
            case '-': return left - right;
            case '×': return left * right;
            case '÷': return Math.floor(left / right);
            default: return 0;
        }
    },
    
    // Get explanation for why an operation should be first
    getExplanation(correctOp, selectedOp) {
        const priority = {
            '×': 'Multiplication',
            '÷': 'Division',
            '+': 'Addition',
            '-': 'Subtraction'
        };
        
        const correctPriority = this.getPriority(correctOp);
        const selectedPriority = this.getPriority(selectedOp);
        
        if (correctPriority > selectedPriority) {
            return `${priority[correctOp]} comes before ${priority[selectedOp]} in BODMAS!`;
        } else if (correctPriority === selectedPriority) {
            return `When operators have equal priority, work left to right!`;
        }
        
        return `Remember: Brackets, Orders, Division/Multiplication, Addition/Subtraction`;
    }
};

// ============================================
// SCREEN MANAGEMENT
// ============================================

const ScreenManager = {
    screens: ['menu', 'level', 'tutorial', 'highscores', 'game', 'result'],
    
    show(screenName) {
        this.screens.forEach(name => {
            const screen = document.getElementById(`${name}-screen`);
            if (screen) {
                screen.classList.remove('active');
            }
        });
        
        const targetScreen = document.getElementById(`${screenName}-screen`);
        if (targetScreen) {
            targetScreen.classList.add('active');
            GameState.currentScreen = screenName;
        }
    }
};

// ============================================
// GAME LOGIC
// ============================================

const Game = {
    start(difficulty) {
        // Reset state
        GameState.difficulty = difficulty;
        GameState.score = 0;
        GameState.round = 1;
        GameState.totalRounds = CONFIG.levels[difficulty].rounds;
        GameState.timer = CONFIG.levels[difficulty].timer;
        GameState.streak = 0;
        GameState.bestStreak = 0;
        GameState.correctAnswers = 0;
        GameState.wrongAnswers = 0;
        GameState.stepNumber = 1;
        GameState.isPaused = false;
        GameState.isAnimating = false;
        
        // Update UI
        this.updateUI();
        Elements.totalRoundsDisplay.textContent = GameState.totalRounds;
        Elements.stepsList.innerHTML = '';
        
        // Show game screen
        ScreenManager.show('game');
        
        // Generate first expression
        this.newRound();
        
        // Start timer
        this.startTimer();
        
        // Init audio on first interaction
        AudioSystem.init();
    },
    
    newRound() {
        // Generate new expression
        GameState.expression = ExpressionGenerator.generate(GameState.difficulty);
        GameState.originalExpression = JSON.parse(JSON.stringify(GameState.expression));
        GameState.stepNumber = 1;
        
        // Clear steps history
        Elements.stepsList.innerHTML = '';
        
        // Render expression
        this.renderExpression();
        
        // Clear feedback
        Elements.feedbackContainer.innerHTML = '';
    },
    
    renderExpression() {
        Elements.expressionDisplay.innerHTML = '';
        Elements.stepNumber.textContent = GameState.stepNumber;
        
        GameState.expression.forEach((element, index) => {
            const el = document.createElement('span');
            el.className = 'expr-element';
            
            switch (element.type) {
                case 'number':
                    el.classList.add('expr-number');
                    el.textContent = element.value;
                    break;
                    
                case 'operator':
                    el.classList.add('expr-operator');
                    el.textContent = element.value;
                    el.dataset.index = index;
                    el.addEventListener('click', () => this.handleOperatorClick(index));
                    break;
                    
                case 'bracket':
                    el.classList.add('expr-bracket');
                    el.textContent = element.value;
                    break;
            }
            
            Elements.expressionDisplay.appendChild(el);
        });
        
        // Highlight correct operator
        this.highlightCorrectOperator();
    },
    
    highlightCorrectOperator() {
        // Remove existing highlights
        document.querySelectorAll('.expr-operator').forEach(op => {
            op.classList.remove('highlight');
        });
    },
    
    handleOperatorClick(index) {
        if (GameState.isAnimating || GameState.isPaused) return;
        
        AudioSystem.play('click');
        
        const correctIndex = BODMASSolver.findNextOperation(GameState.expression);
        
        // Handle bracket removal case
        if (correctIndex === -2) {
            this.removeBrackets();
            return;
        }
        
        const clickedOperator = GameState.expression[index];
        const correctOperator = GameState.expression[correctIndex];
        
        if (index === correctIndex) {
            this.handleCorrect(index);
        } else {
            this.handleWrong(index, correctIndex);
        }
    },
    
    handleCorrect(index) {
        GameState.isAnimating = true;
        AudioSystem.play('correct');
        
        // Update streak
        GameState.streak++;
        if (GameState.streak > GameState.bestStreak) {
            GameState.bestStreak = GameState.streak;
        }
        this.updateStreak();
        
        // Calculate score with multiplier
        const multiplier = this.getStreakMultiplier();
        const points = CONFIG.scoring.correctStep * multiplier;
        GameState.score += points;
        GameState.correctAnswers++;
        
        // Show feedback
        this.showFeedback(`+${points} points!`, 'correct');
        
        // Animate the calculation
        const operator = GameState.expression[index];
        const leftNum = GameState.expression[index - 1];
        const rightNum = GameState.expression[index + 1];
        const result = BODMASSolver.calculate(leftNum.value, operator.value, rightNum.value);
        
        // Add to steps history
        this.addStepToHistory(leftNum.value, operator.value, rightNum.value, result);
        
        // Animate
        const operatorEl = document.querySelector(`[data-index="${index}"]`);
        operatorEl.classList.add('calculating');
        
        setTimeout(() => {
            // Update expression
            GameState.expression.splice(index - 1, 3, { type: 'number', value: result });
            GameState.stepNumber++;
            
            // Check if we need to remove brackets
            this.cleanupBrackets();
            
            // Re-render
            this.renderExpression();
            
            // Check if round is complete
            if (this.isRoundComplete()) {
                this.completeRound();
            }
            
            GameState.isAnimating = false;
        }, 600);
        
        this.updateUI();
    },
    
    handleWrong(clickedIndex, correctIndex) {
        AudioSystem.play('wrong');
        
        // Reset streak
        GameState.streak = 0;
        this.updateStreak();
        
        // Deduct points
        GameState.score = Math.max(0, GameState.score + CONFIG.scoring.wrongStep);
        GameState.wrongAnswers++;
        
        // Get explanation
        const clickedOp = GameState.expression[clickedIndex].value;
        const correctOp = GameState.expression[correctIndex].value;
        const explanation = BODMASSolver.getExplanation(correctOp, clickedOp);
        
        // Show feedback
        this.showFeedback(explanation, 'wrong');
        
        // Animate wrong choice
        const operatorEl = document.querySelector(`[data-index="${clickedIndex}"]`);
        operatorEl.classList.add('wrong-choice');
        
        setTimeout(() => {
            operatorEl.classList.remove('wrong-choice');
            // Highlight correct answer
            const correctEl = document.querySelector(`[data-index="${correctIndex}"]`);
            if (correctEl) {
                correctEl.classList.add('highlight');
            }
        }, 500);
        
        this.updateUI();
    },
    
    removeBrackets() {
        // Find and remove the innermost resolved brackets
        let bracketStart = -1;
        let depth = 0;
        
        for (let i = 0; i < GameState.expression.length; i++) {
            if (GameState.expression[i].type === 'bracket') {
                if (GameState.expression[i].value === '(') {
                    bracketStart = i;
                    depth++;
                } else if (GameState.expression[i].value === ')') {
                    // Check if there's only a number between brackets
                    const inner = GameState.expression.slice(bracketStart + 1, i);
                    if (inner.length === 1 && inner[0].type === 'number') {
                        GameState.expression.splice(i, 1);
                        GameState.expression.splice(bracketStart, 1);
                        this.renderExpression();
                        return;
                    }
                    depth--;
                }
            }
        }
    },
    
    cleanupBrackets() {
        // Remove brackets that only contain a single number
        let changed = true;
        while (changed) {
            changed = false;
            for (let i = 0; i < GameState.expression.length - 2; i++) {
                if (GameState.expression[i].type === 'bracket' && 
                    GameState.expression[i].value === '(' &&
                    GameState.expression[i + 1].type === 'number' &&
                    GameState.expression[i + 2].type === 'bracket' &&
                    GameState.expression[i + 2].value === ')') {
                    GameState.expression.splice(i + 2, 1);
                    GameState.expression.splice(i, 1);
                    changed = true;
                    break;
                }
            }
        }
    },
    
    isRoundComplete() {
        const operators = GameState.expression.filter(e => e.type === 'operator');
        return operators.length === 0;
    },
    
    completeRound() {
        AudioSystem.play('levelComplete');
        ConfettiSystem.launch(30);
        
        const finalAnswer = GameState.expression[0].value;
        this.showFeedback(`Round complete! Answer: ${finalAnswer}`, 'info');
        
        // Check if game is complete
        if (GameState.round >= GameState.totalRounds) {
            setTimeout(() => this.endGame(), 1500);
        } else {
            // Next round
            GameState.round++;
            setTimeout(() => {
                this.newRound();
                this.updateUI();
            }, 1500);
        }
    },
    
    addStepToHistory(left, op, right, result) {
        const stepEl = document.createElement('div');
        stepEl.className = 'step-item';
        stepEl.innerHTML = `
            <span class="step-number">${GameState.stepNumber}</span>
            <span class="step-operation">${left} ${op} ${right}</span>
            <span class="step-arrow">=</span>
            <span class="step-result">${result}</span>
        `;
        Elements.stepsList.appendChild(stepEl);
        Elements.stepsList.scrollTop = Elements.stepsList.scrollHeight;
    },
    
    showFeedback(message, type) {
        Elements.feedbackContainer.innerHTML = `
            <div class="feedback-message ${type}">${message}</div>
        `;
        
        setTimeout(() => {
            const feedback = Elements.feedbackContainer.querySelector('.feedback-message');
            if (feedback) {
                feedback.style.opacity = '0';
            }
        }, 2500);
    },
    
    getStreakMultiplier() {
        let multiplier = 1;
        for (const threshold of CONFIG.scoring.streakThresholds) {
            if (GameState.streak >= threshold.streak) {
                multiplier = threshold.multiplier;
            }
        }
        return multiplier;
    },
    
    updateStreak() {
        Elements.streakCount.textContent = GameState.streak;
        
        const multiplier = this.getStreakMultiplier();
        Elements.streakMultiplier.textContent = `×${multiplier}`;
        
        if (GameState.streak >= 3) {
            Elements.streakContainer.classList.add('active');
            if (GameState.streak === 3 || GameState.streak === 5 || GameState.streak === 8) {
                AudioSystem.play('streak');
            }
        } else {
            Elements.streakContainer.classList.remove('active');
        }
    },
    
    updateUI() {
        Elements.scoreDisplay.textContent = GameState.score;
        Elements.roundDisplay.textContent = GameState.round;
    },
    
    startTimer() {
        this.stopTimer();
        
        GameState.timerInterval = setInterval(() => {
            if (GameState.isPaused) return;
            
            GameState.timer--;
            Elements.timerDisplay.textContent = GameState.timer;
            
            // Timer warnings
            const timerStat = Elements.timerDisplay.closest('.timer-stat');
            if (GameState.timer <= 10) {
                timerStat.classList.add('danger');
                timerStat.classList.remove('warning');
            } else if (GameState.timer <= 20) {
                timerStat.classList.add('warning');
                timerStat.classList.remove('danger');
            } else {
                timerStat.classList.remove('warning', 'danger');
            }
            
            if (GameState.timer <= 0) {
                this.endGame();
            }
        }, 1000);
    },
    
    stopTimer() {
        if (GameState.timerInterval) {
            clearInterval(GameState.timerInterval);
            GameState.timerInterval = null;
        }
    },
    
    pause() {
        GameState.isPaused = true;
        Elements.pauseScore.textContent = GameState.score;
        Elements.pauseRound.textContent = GameState.round;
        Elements.pauseModal.classList.add('active');
    },
    
    resume() {
        GameState.isPaused = false;
        Elements.pauseModal.classList.remove('active');
    },
    
    quit() {
        this.stopTimer();
        Elements.pauseModal.classList.remove('active');
        ScreenManager.show('menu');
    },
    
    endGame() {
        this.stopTimer();
        
        // Calculate time bonus
        const timeBonus = GameState.timer * CONFIG.scoring.timeBonus;
        GameState.score += timeBonus;
        
        // Calculate accuracy
        const totalAnswers = GameState.correctAnswers + GameState.wrongAnswers;
        const accuracy = totalAnswers > 0 
            ? Math.round((GameState.correctAnswers / totalAnswers) * 100) 
            : 0;
        
        // Calculate stars
        const stars = this.calculateStars(accuracy);
        
        // Check for high score
        const isHighScore = HighScores.isHighScore(GameState.difficulty, GameState.score);
        
        // Update result screen
        Elements.resultTitle.textContent = GameState.timer > 0 ? 'Level Complete!' : 'Time\'s Up!';
        Elements.finalScore.textContent = GameState.score;
        Elements.accuracy.textContent = accuracy + '%';
        Elements.bestStreakDisplay.textContent = GameState.bestStreak;
        Elements.timeBonus.textContent = '+' + timeBonus;
        Elements.correctCount.textContent = GameState.correctAnswers;
        Elements.wrongCount.textContent = GameState.wrongAnswers;
        
        // Animate bars
        setTimeout(() => {
            const total = Math.max(GameState.correctAnswers + GameState.wrongAnswers, 1);
            Elements.correctBar.style.width = (GameState.correctAnswers / total * 100) + '%';
            Elements.wrongBar.style.width = (GameState.wrongAnswers / total * 100) + '%';
        }, 300);
        
        // Stars
        const starElements = Elements.resultStars.querySelectorAll('.star');
        starElements.forEach((star, i) => {
            star.classList.remove('earned');
            if (i < stars) {
                setTimeout(() => {
                    star.classList.add('earned');
                }, 500 + i * 300);
            }
        });
        
        // High score
        if (isHighScore) {
            Elements.newHighscore.classList.add('active');
            Elements.playerName.value = '';
        } else {
            Elements.newHighscore.classList.remove('active');
        }
        
        // Show result screen
        ScreenManager.show('result');
        
        // Confetti for good performance
        if (stars >= 2) {
            setTimeout(() => ConfettiSystem.launch(150), 500);
        }
    },
    
    calculateStars(accuracy) {
        if (accuracy >= 90) return 3;
        if (accuracy >= 70) return 2;
        if (accuracy >= 50) return 1;
        return 0;
    }
};

// ============================================
// HIGH SCORES
// ============================================

const HighScores = {
    maxScores: 10,
    
    init() {
        const saved = localStorage.getItem('bodmasHighScores');
        if (saved) {
            GameState.highScores = JSON.parse(saved);
        }
    },
    
    save() {
        localStorage.setItem('bodmasHighScores', JSON.stringify(GameState.highScores));
    },
    
    isHighScore(difficulty, score) {
        const scores = GameState.highScores[difficulty];
        if (scores.length < this.maxScores) return true;
        return score > scores[scores.length - 1].score;
    },
    
    add(difficulty, name, score) {
        GameState.highScores[difficulty].push({ name, score, date: Date.now() });
        GameState.highScores[difficulty].sort((a, b) => b.score - a.score);
        GameState.highScores[difficulty] = GameState.highScores[difficulty].slice(0, this.maxScores);
        this.save();
    },
    
    render(difficulty) {
        const scores = GameState.highScores[difficulty];
        
        if (scores.length === 0) {
            Elements.scoresList.innerHTML = '<div class="no-scores">No scores yet. Be the first!</div>';
            return;
        }
        
        Elements.scoresList.innerHTML = scores.map((entry, index) => {
            let rankClass = '';
            if (index === 0) rankClass = 'gold';
            else if (index === 1) rankClass = 'silver';
            else if (index === 2) rankClass = 'bronze';
            
            return `
                <div class="score-entry">
                    <span class="score-rank ${rankClass}">${index + 1}</span>
                    <span class="score-name">${this.escapeHtml(entry.name)}</span>
                    <span class="score-value">${entry.score}</span>
                </div>
            `;
        }).join('');
    },
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

// ============================================
// EVENT LISTENERS
// ============================================

function initEventListeners() {
    // Menu buttons
    Elements.playBtn.addEventListener('click', () => {
        AudioSystem.play('click');
        ScreenManager.show('level');
    });
    
    Elements.tutorialBtn.addEventListener('click', () => {
        AudioSystem.play('click');
        ScreenManager.show('tutorial');
    });
    
    Elements.highscoresBtn.addEventListener('click', () => {
        AudioSystem.play('click');
        HighScores.render('easy');
        ScreenManager.show('highscores');
    });
    
    // Back buttons
    Elements.levelBackBtn.addEventListener('click', () => {
        AudioSystem.play('click');
        ScreenManager.show('menu');
    });
    
    Elements.tutorialBackBtn.addEventListener('click', () => {
        AudioSystem.play('click');
        ScreenManager.show('menu');
    });
    
    Elements.scoresBackBtn.addEventListener('click', () => {
        AudioSystem.play('click');
        ScreenManager.show('menu');
    });
    
    // Level cards
    Elements.levelCards.forEach(card => {
        card.addEventListener('click', () => {
            AudioSystem.play('click');
            const level = card.dataset.level;
            Game.start(level);
        });
    });
    
    // Tutorial play button
    Elements.tutorialPlayBtn.addEventListener('click', () => {
        AudioSystem.play('click');
        ScreenManager.show('level');
    });
    
    // Score tabs
    Elements.scoreTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            Elements.scoreTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            HighScores.render(tab.dataset.tab);
        });
    });
    
    // Pause/Resume
    Elements.pauseBtn.addEventListener('click', () => {
        AudioSystem.play('click');
        Game.pause();
    });
    
    Elements.resumeBtn.addEventListener('click', () => {
        AudioSystem.play('click');
        Game.resume();
    });
    
    Elements.quitBtn.addEventListener('click', () => {
        AudioSystem.play('click');
        Game.quit();
    });
    
    // Result buttons
    Elements.playAgainBtn.addEventListener('click', () => {
        AudioSystem.play('click');
        Game.start(GameState.difficulty);
    });
    
    Elements.menuBtn.addEventListener('click', () => {
        AudioSystem.play('click');
        ScreenManager.show('menu');
    });
    
    // Save score
    Elements.saveScoreBtn.addEventListener('click', () => {
        const name = Elements.playerName.value.trim() || 'Anonymous';
        HighScores.add(GameState.difficulty, name, GameState.score);
        Elements.newHighscore.classList.remove('active');
        AudioSystem.play('correct');
    });
    
    // Enter key for name input
    Elements.playerName.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            Elements.saveScoreBtn.click();
        }
    });
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (GameState.currentScreen === 'game' && !GameState.isPaused) {
                Game.pause();
            } else if (GameState.isPaused) {
                Game.resume();
            }
        }
    });
}

// ============================================
// INITIALIZATION
// ============================================

function init() {
    ParticleSystem.init();
    HighScores.init();
    initEventListeners();
    ScreenManager.show('menu');
}

// Start when DOM is ready
document.addEventListener('DOMContentLoaded', init);
