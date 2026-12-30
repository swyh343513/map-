import { scenery, type Season } from '../seasons'

// Keep the whole frame, including portrait phone captures. No account data or GPS.
export async function makePostcard(photo: Blob, title: string, season: Season, setting: string) {
  const image = await createImageBitmap(photo)
  const canvas = document.createElement('canvas')
  const theme = scenery[season]
  const width = Math.min(1600, Math.max(900, image.width))
  const height = Math.round(Math.min(2800, (width * 0.952 * image.height) / image.width))
  const unit = width / 1000
  const viewHeight = height / unit
  canvas.width = width
  canvas.height = height + Math.round(208 * unit)
  const ctx = canvas.getContext('2d')!
  ctx.scale(unit, unit)
  ctx.fillStyle = theme.paper
  ctx.fillRect(0, 0, 1000, viewHeight + 209)
  const fit = Math.min(952 / image.width, viewHeight / image.height)
  const h = image.height * fit
  ctx.drawImage(image, (1000 - image.width * fit) / 2, 24, image.width * fit, h)
  image.close()
  const y = 24 + h
  ctx.fillStyle = theme.paper
  ctx.fillRect(0, y, 1000, viewHeight + 209 - y)
  ctx.fillStyle = theme.ink
  ctx.font = '20px Georgia, Microsoft YaHei, sans-serif'
  ctx.fillText(
    `湖南科技大学   /   ${theme.name}季 · ${setting}     ${new Date().toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' })}`,
    40,
    y + 48,
  )
  ctx.font = '58px CampusBrush, KaiTi, serif'
  ctx.fillText(title, 37, y + 125, 670)
  ctx.font = '18px Georgia, Microsoft YaHei, sans-serif'
  ctx.fillText('CampusVerse   /   湘潭 · 三维校园取景', 40, y + 170)
  ctx.save()
  ctx.translate(856, y + 102)
  ctx.rotate(-0.14)
  ctx.strokeStyle = ctx.fillStyle = '#a64232'
  for (const r of [57, 64]) {
    ctx.beginPath()
    ctx.lineWidth = r === 64 ? 3 : 1.5
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.textAlign = 'center'
  ctx.font = '34px CampusBrush, KaiTi, serif'
  ctx.fillText('科大', 0, -5)
  ctx.fillText('四季', 0, 33)
  ctx.restore()
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('无法导出明信片'))), 'image/png'),
  )
}
