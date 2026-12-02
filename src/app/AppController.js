import Phaser from 'phaser';

import BootScene from '../scenes/BootScene.js';
import IntroScene from '../scenes/IntroScene.js';
import DialogueScene from '../scenes/DialogueScene.js';
import MuscleScene from '../scenes/MuscleScene.js';
import MovementFrontScene from '../scenes/MovementFrontScene.js';
import NutritionScene from '../scenes/NutritionScene.js';
import HydrationScene from '../scenes/HydrationScene.js';
import SleepScene from '../scenes/SleepScene.js';
import FinalScene from '../scenes/FinalScene.js';
import PruebaMax from '../scenes/PruebaMax.js';
import * as reemplazosAudio from '../audio/AudioOverrides.js';

// Escalado FIT a 1920x1080 (ARQUITECTURA.md §5.1): el lienzo se adapta sin
// recortar ni deformar, centrado en la ventana o en la pantalla del kiosco.
export function iniciar() {
  // Trae los reemplazos de audio que la docente dejó puestos en una sesión
  // anterior (consola de audios, hallazgo 1 del segundo encargo). No
  // bloquea el arranque: si una voz se pide antes de que esto termine,
  // simplemente suena el audio del manifiesto esa primera vez.
  reemplazosAudio.cargar();

  const config = {
    type: Phaser.AUTO,
    parent: 'juego',
    backgroundColor: '#10131a',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 1920,
      height: 1080
    },
    scene: [
      BootScene,
      IntroScene,
      DialogueScene,
      MuscleScene,
      MovementFrontScene,
      NutritionScene,
      HydrationScene,
      SleepScene,
      FinalScene,
      // Banco de pruebas del personaje: no está en game.json, así que no
      // forma parte del recorrido de los niños. Se llega desde el chequeo
      // previo y desde el botón «🧪 Prueba Max» del panel del facilitador.
      PruebaMax
    ]
  };

  return new Phaser.Game(config);
}
