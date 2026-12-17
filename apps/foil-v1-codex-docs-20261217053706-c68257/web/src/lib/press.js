export const plants = [
  'Humber',
  'Calder',
  'Aire',
  'Trent',
  'Tyne',
  'Don',
  'Eden',
  'Avon',
  'Ribble',
  'Wear',
].map((name) => ({
  value: name,
  label: name,
  children: Array.from({ length: 20 }, (_, i) => {
    let label = name + ' ' + String(i + 1).padStart(2, '0')
    return { value: label, label }
  }),
}))
export const presses = plants.flatMap((x) => x.children)
