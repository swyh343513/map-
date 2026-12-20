import { petNameOf, nameHint, pets, type Species } from './names'

// Private to this browser. Never queue these files for a later public upload.
export type LocalPet = {
  id: number
  names: string[]
  title: string
  description: string
  taken: string
  place: string
  blob: Blob
}

function records<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const request = indexedDB.open('campusverse-cat-album', 1)
    request.onupgradeneeded = () =>
      request.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true })
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      try {
        const tx = db.transaction('photos', mode)
        const operation = action(tx.objectStore('photos'))
        tx.oncomplete = () => resolve(operation.result)
        tx.onabort = () => reject(tx.error)
      } catch (err) {
        reject(err)
      } finally {
        db.close()
      }
    }
  })
}

export async function localPets(kind: Species) {
  type Stored = Omit<LocalPet, 'names'> & { catName?: string; dogName?: string }
  const saved = await records<Stored[]>('readonly', store => store.getAll())
  // Preserve older unnamed files in storage without putting them in a named album.
  return saved.flatMap(p => {
    const name = petNameOf(p[pets[kind].field])
    return name ? [{ ...p, names: [name] }] : []
  })
}
export const removePet = (id: number) => records('readwrite', store => store.delete(id))

async function compress(file: File) {
  const picture = new Image()
  const url = URL.createObjectURL(file)
  try {
    picture.src = url
    await picture.decode()
    const { naturalWidth: w, naturalHeight: h } = picture
    if (!w || !h || w * h > 50_000_000) throw Error()
    const scale = Math.min(1, 1600 / Math.max(w, h))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(w * scale))
    canvas.height = Math.max(1, Math.round(h * scale))
    canvas.getContext('2d')!.drawImage(picture, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(blob => blob ? resolve(blob) : reject(), 'image/webp', 0.86),
    )
  } catch {
    throw Error('图片无法读取，请换一张 5000 万像素以内的 JPG、PNG 或 WebP 照片')
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function savePet(kind: Species, data: FormData, progress: (value: number) => void) {
  const { field } = pets[kind]
  const name = petNameOf(data.get(field))
  if (!name) throw Error(nameHint(kind))
  const blob = await compress(data.get('image') as File)
  const text = (key: string) => String(data.get(key) ?? '').trim()
  try {
    await records('readwrite', store => store.add({
      blob, [field]: name, title: text('title'), description: text('description'),
      place: text('place'), taken: text('taken'),
    }))
  } catch {
    throw Error('本机保存失败，请检查浏览器存储权限和剩余空间')
  }
  progress(1)
  return 'local'
}
