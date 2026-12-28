import { foco, aproximar } from "./zoom.js";

// Em telas de toque não existe "passar o mouse": a capa mais central ganha cor ao rolar.
if (matchMedia("(hover: none)").matches) {
  const olho = new IntersectionObserver(
    (es) => es.forEach((e) => e.target.classList.toggle("em-cor", e.isIntersecting)),
    { rootMargin: "-32% 0px -32% 0px" });
  document.querySelectorAll(".projetos li, .sobre__foto, .sobre__busca li").forEach((li) => olho.observe(li));
}

// Com mouse, a foto vai se aproximando do cursor enquanto ele fica em cima (zoom.js).
if (matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
  const vivas = new Map();
  let mx = 0, my = 0, antes = 0, rolando = 0;
  // passado um instante, entra a versão grande para a foto não perder nitidez
  const nitida = (z) => {
    if (navigator.connection?.saveData) return;
    const g = new Image(), url = z.url;
    g.src = url;
    g.decode().then(() => { z.img.srcset = ""; z.img.src = url; }, () => {});
  };
  const quadro = (agora) => {
    const dt = Math.min(0.05, Math.max(0, agora - antes) / 1000); antes = agora;
    for (const [cartao, z] of vivas) {
      const dentro = !rolando && cartao.matches(":hover"), r = dentro && z.moldura.getBoundingClientRect();
      aproximar(z, dentro, dentro && (mx - r.left) / r.width, dentro && (my - r.top) / r.height, r.width, dt);
      for (const { style } of z.camadas) {
        style.willChange = z.zoom ? "transform" : "";
        style.transformOrigin = `${z.ox * 100}% ${z.oy * 100}%`;
        style.transform = z.zoom ? `scale(${1 + z.zoom})` : "";
      }
      if (z.url && z.zoom > 0.025) { nitida(z); z.url = ""; }
      if (!dentro && !z.zoom) vivas.delete(cartao);
    }
    if (vivas.size) requestAnimationFrame(quadro);
  };
  const olhar = (e) => {
    if (e.pointerType !== "mouse") return;
    mx = e.clientX; my = e.clientY;
    if (!rolando) entrar(e.target);
  };
  const entrar = (alvo) => {
    const cartao = alvo?.closest?.(".projetos a, .sobre__foto, .sobre__busca a, .sala__grade [data-yt], .fotos a");
    if (!cartao || vivas.has(cartao)) return;
    const img = cartao.querySelector("img"), url = cartao.closest(".fotos") ? cartao.href : "";
    vivas.set(cartao, { ...foco(), img, camadas: cartao.querySelectorAll("img"), moldura: cartao.querySelector(".revela, .moldura") || cartao, url: img.src === url ? "" : url });
    if (vivas.size === 1) { antes = performance.now(); requestAnimationFrame(quadro); }
  };
  addEventListener("pointermove", olhar, { passive: true });
  addEventListener("pointerover", olhar, { passive: true });
  // enquanto se rola, as fotos que passam sob o cursor ficam quietas; ao parar, a que ficou embaixo começa
  addEventListener("scroll", () => {
    clearTimeout(rolando);
    rolando = setTimeout(() => { rolando = 0; if (document.querySelector(":hover")) entrar(document.elementFromPoint(mx, my)); }, 160);
  }, { passive: true });
}

// Depois que a página carrega, as fotos seguintes vão chegando sozinhas, poucas por vez: ao rolar já estão lá.
const adiantar = () => {
  const { saveData, effectiveType } = navigator.connection ?? {};
  if (saveData || /2g|3g/.test(effectiveType)) return;
  const fila = [...document.querySelectorAll(".projetos .revela img:first-child, .fotos img")].filter((i) => !i.complete);
  const proxima = () => {
    const i = fila.shift();
    if (!i) return;
    if (i.complete) return proxima();
    i.addEventListener("load", proxima, { once: true }); i.addEventListener("error", proxima, { once: true });
    i.loading = "eager";
  };
  for (let n = 0; n < 3; n++) proxima();
};
if (document.readyState === "complete") setTimeout(adiantar, 600); else addEventListener("load", () => setTimeout(adiantar, 600));

const visor = document.querySelector("#visor");
const palco = visor?.querySelector(".visor__palco");
const titulo = visor?.querySelector("[data-titulo]");
visor?.querySelector("[data-fechar]").addEventListener("click", () => visor.close());

// pular as fotos: leva o foco sem mudar o endereço, que é o das fotos abertas
document.querySelector(".pular--fotos")?.addEventListener("click", (e) => {
  e.preventDefault();
  const fim = document.querySelector("#vizinhos");
  fim.focus({ preventScroll: true }); fim.scrollIntoView({ block: "center" });
});

// ---- galeria ----
const links = [...document.querySelectorAll(".fotos a")];
if (links.length) {
  let atual = -1;
  const suave = !matchMedia("(prefers-reduced-motion: reduce)").matches && document.startViewTransition;
  const mostrar = (i) => {
    atual = (i + links.length) % links.length;
    const img = new Image();
    img.src = links[atual].href;
    img.alt = links[atual].querySelector("img").alt;
    // enquanto a grande não chega, a pequena ocupa o mesmo lugar
    const mini = links[atual].querySelector("img");
    img.width = mini.getAttribute("width"); img.height = mini.getAttribute("height");
    img.style.setProperty("--r", img.width / img.height); img.style.setProperty("--w", `${img.getAttribute("width")}px`);
    if (mini.currentSrc) img.style.backgroundImage = `url("${mini.currentSrc}")`;
    palco.classList.remove("carregando");
    const espera = setTimeout(() => { if (img.isConnected) palco.classList.add("carregando"); }, 350);
    const [conta, anuncio] = titulo.children;
    const pronta = (falhou) => { clearTimeout(espera); if (img.isConnected) palco.classList.remove("carregando"); if (falhou && img.isConnected) conta.textContent = anuncio.textContent = "Esta foto não carregou"; };
    img.onload = () => pronta(false); img.onerror = () => pronta(true);
    palco.replaceChildren(img);
    conta.textContent = `${atual + 1} / ${links.length}`;
    anuncio.textContent = `Foto ${atual + 1} de ${links.length}${/, foto \d+$/.test(img.alt) ? "" : `: ${img.alt}`}`;
    history.replaceState(history.state, "", `#${atual + 1}`);
    for (const d of [1, -1]) new Image().src = links[(atual + d + links.length) % links.length].href;
    return img;
  };
  // a foto aberta ocupa um passo no histórico: "voltar" fecha a foto, sem sair da galeria
  const abrir = async (i) => {
    history.scrollRestoration = "manual";
    history.pushState({ foto: true }, "", `#${i + 1}`);
    const mini = links[i]; // o enlace, e não a imagem: assim a foto sai recortada como se vê
    if (!suave) { mostrar(i); visor.showModal(); return; }
    mini.style.viewTransitionName = "foto";
    document.startViewTransition(async () => {
      mini.style.viewTransitionName = "";
      const img = mostrar(i);
      visor.showModal();
      await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 600))]);
    });
  };
  links.forEach((a, i) => a.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); abrir(i);
  }));
  visor.querySelector("[data-anterior]").addEventListener("click", () => mostrar(atual - 1));
  visor.querySelector("[data-proxima]").addEventListener("click", () => mostrar(atual + 1));
  visor.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") mostrar(atual + 1);
    if (e.key === "ArrowLeft") mostrar(atual - 1);
  });
  // com a foto ampliada, o dedo passeia por ela em vez de trocar de foto
  const ampliada = () => (window.visualViewport?.scale ?? 1) > 1.01;
  window.visualViewport?.addEventListener("resize", () => palco.classList.toggle("ampliada", ampliada()));
  let inicio = null;
  palco.addEventListener("pointerdown", (e) => { inicio = e.isPrimary ? e.clientX : null; });
  palco.addEventListener("pointerup", (e) => {
    if (inicio === null) return;
    const d = e.clientX - inicio; inicio = null;
    if (Math.abs(d) > 45 && !ampliada()) mostrar(atual + (d < 0 ? 1 : -1));
  });
  palco.addEventListener("dragstart", (e) => e.preventDefault());
  visor.addEventListener("close", () => {
    if (history.state?.foto) history.back();
    else history.replaceState(null, "", location.pathname + location.search);
    links[atual]?.scrollIntoView({ block: "center", behavior: "instant" });
    links[atual]?.focus({ preventScroll: true });
  });
  const peloEndereco = () => {
    const n = parseInt(location.hash.slice(1), 10);
    if (n >= 1 && n <= links.length) { mostrar(n - 1); if (!visor.open) visor.showModal(); }
    else { if (visor.open) visor.close(); history.scrollRestoration = "auto"; }
  };
  addEventListener("popstate", peloEndereco);
  peloEndereco();
}
visor?.addEventListener("close", () => palco.replaceChildren());
