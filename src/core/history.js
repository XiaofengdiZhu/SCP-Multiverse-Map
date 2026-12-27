import { storage } from './storage.js'
export function navigation(host) {
  const session = storage(host, 'sessionStorage')
  const { history, location } = host
  const trail = history.state?.trail || String(Date.now())
  const key = 'atlas-end-' + trail
  let cursor = 0,
    end = Number(session.get(key)) || 0
  function address(n, paused = false) {
    const url = new URL(location.href)
    if (paused) url.searchParams.set('render', '0')
    else url.searchParams.delete('render')
    url.hash = n ? encodeURIComponent(n.id) : ''
    return url.href
  }
  function save(data, n, paused) {
    history.replaceState({ ...data, cursor, trail }, '', address(n, paused))
  }
  function push(n, paused) {
    end = ++cursor
    session.set(key, end)
    history.pushState({ cursor, trail }, '', address(n, paused))
  }
  function restore(state) {
    if (state?.trail !== trail || !Number.isInteger(state.cursor)) return false
    cursor = state.cursor
    end = Math.max(end, cursor)
    return true
  }
  return {
    save,
    push,
    address,
    restore,
    get cursor() {
      return cursor
    },
    get end() {
      return end
    },
  }
}
