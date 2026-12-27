// Barra para contratar: visível entre a apresentação (ou o título da galeria) e o contato; quem fecha não a vê mais nesta visita.
const barra = document.querySelector(".barra"), noMeio = new Map();
const pontos = document.querySelectorAll(".mural, .perfil, .galeria-topo, #sobre, #contato, .vizinhos, .chamada");
let fechada = false, descendo = false, ultimo = 0;
const pequena = matchMedia("(max-width: 52rem), (max-height: 35rem)");
try { fechada = sessionStorage.getItem("barra") === "fechada"; } catch {} // armazenamento bloqueado: só não lembra
const olhar = () => {
  const ver = !fechada && !(pequena.matches && descendo) && noMeio.size === pontos.length && ![...noMeio.values()].some(Boolean);
  barra.classList.toggle("visivel", ver);
  barra.inert = !ver;
};
const olho = new IntersectionObserver((es) => { es.forEach((e) => noMeio.set(e.target, e.isIntersecting)); olhar(); }, { rootMargin: "-2px 0px 0px" });
pontos.forEach((p) => olho.observe(p));
// no celular ela sai do caminho enquanto se desce e volta ao subir um pouco
addEventListener("scroll", () => {
  const d = scrollY - ultimo;
  if (Math.abs(d) < 12) return;
  ultimo = scrollY;
  if (descendo !== d > 0) { descendo = d > 0; olhar(); }
}, { passive: true });
barra.querySelector("button").addEventListener("click", () => { fechada = true; olhar(); try { sessionStorage.setItem("barra", "fechada"); } catch {} });
