/* history.mjs: the chats that are kept, in this browser, at this address (Issues__Send #933; Dinis, 31 December 2026: "keep all history of the chats", "the chat session should survive opening new pages").
 *
 * The only file that may use localStorage. Kept: what was asked and answered, the steps, the model, what it cost, and when. Never the key, and never a question that look.mjs stopped: the panel does not hand it over.
 * Each chat has an entry of its own, so that two tabs do not write over each other. When the person does not want chats kept, the same entries stand in sessionStorage: they live as long as the tab.
 * Which chat is open, and which model, belongs to the tab. */
const CHAT = 'ask.chat.', OFF = 'ask.chats-off', NOW = 'ask.now'
export const MOST = 50, ROOM = 2000000, OLDER = 500          // chats, letters of all of them, and letters of what a tool brought, for all but the newest question of a chat
const text = x => typeof x === 'string', number = x => typeof x === 'number' && Number.isFinite(x)
const quiet = (f, other) => { try { return f() } catch { return other } }
const store = () => keeps() ? localStorage : sessionStorage
export const keeps = () => quiet(() => localStorage.getItem(OFF) === null, false)

/** What is read back is checked, as anything from outside: a chat in another form is not there. */
const row = r => r && text(r.text) && text(r.low) ? { text: r.text.slice(0, 3000), low: r.low.slice(0, 600) } : null
/** What Send shows of its own under an answer, or null: texts, a number, and one page of Send. Never an address, never markup. It goes to no model. */
export const card = c => c && text(c.title) && text(c.from) && text(c.page) && /^\/[a-z/-]*$/.test(c.page) && Array.isArray(c.rows) && c.rows.length <= 40 && c.rows.every(row) ? { title: c.title.slice(0, 200), from: c.from.slice(0, 200), says: text(c.says) ? c.says.slice(0, 300) : '', page: c.page, more: Number.isInteger(c.more) && c.more > 0 ? c.more : 0, rows: c.rows.map(row) } : null
const step = s => s && text(s.name) && s.input && typeof s.input === 'object' && text(s.got) ? { name: s.name, input: s.input, got: s.got } : null
const turn = t => t && text(t.q) && text(t.text) && Array.isArray(t.steps) ? { q: t.q, text: t.text, steps: t.steps.map(step).filter(Boolean), end: text(t.end) ? t.end : 'done', more: text(t.more) ? t.more : '', read: Array.isArray(t.read) ? t.read.filter(text) : [], shown: Array.isArray(t.shown) ? t.shown.map(card).filter(Boolean).slice(-4) : [], model: text(t.model) ? t.model : '', own: t.own === true, usd: number(t.usd) ? t.usd : 0, known: t.known === true, tokens: number(t.tokens?.in) && number(t.tokens?.out) ? { in: t.tokens.in, out: t.tokens.out } : null, at: number(t.at) ? t.at : 0 } : null
const chat = c => c && text(c.id) && /^[a-z0-9]{6,24}$/.test(c.id) && number(c.at) && Array.isArray(c.turns) ? { id: c.id, at: c.at, turns: c.turns.map(turn).filter(Boolean) } : null
const read = (where, key) => quiet(() => chat(JSON.parse(where.getItem(key))), null), keys = where => quiet(() => Object.keys(where).filter(k => k.startsWith(CHAT)), [])

export const fresh = () => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), at: Date.now(), turns: [] })
/** The chats that have a question, the newest first. */
export const all = () => quiet(() => keys(store()).map(k => read(store(), k)).filter(c => c?.turns.length).sort((a, b) => b.at - a.at), [])
export const load = id => quiet(() => read(store(), CHAT + id), null)
export const remove = id => quiet(() => store().removeItem(CHAT + id))
export const clear = () => { for (const where of [() => localStorage, () => sessionStorage]) quiet(() => { for (const k of keys(where())) where().removeItem(k) }) }
export const size = () => quiet(() => keys(store()).reduce((n, k) => n + store().getItem(k).length, 0), 0)
/** Writes a chat. What does not fit any more goes, the oldest first, and never this one. false: the browser keeps nothing. */
export function save(c) {
    c.at = Date.now(); const small = { ...c, turns: c.turns.map((t, i) => i === c.turns.length - 1 ? t : { ...t, steps: t.steps.map(s => ({ ...s, got: s.got.slice(0, OLDER) })) }) }, words = JSON.stringify(small)
    const older = all().filter(x => x.id !== c.id).reverse(); while (older.length && (older.length >= MOST || size() + words.length > ROOM)) remove(older.shift().id)
    for (;;) { if (quiet(() => { store().setItem(CHAT + c.id, words); return true }, false)) return true; if (!older.length) return false; remove(older.shift().id) }
}
/** Keep chats, or not. Switched off, what was kept goes, but for the one that is open: it lives on in this tab. */
export function keep(on, open) { if (on) { quiet(() => localStorage.removeItem(OFF)) } else { clear(); quiet(() => localStorage.setItem(OFF, '1')) } if (open?.turns.length) { quiet(() => sessionStorage.removeItem(CHAT + open.id)); save(open) } return keeps() === on }

/** What this tab has open: { chat, model, own }. */
export const now = () => quiet(() => { const n = JSON.parse(sessionStorage.getItem(NOW)); return n && typeof n === 'object' ? { chat: text(n.chat) ? n.chat : '', model: text(n.model) ? n.model : '', own: n.own === true } : {} }, {})
export const here = n => { quiet(() => sessionStorage.setItem(NOW, JSON.stringify(n))) }
