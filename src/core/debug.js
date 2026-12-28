// The release builder hides debug controls. UI checks can opt in through ?render=0.
export const debug = {
  renderControls: typeof ATLAS_PACKS === 'undefined',
  paused: new URLSearchParams(location.search).get('render') === '0',
}
