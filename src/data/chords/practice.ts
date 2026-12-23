import type { PositionId } from './catalog.ts'

type Change = { to: PositionId, tip: string }

export const suggestions: Record<PositionId, Change[]> = {
  Am: [
    { to: 'C', tip: 'Mueve solo el anular a la 5.ª cuerda, traste 3. Deja el índice y el medio en su sitio.' },
    { to: 'E', tip: 'Conserva la forma de los tres dedos y muévelos una cuerda hacia los graves.' },
  ],
  C: [
    { to: 'Am', tip: 'Mueve solo el anular a la 3.ª cuerda, traste 2. El índice y el medio se quedan.' },
    { to: 'G7', tip: 'Conserva el medio en el traste 2 y el anular en el 3, una cuerda más grave. Lleva el índice a la 1.ª.' },
  ],
  D: [
    { to: 'Dm', tip: 'Mantén el anular en su lugar. Escucha cómo la primera cuerda baja de Fa♯ a Fa.' },
    { to: 'D7', tip: 'En la segunda cuerda, cambia el traste 3 por el 1. Reacomoda los dedos de los lados.' },
  ],
  Dm: [
    { to: 'D', tip: 'Deja el anular en la segunda cuerda. La primera pasa del traste 1 al 2.' },
    { to: 'D7', tip: 'Mantén el medio en la tercera cuerda. Cambia los otros dos dedos de lugar y escucha el giro.' },
  ],
  D7: [
    { to: 'G', tip: 'Pasa el anular del traste 2 al 3 de la primera cuerda. Lleva los otros dedos a los bajos.' },
    { to: 'D', tip: 'Las cuerdas 1 y 3 siguen en el segundo traste, aunque cambian los dedos. Escucha la segunda.' },
  ],
  E: [
    { to: 'Em', tip: 'Levanta solo el índice. Escucha cómo cambia la tercera cuerda al quedar al aire.' },
    { to: 'E7', tip: 'Levanta el anular y deja que la cuarta cuerda suene al aire.' },
  ],
  Em: [
    { to: 'E', tip: 'Añade el índice en la tercera cuerda, traste 1. Compara el color del acorde.' },
    { to: 'Am', tip: 'Mueve el medio y el anular una cuerda hacia las agudas. Añade el índice en la segunda.' },
  ],
  E7: [
    { to: 'Am', tip: 'Escucha cómo descansa la tensión de Mi séptima al llegar a La menor.' },
    { to: 'E', tip: 'Añade el anular en la cuarta cuerda, traste 2. Todo lo demás se queda igual.' },
  ],
  'F-three': [
    { to: 'F-barre', tip: 'La cuarta cuerda sigue dando Fa. Cambia el anular por el meñique para liberar el anular.' },
    { to: 'C', tip: 'Deja el índice en la segunda cuerda. Mueve el medio y el anular una cuerda hacia los graves.' },
  ],
  'F-barre': [
    { to: 'F-three', tip: 'Conserva el medio en su sitio. En la cuarta cuerda, sustituye el meñique por el anular.' },
    { to: 'E', tip: 'La forma de los tres dedos sobre la cejilla se parece a Mi mayor. Desplázala un traste hacia la cejuela.' },
  ],
  G: [
    { to: 'G7', tip: 'Cambia los dedos del bajo y lleva el índice al traste 1 de la primera cuerda. Compara esa nota.' },
    { to: 'D', tip: 'La cuarta cuerda queda al aire en ambos acordes. Empieza el nuevo rasgueo desde ahí.' },
  ],
  G7: [
    { to: 'C', tip: 'Pasa los tres dedos una cuerda hacia el centro. Escucha el descanso al llegar a Do mayor.' },
    { to: 'G', tip: 'Los dos bajos se mantienen. Escucha la primera cuerda al pasar del traste 1 al 3.' },
  ],
  A: [
    { to: 'A7', tip: 'Deja la tercera cuerda al aire y usa el medio para pisar la segunda.' },
    { to: 'Am', tip: 'Escucha la segunda cuerda. Baja del traste 2 al 1 y cambia la digitación.' },
  ],
  A7: [
    { to: 'D', tip: 'Empieza el nuevo rasgueo una cuerda más abajo, desde la cuarta. Escucha la llegada a Re mayor.' },
    { to: 'A', tip: 'Vuelve a pisar la tercera cuerda en el traste 2 y coloca el anular en la segunda.' },
  ],
}

export function suggestionFor(active: PositionId, selected: readonly PositionId[]) {
  return suggestions[active].find(change => !selected.includes(change.to))
}
