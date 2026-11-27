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
import MaxLabScene from '../scenes/MaxLabScene.js';
import PruebaMax from '../scenes/PruebaMax.js';

// Escalado FIT a 1920x1080 (ARQUITECTURA.md §5.1): el lienzo se adapta sin
// recortar ni deformar, centrado en la ventana o en la pantalla del kiosco.
export function iniciar() {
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
      // forma parte del recorrido de los niños. Solo se llega desde el menú
      // técnico del chequeo previo.
      MaxLabScene,
      // Banco de pruebas del Max ILUSTRADO (rama arte-animado). Tampoco está
      // en game.json; se llega desde el botón "🧪 Prueba Max" del panel del
      // facilitador (PanelFacilitador.js).
      PruebaMax
    ]
  };

  return new Phaser.Game(config);
}
