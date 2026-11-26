import Phaser from 'phaser';

// Base para las etapas que todavía no tienen contenido jugable (se
// implementan en los prompts P8–P13). Muestra el título de la etapa y un
// botón para volver al chequeo previo, usando siempre flujo.irA (D6).
export default class EscenaPendiente extends Phaser.Scene {
  static key = 'pendiente';
  static titulo = 'Escena pendiente';

  constructor() {
    super(new.target.key);
  }

  create(data) {
    this.flujo = data.flujo;
    const { width, height } = this.scale;

    this.add.rectangle(0, 0, width, height, 0x10131a).setOrigin(0, 0);

    this.add.text(width / 2, height / 2 - 60, this.constructor.titulo, {
      fontFamily: 'Segoe UI, Arial, sans-serif',
      fontSize: '64px',
      color: '#ffffff'
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 + 20, 'Escena pendiente — se construye en un prompt futuro.', {
      fontFamily: 'Segoe UI, Arial, sans-serif',
      fontSize: '32px',
      color: '#9aa5b1'
    }).setOrigin(0.5);

    const boton = this.add.text(width / 2, height / 2 + 140, '⟵ Volver al chequeo', {
      fontFamily: 'Segoe UI, Arial, sans-serif',
      fontSize: '40px',
      color: '#ffffff',
      backgroundColor: '#2f6fed',
      padding: { x: 32, y: 20 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    boton.on('pointerup', () => this.flujo.irA('boot'));
  }
}
