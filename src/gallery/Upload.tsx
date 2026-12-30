import { useEffect, useState } from 'react'
import { places } from '../scene/campus'
import PetNameField from '../cats/PetNameField'
import { petNameOf, nameHint, pets, species, type Species } from '../cats/names'
import { tags, send } from './api'
function Preview({ file }: { file: File }) {
  const [src, set] = useState('')
  useEffect(() => {
    const url = URL.createObjectURL(file)
    set(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  return src ? (
    <img width="72" src={src} alt={file.name + ' · 无预览可尝试转 JPG'} />
  ) : null
}
export default function Upload({
  place,
  done,
  submit = send,
  album,
  kind,
  selectedPet,
  petNames,
  onBusy,
}: {
  place: string
  submit?: typeof send
  kind?: Species
  album?: 'local' | 'community' | 'trial'
  selectedPet?: string
  petNames?: string[]
  onBusy?: (busy: boolean) => void
  done: (s: string, petName: string) => void
}) {
  const local = album === 'local'
  const [tagged, setTagged] = useState<Species>()
  const animal = kind ?? tagged
  const [files, set] = useState<File[]>([]),
    [msg, say] = useState(''),
    [busy, lock] = useState(false),
    [progress, show] = useState(0)
  function add(list: FileList | null) {
    if (!list || busy) return
    const batch = Array.from(list)
    if (album && batch.some(f => !['image/jpeg','image/png','image/webp'].includes(f.type)))
      return say('请选择 JPG、PNG 或 WebP 照片')
    if (
      batch.length + files.length > 9 ||
      batch.some((f) => f.size > 15 * 1024 ** 2)
    )
      return say('每批最多9张，每张不超过15MB')
    set(files.concat(batch))
    say('')
  }
  return (
    <form
      className="cv-form"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        add(e.dataTransfer.files)
      }}
      onSubmit={async (e) => {
        e.preventDefault()
        if (busy) return
        const data = new FormData(e.currentTarget)
        const id =
          place || places.find((p) => p.name === data.get('location'))?.id
        if (!files.length) return say('请先添加照片')
        if (!id && (!local || data.get('location'))) return say('请从列表选择地标')
        const petName = animal ? petNameOf(data.get(pets[animal].field)) : ''
        if (animal) {
          if (!petName) return say(nameHint(animal))
          data.set(pets[animal].field, petName)
        }
        if (!String(data.get('title') ?? '').trim()) {
          if (!album) return say('请填写照片标题')
          data.set('title', petName)
        }
        data.set('place', id ?? '')
        data.set('tags', kind ? pets[kind].tag : data.getAll('tags').join(' '))
        lock(true)
        onBusy?.(true)
        say(local ? '正在保存到本机…' : '上传并处理图片中…')
        let state = ''
        try {
          for (const [i, f] of files.entries()) {
            data.set('image', f)
            state = await submit(data, (n) => show((i + n) / files.length))
            set(files.slice(i + 1))
          }
          done(
            album === 'trial' ? '已加入游客相册，刷新或退出体验后自动清除。' :
            local ? `已保存 ${files.length} 张照片，仅当前浏览器可见。` :
            '照片上传成功，感谢你记录科大的美好瞬间！' +
              (state === 'pending' ? ' 正在等待审核。' : ''),
            petName,
          )
        } catch (err) {
          say((err instanceof Error ? err.message : String(err)) + '，已成功的照片无需重传')
        } finally {
          lock(false)
          onBusy?.(false)
          show(0)
        }
      }}
    >
      <fieldset disabled={busy}>
        {!place && (
          <>
            <input
              name="location"
              list="cv-places"
              required={!local}
              placeholder={local ? '拍摄地标（选填）' : '搜索并选择地标'}
            />
            <datalist id="cv-places">
              {places.map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>
          </>
        )}
        <label>
          选择或拖入照片 · 最多9张{album && '，每张限 15 MB'}
          <input
            type="file"
            multiple
            accept={album ? 'image/jpeg,image/png,image/webp' : 'image/jpeg,image/png,image/webp,.heic,.heif'}
            onChange={(e) => {
              add(e.target.files)
              e.target.value = ''
            }}
          />
        </label>
        <label className="cv-camera">
          拍照
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => {
              add(e.target.files)
              e.target.value = ''
            }}
          />
        </label>
        {files.map((file, i) => (
          <div key={i} className="cv-row">
            <Preview file={file} />
            <button
              type="button"
              disabled={!i}
              onClick={() => {
                const arr = files.slice()
                arr.splice(i, 1)
                arr.splice(i - 1, 0, file)
                set(arr)
              }}
            >
              前移
            </button>
            <button
              type="button"
              onClick={() => set(files.filter((_, j) => j !== i))}
            >
              移除
            </button>
          </div>
        ))}
        {kind && <PetNameField kind={kind} names={petNames} selected={selectedPet}/>}
        <input name="title" placeholder={album ? '照片标题（选填）' : '作品标题'} maxLength={60} required={!album} />
        <textarea
          name="description"
          placeholder="说说这张照片的故事"
          maxLength={500}
        />
        <label>
          拍摄日期（选填）
          <input type="date" name="taken" max={new Date(Date.now() + 28800000).toISOString().slice(0, 10)} />
        </label>
        {!album && <div className="cv-row">
          {tags.map(t => {
            const pet = species.find(k => pets[k].tag === t)
            return <label key={t}>
              <input type="checkbox" value={t} name="tags" checked={pet ? tagged === pet : undefined}
                onChange={pet ? e => setTagged(e.target.checked ? pet : undefined) : undefined}/>
              {t}
            </label>
          })}
        </div>}
        {tagged && <PetNameField kind={tagged}/>}
        {!local && album !== 'trial' && <label>
          <input required type="checkbox" name="rights" value="yes" />
          我拥有发布权，已确认人物肖像和隐私授权
        </label>}
        <button className="cv-primary" disabled={busy}>{album === 'trial' ? '加入游客相册' : local ? '保存到本机' : '提交'} {files.length} 张照片</button>
      </fieldset>
      {busy && <progress value={progress} max={1} />}
      <div role="status">{msg}</div>
    </form>
  )
}
