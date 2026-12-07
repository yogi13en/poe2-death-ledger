import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, '..', 'public', 'audio');
const SR = 22050;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TRACKS = [
  {
    id: 'ogham-ashes',
    title: 'Ogham Ashes',
    artist: 'Death Ledger Sessions',
    file: 'ogham-ashes.wav',
    duration: 46,
    seed: 1201,
    root: 73.42, // D2
    scale: [0, 3, 5, 7, 10, 12, 15],
    drone: [1, 1.4983, 2, 3.01, 4.02],
    palette: ['#1a1113', '#7e2f35', '#d8a75f'],
    mood: 'Пепел Огама',
    bpmPulse: 0.19
  },
  {
    id: 'vastiri-sands',
    title: 'Vastiri Sands',
    artist: 'Death Ledger Sessions',
    file: 'vastiri-sands.wav',
    duration: 44,
    seed: 8802,
    root: 82.41, // E2
    scale: [0, 2, 3, 7, 9, 10, 12],
    drone: [1, 1.335, 2, 2.99, 3.98],
    palette: ['#1c1610', '#8a6234', '#e0b878'],
    mood: 'Шёпот пустыни',
    bpmPulse: 0.14
  },
  {
    id: 'azak-rot',
    title: 'Azak Rot',
    artist: 'Death Ledger Sessions',
    file: 'azak-rot.wav',
    duration: 45,
    seed: 4417,
    root: 69.3, // C#2
    scale: [0, 1, 5, 6, 8, 10, 11],
    drone: [1, 1.414, 2.01, 3.0, 4.05],
    palette: ['#12170e', '#4f6b3a', '#b9a95c'],
    mood: 'Гниль болота',
    bpmPulse: 0.11
  },
  {
    id: 'black-chambers',
    title: 'Black Chambers',
    artist: 'Death Ledger Sessions',
    file: 'black-chambers.wav',
    duration: 47,
    seed: 6613,
    root: 61.74, // B1
    scale: [0, 2, 5, 7, 9, 12, 14],
    drone: [1, 1.5, 2, 2.997, 4.01],
    palette: ['#0e1218', '#43536e', '#9db4d6'],
    mood: 'Чертоги Дориани',
    bpmPulse: 0.24
  }
];

function softClip(x) {
  return Math.tanh(x * 1.25) / Math.tanh(1.25);
}

function renderTrack(config) {
  const rng = mulberry32(config.seed);
  const duration = config.duration;
  const total = Math.floor(SR * duration);
  const buffer = new Float32Array(total);

  const drone = config.drone;
  const detune = drone.map(() => (rng() - 0.5) * 0.006);
  const lfoRate = drone.map(() => 0.015 + rng() * 0.05);
  const lfoPhase = drone.map(() => rng() * Math.PI * 2);
  const lfoDepth = drone.map((_, i) => 0.18 + 0.14 * (i % 3));

  // Низкий гул
  for (let i = 0; i < total; i += 1) {
    const t = i / SR;
    let sample = 0;
    for (let d = 0; d < drone.length; d += 1) {
      const freq = config.root * drone[d] * (1 + detune[d]);
      const lfo = 0.72 + Math.sin(t * Math.PI * 2 * lfoRate[d] + lfoPhase[d]) * lfoDepth[d] * 0.5;
      const amp = (0.34 / (1 + d * 0.55)) * lfo;
      sample += Math.sin(Math.PI * 2 * freq * t) * amp;
      // лёгкая вторая гармоника для «деревянного» тембра
      sample += Math.sin(Math.PI * 2 * freq * 2 * t + 0.4) * amp * 0.12;
    }

    // Ветер / шум
    const noise = rng() * 2 - 1;
    const swell = 0.4 + 0.25 * Math.sin(t * 0.11 + 1.7);
    sample += noise * 0.012 * swell;

    // Редкий низкий пульс
    const pulsePeriod = 1 / config.bpmPulse;
    const pulsePhase = t % pulsePeriod;
    const pulse = Math.exp(-pulsePhase * 5.5) * 0.16;
    sample += Math.sin(Math.PI * 2 * (config.root / 2) * t) * pulse;

    // Медленное дыхание громкости
    const breathe = 0.82 + 0.18 * Math.sin(t * 0.07 + 0.6);
    buffer[i] = sample * breathe;
  }

  // Колокола и щипковые ноты
  const noteCount = 46;
  for (let n = 0; n < noteCount; n += 1) {
    const start = rng() * (duration - 4.5);
    const semitone = config.scale[Math.floor(rng() * config.scale.length)];
    const octave = rng() < 0.32 ? 4 : rng() < 0.6 ? 2 : 1;
    const freq = config.root * octave * Math.pow(2, semitone / 12);
    const decay = 1.4 + rng() * 2.6;
    const amp = 0.05 + rng() * 0.11;
    const startIndex = Math.floor(start * SR);
    const tail = Math.floor(decay * 3.2 * SR);
    for (let i = 0; i < tail; i += 1) {
      const index = startIndex + i;
      if (index >= total) break;
      const t = i / SR;
      const env = Math.exp(-t / decay);
      const tone =
        Math.sin(Math.PI * 2 * freq * t) * 0.68 +
        Math.sin(Math.PI * 2 * freq * 2.01 * t + 0.3) * 0.22 +
        Math.sin(Math.PI * 2 * freq * 3.98 * t + 1.1) * 0.1;
      buffer[index] += tone * env * amp;
      // эхо
      const echoIndex = index + Math.floor(0.31 * SR);
      if (echoIndex < total) {
        buffer[echoIndex] += tone * env * amp * 0.28;
      }
      const echoIndex2 = index + Math.floor(0.67 * SR);
      if (echoIndex2 < total) {
        buffer[echoIndex2] += tone * env * amp * 0.13;
      }
    }
  }

  // Мягкие «удары» в низкой середине
  for (let k = 0; k < 14; k += 1) {
    const start = rng() * (duration - 3);
    const freq = config.root * (1 + Math.floor(rng() * 3));
    const decay = 0.8 + rng() * 1.4;
    const amp = 0.035 + rng() * 0.045;
    const startIndex = Math.floor(start * SR);
    for (let i = 0; i < Math.floor(decay * 4 * SR); i += 1) {
      const index = startIndex + i;
      if (index >= total) break;
      const t = i / SR;
      buffer[index] += Math.sin(Math.PI * 2 * freq * t) * Math.exp(-t / decay) * amp;
    }
  }

  // Нормализация
  let peak = 0;
  for (let i = 0; i < total; i += 1) {
    buffer[i] = softClip(buffer[i]);
    peak = Math.max(peak, Math.abs(buffer[i]));
  }
  const gain = peak > 0 ? 0.82 / peak : 1;

  // Плавные края, чтобы зацикливание не щёлкало
  const fade = Math.floor(1.2 * SR);
  for (let i = 0; i < total; i += 1) {
    let g = gain;
    if (i < fade) g *= i / fade;
    if (i > total - fade) g *= (total - i) / fade;
    buffer[i] = Math.max(-1, Math.min(1, buffer[i] * g));
  }

  return buffer;
}

function writeWav(filePath, samples) {
  const dataSize = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SR, 24);
  buffer.writeUInt32LE(SR * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < samples.length; i += 1) {
    const value = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(value * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buffer);
  return buffer.length;
}

fs.mkdirSync(OUT_DIR, { recursive: true });

const playlist = [];
for (const track of TRACKS) {
  const fullPath = path.join(OUT_DIR, track.file);
  if (fs.existsSync(fullPath) && !process.argv.includes('--force')) {
    const size = fs.statSync(fullPath).size;
    console.log(`↺ ${track.file} уже существует (${(size / 1024 / 1024).toFixed(1)} МБ)`);
  } else {
    process.stdout.write(`♪ ${track.title}… `);
    const samples = renderTrack(track);
    const size = writeWav(fullPath, samples);
    console.log(`${(size / 1024 / 1024).toFixed(1)} МБ`);
  }

  playlist.push({
    id: track.id,
    title: track.title,
    artist: track.artist,
    file: track.file,
    duration: track.duration,
    mood: track.mood,
    palette: track.palette
  });
}

fs.writeFileSync(
  path.join(OUT_DIR, 'playlist.json'),
  JSON.stringify({ title: 'VK Music — Death Ledger Radio', tracks: playlist }, null, 2)
);
console.log('✓ playlist.json обновлён');
