// Builds the music bed and composites clips + narration + music into the final videos.
//   output/trailer.mp4             narrated trailer
//   output/trailer-music-only.mp4  same cut, music only (for social autoplay / captions)
//   output/trailer-poster.png      a poster frame
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const m = JSON.parse(fs.readFileSync(path.join(here, "scenes.json"), "utf8"));
const T = m.transition;
const out = path.join(here, "output");
fs.mkdirSync(out, { recursive: true });
const ff = (args) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" });
const probe = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());

// ---- Timeline -------------------------------------------------------------
const clips = m.scenes.map((s) => path.join(here, "clips", `${s.id}.mp4`));
const durs = clips.map(probe);
const starts = [0];
let total = durs[0];
for (let i = 1; i < durs.length; i++) { starts.push(total - T); total += durs[i] - T; }
console.log(`timeline ${total.toFixed(2)}s over ${durs.length} scenes`);

// ---- Music: a synthesized bed (A minor → F → C → G, 100 bpm) ---------------
const BAR = 2.4, BEAT = 0.6;
const C = `mod(floor(t/${BAR}),4)`;
const sel = (a, b, c, d) => `if(eq(${C},0),${a},if(eq(${C},1),${b},if(eq(${C},2),${c},${d})))`;
const chords = [[220, 261.63, 329.63], [174.61, 220, 261.63], [196, 261.63, 329.63], [196, 246.94, 293.66]];
const roots = [110, 87.31, 130.81, 98];
const tone = (i) => sel(...chords.map((c) => c[i]));
const env = `min(1,mod(t,${BAR})/0.06)*min(1,(${BAR}-mod(t,${BAR}))/0.09)`;
const pad = `(${[0, 1, 2].map((i) => `sin(2*PI*${tone(i)}*t)+0.6*sin(2*PI*${tone(i)}*1.005*t)`).join("+")})*0.045*${env}`;
const bass = `sin(2*PI*${sel(...roots)}*t)*0.16*${env}*(0.55+0.45*exp(-mod(t,${BEAT})*5))`;
const arpIdx = `mod(floor(t/0.3),4)`;
const arpTone = `if(eq(${arpIdx},0),${tone(0)},if(eq(${arpIdx},1),${tone(1)},if(eq(${arpIdx},2),${tone(2)},${tone(1)})))*2`;
const arp = `sin(2*PI*${arpTone}*t)*0.07*min(1,mod(t,0.3)/0.004)*exp(-mod(t,0.3)*9)`;
const k = `mod(t,${BEAT})`;
const kick = `0.75*sin(2*PI*(45*${k}+3.6*(1-exp(-25*${k}))))*exp(-${k}*9)*min(1,${k}/0.002)`;
const h = `mod(t+${BEAT / 2},${BEAT})`;
const hat = `(random(0)*2-1)*0.07*exp(-${h}*55)`;
// Drums enter with the brand reveal and drop out for the last bar.
const drumsOn = `gte(t,${starts[1].toFixed(2)})*lt(t,${(total - 2.2).toFixed(2)})`;
const len = (total + 0.5).toFixed(2);
const music = path.join(out, "music.wav");
const script = path.join(here, "raw", "music.filter");
fs.mkdirSync(path.dirname(script), { recursive: true });
fs.writeFileSync(script, [
  `aevalsrc='${pad}':s=48000:d=${len},lowpass=f=2200,aecho=0.8:0.6:120|240:0.25|0.15[pad]`,
  `aevalsrc='${bass}':s=48000:d=${len},lowpass=f=400[bass]`,
  `aevalsrc='${arp}*gte(t,${starts[2].toFixed(2)})':s=48000:d=${len},aecho=0.8:0.5:300:0.3,highpass=f=300[arp]`,
  `aevalsrc='(${kick}+${hat})*${drumsOn}':s=48000:d=${len}[drums]`,
  `[pad][bass][arp][drums]amix=inputs=4:normalize=0,afade=t=in:d=0.6,afade=t=out:st=${(total - 2.6).toFixed(2)}:d=2.6,alimiter=limit=0.9[m]`,
].join(";\n"));
ff(["-/filter_complex", script, "-map", "[m]", "-ac", "2", music]);
console.log("✓ music bed");

// ---- Video: xfade chain ---------------------------------------------------
const vIn = clips.flatMap((c) => ["-i", c]);
const fx = ["fade", "slideleft", "fade", "smoothleft", "fade", "slideleft", "fade", "smoothleft", "fade", "slideleft", "fade", "fade"];
let chain = "", last = "[0:v]";
for (let i = 1; i < clips.length; i++) {
  const tag = i === clips.length - 1 ? "[v]" : `[x${i}]`;
  chain += `${last}[${i}:v]xfade=transition=${fx[(i - 1) % fx.length]}:duration=${T}:offset=${starts[i].toFixed(3)}${tag};`;
  last = tag;
}

// ---- Audio: narration placed at each scene start, music ducked under it ----
const n = clips.length;
const aIn = m.scenes.flatMap((s) => ["-i", path.join(here, "audio", `${s.id}.wav`)]);
const lead = (i) => (i === 0 ? 0.35 : starts[i] + T + 0.15);
let audio = m.scenes.map((_, i) => `[${n + i}:a]adelay=${Math.round(lead(i) * 1000)}:all=1,apad=whole_dur=${len}[n${i}]`).join(";") + ";";
audio += m.scenes.map((_, i) => `[n${i}]`).join("") + `amix=inputs=${n}:normalize=0,volume=1.6,asplit=2[voice][key];`;
audio += `[${2 * n}:a]aformat=channel_layouts=stereo,volume=0.9[mus];[mus][key]sidechaincompress=threshold=0.04:ratio=6:attack=15:release=350[duck];`;
audio += `[duck][voice]amix=inputs=2:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=9[a]`;

const enc = ["-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-r", "30", "-movflags", "+faststart", "-c:a", "aac", "-b:a", "192k", "-t", total.toFixed(3)];
ff([...vIn, ...aIn, "-i", music, "-filter_complex", chain + audio, "-map", "[v]", "-map", "[a]", ...enc, path.join(out, "trailer.mp4")]);
console.log("✓ output/trailer.mp4");
ff([...vIn, "-i", music, "-filter_complex", chain + `[${n}:a]loudnorm=I=-15:TP=-1.5:LRA=9[a]`, "-map", "[v]", "-map", "[a]", ...enc, path.join(out, "trailer-music-only.mp4")]);
console.log("✓ output/trailer-music-only.mp4");
ff(["-ss", (starts[1] + 2.5).toFixed(2), "-i", path.join(out, "trailer.mp4"), "-frames:v", "1", path.join(out, "trailer-poster.png")]);
console.log("✓ output/trailer-poster.png");
