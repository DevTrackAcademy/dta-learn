// Writes narration/<id>.txt and audio/<id>.wav for every scene in scenes.json.
// Tries Microsoft Edge neural TTS first (msedge-tts); if that service is unreachable,
// falls back to the Windows built-in voice (System.Speech via PowerShell).
//   node tts.mjs            # Edge first, then Windows voice
//   node tts.mjs --windows  # skip Edge
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const m = JSON.parse(fs.readFileSync(path.join(here, "scenes.json"), "utf8"));
const narr = path.join(here, "narration"), audio = path.join(here, "audio");
fs.mkdirSync(narr, { recursive: true });
fs.mkdirSync(audio, { recursive: true });

let edge = !process.argv.includes("--windows");
let tts;
if (edge) {
  try {
    const { MsEdgeTTS, OUTPUT_FORMAT } = await import("msedge-tts");
    tts = new MsEdgeTTS();
    await tts.setMetadata(m.edgeVoice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  } catch (e) {
    console.log(`Edge TTS unavailable (${e.message.split("\n")[0]}); using the Windows voice.`);
    edge = false;
  }
}

for (const s of m.scenes) {
  const txt = path.join(narr, `${s.id}.txt`);
  fs.writeFileSync(txt, s.narration + "\n");
  const wav = path.join(audio, `${s.id}.wav`);
  if (edge) {
    try {
      const dir = path.join(audio, `${s.id}-edge`);
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir);
      const { audioFilePath } = await tts.toFile(dir, s.narration, { rate: "+4%" });
      execFileSync("ffmpeg", ["-v", "error", "-y", "-i", audioFilePath, "-ar", "48000", "-ac", "1", wav]);
      fs.rmSync(dir, { recursive: true, force: true });
    } catch (e) {
      console.log(`Edge TTS failed on ${s.id} (${e.message.split("\n")[0]}); using the Windows voice from here on.`);
      edge = false;
    }
  }
  if (!edge) {
    const raw = path.join(audio, `${s.id}.raw.wav`);
    const ps = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; ` +
      `try { $s.SelectVoice('${m.voice}') } catch {}; $s.Rate = 1; $s.SetOutputToWaveFile('${raw.replace(/'/g, "''")}'); ` +
      `$s.Speak([IO.File]::ReadAllText('${txt.replace(/'/g, "''")}')); $s.Dispose()`;
    execFileSync("powershell.exe", ["-NoProfile", "-Command", ps]);
    // Warm the thin SAPI voice up a little: high-pass, gentle presence, light room.
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", raw, "-af",
      "highpass=f=90,equalizer=f=180:t=q:w=1:g=3,equalizer=f=3500:t=q:w=1.5:g=2,aecho=0.8:0.5:28:0.12,silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse",
      "-ar", "48000", "-ac", "1", wav]);
    fs.rmSync(raw, { force: true });
  }
  const dur = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav]).toString());
  const room = s.duration - 0.7;
  console.log(`${dur > room ? "⚠" : "✓"} ${s.id}  voice ${dur.toFixed(2)}s / scene ${s.duration}s`);
}
process.exit(0);
