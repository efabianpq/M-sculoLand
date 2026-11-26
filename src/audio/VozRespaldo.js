// Respaldo con speechSynthesis (ARQUITECTURA.md §3.5). Nunca es dependencia
// crítica: solo entra cuando AudioManager no encontró un archivo de voz para
// el id pedido. Cadena de voz es-CO -> es-* -> por defecto con lang es-CO.
const PREFERIDA = /^es-CO/i;
const GENERICA_ES = /^es/i;

function elegirVoz() {
  const voces = window.speechSynthesis?.getVoices?.() || [];
  return voces.find((voz) => PREFERIDA.test(voz.lang)) || voces.find((voz) => GENERICA_ES.test(voz.lang)) || null;
}

function contarPalabras(texto) {
  return texto.trim().split(/\s+/).filter(Boolean).length;
}

// speechSynthesis no garantiza el evento 'end' (ARQUITECTURA.md §3.5): un
// temporizador de seguridad evita que un fallo del motor de voz congele la
// cola. max(2500 ms, palabras * 380 ms).
export function hablar(texto, { volumen = 1, alTerminar } = {}) {
  if (!texto || !('speechSynthesis' in window)) {
    alTerminar?.();
    return { cancelar() {} };
  }

  const utterance = new SpeechSynthesisUtterance(texto);
  const voz = elegirVoz();
  if (voz) {
    utterance.voice = voz;
    utterance.lang = voz.lang;
  } else {
    utterance.lang = 'es-CO';
  }
  utterance.rate = 0.9;
  utterance.pitch = 1.1;
  utterance.volume = Math.min(1, Math.max(0, volumen));

  let terminado = false;
  let temporizador = null;
  const finalizar = () => {
    if (terminado) return;
    terminado = true;
    if (temporizador) clearTimeout(temporizador);
    alTerminar?.();
  };

  utterance.onend = finalizar;
  utterance.onerror = finalizar;
  temporizador = setTimeout(finalizar, Math.max(2500, contarPalabras(texto) * 380));

  window.speechSynthesis.speak(utterance);

  return {
    esSintetica: true,
    cancelar() {
      terminado = true;
      if (temporizador) clearTimeout(temporizador);
      window.speechSynthesis.cancel();
    }
  };
}
