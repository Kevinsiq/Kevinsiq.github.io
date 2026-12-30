/**
 * Red neuronal en el navegador, sin librerías: las capas de MobileNetV3 pequeña con pesos de 8 bits.
 * Los pesos los escribe hojas-frejol/modelo.py en public/modelos/hojas.bin.
 */
import raw from '../data/hojas-demo.json';

export const SIDE = 224;
/** entra, sale, tamaño del filtro, paso, grupos, activación */
type Conv = [number, number, number, number, number, string];
type Step = Conv | string;
const steps = raw.capas as Step[];

interface Layer {
  shape: Conv;
  weight: Float32Array;
  bias: Float32Array;
}
export interface Net {
  layers: Layer[];
  final: Float32Array;
  finalBias: Float32Array;
  centers: Float32Array;
}

export function readNet(file: ArrayBuffer): Net {
  const floats = new Float32Array(file, 0, raw.decimales);
  const ints = new Int8Array(file, raw.decimales * 4);
  let f = 0;
  let q = 0;
  const take = (n: number) => floats.subarray(f, (f += n));
  const layers = steps
    .filter((s): s is Conv => typeof s !== 'string')
    .map((shape) => {
      const [input, output, k, , groups] = shape;
      const scale = take(output);
      const bias = take(output);
      const each = (input / groups) * k * k;
      const weight = new Float32Array(output * each);
      for (let o = 0; o < output; o++)
        for (let i = 0; i < each; i++) weight[o * each + i] = ints[q++]! * scale[o]!;
      return { shape, weight, bias };
    });
  return { layers, final: take(3 * 576), finalBias: take(3), centers: take(3 * 576) };
}

interface Map3 {
  data: Float32Array;
  channels: number;
  size: number;
}

function activate(v: Float32Array, kind: string) {
  if (kind === 'ReLU') for (let i = 0; i < v.length; i++) v[i] = Math.max(0, v[i]!);
  else if (kind)
    for (let i = 0; i < v.length; i++) {
      const gate = Math.min(1, Math.max(0, v[i]! / 6 + 0.5));
      v[i] = kind === 'Hardswish' ? v[i]! * gate : gate;
    }
}

function convolve({ data, channels, size }: Map3, { shape, weight, bias }: Layer): Map3 {
  const [, output, k, stride, groups, kind] = shape;
  const pad = (k - 1) >> 1;
  const next = Math.floor((size + 2 * pad - k) / stride) + 1;
  const out = new Float32Array(output * next * next);
  const per = channels / groups;
  for (let o = 0; o < output; o++) {
    const to = out.subarray(o * next * next, (o + 1) * next * next).fill(bias[o]!);
    const first = groups === 1 ? 0 : o * per;
    for (let c = 0; c < per; c++) {
      const from = data.subarray((first + c) * size * size, (first + c + 1) * size * size);
      if (k === 1) {
        const w = weight[o * per + c]!;
        for (let i = 0; i < to.length; i++) to[i]! += w * from[i]!;
        continue;
      }
      for (let a = 0; a < k; a++)
        for (let b = 0; b < k; b++) {
          const w = weight[(o * per + c) * k * k + a * k + b]!;
          // Columnas cuyo filtro cae dentro de la imagen.
          const left = Math.max(0, Math.ceil((pad - b) / stride));
          const right = Math.min(next, Math.floor((size - 1 + pad - b) / stride) + 1);
          for (let y = 0; y < next; y++) {
            const row = y * stride + a - pad;
            if (row < 0 || row >= size) continue;
            const start = row * size + b - pad;
            for (let x = left; x < right; x++) to[y * next + x]! += w * from[start + x * stride]!;
          }
        }
    }
  }
  activate(out, kind);
  return { data: out, channels: output, size: next };
}

function averages({ data, channels, size }: Map3): Map3 {
  const n = size * size;
  const out = new Float32Array(channels);
  for (let c = 0; c < channels; c++) {
    let s = 0;
    for (let i = c * n; i < (c + 1) * n; i++) s += data[i]!;
    out[c] = s / n;
  }
  return { data: out, channels, size: 1 };
}

export interface Reading {
  /** Probabilidad de sana, mancha angular y roya. */
  odds: [number, number, number];
  /** Cuánto empuja cada zona hacia cada respuesta: 3 mapas de 7 × 7. */
  zones: Float32Array[];
  /** Parecido con las fotos de entrenamiento (0 a 1). */
  likeness: number;
}

/** `pixels`: imagen RGBA de 224 × 224. */
export function look(net: Net, pixels: Uint8ClampedArray): Reading {
  const n = SIDE * SIDE;
  const input = new Float32Array(3 * n);
  const [mean, sd] = [
    [0.485, 0.456, 0.406],
    [0.229, 0.224, 0.225],
  ];
  for (let c = 0; c < 3; c++)
    for (let i = 0; i < n; i++) input[c * n + i] = (pixels[i * 4 + c]! / 255 - mean![c]!) / sd![c]!;
  let map: Map3 = { data: input, channels: 3, size: SIDE };
  let kept = map;
  let layer = 0;
  for (let s = 0; s < steps.length; s++) {
    const step = steps[s]!;
    if (step === 'guarda') kept = map;
    else if (step === 'suma')
      for (let i = 0; i < map.data.length; i++) map.data[i]! += kept.data[i]!;
    else if (step === 'atencion') {
      // Dos capas pequeñas deciden cuánto pesa cada canal.
      const gate = convolve(convolve(averages(map), net.layers[layer++]!), net.layers[layer++]!);
      s += 2;
      const area = map.size * map.size;
      for (let c = 0; c < map.channels; c++)
        for (let i = c * area; i < (c + 1) * area; i++) map.data[i]! *= gate.data[c]!;
    } else map = convolve(map, net.layers[layer++]!);
  }
  const summary = averages(map).data;
  const area = map.size * map.size;
  const norm = Math.hypot(...summary);
  const zones = [0, 1, 2].map(() => new Float32Array(area));
  const says = [0, 0, 0];
  let likeness = -1;
  for (let k = 0; k < 3; k++) {
    says[k] = net.finalBias[k]!;
    let near = 0;
    for (let c = 0; c < summary.length; c++) {
      const w = net.final[k * summary.length + c]!;
      says[k]! += w * summary[c]!;
      near += (summary[c]! / norm) * net.centers[k * summary.length + c]!;
      for (let i = 0; i < area; i++) zones[k]![i]! += w * map.data[c * area + i]!;
    }
    likeness = Math.max(likeness, near);
  }
  const top = Math.max(...says);
  const e = says.map((v) => Math.exp(v - top));
  const total = e.reduce((a, b) => a + b, 0);
  return { odds: e.map((v) => v / total) as Reading['odds'], zones, likeness };
}
