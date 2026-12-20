import { lazy, type ComponentProps } from 'react'
import { previewOnly } from './mode'
import { useGuest } from './guest'
const Regular = lazy(() =>
  previewOnly ? import('./Preview') : import('./Gallery'),
)
const Temporary = lazy(() => import('./GuestGallery'))
export default function Album(props: ComponentProps<typeof Temporary>) {
  const guest = useGuest()
  return guest ? (
    <Temporary key={guest.key} {...props} />
  ) : (
    <Regular {...props} />
  )
}
