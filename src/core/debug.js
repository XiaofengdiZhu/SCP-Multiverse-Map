// Set renderControls to false for public builds. UI checks can always opt in through ?render=0.
export const debug = {
  renderControls: true,
  paused: new URLSearchParams(location.search).get('render') === '0',
}
