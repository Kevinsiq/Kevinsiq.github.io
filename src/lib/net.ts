/** Red neuronal pequeña que se entrena en el navegador. La misma de red-en-vivo/red.py. */
import { normals } from './stats';

export type Shape = 'lunas' | 'anillo';
export interface Points {
  x: Float64Array;
  y: Float64Array;
  /** Ejemplos con la respuesta cambiada a propósito. */
  wrong: Set<number>;
  n: number;
}
const RATE = 0.03;

function uniforms(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function points(shape: Shape, n: number, error: number, seed: number): Points {
  const u = uniforms(seed * 7919 + 13);
  const z = normals(seed * 104729 + 7);
  const x = new Float64Array(2 * n);
  const y = new Float64Array(n);
  const wrong = new Set<number>();
  for (let i = 0; i < n; i++) {
    const one = i % 2 === 1;
    const t = Math.PI * u() * (shape === 'lunas' ? 1 : 2);
    let [a, b] = [Math.cos(t), Math.sin(t)];
    if (shape === 'lunas') {
      a = (one ? 1 - a : a) - 0.5;
      b = (one ? 0.5 - b : b) - 0.25;
    } else {
      const r = one ? 0.35 : 1.1;
      a *= r;
      b *= r;
    }
    x[2 * i] = a + 0.16 * z();
    x[2 * i + 1] = b + 0.16 * z();
    y[i] = one ? 1 : 0;
    if (u() < error) {
      wrong.add(i);
      y[i] = 1 - y[i]!;
    }
  }
  return { x, y, wrong, n };
}

interface Layer {
  in: number;
  out: number;
  /** Pesos por salida y, al final de cada fila, la constante. */
  w: Float64Array;
  g: Float64Array;
  m: Float64Array;
  v: Float64Array;
}

export class Net {
  layers: Layer[];
  steps = 0;
  constructor(size: number, seed: number) {
    const z = normals(seed);
    this.layers = [
      [2, size],
      [size, size],
      [size, 1],
    ].map(([a, b]) => {
      const [input, out] = [a!, b!];
      const len = out * (input + 1);
      const w = new Float64Array(len);
      for (let i = 0; i < len; i++) w[i] = i % (input + 1) === input ? 0 : z() / Math.sqrt(input);
      return {
        in: input,
        out,
        w,
        g: new Float64Array(len),
        m: new Float64Array(len),
        v: new Float64Array(len),
      };
    });
  }
  get weights() {
    return this.layers.reduce((s, l) => s + l.w.length, 0);
  }
  /** Salidas de cada capa para un punto. */
  private forward(a: number, b: number) {
    const outs: Float64Array[] = [Float64Array.of(a, b)];
    this.layers.forEach((l, k) => {
      const from = outs[k]!;
      const to = new Float64Array(l.out);
      for (let o = 0; o < l.out; o++) {
        const at = o * (l.in + 1);
        let s = l.w[at + l.in]!;
        for (let i = 0; i < l.in; i++) s += l.w[at + i]! * from[i]!;
        to[o] = k < 2 ? Math.tanh(s) : s;
      }
      outs.push(to);
    });
    return outs;
  }
  /** Probabilidad de que el punto sea del segundo grupo. */
  predict(a: number, b: number) {
    return 1 / (1 + Math.exp(-this.forward(a, b)[3]![0]!));
  }
  /** Un repaso a todos los ejemplos: mide el error, lo reparte hacia atrás y corrige los pesos (Adam). */
  step(p: Points) {
    for (const l of this.layers) l.g.fill(0);
    let loss = 0;
    for (let n = 0; n < p.n; n++) {
      const outs = this.forward(p.x[2 * n]!, p.x[2 * n + 1]!);
      const s = outs[3]![0]!;
      loss += Math.max(s, 0) - s * p.y[n]! + Math.log1p(Math.exp(-Math.abs(s)));
      let back = Float64Array.of((1 / (1 + Math.exp(-s)) - p.y[n]!) / p.n);
      for (let k = 2; k >= 0; k--) {
        const l = this.layers[k]!;
        const from = outs[k]!;
        const next = new Float64Array(l.in);
        for (let o = 0; o < l.out; o++) {
          const at = o * (l.in + 1);
          const d = back[o]!;
          for (let i = 0; i < l.in; i++) {
            l.g[at + i]! += d * from[i]!;
            next[i]! += d * l.w[at + i]!;
          }
          l.g[at + l.in]! += d;
        }
        if (k > 0) for (let i = 0; i < l.in; i++) next[i]! *= 1 - from[i]! ** 2;
        back = next;
      }
    }
    this.steps++;
    const c1 = 1 - 0.9 ** this.steps;
    const c2 = 1 - 0.999 ** this.steps;
    for (const l of this.layers)
      for (let i = 0; i < l.w.length; i++) {
        const g = l.g[i]!;
        l.m[i] = 0.9 * l.m[i]! + 0.1 * g;
        l.v[i] = 0.999 * l.v[i]! + 0.001 * g * g;
        l.w[i]! -= (RATE * (l.m[i]! / c1)) / (Math.sqrt(l.v[i]! / c2) + 1e-8);
      }
    return loss / p.n;
  }
  /** Parte de los puntos bien clasificados. */
  score(p: Points) {
    let ok = 0;
    for (let i = 0; i < p.n; i++)
      ok += Number(this.predict(p.x[2 * i]!, p.x[2 * i + 1]!) > 0.5 === p.y[i]! > 0.5);
    return ok / p.n;
  }
}
