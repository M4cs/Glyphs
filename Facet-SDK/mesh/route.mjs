// Compile a clean demo tape for an authored route. The completed demo
// is just text. No solution finder runs during play.
export function path(course, frames) {
  let x = 0,
    y = 0,
    keys = ''
  const moves = ['qwe', 'abd', 'zsc']
  for (let i = 0; i < frames; i++) {
    const index = Math.min(11, Math.floor((i + 9) / 32))
    const [gx, gy] = course[index]
    const [dx, dy] =
      i < 7 && course[0][0] === 0 && course[0][1] === 0
        ? [i < 3 ? 1 : 0, 0]
        : [Math.sign(gx - x), Math.sign(gy - y)]
    x += dx
    y += dy
    keys += moves[dy + 1][dx + 1]
  }
  return 'x' + keys
}
