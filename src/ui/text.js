const segments =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null
export function boundaries(s) {
  if (segments) return Array.from(segments.segment(s), (p) => p.index).concat(s.length)
  let offset = 0
  return [0, ...Array.from(s, (ch) => (offset += ch.length))]
}
export function characters(s) {
  return segments ? Array.from(segments.segment(s), (p) => p.segment) : Array.from(s)
}
export function textLayout(g) {
  const cache = new Map()
  function cached(key, build) {
    if (cache.has(key)) return cache.get(key)
    if (cache.size >= 2048) cache.delete(cache.keys().next().value)
    const result = build()
    cache.set(key, result)
    return result
  }
  function measure(s, size, weight = 500) {
    return cached('m/' + size + '/' + weight + '/' + s, () => {
      g.font = weight + ' ' + size + 'px "Segoe UI", "Microsoft YaHei", sans-serif'
      return g.measureText(s).width
    })
  }
  function clip(s, width, size, weight = 500) {
    return cached('c/' + width + '/' + size + '/' + weight + '/' + s, () => {
      if (measure(s, size, weight) <= width) return s
      const chars = characters(s)
      let lo = 0,
        hi = chars.length
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2)
        if (measure(chars.slice(0, mid).join('') + '…', size, weight) <= width) lo = mid
        else hi = mid - 1
      }
      return chars.slice(0, lo).join('') + '…'
    })
  }
  function wrap(s, width, size, weight = 500) {
    return cached('w/' + width + '/' + size + '/' + weight + '/' + s, () => {
      const lines = ['']
      const fits = (value) => measure(value, size, weight) <= width
      function append(token) {
        if (lines.at(-1) && !fits(lines.at(-1) + token) && !/^[，。；：！？、”’）》】,.!?]/u.test(token))
          lines.push('')
        lines[lines.length - 1] += token
      }
      // Preserve word runs where possible, breaking oversized words at grapheme boundaries.
      let word = ''
      function flush() {
        if (!word) return
        if (fits(word)) append(word)
        else for (const ch of characters(word)) append(ch)
        word = ''
      }
      for (const ch of characters(s)) {
        if (/^[\p{Script=Latin}\p{N}\x21-\x7e]/u.test(ch)) word += ch
        else if (ch === ' ' && word) {
          word += ch
          flush()
        } else {
          flush()
          append(ch)
        }
      }
      flush()
      return lines
    })
  }
  return { measure, clip, wrap, clear: () => cache.clear() }
}
