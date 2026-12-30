import { catalog } from './catalog'
import { dogs } from '../dogs/catalog'
const icons = import.meta.glob<string>(['./portraits/*.webp', '../dogs/portraits/*.webp'], { eager: true, import: 'default' })
export const portraits = {
  cat: new Map(catalog.map(cat => [cat.name, icons[`./portraits/${cat.id}.webp`]])),
  dog: new Map<string, string>(dogs.map(dog => [dog.name, icons[`../dogs/portraits/${dog.id}.webp`]])),
}
