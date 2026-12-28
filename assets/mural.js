// Mural infinito: todas as fotos em preto e branco, a cor aparece perto do cursor.
import { foco, aproximar } from "./zoom.js";

const tela = document.querySelector("#mural");
const ctx = tela.getContext("2d", { alpha: false });
const parado = matchMedia("(prefers-reduced-motion: reduce)");
const temMouse = matchMedia("(hover: hover)");
const fotos = JSON.parse(document.querySelector("#mural-dados").textContent);

let L = 0, A = 0, larg = 0, vao = 0, colunas = [];
let x = -40, y = -60, vx = 0, vy = 0;
let alvo = null, sobreFoto = false, calma = 1, visivel = true, quadro = 0, antes = 0, rolou = -1e4;

function montar() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  L = tela.clientWidth; A = tela.clientHeight;
  tela.width = L * dpr; tela.height = A * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingQuality = "high";
  vao = L < 600 ? 6 : 10;
  larg = Math.max(150, Math.min(330, L / (L < 600 ? 2.4 : 5.2)));
  const n = Math.max(6, Math.ceil(L / (larg + vao)) + 1);
  colunas = Array.from({ length: n }, () => ({ itens: [], alto: 0 }));
  // cada coluna recebe fotos suficientes para nunca repetir dentro da tela
  let i = 0;
  const minimo = A + larg * 2;
  while (i < fotos.length || colunas.some((c) => c.alto < minimo)) {
    const c = colunas.reduce((a, b) => (b.alto < a.alto ? b : a));
    const f = fotos[i % fotos.length];
    const h = larg / f.r;
    c.itens.push({ f, y: c.alto, h, cor: 0, perto: 0, z: foco() });
    c.alto += h + vao;
    i++;
  }
}

// avisa a abertura quando as fotos que já se veem estão prontas
const raiz = document.documentElement;
const fase = (nome) => raiz.classList.contains(nome);
const primeiras = new Set();
let folga = 0; // quantas podem faltar: elas entram suaves depois
function chegou(f) {
  if (!primeiras.delete(f) || primeiras.size > folga || raiz.dataset.mural) return;
  raiz.dataset.mural = "pronto";
  dispatchEvent(new Event("mural-pronto"));
}

// a versão cinza é feita uma vez por foto, com mistura de cor (funciona em todos os navegadores)
function carregar(f) {
  const img = new Image();
  img.fetchPriority = primeiras.has(f) ? "high" : "low";
  img.onerror = () => chegou(f);
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = "color";
    g.fillStyle = "#808080";
    g.fillRect(0, 0, c.width, c.height);
    f.cinza = c; f.img = img; f.nasceu = fase("com-abertura") && !fase("abertura-abre") ? -Infinity : performance.now();
    pedir();
    chegou(f);
  };
  img.src = larg * Math.min(devicePixelRatio || 1, 2) > 480 ? f.src.replace("mural/", "mural/d/") : f.src; // telas grandes e nítidas
}

// passado um instante com o cursor em cima, entra a versão grande: de perto a foto continua nítida
function nitida(f) {
  if (f.pedida || navigator.connection?.saveData) return;
  f.pedida = true;
  const g = new Image();
  g.src = f.src.replace("mural/", "mural/g/");
  g.decode().then(() => { f.grande = g; f.chegou = performance.now(); }, () => {});
}

// pausar: o mural para e o foco de cor fica onde está
let pausado = false, tempoLuz = 0;
const pausa = document.querySelector("[data-pausa]");
pausa.hidden = parado.matches;
pausa.addEventListener("click", () => {
  pausado = !pausado; vx = vy = 0;
  pausa.classList.toggle("pausado", pausado);
  pausa.lastElementChild.textContent = pausado ? "Continuar" : "Pausar";
  pedir();
});

const mod = (a, b) => ((a % b) + b) % b;

function visitar(fn) {
  const passo = larg + vao, total = passo * colunas.length;
  colunas.forEach((c, i) => {
    const cx = mod(i * passo + x, total) - passo;
    if (cx > L) return;
    const dy = y * (i % 2 ? 1 : 0.8) + i * 97;
    for (const it of c.itens) {
      const cy = mod(it.y + dy + it.h, c.alto) - it.h;
      if (cy < A && cy + it.h > 0) fn(it, cx, cy);
    }
  });
}

// com o mouse em cima, a moldura vem um pouco à frente e a foto vai se aproximando (zoom.js)
function pintar(it, cx, cy, t) {
  const { img, cinza, surge, grande } = it.f, p = it.perto;
  const w = larg + vao * p, h = it.h + vao * p; // cresce metade do vão para cada lado
  const escala = Math.max(w / cinza.width, h / cinza.height) * (1 + it.z.zoom);
  const fx = w / escala / cinza.width, fy = h / escala / cinza.height; // que parte da foto se vê
  const por = (fonte, alfa) => {
    ctx.globalAlpha = alfa;
    ctx.drawImage(fonte, (1 - fx) * it.z.ox * fonte.width, (1 - fy) * it.z.oy * fonte.height, fx * fonte.width, fy * fonte.height, cx - (w - larg) / 2, cy - (h - it.h) / 2, w, h);
  };
  por(cinza, surge * (0.74 + 0.26 * it.cor));
  if (it.cor > 0.01) por(img, surge * it.cor);
  if (grande && p) por(grande, surge * it.cor * Math.min(1, (t - it.f.chegou) / 300));
}

function desenhar(t) {
  quadro = 0;
  if (t - rolou < 140 && !pega) { antes = t; if (visivel && !parado.matches) pedir(); return; } // enquanto a página rola, o mural espera
  const dt = Math.min(50, t - antes || 16); antes = t;
  if (!pausado) tempoLuz += dt;
  if (!pega && pausado) { const k = Math.exp(-dt / 270); vx *= k; vy *= k; x += vx * dt; y += vy * dt; }
  else if (!pega && !parado.matches) {
    // com o cursor numa foto, o mural quase para; vindo de um impulso, freia por igual, sem tropeçar em cada foto
    calma += ((sobreFoto ? 0.18 : 1) - calma) * (1 - Math.exp(-dt / 400));
    const freio = 1 - Math.exp(-dt / 550);
    vx += (-0.012 * calma - vx) * freio; vy += (-0.02 * calma - vy) * freio;
    x += vx * dt; y += vy * dt;
  }
  // sem mouse, um foco de cor passeia sozinho pelo mural
  const luz = alvo || (parado.matches || temMouse.matches ? { x: L * 0.68, y: A * 0.42 } :
    { x: L * (0.5 + 0.35 * Math.sin(tempoLuz / 3100)), y: A * (0.36 + 0.2 * Math.cos(tempoLuz / 2300)) });
  const raio = Math.max(170, L * 0.16);
  const semCor = fase("com-abertura") && !fase("abertura-cor"); // a cor chega depois que a cortina abre
  // o zoom só começa com o mural calmo: arrastando ou no impulso, nenhuma foto cresce nem carrega a versão grande
  const correndo = !!pega && pega.andou > 6 || Math.hypot(vx, vy) > 0.07;
  const olha = temMouse.matches && !parado.matches && !semCor && !correndo ? alvo : null;
  const rumo = (ms) => 1 - Math.exp(-dt / ms);
  const naFrente = [];
  sobreFoto = false;
  ctx.clearRect(0, 0, L, A);
  visitar((it, cx, cy) => {
    const f = it.f;
    if (!f.cinza) return;
    f.surge = parado.matches ? 1 : Math.min(1, Math.max(0, t - f.nasceu) / 900);
    const px = Math.max(cx, Math.min(luz.x, cx + larg)), py = Math.max(cy, Math.min(luz.y, cy + it.h));
    const quer = semCor ? 0 : Math.max(0, 1 - Math.hypot(luz.x - px, luz.y - py) / raio) ** 1.6;
    it.cor += (quer - it.cor) * (parado.matches ? 1 : 1 - Math.exp(-dt / 160));
    const dentro = !!olha && olha.x >= cx && olha.x <= cx + larg && olha.y >= cy && olha.y <= cy + it.h;
    if (dentro) { sobreFoto = true; if (it.z.zoom > 0.025) nitida(f); }
    if (dentro || it.z.zoom) aproximar(it.z, dentro, dentro && (olha.x - cx) / larg, dentro && (olha.y - cy) / it.h, larg, dt / 1000);
    it.perto += (dentro - it.perto) * rumo(dentro ? 190 : 320);
    if (it.perto < 0.002 && !it.z.zoom) { it.perto = 0; pintar(it, cx, cy, t); } else naFrente.push([it, cx, cy]);
  });
  naFrente.sort((a, b) => a[0].perto - b[0].perto).forEach((p) => pintar(...p, t));
  ctx.globalAlpha = 1;
  if (visivel && !parado.matches) pedir();
}
function pedir() { if (!quadro) quadro = requestAnimationFrame(desenhar); }

function fotoEm(px, py) {
  let achou = null;
  visitar((it, cx, cy) => { if (px >= cx && px <= cx + larg && py >= cy && py <= cy + it.h) achou = it.f; });
  return achou;
}

let pega = null;
tela.addEventListener("pointerdown", (e) => {
  if (e.button) return;
  pega = { x: e.clientX, y: e.clientY, andou: 0, rastro: [] }; vx = vy = 0;
  if (e.pointerType === "mouse") tela.setPointerCapture(e.pointerId);
});
tela.addEventListener("pointermove", (e) => {
  const r = tela.getBoundingClientRect();
  alvo = { x: e.clientX - r.left, y: e.clientY - r.top };
  if (pega && e.pointerType === "mouse" && !e.buttons) soltar(e); // o botão foi solto fora da janela
  if (pega) {
    const dx = e.clientX - pega.x, dy = e.clientY - pega.y, agora = performance.now();
    x += dx; y += dy;
    pega.rastro.push([agora, dx, dy]);
    while (agora - pega.rastro[0][0] > 90) pega.rastro.shift();
    pega.andou += Math.hypot(dx, dy); pega.x = e.clientX; pega.y = e.clientY;
    tela.classList.toggle("arrastando", pega.andou > 6);
  } else tela.classList.toggle("sobre-foto", !!fotoEm(alvo.x, alvo.y));
  pedir();
});
tela.addEventListener("pointerup", (e) => {
  if (pega && pega.andou <= 6) {
    const r = tela.getBoundingClientRect();
    const f = fotoEm(e.clientX - r.left, e.clientY - r.top);
    if (f) location.href = f.href;
  }
  soltar(e);
});
// a velocidade ao soltar é a média do último instante da mão; se ela já tinha parado, o mural não dispara
function impulso() {
  const agora = performance.now(), r = pega.rastro.filter(([t]) => agora - t < 90);
  if (pega.andou <= 6 || r.length < 2) { vx = vy = 0; return; }
  const dt = Math.max(24, agora - r[0][0]), soma = (i) => r.slice(1).reduce((a, m) => a + m[i], 0) / dt;
  vx = soma(1); vy = soma(2);
  const v = Math.hypot(vx, vy), max = 3; // px por milésimo
  if (v > max) { vx *= max / v; vy *= max / v; }
}
function soltar(e) { if (pega) impulso(); pega = null; tela.classList.remove("arrastando"); if (e.pointerType !== "mouse") alvo = null; }
tela.addEventListener("pointercancel", soltar);
tela.addEventListener("pointerleave", () => { if (!pega) alvo = null; pedir(); });

// rolando rápido chegam vários avisos juntos: vale o último, senão o mural fica parado
new IntersectionObserver((es) => { visivel = es.at(-1).isIntersecting; if (visivel) { antes = performance.now(); pedir(); } }).observe(tela);
// ao rolar, a posição guardada do mouse já não vale: o mural segue no seu ritmo até o mouse se mexer
addEventListener("scroll", () => { rolou = performance.now(); if (!pega) alvo = null; }, { passive: true });
new ResizeObserver(() => { if (tela.clientWidth !== L || tela.clientHeight !== A) { montar(); pedir(); } }).observe(tela);
montar();
visitar((it) => primeiras.add(it.f));
folga = Math.floor(primeiras.size * 0.35);
fotos.forEach(carregar);
