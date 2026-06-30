const player = document.getElementById("player");
const area = document.getElementById("arena");
const scoreDisplay = document.getElementById("score");
const comboDisplay = document.getElementById("combo");
const hullPipsEl = document.getElementById("hull-pips");
const startScreen = document.getElementById("start-screen");
const gameoverScreen = document.getElementById("gameover-screen");
const finalScoreEl = document.getElementById("final-score");
const btnStart = document.getElementById("btn-start");
const btnRestart = document.getElementById("btn-restart");

let posX, posY, velX, velY, angle;
let score, hull, comboCount, comboTimer;
let podeAtirar = true;
let rodando = false;
let invincivel = false;
let invincivelTime = 0;

const velocidadeRot = 4.2;
const thrust = 0.32;
const atrito = 0.985;
const velMax = 9;
const MAX_HULL = 3;
const COMBO_WINDOW = 1.4; // segundos para manter o combo

const teclas = {};
const lasers = [];
const asteroides = [];

document.addEventListener("keydown", e => {
    teclas[e.key.toLowerCase()] = true;
    if (e.key === " " && podeAtirar && rodando) {
        e.preventDefault();
        atirar();
        podeAtirar = false;
    }
});

document.addEventListener("keyup", e => {
    teclas[e.key.toLowerCase()] = false;
    if (e.key === " ") podeAtirar = true;
});

function atirar() {
    const laser = document.createElement("div");
    laser.classList.add("laser");

    const rad = angle * Math.PI / 180;
    const startX = posX + 17 + Math.cos(rad) * 20;
    const startY = posY + 17 + Math.sin(rad) * 20;

    laser.style.left = startX + "px";
    laser.style.top = startY + "px";
    laser.dataset.vx = Math.cos(rad) * 12;
    laser.dataset.vy = Math.sin(rad) * 12;

    area.appendChild(laser);
    lasers.push(laser);
}

function criarAsteroide(tamanho = 50, x = null, y = null) {
    const ast = document.createElement("div");
    ast.classList.add("asteroid");
    ast.classList.add("variant-" + (1 + Math.floor(Math.random() * 3)));
    ast.style.width = tamanho + "px";
    ast.style.height = tamanho + "px";

    if (x === null) x = Math.random() * (area.clientWidth - tamanho);
    if (y === null) y = -tamanho;

    ast.style.left = x + "px";
    ast.style.top = y + "px";

    ast.dataset.vx = (Math.random() - 0.5) * 3.4;
    ast.dataset.vy = (Math.random() - 0.5) * 3.4;
    ast.dataset.size = tamanho;
    ast.dataset.rot = (Math.random() - 0.5) * 2;
    ast.dataset.rotAcc = 0;

    area.appendChild(ast);
    asteroides.push(ast);
}

function gerarFaiscas(x, y, qtd, cor) {
    for (let i = 0; i < qtd; i++) {
        const p = document.createElement("div");
        p.classList.add("spark");
        const tam = Math.random() * 4 + 2;
        p.style.width = tam + "px";
        p.style.height = tam + "px";
        p.style.background = cor;
        p.style.boxShadow = `0 0 6px ${cor}`;
        p.style.left = x + "px";
        p.style.top = y + "px";
        area.appendChild(p);

        const ang = Math.random() * Math.PI * 2;
        const spd = Math.random() * 4 + 1;
        const vx = Math.cos(ang) * spd;
        const vy = Math.sin(ang) * spd;
        let vida = 28;

        const mover = setInterval(() => {
            const px = parseFloat(p.style.left) + vx;
            const py = parseFloat(p.style.top) + vy;
            p.style.left = px + "px";
            p.style.top = py + "px";
            vida--;
            p.style.opacity = vida / 28;
            if (vida <= 0) {
                clearInterval(mover);
                p.remove();
            }
        }, 16);
    }
}

function checarColisao(a, b) {
    const r1 = a.getBoundingClientRect();
    const r2 = b.getBoundingClientRect();
    return !(r1.right < r2.left || r1.left > r2.right ||
             r1.bottom < r2.top || r1.top > r2.bottom);
}

function atualizarHUD() {
    scoreDisplay.textContent = score;
    comboDisplay.textContent = "x" + comboCount;
    const pips = hullPipsEl.querySelectorAll(".pip");
    pips.forEach((pip, i) => {
        pip.classList.toggle("lost", i >= hull);
    });
}

function atualizar() {
    if (!rodando) return;

    const larg = area.clientWidth;
    const alt = area.clientHeight;

    if (teclas["arrowleft"] || teclas["a"]) angle -= velocidadeRot;
    if (teclas["arrowright"] || teclas["d"]) angle += velocidadeRot;

    const acelerando = teclas["arrowup"] || teclas["w"];
    if (acelerando) {
        const rad = angle * Math.PI / 180;
        velX += Math.cos(rad) * thrust;
        velY += Math.sin(rad) * thrust;
        player.classList.add("thrusting");
    } else {
        player.classList.remove("thrusting");
    }

    const vel = Math.hypot(velX, velY);
    if (vel > velMax) {
        velX = (velX / vel) * velMax;
        velY = (velY / vel) * velMax;
    }

    velX *= atrito;
    velY *= atrito;

    posX += velX;
    posY += velY;

    if (posX < 0) posX = larg;
    if (posX > larg) posX = 0;
    if (posY < 0) posY = alt;
    if (posY > alt) posY = 0;

    player.style.left = (posX - 17) + "px";
    player.style.top = (posY - 17) + "px";
    player.style.transform = `rotate(${angle + 90}deg)`;

    if (invincivel) {
        invincivelTime -= 1 / 60;
        player.classList.toggle("invincible", Math.floor(invincivelTime * 8) % 2 === 0);
        if (invincivelTime <= 0) {
            invincivel = false;
            player.classList.remove("invincible");
        }
    }

    if (comboTimer > 0) {
        comboTimer -= 1 / 60;
        if (comboTimer <= 0) {
            comboCount = 1;
            atualizarHUD();
        }
    }

    for (let i = lasers.length - 1; i >= 0; i--) {
        const l = lasers[i];
        let lx = parseFloat(l.style.left);
        let ly = parseFloat(l.style.top);
        lx += parseFloat(l.dataset.vx);
        ly += parseFloat(l.dataset.vy);

        l.style.left = lx + "px";
        l.style.top = ly + "px";

        if (lx < 0 || lx > larg || ly < 0 || ly > alt) {
            l.remove();
            lasers.splice(i, 1);
        }
    }

    // Spawn raro de novos asteroides — começo bem tranquilo
    if (Math.random() < 0.007 && asteroides.length < 10) {
        criarAsteroide(50);
    }

    for (let i = asteroides.length - 1; i >= 0; i--) {
        const a = asteroides[i];
        let ax = parseFloat(a.style.left);
        let ay = parseFloat(a.style.top);

        ax += parseFloat(a.dataset.vx);
        ay += parseFloat(a.dataset.vy);

        if (ax < -50) ax = larg;
        if (ax > larg + 50) ax = -50;
        if (ay < -50) ay = alt;
        if (ay > alt + 50) ay = -50;

        a.style.left = ax + "px";
        a.style.top = ay + "px";

        const rotAcc = parseFloat(a.dataset.rotAcc) + parseFloat(a.dataset.rot);
        a.dataset.rotAcc = rotAcc;
        a.style.transform = `rotate(${rotAcc}deg)`;

        if (!invincivel && checarColisao(player, a)) {
            gerarFaiscas(posX, posY, 18, "#ff4dd8");
            player.classList.add("hit");
            setTimeout(() => player.classList.remove("hit"), 200);

            hull--;
            comboCount = 1;
            atualizarHUD();

            if (hull <= 0) {
                fimDeJogo();
                return;
            } else {
                posX = larg / 2;
                posY = alt / 2;
                velX = velY = 0;
                invincivel = true;
                invincivelTime = 2;
            }
        }

        for (let j = lasers.length - 1; j >= 0; j--) {
            const l = lasers[j];
            if (checarColisao(l, a)) {
                const size = parseFloat(a.dataset.size);
                const x = parseFloat(a.style.left);
                const y = parseFloat(a.style.top);

                gerarFaiscas(x + size / 2, y + size / 2, 10, "#4dfff0");

                a.remove();
                asteroides.splice(i, 1);
                l.remove();
                lasers.splice(j, 1);

                const base = size > 40 ? 20 : size > 20 ? 50 : 100;
                comboCount = Math.min(9, comboCount + 1);
                comboTimer = COMBO_WINDOW;
                score += base * comboCount;
                atualizarHUD();

                if (size > 30) {
                    criarAsteroide(size * 0.6, x, y);
                    criarAsteroide(size * 0.6, x, y);
                } else if (size > 15) {
                    criarAsteroide(size * 0.6, x, y);
                }

                if (score > 0 && score % 1200 === 0 && hull < MAX_HULL) {
                    hull++;
                    atualizarHUD();
                    gerarFaiscas(posX, posY, 12, "#ffb84d");
                }
                break;
            }
        }
    }

    requestAnimationFrame(atualizar);
}

function limparTudo() {
    lasers.forEach(l => l.remove());
    asteroides.forEach(a => a.remove());
    lasers.length = 0;
    asteroides.length = 0;
}

function fimDeJogo() {
    rodando = false;
    finalScoreEl.textContent = score;
    gameoverScreen.classList.remove("hidden");
}

function iniciarJogo() {
    startScreen.classList.add("hidden");
    gameoverScreen.classList.add("hidden");
    limparTudo();

    posX = area.clientWidth / 2;
    posY = area.clientHeight / 2;
    velX = 0;
    velY = 0;
    angle = -90;

    score = 0;
    hull = MAX_HULL;
    comboCount = 1;
    comboTimer = 0;
    invincivel = false;
    player.classList.remove("invincible", "hit", "thrusting");

    atualizarHUD();

    for (let i = 0; i < 3; i++) criarAsteroide(50);

    rodando = true;
    requestAnimationFrame(atualizar);
}

btnStart.addEventListener("click", iniciarJogo);
btnRestart.addEventListener("click", iniciarJogo);