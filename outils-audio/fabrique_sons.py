#!/usr/bin/env python3
"""Fabrique les sons du jeu (29/11/2026, demande du propriétaire : tout gratuit, musiques calmes « chill house »).

    python3 outils-audio/fabrique_sons.py                         # les effets : planche + table
    python3 outils-audio/fabrique_sons.py --musiques <dossier>    # en plus : les 4 musiques (MP3 d'origine, SOURCES.md)

Effets : quelques sons libres (CC0, `outils-audio/sources/`, voir SOURCES.md) et des sons fabriqués ici (bruit filtré,
cloches de synthèse : sorts de feu, de vent et de terre, tirs, carillons). Chacun est nettoyé (silences coupés, fondu),
réglé en volume, puis tous sont mis bout à bout dans UNE planche (`public/art/audio/sons.mp3`, mono 96 kbit/s : un
seul fichier à charger, un seul à décoder) ; `src/game/sons.ts` (GÉNÉRÉ) dit où commence chaque son.
Musiques : volume égalisé (-18 LUFS), fondu au début et à la fin (la boucle respire), stéréo 112 kbit/s.
Le hasard est fixé : relancer le script redonne les mêmes sons.
"""
import json
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'outils-audio' / 'sources'
OUT = ROOT / 'public' / 'art' / 'audio'
TS = ROOT / 'src' / 'game' / 'sons.ts'
SR = 44100
rng = np.random.default_rng(29112026)


# ---- outils ----

def load(rel: str) -> np.ndarray:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(SRC / rel), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def trim(x: np.ndarray, thr: float = 0.003) -> np.ndarray:
    idx = np.where(np.abs(x) > thr * max(1e-9, np.abs(x).max()))[0]
    return x[idx[0]: idx[-1] + 1] if len(idx) else x


def fade(x: np.ndarray, out_ms: float = 40, in_ms: float = 2) -> np.ndarray:
    x = x.copy()
    a, b = int(SR * in_ms / 1000), int(SR * out_ms / 1000)
    if a: x[:a] *= np.linspace(0, 1, a)
    if b: x[-b:] *= np.linspace(1, 0, b) ** 2
    return x


def cut(x: np.ndarray, sec: float) -> np.ndarray:
    return fade(x[: int(sec * SR)], out_ms=min(200, sec * 400))


def peak(x: np.ndarray, db: float) -> np.ndarray:
    return x * (10 ** (db / 20) / max(1e-9, np.abs(x).max()))


def mix(*parts: tuple[np.ndarray, float]) -> np.ndarray:
    """Superpose des sons, chacun décalé de `t` secondes."""
    n = max(int(t * SR) + len(p) for p, t in parts)
    out = np.zeros(n)
    for p, t in parts:
        s = int(t * SR)
        out[s: s + len(p)] += p
    return out


def t_axis(sec: float) -> np.ndarray:
    return np.arange(int(sec * SR)) / SR


def bandpass(x: np.ndarray, f0: np.ndarray, q: float) -> np.ndarray:
    """Passe-bande (RBJ) dont la fréquence centrale bouge à chaque échantillon."""
    y = np.zeros_like(x)
    x1 = x2 = y1 = y2 = 0.0
    for i in range(len(x)):
        w = 2 * np.pi * min(f0[i], SR * 0.45) / SR
        alpha = np.sin(w) / (2 * q)
        a0 = 1 + alpha
        b0, b2 = alpha / a0, -alpha / a0
        a1, a2 = -2 * np.cos(w) / a0, (1 - alpha) / a0
        yi = b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2
        x2, x1, y2, y1 = x1, x[i], y1, yi
        y[i] = yi
    return y


def lowpass(x: np.ndarray, fc: float) -> np.ndarray:
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def reverb(x: np.ndarray, sec: float = 0.7, wet: float = 0.22) -> np.ndarray:
    n = int(sec * SR)
    ir = rng.standard_normal(n) * np.exp(-np.linspace(0, 7, n))
    ir = lowpass(ir, 5000)
    ir /= np.sqrt((ir ** 2).sum())
    m = len(x) + n
    tail = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)
    out = np.zeros(m)
    out[: len(x)] += x * (1 - wet)
    return out + tail * wet


def swell(n: int, rise: float = 0.3) -> np.ndarray:
    """Enveloppe qui monte puis retombe (rise = part de la montée)."""
    t = np.linspace(0, 1, n)
    return np.where(t < rise, np.sin(np.pi / 2 * t / rise), np.cos(np.pi / 2 * (t - rise) / (1 - rise))) ** 2


def sweep(n: int, *pts: float) -> np.ndarray:
    """Une fréquence qui passe par les points donnés (en échelle logarithmique)."""
    xs = np.linspace(0, 1, len(pts))
    return np.exp(np.interp(np.linspace(0, 1, n), xs, np.log(pts)))


def bell(freq: float, sec: float, amp: float = 1.0) -> np.ndarray:
    """Une cloche douce (partiels inharmoniques, chacun s'éteint à sa vitesse)."""
    t = t_axis(sec)
    out = np.zeros_like(t)
    for mult, a, decay in ((1, 1.0, 3.0), (2.0, 0.45, 5.0), (2.76, 0.3, 7.0), (4.07, 0.16, 10.0), (5.4, 0.08, 14.0)):
        out += a * np.sin(2 * np.pi * freq * mult * t) * np.exp(-decay * t / sec * 2.2)
    att = int(0.004 * SR)
    out[:att] *= np.linspace(0, 1, att)
    return out * amp


NOTE = {'C4': 261.63, 'Eb4': 311.13, 'G4': 392.0, 'C5': 523.25, 'E5': 659.25, 'G5': 783.99, 'B5': 987.77,
        'C6': 1046.5, 'D6': 1174.66, 'E6': 1318.51}


def chime(seq: list[tuple[str, float, float]], sec: float) -> np.ndarray:
    return mix(*[(bell(NOTE[n], sec, a), t) for n, t, a in seq])


# ---- les sons fabriqués ----

def whoosh(sec: float, f: tuple[float, ...], q: float, rise: float = 0.35) -> np.ndarray:
    n = int(sec * SR)
    return bandpass(rng.standard_normal(n), sweep(n, *f), q) * swell(n, rise)


def crackle(sec: float, rate: float, decay: float) -> np.ndarray:
    n = int(sec * SR)
    pops = (rng.random(n) < rate / SR) * rng.uniform(0.3, 1.0, n)
    click = np.exp(-np.arange(int(0.004 * SR)) / (0.0008 * SR)) * rng.choice([-1, 1], int(0.004 * SR))
    return np.convolve(pops, click)[:n] * np.exp(-np.linspace(0, decay, n))


def fire() -> np.ndarray:
    roar = whoosh(1.15, (220, 900, 420), 0.9, 0.25)
    body = lowpass(rng.standard_normal(int(1.15 * SR)), 260) * swell(int(1.15 * SR), 0.15) * 3
    return reverb(roar + body + 0.35 * crackle(1.15, 55, 2.5), 0.6, 0.18)


def wind() -> np.ndarray:
    a = whoosh(1.2, (380, 1500, 520), 4.5, 0.45)
    b = whoosh(1.2, (600, 2200, 800), 6.0, 0.5) * 0.6
    return reverb(a + b, 0.8, 0.3)


def earth() -> np.ndarray:
    t = t_axis(0.5)
    thump = np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, 0.5], [95, 38])) / SR) * np.exp(-t * 9)
    rumble = lowpass(rng.standard_normal(int(1.2 * SR)), 140) * swell(int(1.2 * SR), 0.08) * 6
    rocks = lowpass(crackle(0.9, 35, 3.0), 2500) * 0.9
    return reverb(mix((thump, 0), (rumble, 0.0), (rocks, 0.05)), 0.5, 0.15)


def shimmer() -> np.ndarray:
    sec = 1.9
    t = t_axis(sec)
    chord = sum(bell(NOTE[n], sec, 0.5) for n in ('C5', 'E5', 'G5', 'B5', 'D6'))
    chord *= np.minimum(1, t / 0.12) * (0.85 + 0.15 * np.sin(2 * np.pi * 7 * t))
    sparks = mix(*[(bell(float(rng.uniform(2200, 4200)), 0.35, 0.25), float(rng.uniform(0.05, 1.3))) for _ in range(14)])
    return reverb(mix((chord, 0), (sparks, 0)), 1.1, 0.35)


# ---- la planche : nom → (son, volume crête en dB) ----

def build() -> dict[str, tuple[np.ndarray, float]]:
    s: dict[str, tuple[np.ndarray, float]] = {}
    # interface
    s['tap'] = (load('kenney-interface/click_001.ogg'), -15)
    s['tab'] = (load('kenney-interface/pluck_001.ogg'), -13)
    s['reward'] = (load('kenney-interface/confirmation_002.ogg'), -9)
    s['error'] = (load('kenney-interface/error_001.ogg'), -12)
    s['coins'] = (load('kenney-rpg/handleCoins.ogg'), -7)
    s['chest'] = (mix((load('kenney-rpg/metalLatch.ogg'), 0), (load('kenney-rpg/handleCoins2.ogg'), 0.12)), -9)
    s['levelup'] = (reverb(chime([('C5', 0, 0.8), ('E5', 0.08, 0.8), ('G5', 0.16, 0.8), ('C6', 0.26, 0.9)], 0.9), 0.8, 0.25), -9)
    s['fusion'] = (load('jaggedstone-magic/magical_1.ogg'), -9)
    # invocation
    s['summon-charge'] = (load('jaggedstone-magic/magical_4.ogg'), -10)
    s['reveal'] = (load('kenney-interface/confirmation_001.ogg'), -10)
    s['reveal-epic'] = (load('jaggedstone-magic/magical_6.ogg'), -8)
    s['reveal-legend'] = (shimmer(), -7)
    # combat
    s['swing'] = (load('kenney-rpg/drawKnife1.ogg'), -13)
    s['hit'] = (load('kenney-rpg/chop.ogg'), -9)
    s['crit'] = (mix((load('kenney-rpg/chop.ogg'), 0), (cut(load('kenney-rpg/metalPot1.ogg'), 0.45) * 0.5, 0.01)), -7)
    s['shoot'] = (whoosh(0.32, (900, 2600), 2.5, 0.3), -12)
    s['miss'] = (whoosh(0.26, (600, 1700), 2.0, 0.4), -16)
    s['heal'] = (cut(load('jaggedstone-magic/magical_2.ogg'), 0.9), -12)
    s['shield'] = (cut(load('jaggedstone-magic/magical_3.ogg'), 1.0), -12)
    s['ko'] = (load('kenney-rpg/dropLeather.ogg'), -10)
    s['victory'] = (reverb(chime([('C5', 0, 0.7), ('E5', 0.12, 0.7), ('G5', 0.24, 0.7), ('C5', 0.42, 0.5), ('E5', 0.42, 0.5),
                                  ('G5', 0.42, 0.5), ('C6', 0.42, 0.7)], 1.3), 1.0, 0.3), -8)
    s['defeat'] = (lowpass(reverb(chime([('G4', 0, 0.7), ('Eb4', 0.22, 0.7), ('C4', 0.44, 0.8)], 1.3), 1.0, 0.3), 2400), -11)
    # sorts spéciaux, selon l'élément de celui qui les lance
    s['spell-water'] = (load('bart-ice/ice.wav'), -4)
    s['spell-fire'] = (fire(), -8)
    s['spell-wind'] = (wind(), -9)
    s['spell-earth'] = (earth(), -7)
    s['cast'] = (load('jaggedstone-magic/magical_5.ogg'), -10)
    return s


def write_wav(path: Path, x: np.ndarray) -> None:
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm)


def sprite() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    lead, gap = int(0.1 * SR), int(0.25 * SR)
    parts, table, pos = [np.zeros(lead)], {}, lead
    for name, (x, db) in build().items():
        x = peak(fade(trim(x)), db)
        table[name] = [round(pos / SR, 3), round(len(x) / SR, 3)]
        parts += [x, np.zeros(gap)]
        pos += len(x) + gap
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / 'sons.wav'
        write_wav(wav, np.concatenate(parts))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(wav), '-ac', '1', '-ar', str(SR), '-c:a', 'libmp3lame',
                        '-b:a', '96k', str(OUT / 'sons.mp3')], check=True)
    lines = [f"  '{k}': [{v[0]}, {v[1]}]," for k, v in table.items()]
    TS.write_text(
        "// GÉNÉRÉ par outils-audio/fabrique_sons.py (ne pas modifier à la main) : la planche des effets sonores\n"
        "// (public/art/audio/sons.mp3) et l'endroit de chaque son, en secondes : [début, durée].\n"
        "export const SONS_URL = 'art/audio/sons.mp3';\n\n"
        "export const SONS = {\n" + "\n".join(lines) + "\n} as const satisfies Record<string, readonly [number, number]>;\n\n"
        "export type Son = keyof typeof SONS;\n\n"
        "/** Les musiques de fond (public/art/audio/musique-<nom>.mp3). */\n"
        "export const MUSIQUES = ['accueil', 'menus', 'combat', 'evenement'] as const;\n"
        "export type Musique = (typeof MUSIQUES)[number];\n",
        encoding='utf-8')
    print(f"{len(table)} sons, {pos / SR:.1f} s, {(OUT / 'sons.mp3').stat().st_size / 1024:.0f} Ko")


def musiques(src: Path) -> None:
    for name in ('accueil', 'menus', 'combat', 'evenement'):
        inp = src / f'{name}.mp3'
        dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(inp)],
                                   check=True, capture_output=True, text=True).stdout)
        out = OUT / f'musique-{name}.mp3'
        af = f'loudnorm=I=-18:TP=-1.5:LRA=11,afade=t=in:d=1.5,afade=t=out:st={dur - 3:.2f}:d=3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(inp), '-af', af, '-ac', '2', '-ar', str(SR), '-c:a', 'libmp3lame',
                        '-b:a', '112k', str(out)], check=True)
        print(f"{out.name} : {dur:.0f} s, {out.stat().st_size / 1e6:.1f} Mo")


if __name__ == '__main__':
    sprite()
    if '--musiques' in sys.argv:
        musiques(Path(sys.argv[sys.argv.index('--musiques') + 1]))
