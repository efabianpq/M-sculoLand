import { instalarAtajos } from './Atajos.js';
import PanelFacilitador from './PanelFacilitador.js';

let panelInstalado = null;

// Controles globales de la sesión (ARQUITECTURA.md §5.4-§5.5): un solo
// panel de facilitador y un solo listener de teclado para toda la app, sin
// importar cuántas veces el facilitador vuelva al chequeo previo. BootScene
// los pide la primera vez que entra; esta función es idempotente.
//
// Vive en su propio módulo (y no en AppController.js) para que BootScene
// pueda importarla sin crear un ciclo BootScene -> AppController ->
// BootScene.
export function configurarControlesGlobales(flujo) {
  if (panelInstalado) return panelInstalado;
  panelInstalado = new PanelFacilitador({ flujo });
  instalarAtajos({ flujo, panel: panelInstalado });
  return panelInstalado;
}
