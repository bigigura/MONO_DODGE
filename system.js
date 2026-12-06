const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreElement = document.getElementById("score");
const avoidedElement = document.getElementById("combo");
const startScreen = document.getElementById("startScreen");
const resultScreen = document.getElementById("resultScreen");
const finalScoreElement = document.getElementById("finalScore");

const barrageSoundLeadTime = 0.8;
const barrageSound = new Audio("alert.wav");

const laneCount = 3;
const playerXRatio = 0.2;
const obstacleSize = 15;

let width = 0;
let height = 0;
let dpr = 1;
let laneHeight = 0;
let laneTop = 0;

let running = false;
let animationId = 0;
let lastFrame = 0;
let elapsed = 0;
let score = 0;
let avoided = 0;
let playerLane = 1;
let obstacles = [];
let particles = [];
let spawnTimer = 0;
let lastSpawnLane = -1;
let flash = 0;

const obstaclePatterns = [
    {
        events: [
            { time: 0.0, lane: 1, type: "normal" },
            { time: 0.4, lane: 2, type: "normal" },
            { time: 0.8, lane: 0, type: "normal" },
            { time: 1.6, lane: 0, type: "barrage" },
            { time: 2.0, lane: 1, type: "barrage" },
            { time: 2.4, lane: 2, type: "barrage" }
        ]
    },
    {
        events: [
            { time: 0.0, lane: 1, type: "normal" },
            { time: 0.4, lane: 2, type: "normal" },
            { time: 0.8, lane: 0, type: "normal" },
            { time: 1.6, lane: 0, type: "barrage" },
            { time: 2.0, lane: 1, type: "barrage" },
            { time: 2.4, lane: 1, type: "barrage" }
        ]
    },
    {
        events: [
            { time: 0.0, lane: 0, type: "normal" },
            { time: 0.0, lane: 2, type: "normal" },
            { time: 1.0, lane: 0, type: "barrage" },
            { time: 1.0, lane: 1, type: "barrage" },
            { time: 2.2, lane: 1, type: "barrage" },
            { time: 2.2, lane: 2, type: "barrage" },
            { time: 2.6, lane: 1, type: "barrage" },
            { time: 2.6, lane: 0, type: "barrage" }
        ]
    },
    {
        events: [
            { time: 0.0, lane: 0, type: "normal" },
            { time: 0.0, lane: 1, type: "normal" },
            { time: 0.6, lane: 1, type: "normal" },
            { time: 0.6, lane: 2, type: "normal" },
            { time: 1.2, lane: 1, type: "normal" },
            { time: 1.2, lane: 0, type: "normal" }
        ]
    },
    {
        events: [
            { time: 0.0, lane: 0, type: "normal" },
            { time: 0.0, lane: 2, type: "normal" },
            { time: 0.4, lane: 1, type: "normal" },
            { time: 0.8, lane: 0, type: "normal" },
            { time: 0.8, lane: 2, type: "normal" },
            { time: 1.2, lane: 1, type: "normal" }
        ]
    },
    {
        events: [
            { time: 0.0, lane: 0, type: "normal" },
            { time: 0.0, lane: 2, type: "normal" },
            { time: 0.8, lane: 0, type: "normal" },
            { time: 0.8, lane: 2, type: "normal" },
            { time: 1.8, lane: 1, type: "barrage" },
            { time: 1.9, lane: 1, type: "barrage" },
            { time: 2.6, lane: 1, type: "barrage" },
            { time: 2.6, lane: 2, type: "barrage" },
            { time: 3.0, lane: 0, type: "barrage" },
            { time: 3.0, lane: 1, type: "barrage" }
        ]
    },
    {
        events: [
            { time: 0.8, lane: 1, type: "barrage" },
            { time: 0.8, lane: 2, type: "barrage" },
            { time: 0.9, lane: 1, type: "barrage" },
            { time: 0.9, lane: 2, type: "barrage" },
            { time: 1.2, lane: 0, type: "barrage" },
            { time: 1.2, lane: 1, type: "barrage" },
            { time: 1.3, lane: 0, type: "barrage" },
            { time: 1.3, lane: 1, type: "barrage" },
            { time: 1.6, lane: 0, type: "barrage" },
            { time: 1.6, lane: 2, type: "barrage" }
        ]
    },
    {
        events: [
            { time: 0.8, lane: 0, type: "barrage" },
            { time: 0.8, lane: 2, type: "barrage" },
            { time: 1.2, lane: 1, type: "barrage" },
            { time: 1.6, lane: 0, type: "barrage" },
            { time: 1.6, lane: 2, type: "barrage" },
            { time: 2.0, lane: 1, type: "barrage" }
        ]
    },
];


let currentPattern = null;
let patternEventIndex = 0;
let patternElapsed = 0;
let patternWait = 0;
let lastPatternIndex = -1;


function resetPatternSpawner() {
    currentPattern = null;
    patternEventIndex = 0;
    patternElapsed = 0;
    patternWait = 0;
    lastPatternIndex = -1;
}

function updatePatternSpawner(delta) {
    if (!currentPattern) {
        patternWait -= delta;

        if (patternWait <= 0) {
            let index;
            do {
                index = Math.floor(Math.random() * obstaclePatterns.length);
            } while (
                obstaclePatterns.length > 1 &&
                index === lastPatternIndex
            );

            lastPatternIndex = index;
            currentPattern = obstaclePatterns[index];
            patternEventIndex = 0;
            patternElapsed = 0;
            patternSoundPlayed = new Set();
        }
    }

    if (!currentPattern) return;

    patternElapsed += delta;

    for (let i = patternEventIndex; i < currentPattern.events.length; i++) {
        const event = currentPattern.events[i];

        if (
            event.type === "barrage" &&
            !patternSoundPlayed.has(i) &&
            patternElapsed >= event.time - barrageSoundLeadTime
        ) {
            const sound = barrageSound.cloneNode();
            sound.play().catch(() => {});
            patternSoundPlayed.add(i);
        }
    }

    while (
        patternEventIndex < currentPattern.events.length &&
        patternElapsed >= currentPattern.events[patternEventIndex].time
    ) {
        const event = currentPattern.events[patternEventIndex];

        spawnObstacle(event.lane, event.type);

        patternEventIndex++;
    }

    if (patternEventIndex >= currentPattern.events.length) {
        currentPattern = null;
        patternWait = 0.8;
    }
}

function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    width = 1600;
    height = 900;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    laneHeight = Math.min(height * 0.22, 150);
    laneTop = (height - laneHeight * laneCount) / 2;
}

window.addEventListener("resize", resize);
resize();

function laneCenter(lane) {
    return laneTop + laneHeight * lane + laneHeight / 2;
}

function playerX() {
    return Math.max(55, width * playerXRatio);
}

function startGame() {
    cancelAnimationFrame(animationId);

    running = true;
    elapsed = 0;
    score = 0;
    avoided = 0;
    playerLane = 1;
    obstacles = [];
    particles = [];
    spawnTimer = 0.8;
    lastSpawnLane = -1;
    flash = 0;
    lastFrame = performance.now();

    scoreElement.textContent = "0";
    avoidedElement.textContent = "0";

    startScreen.classList.add("hidden");
    resultScreen.classList.add("hidden");

    animationId = requestAnimationFrame(update);
    resetPatternSpawner();
}

function movePlayer(direction) {
    if (!running) return;
    const nextLane = Math.max(0, Math.min(laneCount - 1, playerLane + direction));

    if (nextLane !== playerLane) {
        playerLane = nextLane;
        createParticles(playerX(), laneCenter(playerLane));
    }
}

function spawnObstacle(lane, type = "normal") {
    obstacles.push({
        x: width + obstacleSize * 2,
        lane,
        type,
        speedMultiplier: type === "barrage" ? 3 : 1,
        passed: false,
        rotation: type === "barrage" ? Math.PI * 1.5 : Math.random() * Math.PI
    });
}

function createParticles(x, y) {
    for (let i = 0; i < 7; i++) {
        const angle = Math.PI * 2 * i / 7;
        particles.push({
            x,
            y,
            vx: Math.cos(angle) * 1.8,
            vy: Math.sin(angle) * 1.8,
            life: 1
        });
    }
}

function drawBackground() {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);

    const left = Math.max(25, width * 0.06);
    const right = width - Math.max(25, width * 0.06);

    ctx.lineWidth = 1;
    ctx.strokeStyle = "#222";

    for (let i = 0; i <= laneCount; i++) {
        const y = laneTop + laneHeight * i;
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(right, y);
        ctx.stroke();
    }

    ctx.strokeStyle = "#bbb";
    ctx.setLineDash([3, 8]);
    ctx.beginPath();
    ctx.moveTo(playerX(), laneTop);
    ctx.lineTo(playerX(), laneTop + laneHeight * laneCount);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < laneCount; i++) {
        ctx.strokeStyle = i === playerLane ? "#000" : "#ddd";
        ctx.strokeRect(playerX() - 5, laneCenter(i) - 5, 10, 10);
    }
}

function drawPlayer() {
    const x = playerX();
    const y = laneCenter(playerLane);
    const size = Math.min(18, laneHeight * 0.2);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-size / 2, -size / 2, size, size);
    ctx.strokeRect(-size / 4, -size / 4, size / 2, size / 2);
    ctx.restore();
}

function drawObstacles() {
    obstacles.forEach(obstacle => {
        const x = obstacle.x;
        const y = laneCenter(obstacle.lane);
        const size = obstacleSize;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(obstacle.rotation);

        ctx.fillStyle = obstacle.type === "barrage" ? "red" : "#000";
        ctx.strokeStyle = obstacle.type === "barrage" ? "red" : "#000";
        ctx.lineWidth = 2;

        if (obstacle.type === "barrage") {
            ctx.beginPath();
            ctx.moveTo(0, -size * 1.3);
            ctx.lineTo(size * 1.0, size);
            ctx.lineTo(-size * 1.0, size);
            ctx.closePath();
            ctx.stroke();
        } else {
            ctx.strokeRect(-size, -size, size * 2, size * 2);
            ctx.beginPath();
            ctx.moveTo(-size, -size);
            ctx.lineTo(size, size);
            ctx.moveTo(size, -size);
            ctx.lineTo(-size, size);
            ctx.stroke();
        }

        ctx.restore();
    });
}

function drawParticles(delta) {
    particles.forEach(particle => {
        ctx.globalAlpha = particle.life;
        ctx.strokeStyle = "#000";
        ctx.strokeRect(particle.x - 2, particle.y - 2, 4, 4);
        particle.x += particle.vx * delta * 60;
        particle.y += particle.vy * delta * 60;
        particle.life -= delta * 2.2;
    });

    ctx.globalAlpha = 1;
    particles = particles.filter(particle => particle.life > 0);
}

function updateGame(delta) {
    elapsed += delta;

    const speed = Math.min(600 + elapsed * 9, 800);
    const spawnInterval = Math.max(0.62, 1.15 - elapsed * 0.006);

    updatePatternSpawner(delta);

    obstacles.forEach(obstacle => {
        obstacle.x -= speed * obstacle.speedMultiplier * delta;

        if (!obstacle.passed && obstacle.x < playerX() - 25) {
            obstacle.passed = true;
            avoided++;
            score += 100;
            avoidedElement.textContent = avoided;
        }

        if (
            Math.abs(obstacle.x - playerX()) < obstacleSize + 10 &&
            obstacle.lane === playerLane
        ) {
            endGame();
        }
    });

    obstacles = obstacles.filter(obstacle => obstacle.x > -obstacleSize * 3);

    score += delta * 10;
    scoreElement.textContent = Math.floor(score).toString().padStart(6, "0");

    flash = Math.max(0, flash - delta * 2);
}

function draw() {
    drawBackground();
    drawObstacles();
    drawPlayer();
    drawParticles(1 / 60);
}

function updateFrame(timestamp) {
    if (!running) return;

    const delta = Math.min((timestamp - lastFrame) / 1000, 0.05);
    lastFrame = timestamp;

    updateGame(delta);
    if (!running) return;

    draw();
    animationId = requestAnimationFrame(updateFrame);
}

function update() {
    updateFrame(performance.now());
}

function endGame() {
    if (!running) return;

    running = false;
    cancelAnimationFrame(animationId);
    finalScoreElement.textContent = Math.floor(score).toString().padStart(6, "0");
    resultScreen.classList.remove("hidden");
}

document.addEventListener("keydown", event => {
    if (["ArrowUp", "ArrowDown", " "].includes(event.key)) {
        event.preventDefault();
    }

    if (event.repeat) return;

    if (event.key === "ArrowUp" || event.key.toLowerCase() === "w") {
        movePlayer(-1);
    } else if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") {
        movePlayer(1);
    }
});

document.getElementById("startButton").addEventListener("click", startGame);
document.getElementById("retryButton").addEventListener("click", startGame);

drawBackground();
drawPlayer();
