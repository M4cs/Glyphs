// Usage from the SDK root: node build.mjs
// Compile first. Neither font builder imports any demo mesh.
await import('./mesh/make.mjs')
await import('./mesh/build-flight.mjs')
await import('./mesh/film.mjs')
await import('./mesh/build-orbit.mjs')
await import('./mesh/catalog.mjs')
await import('./mesh/replay.mjs')
await import('./mesh/cut-proof.mjs')
await import('./mesh/lab.mjs')
await import('./mesh/player.mjs')
await import('./mesh/orbit-ui.mjs')
console.log(
  'Open mesh/out/Facet.html, mesh/out/Orbit.html or mesh/out/Slipstream.html in a desktop browser.',
)
