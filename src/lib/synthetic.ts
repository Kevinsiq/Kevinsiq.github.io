/**
 * Datos SINTÉTICOS para las gráficas de proyectos del trabajo (regla R3).
 * Se generan en el build con una semilla fija: siempre salen iguales y no
 * provienen de ningún dato real.
 */

/** Generador pseudoaleatorio determinista (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ruido aproximadamente normal (suma de uniformes). */
function noise(r: () => number) {
  return (r() + r() + r() + r() - 2) / 2;
}

/**
 * Serie semanal sintética de producción y su pronóstico.
 * Tendencia suave + estacionalidad + ruido. Unidades arbitrarias.
 */
export function syntheticForecast(weeks = 26, seed = 20261207) {
  const r = rng(seed);
  const actual: number[] = [];
  const forecast: number[] = [];
  for (let w = 0; w < weeks; w++) {
    const level = 100 + w * 0.6 + 12 * Math.sin((2 * Math.PI * w) / 13);
    actual.push(Math.round(level + noise(r) * 9));
    forecast.push(Math.round(level + noise(r) * 4));
  }
  return { actual, forecast };
}
