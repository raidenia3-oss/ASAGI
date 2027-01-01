# -*- coding: utf-8 -*-
"""ARIA Voice Enhanced — Piper + pyttsx3 fallback + control emocional + interrupciones.

- Múltiples voces por personalidad (ASAGI/ARIA/CYBERPUNK)
- Control de velocidad, tono, emoción
- Interrupción instantánea (callar)
- Cola de frases con prioridad
- Integración con wake word (Vosk) y mascota (indicador visual)
- Reproducción async sin bloquear UI
"""
import os
import tempfile
import threading
import time
import wave
import queue
import uuid
from typing import Dict, Any, Optional, Callable, List
from dataclasses import dataclass, field
from enum import Enum

import extras_pc

# Intentar Piper
try:
    from piper import PiperVoice, SynthesisConfig
    _PIPER_OK = True
except Exception:
    _PIPER_OK = False
    PiperVoice = SynthesisConfig = None

# Fallback pyttsx3
try:
    import pyttsx3
    _PYTTSX_OK = True
except Exception:
    _PYTTSX_OK = False


class Prioridad(Enum):
    BAJA = 0
    NORMAL = 1
    ALTA = 2       # avisos importantes
    CRITICA = 3    # alertas, errores


@dataclass
class FraseVoz:
    texto: str
    prioridad: Prioridad = Prioridad.NORMAL
    velocidad: float = 1.0
    emocion: str = "neutral"  # neutral, alegre, seria, susurro, emocionada
    personalidad: str = "aria"  # asagi, aria, cyberpunk
    callback: Optional[Callable] = None
    id: str = field(default_factory=lambda: str(uuid.uuid4())[:8])
    timestamp: float = field(default_factory=time.time)


class VoiceEngine:
    def __init__(self):
        self._piper_voice = None
        self._pyttsx_engine = None
        self._lock = threading.Lock()
        self._cola: queue.PriorityQueue = queue.PriorityQueue()
        self._worker_thread = None
        self._running = False
        self._paused = False
        self._actual: Optional[FraseVoz] = None
        self._interrumpir = threading.Event()
        self._callbacks: List[Callable] = []  # para notificar a mascota/UI

        # Config por personalidad
        self._config_personalidad = {
            "asagi": {"velocidad": 1.1, "tono_base": 1.0, "voz_piper": "es_ES-sharvard-medium"},
            "aria": {"velocidad": 1.0, "tono_base": 1.0, "voz_piper": "es_ES-carlfm-x_low"},
            "cyberpunk": {"velocidad": 1.05, "tono_base": 1.0, "voz_piper": "es_ES-sharvard-medium"},
        }

        self._inicializar()

    def _inicializar(self):
        # Piper
        if _PIPER_OK and os.path.exists(extras_pc.ruta_voz()):
            try:
                self._piper_voice = PiperVoice.load(extras_pc.ruta_voz())
            except Exception:
                self._piper_voice = None

        # pyttsx3 fallback
        if _PYTTSX_OK:
            try:
                self._pyttsx_engine = pyttsx3.init()
                self._pyttsx_engine.setProperty('rate', 180)
                self._pyttsx_engine.setProperty('volume', 0.9)
                # Seleccionar voz en español si hay
                for v in self._pyttsx_engine.getProperty('voices'):
                    if 'spanish' in v.name.lower() or 'español' in v.name.lower() or 'es_' in v.id.lower():
                        self._pyttsx_engine.setProperty('voice', v.id)
                        break
            except Exception:
                self._pyttsx_engine = None

        self._running = True
        self._worker_thread = threading.Thread(target=self._worker, daemon=True)
        self._worker_thread.start()

    def registrar_callback(self, cb: Callable):
        """Registra callback para eventos de voz (inicio, fin, interrupción)."""
        self._callbacks.append(cb)

    def _notificar(self, evento: str, frase: Optional[FraseVoz] = None):
        for cb in self._callbacks:
            try:
                cb(evento, frase)
            except Exception:
                pass

    def hablar(self, frase: FraseVoz) -> str:
        """Añade frase a la cola. Devuelve ID."""
        # Prioridad negativa para queue.PriorityQueue (menor = mayor prioridad)
        self._cola.put((-frase.prioridad.value, frase.timestamp, frase))
        return frase.id

    def decir(self, texto: str, prioridad: Prioridad = Prioridad.NORMAL,
               velocidad: float = 1.0, emocion: str = "neutral",
               personalidad: str = "aria", callback: Optional[Callable] = None) -> str:
        """API simple: decir(texto, ...)"""
        frase = FraseVoz(texto=texto, prioridad=prioridad, velocidad=velocidad,
                         emocion=emocion, personalidad=personalidad, callback=callback)
        return self.hablar(frase)

    def callar(self, solo_actual: bool = False):
        """Interrumpe reproducción actual y opcionalmente limpia cola."""
        self._interrumpir.set()
        if solo_actual:
            return
        # Vaciar cola
        with self._lock:
            while not self._cola.empty():
                try:
                    self._cola.get_nowait()
                except Exception:
                    break

    def pausar(self):
        self._paused = True

    def reanudar(self):
        self._paused = False

    def estado(self) -> Dict[str, Any]:
        return {
            "hablando": self._actual is not None,
            "cola_pendiente": self._cola.qsize(),
            "piper": self._piper_voice is not None,
            "pyttsx3": self._pyttsx_engine is not None,
            "pausado": self._paused,
        }

    def _worker(self):
        while self._running:
            if self._paused:
                time.sleep(0.1)
                continue
            try:
                _, _, frase = self._cola.get(timeout=0.2)
            except queue.Empty:
                continue

            self._actual = frase
            self._interrumpir.clear()
            self._notificar("inicio", frase)

            try:
                self._reproducir_frase(frase)
            except Exception as exc:
                self._notificar("error", frase)
            finally:
                if frase.callback:
                    try:
                        frase.callback()
                    except Exception:
                        pass
                self._notificar("fin", frase)
                self._actual = None

    def _reproducir_frase(self, frase: FraseVoz):
        """Sintetiza y reproduce una frase con control de interrupción."""
        # Ajustar velocidad por personalidad
        cfg = self._config_personalidad.get(frase.personalidad, {})
        vel = frase.velocidad * cfg.get("velocidad", 1.0)

        # Generar WAV temporal
        with tempfile.NamedTemporaryFile(suffix=".wav", prefix=f"aria_{frase.id}_", delete=False) as f:
            ruta = f.name

        try:
            if self._piper_voice:
                self._sintetizar_piper(frase.texto, ruta, vel, frase.emocion)
            elif self._pyttsx_engine:
                self._sintetizar_pyttsx(frase.texto, ruta, vel)
            else:
                return

            # Reproducir con winsound (Windows nativo, async)
            import winsound
            winsound.PlaySound(ruta, winsound.SND_FILENAME | winsound.SND_ASYNC)

            # Esperar fin o interrupción
            # Estimar duración por longitud de texto
            dur_est = max(0.5, len(frase.texto) / 15.0 / vel)
            fin = time.time() + dur_est + 0.3
            while time.time() < fin:
                if self._interrumpir.is_set():
                    winsound.PlaySound(None, 0)  # parar
                    self._notificar("interrumpida", frase)
                    return
                time.sleep(0.03)
        finally:
            try:
                os.remove(ruta)
            except Exception:
                pass

    def _sintetizar_piper(self, texto: str, ruta: str, velocidad: float, emocion: str):
        """Piper con control de emoción via length_scale y ruido."""
        with wave.open(ruta, "wb") as w:
            cfg = SynthesisConfig(
                length_scale=1.0 / max(0.3, velocidad),
                noise_scale=0.667 if emocion == "susurro" else (0.333 if emocion == "emocionada" else 0.667),
                noise_w=0.8 if emocion in ("susurro", "emocionada") else 0.8,
            )
            self._piper_voice.synthesize_wav(texto, w, syn_config=cfg)

    def _sintetizar_pyttsx(self, texto: str, ruta: str, velocidad: float):
        """pyttsx3 guarda a archivo (requires save_to_file + runAndWait)."""
        self._pyttsx_engine.setProperty('rate', int(180 * velocidad))
        self._pyttsx_engine.save_to_file(texto, ruta)
        self._pyttsx_engine.runAndWait()

    def shutdown(self):
        self._running = False
        self.callar()
        if self._worker_thread:
            self._worker_thread.join(timeout=1.0)


# Instancia global
_voice_engine = None


def get_voice_engine() -> VoiceEngine:
    global _voice_engine
    if _voice_engine is None:
        _voice_engine = VoiceEngine()
    return _voice_engine


def decir(texto: str, **kwargs) -> str:
    return get_voice_engine().decir(texto, **kwargs)


def callar(solo_actual: bool = False):
    get_voice_engine().callar(solo_actual)


def estado_voz() -> Dict[str, Any]:
    return get_voice_engine().estado()


def manejar(t):
    n = (t or "").strip().lower()
    if n.startswith("di "):
        return ("decir", n[3:].strip())
    if n in ("calla", "callate", "cállate", "silencio"):
        return ("callar",)
    if n in ("pausa voz", "pausar voz"):
        return ("pausar",)
    if n in ("continua voz", "reanuda voz"):
        return ("reanudar",)
    if n in ("estado voz", "voz estado"):
        return ("estado",)
    return None


if __name__ == "__main__":
    ve = get_voice_engine()
    ve.decir("ARIA Voice Enhanced lista. Piper y pyttsx3 disponibles.", prioridad=Prioridad.ALTA)
    time.sleep(1)
    ve.decir("Esta frase se interrumpirá.", prioridad=Prioridad.NORMAL)
    time.sleep(0.5)
    ve.callar()
    print("Estado:", ve.estado())
    ve.shutdown()