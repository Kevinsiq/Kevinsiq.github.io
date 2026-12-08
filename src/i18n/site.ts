/** Datos públicos de contacto (ver FACTS.md). Nada privado aquí. */
export const person = {
  name: 'Kevin Iza',
  fullName: 'Kevin Santiago Iza Quillupangui',
  email: 'keviniq.97@gmail.com',
  github: 'https://github.com/Kevinsiq',
  linkedin: 'https://www.linkedin.com/in/kevin-santiago-iza-quillupangui',
  repo: 'https://github.com/Kevinsiq/Kevinsiq.github.io',
} as const;

/**
 * Analítica sin cookies (GoatCounter). Vacío = apagada.
 * Para activarla, pon aquí el código de la cuenta: si el panel es
 * https://micodigo.goatcounter.com, el código es 'micodigo'.
 */
export const analytics = {
  goatcounter: 'kevinsiq',
} as const satisfies { goatcounter: string };
