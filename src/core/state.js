import { debug } from './debug.js'
/**
 * Session state shared by the camera, input handlers and Canvas views.
 * W, H, rectangles and scroll offsets use CSS pixels. D is the HUD pixel ratio.
 * zones are rebuilt on paint and remain valid until the next paint.
 * @param {ReturnType<import('./storage.js').storage>} prefs
 */
export function createState(prefs) {
  return {
    rendering: !debug.paused,
    W: undefined,
    H: undefined,
    D: undefined,
    mobile: undefined,
    wide: undefined,
    selected: undefined,
    region: null,
    tween: undefined,
    fly: false,
    tour: 0,
    next: 0,
    list: false,
    zones: [],
    audio: prefs.get('sound') !== 'off',
    detailHidden: false,
    folded: false,
    settings: false,
    quality: prefs.level('quality'),
    density: prefs.level('density'),
    motion: prefs.get('motion') !== 'off',
    scroll: 0,
    maxScroll: 0,
    tab: 0,
    infoScroll: 0,
    desiredShift: 0,
    viewShift: 0,
    panelRect: undefined,
    infoRect: undefined,
    settingsRect: undefined,
    down: undefined,
    hover: undefined,
    tip: undefined,
    last: 0,
    clock: 0,
    toast: '',
    expires: 0,
    keyboardKey: null,
    uiPointer: null,
  }
}
