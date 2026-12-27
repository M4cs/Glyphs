// The font's optional stylistic sets can each suppress one category.
// These names refer to the procedural image keys, never to input history.
const set = (label, names) => ({ label, prefixes: names.split(' ').map((n) => 'image:' + n) })
export const switches = [
  set(
    'Scenery',
    'courtyardF nightwayF zheavens_ zland_ zlandFar_ zwater_ withdraw zlevelOne_ zlevelTwo_ zlevelThree_',
  ),
  set(
    'Sprites',
    'zguardian_ zrifle_ zracer zcoupe_ zballoon_ znearTile_ zfarTile_ zdive_ zwyrm_ zminiature_',
  ),
  set(
    'Effects',
    'zflare_ zsparks_ zshadow_ zhitSpark_ zbeam_ zbarrier_ zbreach_ zincoming_ zslip_ zjets_ zstreaks_ zraceShade_ zconstruction_ zbreath zwarded_ zsmoke_ zshock znova_ zsmash_ zdust_ zeclipse_ zportal_',
  ),
  set(
    'HUD',
    'ztarget_ zrouteMark_ zmission_ zscanner_ zbearing_ zintegrity_ zcharge_ zaiming_ zdefeat_ zplace_ zprofile_ zpin_ zcheckpoint_ zpace_ zturbo_ zcrash_ zturnCue_ zresult_ zselectPlot_ ztargetSite_ ztownStatus_ zhearts_ zyieldBox_ zpowBox_ zpurse_ zhouseKey_ ztowerKey_ zstartKey_ zbar_ zblastKey_ zshieldKey_ zdown_ zwon_',
  ),
]
