import { useRef, useState } from 'react'
import { api } from '../gallery/api'
import {
  Actions,
  Context,
  galleryDefaults,
  Notes,
  useData,
  type Row,
} from '../gallery/GalleryControls'

// Only mounted for published photos, keyed by photo ID. Recheck visibility
// when opening a saved feed item and refresh counts after each interaction.
export function PetDiscussion({
  photo,
  member,
  login,
}: {
  photo: string
  member: string
  login: () => void
}) {
  const [version, refresh] = useState(0)
  const [message, say] = useState('')
  const pending = useRef(false)
  const { data, error } = useData('photos?id=' + encodeURIComponent(photo), version)
  const current = data?.items[0]
  async function post(path: string, body: Row) {
    if (pending.current) return false
    if (!member) {
      login()
      return false
    }
    pending.current = true
    try {
      await api(path, body)
      say(path === 'report' ? '已收到举报' : '')
      refresh((n) => n + 1)
      return true
    } catch (err) {
      say(err instanceof Error ? err.message : '操作失败，请重试')
      return false
    } finally {
      pending.current = false
    }
  }
  return (
    <div className="cv pet-discussion">
      {error && (
        <p role="alert">
          {error} <button onClick={() => refresh((n) => n + 1)}>重试</button>
        </p>
      )}
      {data && !current && <p>这张照片已不再公开。</p>}
      {current && (
        <Context.Provider value={{ ...galleryDefaults, me: { id: member }, post, version }}>
          <div className="pet-feedback">
            {member ? <Actions p={current} manage={false} /> : <span>♡ {current.likes}</span>}
            <strong>留言 · {current.comments}</strong>
            {!member && <button onClick={login}>登录后互动</button>}
          </div>
          <div role="status">{message}</div>
          <Notes photo={photo} readOnly={!member} />
        </Context.Provider>
      )}
    </div>
  )
}
