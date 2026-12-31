"""Adds soft tap sounds to the silent videos. Usage: python3 scripts/reel-sound.py <render folder> <final folder>"""
import glob, json, os, subprocess, sys, wave
import numpy as np

SR = 48000
src, dst = sys.argv[1:3]
os.makedirs(dst, exist_ok=True)


def tone(freqs, length, decay, gain):
    t = np.arange(int(SR * length)) / SR
    y = sum(np.sin(2 * np.pi * f * t) / (i + 1) for i, f in enumerate(freqs))
    return gain * y * np.exp(-t * decay) * np.minimum(1, t / 0.002)


TAP = tone([520, 1040], 0.12, 55, 0.35)
TICK = tone([1500], 0.03, 160, 0.10)
DONE = [tone([f, 2 * f], 0.9, 6, 0.16) for f in (523.25, 659.25, 783.99)]

for path in sorted(glob.glob(f"{src}/*-sounds.json")):
    name = os.path.basename(path)[: -len("-sounds.json")]
    info = json.load(open(path))
    mix = np.zeros(int(SR * info["length"]) + SR * 2)

    def add(sound, at):
        i = int(at * SR)
        mix[i : i + len(sound)] += sound

    taps = [s["t"] for s in info["sounds"] if s["kind"] == "tap"]
    for s in info["sounds"]:
        add(TAP if s["kind"] == "tap" else TICK, s["t"])
    last = max(s["t"] for s in info["sounds"])
    for i, note in enumerate(DONE):  # a short chime when the last action lands
        add(note, last + 0.12 + 0.09 * i)
    mix = mix[: int(SR * info["length"])]
    mix[-2400:] *= np.linspace(1, 0, 2400)
    mix *= 0.6 / max(abs(mix).max(), 1e-6)
    with wave.open(f"{src}/{name}.wav", "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((mix * 32767).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{src}/{name}.mp4", "-i", f"{src}/{name}.wav", "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "160k", "-ac", "2", "-movflags", "+faststart", f"{dst}/{name}.mp4"], check=True)
