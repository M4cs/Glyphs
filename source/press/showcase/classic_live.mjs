// Progressive enhancement for the original Classic index only.
// Do not apply to the seed, proof, download or home page.
import {createHash} from 'node:crypto'

function installClassic(){
  'use strict'
  const byId=id=>document.getElementById(id)
  const composer=byId('classicComposer'), field=byId('prompt'), live=byId('livePreview')
  const image=byId('image'), edit=byId('edit'), raw=byId('raw')
  const words=byId('words'), noise=byId('noise'), art=words.closest('pre')
  const spin=byId('spin'), pause=byId('pause'), replay=byId('replay')
  const note=byId('classicNote'), submit=byId('generate')
  let pending=0, composing=false

  // Never rewrite the editor value during typing. A trimmed copy goes to
  // the original one-line run. The occupied noise span stays in place.
  function cancel(){
    clearTimeout(pending)
    pending=0
  }
  function status(){
    const value=field.value.trim()
    const error=!value?'Enter a prompt.':value.includes('|')?'The vertical bar separates the prompt and noise.':''
    const badNoise=!/^[~+*#]{768}$/.test(noise.textContent)
    const changed=value!==words.textContent
    field.setAttribute('aria-invalid',String(!!error))
    submit.disabled=!!error||badNoise
    const message=error||(badNoise?'Noise needs 768 characters using ~ + * #.':
      !live.checked&&changed?'Select Generate or press Enter to apply your edit.':
      'Replay shows all eight steps.')
    if(note.textContent!==message)note.textContent=message
    return !error&&!badNoise
  }
  function view(){
    // Disable editing inside the artwork. Noise is still independently
    // editable in the original Noise view, including after a prompt change.
    noise.contentEditable=raw.checked?'plaintext-only':'false'
    if(raw.checked)cancel()
    status()
  }
  function finish(){
    spin.checked=false
    pause.checked=false
    pause.disabled=true
    art.removeAttribute('data-replaying')
    image.checked=true
    view()
  }
  function apply(){
    cancel()
    if(composing||!status())return
    const value=field.value.trim()
    if(value!==words.textContent)words.textContent=value
    finish()
  }
  function queue(){
    cancel()
    if(composing||!status()||!live.checked)return
    if(field.value.trim()===words.textContent&&image.checked)return
    pending=setTimeout(apply,120)
  }
  function restart(){
    cancel()
    // Manual drafts remain drafts. Replay always uses the applied text.
    if(!/^[~+*#]{768}$/.test(noise.textContent))return
    if(live.checked&&!composing&&status())apply()
    else finish()
    void art.offsetWidth
    art.setAttribute('data-replaying','')
    spin.checked=true
    pause.disabled=false
  }
  field.value=words.textContent
  field.addEventListener('compositionstart',()=>{composing=true;cancel()})
  field.addEventListener('compositionend',()=>{composing=false;queue()})
  field.addEventListener('input',event=>{
    if(event.isComposing){cancel();return}
    queue()
  })
  field.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.isComposing||composing||event.keyCode===229)return
    event.preventDefault()
    apply()
  })
  submit.addEventListener('click',apply)
  live.addEventListener('change',()=>{
    cancel()
    if(live.checked&&field.value.trim()!==words.textContent)apply()
    else status()
  })
  image.addEventListener('change',()=>{view();queue()})
  raw.addEventListener('change',view)
  window.addEventListener('pagehide',cancel)
  noise.addEventListener('input',status)
  spin.addEventListener('change',()=>{
    art.removeAttribute('data-replaying')
    if(!spin.checked)pause.checked=false
    pause.disabled=!spin.checked
  })
  replay.addEventListener('click',restart)
  art.addEventListener('animationend',()=>{
    if(art.hasAttribute('data-replaying')){
      art.removeAttribute('data-replaying')
      spin.checked=false
      pause.checked=false
      pause.disabled=true
    }
  })
  // Only replace the old editing controls once the helper has initialized.
  if(edit.checked)image.checked=true
  edit.closest('label').hidden=true
  edit.disabled=true
  pause.disabled=!spin.checked
  words.contentEditable='false'
  const example=document.querySelector('nav+p code')
  while(example.previousSibling)example.previousSibling.remove()
  example.before('Try ')
  const footer=document.querySelector('body>small'), proof=document.createElement('a')
  proof.id='classicProof'
  proof.href='proof.html'
  proof.textContent='Run without JS'
  footer.replaceChildren(footer.textContent.replace(/scripts disabled$/,''),proof)
  view()
  composer.hidden=false
  replay.hidden=false
}

const style=String.raw`
#classicComposer[hidden],nav [hidden]{display:none}
#classicComposer{margin:0 0 12px}
#classicComposer .controls,#classicComposer .promptRow{display:flex;align-items:center;justify-content:space-between;gap:8px}
#classicComposer .promptRow{margin-top:6px}
#classicComposer .live-toggle{min-height:28px;font:600 13px/20px system-ui;gap:7px}
#prompt{min-width:0;flex:1 1 auto;height:44px;padding:9px 12px;border-radius:7px;border:1px solid #756f65;background:#fffef9;color:inherit;font:16px/1.25 system-ui}
#generate,#replay{border:1px solid #171721;background:#171721;color:white;border-radius:7px;font:650 14px/1 system-ui;cursor:pointer}
#generate{height:44px;padding:0 15px}
#generate:disabled{opacity:.55;cursor:default}
#replay{padding:8px 14px}
#classicNote{margin-top:4px}
#classicProof{color:inherit;text-underline-offset:3px;white-space:nowrap}
#classicComposer :focus-visible,#replay:focus-visible{outline:3px solid #bf400f;outline-offset:2px}
body:has(#spin:checked):has(#image:checked):has(#pause:checked) #classicComposer:not([hidden])~pre{animation-play-state:paused}
@supports(width:round(down,100px,32px)){
 body:has(#classicComposer:not([hidden])){--w:round(down,min(93vw,768px),32px);--h:round(down,min(69.75vw,576px),24px)}
}
@media(prefers-reduced-motion:reduce){
 body:has(#spin:checked):has(#image:checked) pre[data-replaying]{animation:sample 5s steps(8) 1 both}
}
`
const controls=`<section id="classicComposer" aria-label="Classic prompt" hidden>
<div class="controls"><label for="prompt">Prompt</label><label class="live-toggle"><input type="checkbox" id="livePreview" checked>Live preview</label></div>
<div class="promptRow"><input id="prompt" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go" aria-describedby="classicNote"><button id="generate" type="button">Generate</button></div>
<small id="classicNote" role="status"></small>
</section>
`

export function classicLive(page){
  if(!/<span id="words" contenteditable="plaintext-only">[^<|]+<\/span><span>\|<\/span><span id="noise" contenteditable="plaintext-only">[~+*#]{768}<\/span><\/pre>/.test(page)||
    /<script\b|id="classicComposer"/i.test(page))throw Error('Check the Classic source before enhancing it')
  // HTML converts CRLF to LF before verifying inline hashes.
  const script=('('+installClassic.toString()+')()').replace(/\r\n?/g,'\n')
  const hash=createHash('sha256').update(script).digest('base64')
  function replace(from,to){
    if(page.split(from).length!==2)throw Error('Unexpected Classic marker '+from)
    page=page.replace(from,()=>to)
  }
  replace("script-src 'none'","script-src 'sha256-"+hash+"'")
  replace('</style>',style+'</style>')
  replace('<pre translate="no"',controls+'<pre translate="no"')
  replace('</nav>','<button type="button" id="replay" hidden>Replay</button>\n</nav>')
  if(!page.includes('Choose <b>Edit prompt</b>')||!page.includes('· scripts disabled</small>'))throw Error('Check Classic instructions')
  replace('</html>','<script>'+script+'</script>\n</html>')
  return page
}
