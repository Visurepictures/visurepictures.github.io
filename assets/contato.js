// Contato: a linha de luz segue o mouse sobre o e-mail; o botão copia o endereço.
const email = document.querySelector(".contato__email");
email.addEventListener("pointermove", (e) => {
  if (e.pointerType === "mouse") email.style.setProperty("--x", `${e.clientX - email.getBoundingClientRect().left}px`);
});
const copiar = document.querySelector("[data-copiar]"), aviso = copiar.querySelector("span");
const texto = aviso.textContent;
let volta = 0;
copiar.hidden = false;
copiar.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(copiar.dataset.copiar); aviso.textContent = "E-mail copiado"; }
  catch { getSelection().selectAllChildren(email); aviso.textContent = "Selecionado: copie com o teclado"; }
  clearTimeout(volta); volta = setTimeout(() => { aviso.textContent = texto; }, 2600);
});
