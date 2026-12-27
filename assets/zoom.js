// Zoom contínuo: enquanto o cursor fica sobre a foto ela se aproxima devagar, sem parar, na direção dele.
// Ao sair, volta com calma. Usado no mural (mural.js) e nas capas, vídeos e galerias (site.js).
const VELOCIDADE = 0.055; // 5,5 % por segundo numa foto de 280 px; as maiores vão um pouco mais devagar
const LIMITE = 0.55; // até onde chega sem perder nitidez: o movimento vai se acalmando, sem frear de golpe
const VOLTA = 4; // maior = volta mais rápido

export const foco = () => ({ zoom: 0, v: 0, ox: 0.5, oy: 0.5 });

const limita = (n) => Math.max(0, Math.min(1, n));
// ox, oy: onde está o cursor dentro da foto (0 a 1); dt em segundos
export function aproximar(z, dentro, ox, oy, largura, dt) {
  if (dentro) {
    const v = VELOCIDADE * (280 / largura) ** 0.35 * (1 - z.zoom / LIMITE);
    z.v += (v - z.v) * (1 - Math.exp(-dt / 0.3));
    const k = z.zoom ? 1 - Math.exp(-dt / 0.14) : 1;
    z.ox += (limita(ox) - z.ox) * k;
    z.oy += (limita(oy) - z.oy) * k;
  } else z.v -= (VOLTA * VOLTA * z.zoom + 2 * VOLTA * z.v) * dt;
  z.zoom = Math.max(0, z.zoom + z.v * dt);
  if (!dentro && z.zoom < 0.0005) z.zoom = z.v = 0;
}
