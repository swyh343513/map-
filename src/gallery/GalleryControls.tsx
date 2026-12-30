import { createContext, useContext, useEffect, useState } from 'react'
import { api } from './api'

export type Row = Record<string, any>
export const galleryDefaults = {
  message: '',
  me: {} as Row,
  version: 0,
  post: async (path: string, data: Row) => false,
  open: (p: Row) => {},
  locate: (id: string) => {},
  author: (id: string) => {},
}
export const Context = createContext(galleryDefaults)
export function useData(path: string, version: number) {
  const [data, set] = useState<any>(),
    [error, say] = useState('')
  useEffect(() => {
    set(undefined)
  }, [path])
  useEffect(() => {
    let live = true
    say('')
    if (path)
      api(path)
        .then((d) => {
          if (live) set(d)
        })
        .catch((e) => {
          if (live) say(e.message)
        })
    return () => {
      live = false
    }
  }, [path, version])
  return { data, error }
}
export function Tabs({
  items,
  value,
  set,
}: {
  items: string[]
  value: string
  set: (v: string) => void
}) {
  return (
    <div className="cv-row">
      {items.map((t) => (
        <button key={t} aria-pressed={value === t} onClick={() => set(t)}>
          {t}
        </button>
      ))}
    </div>
  )
}
export function Actions({ p, note = false, manage = true }: { p: Row; note?: boolean; manage?: boolean }) {
  const { me, post } = useContext(Context)
  const key = note ? { note: p.id } : { photo: p.id }
  const own = me.id === p.uid
  return (
    <div className="cv-row">
      <button
        className={p.liked ? 'cv-heart' : ''}
        disabled={own}
        onClick={() => post('like', { ...key, on: !p.liked })}
      >
        {p.liked ? '♥' : '♡'} {p.likes}
      </button>
      {!own && (
        <button
          onClick={() => {
            const reason = prompt('举报原因（如侵犯肖像权或隐私）')
            if (reason) post('report', { ...key, reason })
          }}
        >
          举报
        </button>
      )}
      {manage && own && !note && p.status !== 'hidden' && (
        <button
          onClick={() => {
            const description = prompt(
              '编辑描述，修改后按当前规则重新审核',
              p.description,
            )
            if (description !== null)
              post('edit', {
                ...key,
                description,
                title: prompt('作品标题', p.title) || p.title,
              })
          }}
        >
          编辑
        </button>
      )}
      {manage && own && (
        <button
          onClick={() => confirm('确定永久删除？') && post('remove', key)}
        >
          删除
        </button>
      )}
    </div>
  )
}
export function Notes({
  place,
  photo,
  parent,
  mine = false,
  readOnly = false,
}: {
  place?: string
  photo?: string
  parent?: string
  mine?: boolean
  readOnly?: boolean
}) {
  const { post, version, locate, open } = useContext(Context)
  const [sort, order] = useState('最新'),
    [page, turn] = useState(0),
    [expanded, toggle] = useState('')
  const { data, error } = useData(
    'notes?' +
      new URLSearchParams({
        sort,
        offset: String(page * 12),
        ...(mine
          ? { mine: '1' }
          : parent
            ? { parent }
            : photo
              ? { photo }
              : { place: place! }),
      }),
    version,
  )
  return (
    <div className="cv-notes">
      {!mine && !readOnly && (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            const form = e.currentTarget
            if (
              await post('note', {
                place,
                photo,
                parent,
                body: new FormData(form).get('body'),
              })
            ) {
              form.reset()
              turn(0)
              order('最新')
            }
          }}
        >
          <textarea
            name="body"
            required
            maxLength={300}
            placeholder="分享你在这里的校园记忆……"
          />
          <button className="cv-primary">{parent ? '回复' : '发表'}</button>
        </form>
      )}
      {!parent && (
        <Tabs
          items={['最新', '热门']}
          value={sort}
          set={(v) => {
            order(v)
            turn(0)
          }}
        />
      )}
      {error}
      {data?.map((p: Row) => (
        <section key={p.id}>
          <strong>
            {p.avatar} {p.name}
          </strong>{' '}
          <small className="numeric">{new Date(p.time).toLocaleString()}</small>
          <p>
            {p.recipient && '回复 ' + p.recipient + ' · '}
            {p.body}
          </p>
          {parent && !readOnly && (
            <button
              onClick={() => {
                const body = prompt('回复 ' + p.name)
                if (body) post('note', { parent: p.id, photo, place, body })
              }}
            >
              回复
            </button>
          )}
          {!readOnly && <Actions p={p} note />}
          {mine ? (
            <button
              onClick={() =>
                p.photo
                  ? api('photos?id=' + p.photo).then(
                      (d) => d.items[0] && open(d.items[0]),
                    )
                  : locate(p.place)
              }
            >
              查看原处
            </button>
          ) : (
            !parent && (!readOnly || p.replies > 0) && (
              <>
                <button onClick={() => toggle(expanded === p.id ? '' : p.id)}>
                  {expanded === p.id ? '收起' : '回复'} · {p.replies}
                </button>
                {expanded === p.id && (
                  <Notes parent={p.id} photo={photo} place={place} readOnly={readOnly} />
                )}
              </>
            )
          )}
        </section>
      ))}
      {!data?.length && !error && <small>还没有留言</small>}
      <Pages page={page} turn={turn} more={data?.length === 12} />
    </div>
  )
}
export function Pages({
  page,
  turn,
  more,
}: {
  page: number
  turn: (p: number) => void
  more: boolean
}) {
  return (
    <div className="cv-row">
      {page > 0 && <button onClick={() => turn(page - 1)}>上一页</button>}
      {more && <button onClick={() => turn(page + 1)}>下一页</button>}
    </div>
  )
}
