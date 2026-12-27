import en from './en.js'
import zh from './zh-CN.js'
import enEntries from './en.entries.js'
import zhEntries from './zh-CN.entries.js'

// The first language supplies fallback messages and entry fields.
export const locales = [
  {
    id: 'en',
    short: 'EN',
    name: 'English',
    messages: en,
    entries: enEntries,
    wikiBase: 'https://scp-wiki.wikidot.com/',
  },
  {
    id: 'zh-CN',
    short: '中文',
    name: '中文',
    messages: zh,
    entries: zhEntries,
    wikiBase: 'https://scp-wiki-cn.wikidot.com/',
  },
]
