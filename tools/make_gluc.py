"""Sintetiza el sonido de agua "gluc, gluc, gluc, gluc" (4 burbujas que suben de tono).
Salida: web/gluc.wav (luego se convierte a mp3/ogg con ffmpeg).
"""
import wave
import numpy as np

SR = 44100
rng = np.random.default_rng(7)


def burbuja(f0, f1, dur, vol):
    """Un 'gluc': tono que sube rápido (burbuja de agua) con caída exponencial."""
    t = np.arange(int(SR * dur)) / SR
    # El tono sube de f0 a f1 de forma no lineal (como una burbuja que se cierra)
    freq = f0 + (f1 - f0) * (1 - np.exp(-t / (dur * 0.35)))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    tono = np.sin(phase) + 0.35 * np.sin(2 * phase) + 0.12 * np.sin(3 * phase)
    ataque = np.clip(t / 0.006, 0, 1)
    caida = np.exp(-t / (dur * 0.30))
    # Un toque de "chapoteo" muy suave al principio
    ruido = rng.normal(0, 1, t.size) * np.exp(-t / 0.012) * 0.18
    return vol * (tono * ataque * caida + ruido)


# (frecuencia inicial, final, duración, volumen, momento de inicio)
glucs = [
    (150, 520, 0.16, 0.95, 0.00),
    (130, 470, 0.17, 0.90, 0.24),
    (165, 560, 0.15, 0.95, 0.47),
    (140, 500, 0.18, 1.00, 0.71),
]

total = int(SR * 1.05)
out = np.zeros(total)
for f0, f1, dur, vol, ini in glucs:
    b = burbuja(f0, f1, dur, vol)
    s = int(SR * ini)
    out[s:s + b.size] += b[: total - s]

# Suavizado leve (pasa bajos simple) para que suene más "líquido"
k = np.ones(6) / 6
out = np.convolve(out, k, mode="same")
out = out / np.max(np.abs(out)) * 0.92
pcm = (out * 32767).astype(np.int16)

with wave.open("web/gluc.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("web/gluc.wav creado")
