// Botões por tipo de trabalho: as capas que ficam deslizam até o novo lugar.
const lista = document.querySelector(".projetos"), capas = [...lista.children];
const botoes = [...document.querySelectorAll(".filtros button")];
const calmo = matchMedia("(prefers-reduced-motion: reduce)");
let vez = 0;
// com o armazenamento bloqueado, os filtros funcionam igual, só não são lembrados
const guardar = (tipo) => { try { sessionStorage.setItem("filtro", tipo); } catch {} };
const lembrar = () => { try { return sessionStorage.getItem("filtro"); } catch { return null; } };

const aplicar = (tipo) => {
  botoes.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tipo === tipo)));
  lista.replaceChildren(...capas.filter((li) => !tipo || li.dataset.tipo === tipo));
  // a capa pode ter mudado de largura: o navegador escolhe de novo a versão certa
  for (const li of lista.children) {
    const largura = `${Math.ceil(li.getBoundingClientRect().width)}px`;
    for (const img of li.querySelectorAll("img")) if (img.srcset) img.sizes = largura;
  }
};

const filtrar = (tipo) => {
  guardar(tipo);
  if (!document.startViewTransition || calmo.matches) return aplicar(tipo);
  const minha = ++vez, raiz = document.documentElement;
  capas.forEach((li, i) => { li.style.viewTransitionName = `capa-${i}`; });
  raiz.classList.add("filtrando");
  const t = document.startViewTransition(() => aplicar(tipo));
  t.ready.catch(() => {});
  t.finished.finally(() => {
    if (minha !== vez) return;
    capas.forEach((li) => { li.style.viewTransitionName = ""; });
    raiz.classList.remove("filtrando");
  });
};

botoes.forEach((b) => b.addEventListener("click", () => {
  if (b.getAttribute("aria-pressed") !== "true") filtrar(b.dataset.tipo);
}));

// ao voltar de uma galeria, a lista continua como estava
const guardado = lembrar();
if (performance.getEntriesByType("navigation")[0]?.type === "back_forward" && botoes.some((b) => b.dataset.tipo && b.dataset.tipo === guardado)) aplicar(guardado);
else guardar("");
