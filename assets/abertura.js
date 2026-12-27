// Abertura: a linha de luz cresce, a marca sai dela e a cortina se abre por ali.
// Espera a fonte e as fotos que já se veem; qualquer gesto abre na hora.
// Quem decide se ela aparece é o script curto no <head> da página inicial (ver construir.mjs).
const raiz = document.documentElement;
const ativa = () => raiz.classList.contains("com-abertura");
const fase = (nome) => { if (ativa()) raiz.classList.add(`abertura-${nome}`); };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function abertura() {
  const fonte = Promise.race([document.fonts.load('820 40px "Archivo"').catch(() => {}), espera(1200)]);
  const marca = Promise.all([fonte, espera(350)]).then(() => { fase("marca"); return espera(960); });
  const fotos = new Promise((r) => { if (raiz.dataset.mural) r(); else addEventListener("mural-pronto", r, { once: true }); });
  const gesto = new Promise((r) => ["pointerdown", "wheel", "touchstart", "keydown"].forEach((e) => addEventListener(e, r, { once: true, passive: true })));
  await Promise.race([Promise.all([marca, fotos]), gesto, espera(4500)]);
  fase("abre");
  await espera(1200);
  fase("cor");
  await espera(1500);
  document.querySelector(".abertura").remove();
  raiz.classList.remove("com-abertura", "abertura-marca", "abertura-abre", "abertura-cor");
}
if (ativa()) abertura();
