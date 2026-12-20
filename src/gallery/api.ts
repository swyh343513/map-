import { currentGuest } from './guest'
import { pets } from '../cats/names'
export async function api(path: string, body?: unknown) {
  if (currentGuest()) throw Error('游客模式不连接正式服务')
  const res = await fetch(
    '/api/' + path,
    body
      ? {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Campus': 'gallery',
          },
          body: JSON.stringify(body),
        }
      : {},
  )
  if (!res.headers.get('content-type')?.includes('json'))
    throw Error('相册服务未连接，请启动校园服务器')
  const data = await res.json()
  if (!res.ok) throw Error(data.error)
  return data
}
export const image = (id: string, large = false) =>
  '/api/image/' + id + (large ? '?large=1' : '')
export const tags = `校园风光 日出 日落 夜景 春日 夏日 秋日 冬日 雨天 樱花 桃花 毕业季 校园生活 青春记忆 ${pets.cat.tag} ${pets.dog.tag}`.split(' ')
export function send(data: FormData, progress: (fraction: number) => void) {
  if (currentGuest()) return Promise.reject(Error('游客照片仅限本页'))
  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/upload')
    xhr.setRequestHeader('X-Campus', 'gallery')
    xhr.responseType = 'json'
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) progress(e.loaded / e.total)
    }
    xhr.onload = () =>
      xhr.status === 200 && xhr.response?.status
        ? resolve(xhr.response.status)
        : reject(Error(xhr.response?.error || '上传失败'))
    xhr.onerror = xhr.ontimeout = () => reject(Error('网络中断，请重试'))
    xhr.timeout = 120000
    xhr.send(data)
  })
}
