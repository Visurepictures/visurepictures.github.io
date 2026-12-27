// Barra para contratar: visível entre a apresentação (ou o título da galeria) e o contato; quem fecha não a vê mais nesta visita.
const barra = document.querySelector(".barra"), noMeio = new Map();
const pontos = document.querySelectorAll(".mural, .perfil, .galeria-topo, #contato, .chamada");
let fechada = false;
try { fechada = sessionStorage.getItem("barra") === "fechada"; } catch {} // armazenamento bloqueado: só não lembra
const olhar = () => {
  const ver = !fechada && noMeio.size === pontos.length && ![...noMeio.values()].some(Boolean);
  barra.classList.toggle("visivel", ver);
  barra.inert = !ver;
};
const olho = new IntersectionObserver((es) => { es.forEach((e) => noMeio.set(e.target, e.isIntersecting)); olhar(); }, { rootMargin: "-2px 0px 0px" });
pontos.forEach((p) => olho.observe(p));
barra.querySelector("button").addEventListener("click", () => { fechada = true; olhar(); try { sessionStorage.setItem("barra", "fechada"); } catch {} });
