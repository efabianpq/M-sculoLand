// Los grupos de alimentos de la escena de nutrición (ESPECIFICACION.md §7.1).
// Todo dirigido por datos: la escena no contiene nombres de alimentos ni
// mensajes en línea.
//
// Regla de CLAUDE.md: nunca etiquetar un alimento como "bueno" o "malo", ni
// usar calorías, dietas o peso corporal. Las golosinas se presentan como
// "de vez en cuando", sin culpa y sin que Max deje de estar contento.
//
// Las frases de Max no viven aquí: están en src/data/guion.js. Aquí solo se
// referencian por id de audio estable (familia `nutrition_<grupo>_NN`,
// ARQUITECTURA.md §3.7). Los `asset` reutilizan el ícono del grupo completo
// (un alimento no tiene arte individual todavía); se reemplazan en la tarea
// de arte sin tocar este archivo.
export const GRUPOS = [
  {
    id: 'frutas',
    numero: 1,
    nombre: 'Frutas',
    color: '#F0573D',
    asset: 'food_frutas',
    esGolosina: false,
    mensaje: 'Las frutas ayudan a cuidar nuestro cuerpo.',
    audioReaccion: ['nutrition_frutas_01', 'nutrition_frutas_02', 'nutrition_frutas_03'],
    ejemplos: [
      { id: 'manzana', nombre: 'Manzana' },
      { id: 'banano', nombre: 'Banano' },
      { id: 'naranja', nombre: 'Naranja' },
      { id: 'mango', nombre: 'Mango' },
      { id: 'guayaba', nombre: 'Guayaba' }
    ]
  },
  {
    id: 'verduras',
    numero: 2,
    nombre: 'Verduras',
    color: '#4FBF4F',
    asset: 'food_verduras',
    esGolosina: false,
    mensaje: 'Las verduras también nos ayudan a crecer sanos.',
    audioReaccion: ['nutrition_verduras_01', 'nutrition_verduras_02', 'nutrition_verduras_03'],
    ejemplos: [
      { id: 'brocoli', nombre: 'Brócoli' },
      { id: 'zanahoria', nombre: 'Zanahoria' },
      { id: 'tomate', nombre: 'Tomate' },
      { id: 'ahuyama', nombre: 'Ahuyama' },
      { id: 'habichuela', nombre: 'Habichuela' }
    ]
  },
  {
    id: 'proteina',
    numero: 3,
    nombre: 'Proteínas',
    color: '#C9793D',
    asset: 'food_proteina',
    esGolosina: false,
    mensaje: 'Estos alimentos ayudan a nuestro cuerpo a crecer y repararse.',
    audioReaccion: ['nutrition_proteina_01', 'nutrition_proteina_02', 'nutrition_proteina_03'],
    ejemplos: [
      { id: 'huevo', nombre: 'Huevo' },
      { id: 'pescado', nombre: 'Pescado' },
      { id: 'pollo', nombre: 'Pollo' },
      { id: 'frijoles', nombre: 'Fríjoles' },
      { id: 'lentejas', nombre: 'Lentejas' }
    ]
  },
  {
    id: 'lacteos',
    numero: 4,
    nombre: 'Lácteos y alternativas',
    color: '#E9E9E9',
    asset: 'food_lacteos',
    esGolosina: false,
    mensaje: 'Algunos alimentos aportan calcio y proteínas.',
    audioReaccion: ['nutrition_lacteos_01', 'nutrition_lacteos_02', 'nutrition_lacteos_03'],
    ejemplos: [
      { id: 'leche', nombre: 'Leche' },
      { id: 'yogur', nombre: 'Yogur' },
      { id: 'queso_campesino', nombre: 'Queso campesino' },
      { id: 'leche_almendras', nombre: 'Leche de almendras' }
    ]
  },
  {
    id: 'golosinas',
    numero: 5,
    nombre: 'Golosinas',
    color: '#C93DF0',
    asset: 'food_golosinas',
    esGolosina: true,
    mensaje: 'Podemos disfrutarlos de vez en cuando; no reemplazan una alimentación variada.',
    audioReaccion: ['nutrition_golosinas_01', 'nutrition_golosinas_02', 'nutrition_golosinas_03'],
    ejemplos: [
      { id: 'caramelo', nombre: 'Caramelo' },
      { id: 'ponque', nombre: 'Ponqué' },
      { id: 'gaseosa', nombre: 'Gaseosa' },
      { id: 'chocolatina', nombre: 'Chocolatina' }
    ]
  }
];

export const TOTAL_GRUPOS = GRUPOS.length;
export const GRUPOS_PRINCIPALES = GRUPOS.filter((grupo) => !grupo.esGolosina);

export function grupoPorId(id) {
  return GRUPOS.find((grupo) => grupo.id === id) || null;
}
