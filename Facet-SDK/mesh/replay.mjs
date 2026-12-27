import { path } from './route.mjs'
import { course, frames } from './course.mjs'
import { circuit } from './course-model.mjs'
import fs from 'node:fs'
const text = path(course, frames) + circuit()
fs.writeFileSync('mesh/out/Slipstream.txt', text)
console.log(text.length)
