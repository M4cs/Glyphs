import { compilerSource } from './link.mjs'
import { course } from './course.mjs'
export function workshop(kind) {
  const lab = kind === 'lab'
  const label = lab ? 'Build a 3D font' : 'Build a course'
  const help = lab
    ? 'Change the projection, light or palette and compile a new TrueType font. The mesh stays in the text.'
    : 'Select a gate and move its gold target. The compiler rewrites the gate positions and collision rules, then checks a perfect route.'
  const options = lab
    ? `
 <label>Focal length <output id="fnumber" for="focal">204</output><input id="focal" type="range" min="134" max="254" value="204"></label>
 <label>Light direction<select id="light"><option>Upper left</option><option>Right</option><option>Below</option><option>Behind</option></select></label>
 <label>Color palette<select id="theme"><option>Original</option><option>Orbit</option><option>Sunset</option><option>Ice</option></select></label>`
    : `
 <div class="course-label"><b>Gate <span id="gate-number">01</span> of 12</b><button class="surprise" id="shuffle">Shuffle course</button></div>
 <div class="gate-tabs" id="gates" role="group" aria-label="Select gate"></div>
 <div id="board" tabindex="0" role="group" aria-label="Move the selected gate with the arrow keys, or click on the grid."><svg aria-hidden="true" viewBox="0 0 35 17" preserveAspectRatio="none"><polyline id="track-line" points="" fill="none" stroke="#7bc1cf" stroke-width=".09" stroke-dasharray=".23 .22"/></svg><span id="dot"></span></div>
 <div class="coords"><label>X<input id="gate-x" type="number" min="-17" max="17" value="0"></label><label>Y<input id="gate-y" type="number" min="-8" max="8" value="0"></label></div>`
  return `<details class="builder" id="workshop">
 <summary><span>${label}</span> <span class="amount">TTF COMPILER</span></summary>
 <div class="forge">
  <article>
   <h3>${lab ? 'Change the camera itself.' : 'Design all twelve gates.'}</h3><p>${help}</p>
   <p>Build on this device. The player loads your new font immediately. Download it from the header or export a script-free copy.</p>
   <div class="result" id="built" role="status">Original font loaded</div>
  </article>
  <div class="form">
    <label>Font name<input type="text" id="custom-name" value="${lab ? 'Facet Custom' : 'Slipstream Custom'}" maxlength="31" autocapitalize="off" spellcheck="false"></label>
    ${options}
    <div class="row"><button class="solid" id="compile">Compile &amp; play</button><button class="plain" id="original">Restore original</button></div>
  </div>
 </div>
</details>`
}
export function compileHost(kind, editor) {
  return (
    'const toolKind=' +
    JSON.stringify(kind) +
    '\nconst standardRoute=' +
    JSON.stringify(course) +
    '\n' +
    editor
  )
}
export function workerTag() {
  return '<script type="text/plain" id="compiler-source">\n' + compilerSource() + '\n</script>'
}
