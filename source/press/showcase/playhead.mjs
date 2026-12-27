// CSS controls. Each radio button selects the font's PLAY axis directly.
// A narrow viewer also gets a counter and larger previous/next tap targets.
import {glyph} from './art/icons.mjs'

export function transport(steps) {
 if (!Number.isInteger(steps) || steps < 1) throw new Error('Expected a positive pass count')
 const series=Array.from({length:steps+1},(_,i)=>i)
 const compact=steps>9
 const range=series.map(i=>`<label class="num number${i}" title="${i===0?'Initial noise':i===steps?'Final image':'Step '+i}"><input type="radio" id="pass${i}" name="time" aria-label="Step ${i} of ${steps}"${i===steps?' checked':''}>${i}</label>`).join('\n')
 const tick=i=>`<span>${i} / ${steps}</span>`
 const jump=(i,d)=>i+d<0||i+d>steps?`<span class="jump limit at${i} ${d===1?'next':'back'}">${glyph(d===1?'right':'left')}</span>`:`<label for="pass${i+d}" class="jump at${i} ${d===1?'next':'back'}" title="${d===1?'Next':'Previous'} step">${glyph(d===1?'right':'left')}</label>`
 const footer=compact?`<div class="meter" aria-hidden="true">
  ${series.map(i=>jump(i,-1)).join('')}
  <div class="window"><div class="numbers">${series.map(tick).join('')}</div></div>
  ${series.map(i=>jump(i,1)).join('')}
 </div>`:''
 const stepView=compact?footer+'<div class="ticks">'+range+'</div>':range
 const frameCSS=series.map(i=>`.specimen:has(#pass${i}:checked){--frame:${i}}`+
  (compact?`.playback:has(#pass${i}:checked) .at${i}{display:grid}`:'')).join('\n')
 // Keep the image, active lamp and moving counter on the same exact CSS clock.
 const lights=series.map(i=>{
   const t=i*77/steps,next=(i+1)*77/steps
   const off='background:#273346;color:#f9fbff;--snap-lamp:#405371'
   const on='background:#fff8e8;color:#171817;--snap-lamp:#fff8e8'
   const before=i>0?'0%{'+off+'}':''
   const after=i<steps?next+'%,100%{'+off+'}':'100%{'+on+'}'
   return '@keyframes lamp'+i+'{'+before+t+'%{'+on+'}'+after+'}\n.playback:has(#realtime:checked) .number'+i+'{animation:lamp'+i+' var(--length) step-end infinite}'
 }).join('\n')
 return {stepView,compact,frameCSS,lampCSS:lights}
}

