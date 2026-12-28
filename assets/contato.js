// Contato: a linha de luz segue o mouse sobre o e-mail; o botão copia o endereço.
const email = document.querySelector(".contato__email");
email.addEventListener("pointermove", (e) => {
  if (e.pointerType === "mouse") email.style.setProperty("--x", `${e.clientX - email.getBoundingClientRect().left}px`);
});
// o fundo de fotos só se desenha quando o contato está por perto
const fundo = document.querySelector(".contato__grade");
if (fundo) new IntersectionObserver((es) => fundo.classList.toggle("longe", !es.at(-1).isIntersecting), { rootMargin: "100% 0px" }).observe(document.querySelector("#contato"));
const copiar = document.querySelector("[data-copiar]"), aviso = copiar.querySelector("span");
const texto = aviso.textContent;
let volta = 0;
copiar.hidden = false;
copiar.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(copiar.dataset.copiar); aviso.textContent = "E-mail copiado"; }
  catch { getSelection().selectAllChildren(email); aviso.textContent = "Selecionado: copie com o teclado"; }
  clearTimeout(volta); volta = setTimeout(() => { aviso.textContent = texto; }, 2600);
});
