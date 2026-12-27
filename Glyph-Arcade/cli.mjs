#!/usr/bin/env node
import fs from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { resolve, join } from 'node:path'
import { compile } from './glyph/compiler.mjs'
import { Program } from './glyph/logic.mjs'
import { proofZip } from './glyph/package.mjs'
import { replayHTML } from './glyph/replay.mjs'
import { filename, plainHTML } from './glyph/plain.mjs'
import { tablesOf, readProject, withSource, maxFont } from './glyph/source.mjs'
import { fontReader, checkRun } from './glyph/reader.mjs'
import { starter } from './games/starter.mjs'
const usage = `Glyph Arcade 2   /   Node 20 or newer
  node cli.mjs new game.glyph
  node cli.mjs build game.glyph [-o Game.ttf] [--html play.html] [--source]
                     [--timeline] [--player replay.html] [--proof proof.zip]
  node cli.mjs watch game.glyph [-o Game.ttf] [--html play.html]
  node cli.mjs stats game.glyph [--json]
  node cli.mjs inspect Game.ttf
  node cli.mjs trace game.glyph xddd [--json]
  node cli.mjs test game.glyph [COMMANDS] [--timeline]
  node cli.mjs extract Game.ttf -o source.glyph
  node cli.mjs split game.glyph -o directory
  node cli.mjs join directory -o game.glyph

Build and HTML export use only Node. Test uses the optional harfbuzzjs
development dependency installed by npm ci. Add --source to include an
editable project in the font. Omit it to ship only normal font tables.
Use --timeline to add a variable PLAY axis for the example run. Use
--player replay.html for a CSS-only player with that axis and a fixed line.
Use --proof proof.zip for two files, a small HTML example and its font.
A split directory has project.json, program.arc, sprites.json and maps.json.
You can build it directly. Test or trace with @file.txt to read a replay.`
const pretty = (x) => JSON.stringify(x, null, 2) + '\n'
const sayStats = (stats) =>
  console.log(
    stats.name +
      '   /   ' +
      stats.bytes.toLocaleString('en-US') +
      ' bytes   /   ' +
      stats.glyphs +
      ' glyphs\n' +
      stats.variables +
      ' registers   /   ' +
      stats.layers +
      ' draw layers   /   ' +
      (stats.bitmap ? stats.sprites + ' bitmap glyphs' : stats.palette + ' palette colours') +
      '\n' +
      stats.lookups +
      ' GSUB lookups   /   ' +
      stats.parts +
      ' subtables   /   ' +
      stats.depth +
      ' maximum tick depth',
  )
async function load(path) {
  const stat = await fs.stat(path)
  if (stat.isDirectory()) {
    const get = (file) => fs.readFile(join(path, file), 'utf8')
    return {
      ...JSON.parse(await get('project.json')),
      code: await get('program.arc'),
      sprites: JSON.parse(await get('sprites.json')),
      maps: JSON.parse(await get('maps.json')),
    }
  }
  if (stat.size > maxFont) throw Error('Input is larger than 144 MiB')
  return readProject(new Uint8Array(await fs.readFile(path)))
}
async function main() {
  const {
    positionals: [cmd, input, arg, ...extra],
    values: o,
  } = parseArgs({
    allowPositionals: true,
    options: {
      output: { type: 'string', short: 'o' },
      source: { type: 'boolean' },
      html: { type: 'string' },
      player: { type: 'string' },
      proof: { type: 'string' },
      timeline: { type: 'boolean' },
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (!cmd || cmd === 'help' || o.help) {
    console.log(usage)
    return
  }
  if (!input || extra.length || (arg && !['trace', 'test'].includes(cmd))) throw Error(usage)
  if (cmd === 'new') {
    await fs.writeFile(input, pretty(starter), { flag: 'wx' })
    return
  }
  if (cmd === 'inspect') {
    const tables = tablesOf(new Uint8Array(await fs.readFile(input)))
    console.log(pretty(Object.fromEntries([...tables].map(([k, v]) => [k, v.length]))))
    return
  }
  const write = async (file, bytes, flag = 'w') => {
    if (!file) throw Error('Choose an output using -o')
    if (resolve(file).toLowerCase() === resolve(input).toLowerCase())
      throw Error('Output and input must have different paths')
    await fs.writeFile(file, bytes, { flag })
    if (!o.json) console.log('Wrote ' + file)
  }
  async function build() {
    const project = await load(input)
    if (cmd === 'extract' || cmd === 'join') {
      await write(o.output, pretty(project), 'wx')
      return
    }
    if (cmd === 'split') {
      if (!o.output) throw Error('Choose a directory using -o')
      await fs.mkdir(o.output)
      const { code, sprites = {}, maps = {}, ...meta } = project
      for (const [name, data] of Object.entries({
        'project.json': pretty(meta),
        'sprites.json': pretty(sprites),
        'maps.json': pretty(maps),
        'program.arc': code,
      })) {
        await write(join(o.output, name), data, 'wx')
      }
      return
    }
    const replay = async () =>
      arg?.startsWith('@')
        ? (await fs.readFile(arg.slice(1), 'utf8')).trim()
        : arg || project.demo || project.start
    if (cmd === 'trace') {
      const env = new Program(project),
        text = await replay()
      if (text[0] !== project.start) throw Error('Expected ' + project.start + ' at start')
      let state = env.initial
      const records = []
      for (const [i, key] of [...text.slice(1)].entries()) {
        const trace = []
        state = env.step(state, key, trace)
        records.push({ step: i + 1, key, writes: trace })
      }
      const last = Object.fromEntries(env.vars.map((v, i) => [v.name, state[i]]))
      if (o.json) console.log(pretty({ records, last }))
      else {
        for (const r of records)
          console.log(
            r.step +
              '  ' +
              r.key +
              '   ' +
              r.writes
                .filter((w) => w.before !== w.after)
                .map((w) => w.name + ' ' + w.before + ' → ' + w.after + ' (L' + w.line + ')')
                .join(', '),
          )
        console.log('Final registers', last)
      }
      return
    }
    if (!['build', 'compile', 'watch', 'stats', 'test'].includes(cmd)) throw Error(usage)
    if (o.player || o.timeline || o.proof) {
      if (!project.demo || project.demo.length < 2)
        throw Error('Record at least one move to include a PLAY axis')
      project.playhead = project.demo.length
    }
    const result = compile(project)
    if (cmd === 'test') {
      let hb
      try {
        hb = await import('harfbuzzjs')
      } catch {
        throw new Error('To run a HarfBuzz comparison, run npm ci first')
      }
      const read = fontReader(hb, result)
      const text = await replay(),
        end = checkRun(result, read, text)
      if (o.timeline) {
        if (text.length > project.playhead) throw Error('This replay exceeds the length of the PLAY axis')
        checkRun(result, (s) => read(text, s.length - 1), text)
        if (!o.json) console.log('Checked every PLAY position with the text held fixed.')
      }
      if (o.json) console.log(pretty({ prefixes: text.length, end }))
      else
        console.log(
          'Checked ' + text.length + ' prefixes, every register, every visible layer and all offsets.',
          end,
        )
      return
    }
    const output = o.output || filename(project) + '.ttf'
    let stats = result.stats
    if (cmd !== 'stats') {
      const bytes = o.source ? await withSource(result) : result.bytes
      const paths = [output, o.html, o.player, o.proof]
        .filter((x) => x)
        .map((x) => resolve(x).toLowerCase())
      if (new Set(paths).size !== paths.length) throw Error('Choose different output filenames')
      if (paths.includes(resolve(input).toLowerCase()))
        throw Error('Output and input must have different paths')
      const player = o.player ? replayHTML(project, bytes) : null
      const proof = o.proof ? new Uint8Array(await proofZip(project, bytes).arrayBuffer()) : null
      await write(output, bytes)
      if (o.html) await write(o.html, plainHTML(project, bytes))
      if (o.player) await write(o.player, player)
      if (o.proof) await write(o.proof, proof)
      if (o.source)
        stats = {
          ...stats,
          bytes: bytes.length,
          tables: { ...stats.tables, GARC: tablesOf(bytes).get('GARC').length },
        }
    }
    if (o.json) console.log(pretty(stats))
    else sayStats(stats)
  }
  if (cmd !== 'watch') return build()
  const stat = await fs.stat(input)
  const watched = stat.isDirectory()
    ? ['project.json', 'maps.json', 'sprites.json', 'program.arc'].map((s) => join(input, s))
    : [input]
  let stamp = ''
  for (;;) {
    const time = (
      await Promise.all(
        watched.map(async (p) => {
          try {
            return (await fs.stat(p)).mtimeMs
          } catch {
            return 0
          }
        }),
      )
    ).join()
    if (time !== stamp) {
      stamp = time
      try {
        await build()
      } catch (e) {
        console.error(e.message)
      }
    }
    await new Promise((r) => setTimeout(r, 380))
  }
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
