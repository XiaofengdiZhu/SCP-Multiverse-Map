// Prefer versioned project keys. Read legacy values only until migration.
export function storage(host, type = 'localStorage') {
  const memory = new Map()
  const prefix = 'scp-atlas:v1:'
  function set(key, value) {
    memory.set(key, String(value))
    try {
      host[type].setItem(prefix + key, String(value))
    } catch {
      /* session-only preferences */
    }
  }
  function get(key) {
    if (memory.has(key)) return memory.get(key)
    try {
      const db = host[type]
      const stored = db.getItem(prefix + key)
      if (stored != null) return stored
      const old = db.getItem(key)
      if (old != null) set(key, old)
      return old
    } catch {
      return null
    }
  }
  function level(key) {
    const raw = get(key)
    return ['0', '1', '2'].includes(raw) ? Number(raw) : 1
  }
  function bookmarks() {
    try {
      const list = JSON.parse(get('pins'))
      if (Array.isArray(list)) return new Set(list.filter((id) => typeof id === 'string'))
    } catch {}
    return new Set()
  }
  return { get, set, level, bookmarks }
}
