// Keep the homepage independent of all three large inference fonts.
// Every small capture is pinned in latent-release.json and linked to its input.
export function spotlight({records,lines,png,esc,icons,href}) {
  const labels=[],stills=[],buttons=[],top=[],source=[],css=[]
  const stages=[0,4,8,12,16]
  for(const [i,r] of records.slice(0,6).entries()){
    const q=new URLSearchParams({v:'85',prompt:r.prompt,seed:r.seed})
    const direct=esc(href+'#'+q)
    const text=esc(r.prompt)
    const image=png(r.file)
    const val='hb'+i
    labels.push('<label class="pose-tile" title="'+text+'"><input id="'+val+'" name="harbor-sample" type="radio" aria-label="'+text+', seed '+r.seed+'"'+(i===0?' checked':'')+'><img alt="" src="'+image+'" width="192" height="128" decoding="async"></label>')
    buttons.push('<a class="select'+i+' link orange open-line" href="'+direct+'" aria-label="Open Harbor with '+text+'">Try Harbor '+icons.ARROW+'</a>')
    top.push('<span class="select'+i+' read-line"><b>'+text+'</b><small>Seed '+r.seed+'</small></span>')
    source.push('<pre class="select'+i+' hb-source" tabindex="0" translate="no" aria-label="Complete input for '+text+'">'+esc(lines[i])+'</pre>')
    const shots=stages.map(n=>{
      const current=i===0&&n===16
      const src=n===16?image:png('pass-'+i+'-'+n+'.png')
      return '<img class="capture pass'+n+'" alt="'+esc(n===16?r.alt:'Denoising step '+n+' for '+r.prompt)+'" width="192" height="128" src="'+src+'" '+(current?'fetchpriority="high"':'loading="lazy" decoding="async"')+'>'
    }).join('')
    stills.push('<a class="select'+i+' hb-picture" href="'+direct+'" title="Edit '+text+'">'+shots+'</a>')
    css.push('.harbor-lead:has(#'+val+':checked) .select'+i+'{display:flex}')
  }
  const picks=stages.map(n=>{
    css.push('.hb-window:has(#hbpass'+n+':checked) .pass'+n+'{display:block}')
    return '<label><input name="harbor-step" type="radio" id="hbpass'+n+'" aria-label="Step '+n+' of 16"'+(n===16?' checked':'')+'>'+n+'</label>'
  }).join('')
  return {
    rules:css.join('\n'),
    launch:buttons.join(''),
    viewer:'<div class="hb-show"><figure class="hb-window" aria-label="Harbor samples" translate="no">'+
      '<div class="hb-terminal">'+icons.CARET+top.join('')+'</div>'+
      '<div class="hb-art">'+stills.join('')+'<div class="hb-raw">'+source.join('')+'</div></div>'+
      '<figcaption class="hb-transport"><div role="radiogroup" aria-label="Inspect the diffusion process"><small>Step</small>'+picks+'</div>'+
      '<label class="hb-mode"><input type="checkbox" id="hbtext" aria-label="Show the full line of text"><span>'+icons.CODE+' Text</span><span>'+icons.PIC+' Image</span></label></figcaption>'+
      '</figure><div class="hb-roll" role="radiogroup" aria-label="Choose a picture">'+labels.join('')+'</div></div>'
  }
}
