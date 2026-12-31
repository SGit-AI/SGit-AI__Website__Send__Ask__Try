/* try.mjs: a page of the trial, in the place of a page of Send. The drawer is Send's own (assets/ask/page.mjs), opened from the start; around it stands only what button.mjs of Send would make. */
import { beside } from '/assets/ask/page.mjs'
import { bar } from './plain.mjs'
const root = document.documentElement, make = (tag, more, ...inside) => { const e = Object.assign(document.createElement(tag), more); e.append(...inside); return e }
bar(true)
// "Something here is not sent yet": the made-up box, as sendHalf() of Send says it. Never the words.
const box = document.querySelector('#or-type'); if (box) globalThis.sendHalf = () => box.value.trim() ? 'Something is typed.' : ''
const x = make('button', { type: 'button', className: 'fb-x', textContent: '\u2715' }), pane = make('aside', { id: 'fb-pane', className: 'fb-pane' }, make('div', { className: 'fb-pane__bar' }, make('strong', { textContent: 'Messages' }), x), make('p', { className: 'fb-pane__wait', textContent: 'Messages is not part of this trial.' })), again = make('button', { type: 'button', className: 'fb-button', id: 'fb-button', textContent: 'Ask Send' })
x.setAttribute('aria-label', 'Close Ask Send'); document.body.append(again, pane)
const side = beside({ pane, messages: [], close: () => shut(), tab: 'ask', keep: () => {} }), shut = () => { pane.hidden = true; root.classList.remove('fb-open'); side?.closed(); again.focus() }, open = () => { pane.hidden = false; root.classList.add('fb-open') }
x.onclick = shut; again.onclick = open
if (side) open(); else { pane.remove(); again.remove(); document.querySelector('main').prepend(make('p', { className: 'made', textContent: 'On this page there is no Ask Send, as on the real one: it is a closed page.' })) }
