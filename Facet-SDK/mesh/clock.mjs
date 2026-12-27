// Each ss feature enables a precompiled bit of the same GSUB counter.
// New browsers can set these without instantiating a new face per tick.
// CSS never touches a coordinate, color or triangle.
export function bitsCSS(target, frames = 9) {
  const value = (i) =>
    `"ss${String(i + 4).padStart(2, '0')}" calc(mod(round(down, var(--tick) / ${2 ** i}, 1), 2))`
  return `@property --tick{syntax:"<integer>";inherits:false;initial-value:0}
@supports (font-feature-settings:"ss04" calc(mod(round(down, 3 / 2, 1), 2))){
${target}{font-feature-settings:"rlig" 1,"kern" 1,"ss01" var(--ends,0),"ss02" var(--scan,0),"ss03" 1,
  ${Array.from({ length: frames }, (_, i) => value(i)).join(',\n  ')}}
}`
}
export function turnCSS() {
  return (
    bitsCSS('.player.spinning .stage .render', 10) +
    `
.render[data-mode="1"]{--ends:1}
.render[data-mode="2"]{--scan:1}
@keyframes bitTurn{from{--tick:var(--a)}to{--tick:calc(var(--a) + 256)}}
@supports (font-feature-settings:"ss04" calc(mod(round(down, 3 / 2, 1), 2))){
 .player.spinning .stage .render{animation-name:bitTurn}
}`
  )
}

export function fixedCSS(flight, steps = 256) {
  const selected = flight
    ? 'main:not(:has(#all:checked)):not(:has(#rewind:checked)) pre'
    : 'main:not(:has(#home:checked)) pre'
  const start = flight ? '0' : 'var(--a)',
    end = flight ? String(steps) : 'calc(var(--a) + 256)'
  return (
    bitsCSS(selected, flight ? 9 : 10) +
    `
main:has(#ends:checked) pre,main:has(#edges:checked) pre{--ends:1}
main:has(#scan:checked) pre{--scan:1}
@keyframes fast{from{--tick:${start}}to{--tick:${end}}}
@supports (font-feature-settings:"ss04" calc(mod(round(down, 3 / 2, 1), 2))){
 ${selected}{font-variation-settings:normal;animation-name:fast}
}`
  )
}
