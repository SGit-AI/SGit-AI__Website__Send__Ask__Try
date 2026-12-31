/* ask.mjs: the door of Ask Send with a model, at an address of its own (Issues__Send #933).
 *
 * GitHub Pages sets no header of ours, and frame-ancestors does not count in a <meta>. So any site can put this page in a frame, and the page itself has to refuse:
 * in a frame it shows nothing and does nothing until the page around it, at exactly SEND, has handed it one end of a channel.
 * It never speaks first, and never by window: so there is no message that another site could catch. Send waits for the frame to load, and then posts to exactly this address.
 * Opened by itself, it says what it is and shows the way to Send. */
import { panel } from './byhand.mjs'
import { card } from './history.mjs'
import { WORDS } from './words.mjs'
const SEND = 'https://try.ask.send.sgit.ai', OWN = 'https://try.ask.send.sgit.ai', LONG = 200000
const el = (tag, more, ...inside) => { const e = Object.assign(document.createElement(tag), more); e.append(...inside); return e }

/** Send has to be the whole tab, and not itself in the frame of somebody else. That the page around us is the top one, every browser says; that it is Send, its message proves.
 *  Where the browser also lists who is around us, the whole list has to be Send. What is not proven is refused. */
const alone = () => origin === OWN && parent !== window && parent === top && !others()
const others = () => [...location.ancestorOrigins ?? []].some(o => o !== SEND)
let port, n = 0
const waiting = new Map(), text = x => typeof x === 'string', plain = x => !!x && typeof x === 'object' && !Array.isArray(x)
/** Asks the page of Send for one tool. pressed: a person pressed for exactly this; what a model asks for never says so. leave: they said that what is unsent may go. { came } or { no }; after eight seconds { no: 'late' }. */
const ask = (call, pressed, leave) => new Promise(ok => { const id = ++n, end = r => { clearTimeout(t); waiting.delete(id); ok(r) }, t = setTimeout(() => end({ no: 'late' }), 8000); waiting.set(id, { call, end }); port.postMessage({ id, call, ...pressed === true && { pressed: true }, ...leave === true && { leave: true } }) })
/** What Send says on the channel, in three forms; anything else is dropped. The text of a page: exactly the one that was asked for, and not too long (cl-1.security.semgrep, 30 December 2026). */
function told({ data: m }) {
    if (!plain(m)) return
    if (m.kind === 'page-text') { if (Object.keys(m).length !== 3 || !text(m.path) || !text(m.text) || m.text.length > LONG) return; for (const w of waiting.values()) if (w.call.name === 'docs.page' && w.call.input.page === m.path) w.end(m.text ? { came: { page: m.path, text: m.text } } : { no: 'late' }); return }
    if (Number.isInteger(m.id)) { const w = waiting.get(m.id); if (w && (text(m.no) || w.call.name !== 'docs.page' && 'came' in m)) w.end(text(m.no) ? { no: m.no } : { came: m.came, ...m.shown && { shown: card(m.shown) } }); return }
    if (m.theme) document.documentElement.dataset.theme = m.theme === 'night' ? 'night' : 'day'
    if (m.hello === 1 && !document.body.firstElementChild && text(m.page) && Array.isArray(m.tools)) {
        const lang = m.lang === 'pt' ? 'pt' : 'en', tools = m.tools.filter(t => plain(t) && /^[a-z]+\.[a-z]+$/.test(t.name) && text(t.about) && (t.does === undefined || text(t.does)) && plain(t.input)); document.documentElement.lang = lang === 'pt' ? 'pt-PT' : 'en-GB'; panel({ lang, page: m.page, tools, ask, send: x => port.postMessage(x), alive: () => !!port && alone() })
    }
}
function hear(e) {
    if (port || e.origin !== SEND || e.source !== parent || e.data !== 'ask-port' || e.ports.length !== 1 || !alone()) return
    port = e.ports[0]; removeEventListener('message', hear); port.onmessage = told; port.postMessage('ask-here')
}
if (parent !== window) addEventListener('message', hear)
else { const lang = /^pt/i.test(navigator.language) ? 'pt' : 'en', W = WORDS[lang]; document.documentElement.lang = lang === 'pt' ? 'pt-PT' : 'en-GB'; document.body.replaceChildren(el('main', {}, el('h1', { textContent: W.what }), el('p', { textContent: W.says }), el('p', {}, el('a', { href: `${SEND}/${lang === 'pt' ? 'pt/' : ''}`, textContent: W.way })))) }
