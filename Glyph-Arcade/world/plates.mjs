// Slice an offline render into native-size glyphs. Each column stays
// separately addressable, including the wrap across panorama longitude 0.
import fs from 'node:fs'
import sharp from 'sharp'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
export const out = fileURLToPath(new URL('./out/', import.meta.url))
export const pad = (n) => String(n).padStart(3, '0')
export function tileset(name) {
  const dir = path.join(out, name)
  return { dir, cache: path.join(out, name + '-tiles'), frame: (i) => path.join(dir, pad(i) + '.jpg') }
}
export async function slice(name, count, width, quality = 81, offset = 0) {
  const { cache, frame } = tileset(name)
  fs.mkdirSync(cache, { recursive: true })
  let saved = 0
  for (let num = offset; num < count; num++) {
    const src = frame(num),
      dst = path.join(cache, pad(num))
    if (!fs.existsSync(src)) continue
    const stamp = fs.statSync(src).mtimeMs
    const w = 192,
      h = 144,
      columns = width / w,
      rows = 432 / h
    if (
      fs.existsSync(dst + '-ok') &&
      fs.statSync(dst + '-ok').mtimeMs >= stamp &&
      fs.readFileSync(dst + '-ok', 'utf8') === String(quality) + '-bleed2'
    )
      continue
    let { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    if (info.width !== width || info.height !== 432 || info.channels !== 3)
      throw Error('Unexpected canvas ' + src)
    const padded = await sharp(data, { raw: info })
      .extend({ left: 0, top: 0, right: 2, bottom: 0, extend: 'repeat' })
      .raw()
      .toBuffer()
    if (columns === 16)
      for (let y = 0; y < 432; y++)
        data.copy(padded, (y * (width + 2) + width) * 3, y * width * 3, y * width * 3 + 6)
    await Promise.all(
      Array.from({ length: columns * rows }, async (_, n) => {
        const i = n % columns,
          j = Math.floor(n / columns)
        await sharp(padded, { raw: { ...info, width: width + 2 } })
          .extract({ left: i * w, top: j * h, width: w + 2, height: j < rows - 1 ? h + 2 : h })
          .jpeg({ quality, mozjpeg: true })
          .toFile(dst + '-' + i + '-' + j + '.jpg')
      }),
    )
    fs.writeFileSync(dst + '-ok', String(quality) + '-bleed2')
    if (++saved % 20 === 0) console.log(name, pad(num))
  }
  const size = fs.readdirSync(cache).reduce((n, v) => n + fs.statSync(path.join(cache, v)).size, 0)
  console.log(name, saved, 'fresh sets,', size.toLocaleString(), 'bytes')
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [name, ...ns] = process.argv.slice(2)
  await slice(name, ...ns.map(Number))
}
