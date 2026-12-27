// This controller only changes text. A replay is its future suffix.
// It has no representation of the map, enemies or rules.
export const limit = 8192
export function checkText(p, text) {
  if (!text || text[0] !== p.start) throw Error('Start the line with “' + p.start + '”.')
  if (text.length > limit)
    throw Error('Use up to ' + limit.toLocaleString('en-US') + ' letters per run in this player.')
  for (let i = 1; i < text.length; i++)
    if (!Object.hasOwn(p.keys, text[i]))
      throw Error(
        'Unknown letter “' +
          text[i] +
          '” at position ' +
          (i + 1) +
          '. Use ' +
          Object.keys(p.keys).join(' ') +
          '.',
      )
  return text
}
export function normalize(p, text) {
  return checkText(p, text.replace(/\s+/g, '').toLowerCase())
}
export class Tape {
  constructor(p, text = p.start) {
    this.p = p
    this.example = checkText(p, p.demo || p.start)
    this.surprise = null
    this.load(text)
  }
  get text() {
    return this.line.slice(0, this.at + 1)
  }
  get length() {
    return this.line.length - 1
  }
  get onRoute() {
    return this.example.startsWith(this.text)
  }
  load(text, suffix = null) {
    checkText(this.p, text)
    if (suffix) checkText(this.p, suffix)
    this.line = suffix?.startsWith(text) ? suffix : this.example.startsWith(text) ? this.example : text
    this.at = text.length - 1
    this.surprise = null
  }
  type(letter) {
    if (!Object.hasOwn(this.p.keys, letter)) throw Error('Invalid input')
    if (this.at + 2 > limit) throw Error('The history is full. Copy the run or restart to play again.')
    if (this.line[this.at + 1] !== letter) {
      if (this.at < this.length) this.surprise = { at: this.at, line: this.line }
      this.line = this.text + letter
      if (this.example.startsWith(this.line)) this.line = this.example
    }
    this.at++
  }
  restore() {
    if (!this.surprise) return
    const { line, at } = this.surprise
    this.surprise = { at: this.at, line: this.line }
    this.line = line
    this.at = at
  }
  seek(index) {
    this.at = Math.max(0, Math.min(this.length, Math.trunc(index)))
  }
  jump(index) {
    this.load(this.example.slice(0, index + 1))
  }
  startReplay() {
    if (this.at === this.length) this.at = 0
  }
}
export function movieText(demo, time) {
  return demo.slice(0, 1 + Math.floor(time * 30 + 1e-7)) + (time >= 44.75 && time < 45.68 ? 'e' : '')
}
