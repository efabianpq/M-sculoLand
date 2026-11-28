import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Phaser son 1,4 MB él solo y va empaquetado a propósito: la actividad
    // se ejecuta sin internet desde una carpeta local (CLAUDE.md), así que
    // partir el bundle en trozos que se piden bajo demanda no ahorra nada y
    // añade un punto de fallo. El aviso de "chunk de más de 500 kB" está
    // pensado para webs que descargan por red; aquí sobra.
    chunkSizeWarningLimit: 2048
  }
});
