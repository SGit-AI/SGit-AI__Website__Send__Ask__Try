/* panel.mjs: Ask Send with a model, as the person sees it (Issues__Send #933). It is drawn only after ask.mjs has the channel to Send, and `alive` is asked again at each press.
 *
 * Everything is built of nodes and shown as text: nothing that a model or a page says becomes a link, a picture or markup. The two addresses that it can open are OpenRouter's sign-in and the key there. */
import { WORDS } from './words.mjs'
import { chat as chatting, keyInfo } from './openrouter.mjs'
import { talk } from './talk.mjs'
import * as H from './history.mjs'
import { own, start, state } from './local.mjs'
import { clean } from './routes.mjs'
import { kept, drop, signIn, stop as stopSignIn } from './signin.mjs'
/** The choices, and who gets the question. OpenRouter may use this provider alone, and only a route of its public list that keeps nothing: `zdr`, and there `safety_retention: false`, or it may keep a question to look for abuse. So this one of OpenAI goes to Microsoft, and nothing of Google is here today. routes.mjs looks again in each tab. A change here is a release, after tools/models.py. */
export const MODELS = [
    { id: 'mistralai/mistral-5-flash', at: 'mistral', who: 'Mistral' },
    { id: 'anthropic/claude-haiku-5.5', at: 'amazon-bedrock', who: 'Amazon' },
    { id: 'openai/gpt-6-luna', at: 'azure', who: 'Microsoft' },
    { id: 'anthropic/claude-sonnet-5.6', at: 'amazon-bedrock', who: 'Amazon' },
]
export const VERSION = 'v0.1.5'
const HOW = '/learn/ask-send/', MOST = 0.1, el = (tag, more = {}, ...inside) => { const e = Object.assign(document.createElement(tag), more); e.append(...inside.filter(x => x != null)); return e }, fill = (t, ...v) => t.replace(/\{\}/g, () => v.shift())
const money = usd => usd > 0 && usd < 0.0001 ? '< $0.0001' : `$${usd.toFixed(usd < 0.1 ? 4 : 2)}`

/** ask(call, pressed, leave): a tool, at the page of Send: { came } or { no }. send(message): to Send. */
export function panel({ lang, page, tools, ask, send, alive }) {
    const T = WORDS[lang], press = f => (...a) => alive() ? f(...a) : document.body.replaceChildren(), button = (className, textContent, f) => el('button', { type: 'button', className, textContent, onclick: press(f) })
    const p = (className, textContent) => el('p', { className, textContent }), many = n => n.toLocaleString(lang === 'pt' ? 'pt-PT' : 'en-GB'), when = (x, how = { dateStyle: 'medium', timeStyle: 'short' }) => new Date(x).toLocaleString(lang === 'pt' ? 'pt-PT' : 'en-GB', how)
    const bar = el('div', { className: 'bar' }), log = el('div', { className: 'log', tabIndex: 0 }), view = el('div', { className: 'view', hidden: true }), foot = el('div', { className: 'foot' }), live = el('p', { className: 'vh' }), say = t => { live.textContent = t }
    log.setAttribute('role', 'group'); log.setAttribute('aria-label', T.title); live.setAttribute('role', 'status'); document.body.replaceChildren(bar, log, view, foot, live)
    const names = tools.find(t => t.name === 'docs.page')?.names ?? {}, about = n => tools.find(t => t.name === n)?.about ?? n
    // mine: the model of the browser answers. info: what OpenRouter says of the key, and seen: when. shown: which view lies over the chat.
    let tab = H.now(), chat = H.load(tab.chat) ?? H.fresh(), model = MODELS.find(m => m.id === tab.model) ?? MODELS[0], mine = false, info = null, seen = 0, trouble = '', busy = null, routes = null, outs = null, last = null, loads = null, doors = 0, shown = null
    const remember = () => H.here({ chat: chat.turns.length ? chat.id : '', model: model.id, own: mine }), ready = () => !!info || mine

    // ---------- one question with its answer: the same for a new one and for one that is read back ----------
    const stepped = (li, name, input, got, no) => { li.className = no ? 'no' : 'ok'; li.replaceChildren(el('details', {}, el('summary', { textContent: about(name) }), el('p', {}, `${T.asked}: `, el('code', { textContent: `${name} ${JSON.stringify(input)}` })), el('p', { textContent: `${T.came}: ${no ? T.no : got.slice(0, 1500)}` }))) }
    const asks = q => el('h2', { className: 'asked', textContent: q, tabIndex: -1 })
    const counted = t => [t.own ? '' : t.known ? fill(T.cost, money(t.usd)) : t.usd > 0 ? fill(T.least, money(t.usd)) : T.unknown, t.tokens && t.tokens.in ? fill(T.tokens, many(t.tokens.in), many(t.tokens.out)) : ''].filter(Boolean).join(' ')
    /** What Send itself shows of a list or a text, whatever the model made of it (cl-1.security.semgrep, 31 December 2026). */
    const shows = c => el('section', { className: 'box way shown' }, el('h3', { textContent: c.title }), p('low', [T.unchecked, c.from].filter(Boolean).join(' ')), c.rows.length ? el('ul', {}, ...c.rows.map(r => el('li', {}, el('span', { textContent: r.text }), r.low ? p('low', r.low) : null))) : null, c.more ? p('low', fill(T.andmore, c.more)) : null, c.says ? p('', c.says) : null, c.page !== page && Object.hasOwn(names, c.page) ? way(c.page) : null)
    const under = t => [...(t.shown ?? []).map(shows), t.more ? el('p', { className: 'said', textContent: t.more }) : null, p('low', counted(t)), ...t.read.filter(x => Object.hasOwn(names, x)).map(way)].filter(x => x && (x.className !== 'low' || x.textContent))
    const again = t => { const steps = el('ol', { className: 'steps' }); for (const s of t.steps) { const li = el('li'); stepped(li, s.name, s.input, s.got, /^\{"no"/.test(s.got)); steps.append(li) } const q = asks(t.q); log.append(q, el('div', { className: 'box' }, steps, p('text', t.text), ...under(t))); return q }
    /** The way to a page that was read: a press, and the page of Send opens it. */
    const way = to => { const row = el('div', { className: 'row' }), go = async leaves => { const r = await ask({ name: 'page.go', input: { page: to } }, true, leaves); if (r.no === 'unsent') row.replaceChildren(p('', T.unsent), button('pick', T.anyway, () => go(true))); else if ('no' in r) row.append(p('low', T.late)) }; row.append(button('go', fill(T.open, names[to]), () => go(false))); return row }
    /** The chat that is open, as it stands. */
    const paint = () => { log.replaceChildren(el('div', { className: 'box' }, el('h1', { textContent: T.title }), p('low', mine ? T.ownmade : T.made), p('low', H.keeps() ? T.keptall : T.kepttab))); last = null; for (const t of chat.turns) last = again(t); last?.scrollIntoView({ block: 'start' }) }

    // ---------- what is always there ----------
    const sum = c => c.turns.reduce((s, t) => ({ in: s.in + (t.tokens?.in ?? 0), out: s.out + (t.tokens?.out ?? 0), usd: s.usd + t.usd, all: s.all && (t.own || t.known) }), { in: 0, out: 0, usd: 0, all: true })
    const total = c => { const s = sum(c); return `${fill(T.some, many(s.in + s.out))}${s.usd ? `, ${s.all ? '' : '\u2265 '}${money(s.usd)}` : ''}` }
    const topped = () => { const b = (name, text, f) => { const x = button('tab', text, f); x.setAttribute('aria-pressed', shown === name); return x }, had = [...bar.children].indexOf(document.activeElement); bar.replaceChildren(b('chats', T.chats, () => over('chats')), b('settings', T.settings, () => over('settings')), Object.assign(button('tab', T.fresh, begin), { disabled: !!busy || !chat.turns.length && !shown })); if (had >= 0) bar.children[had].focus() }
    const VIEWS = { chats, settings }, over = name => { shown = shown === name ? null : name; view.hidden = !shown; log.hidden = foot.hidden = !!shown; view.replaceChildren(...shown ? VIEWS[shown]() : []); view.scrollTop = 0; topped() }
    const redraw = () => { if (shown) { const at = view.scrollTop; view.replaceChildren(...VIEWS[shown]()); view.scrollTop = at } }
    const begin = () => { if (busy) return; chat = H.fresh(); outs = null; if (shown) over(shown); remember(); if (ready()) { paint(); draw(); foot.querySelector('.ask input').focus() } else door() }
    const part = (title, ...inside) => el('section', { className: 'box way' }, el('h2', { textContent: title }), ...inside), rowed = (...list) => el('dl', {}, ...list.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]))

    // ---------- the chats that are kept ----------
    function chats() {
        const list = H.all(), go = c => { if (busy) busy.abort(); busy = null; chat = c; outs = null; over('chats'); remember(); if (ready()) { paint(); draw() } else door() }
        return [el('div', { className: 'box' }, el('h1', { textContent: T.chats }), p('low', H.keeps() ? T.keptall : T.kepttab)), ...list.length ? list.map(c => el('div', { className: 'chat' }, Object.assign(button('pick', '', () => go(c)), { textContent: c.turns[0].q.slice(0, 90) }), p('low', `${when(c.at)} · ${fill(T.questions, c.turns.length)} · ${total(c)}${c.id === chat.id ? ` · ${T.isopen}` : ''}`), Object.assign(button('bin', T.bin, () => { H.remove(c.id); if (c.id === chat.id) { chat = H.fresh(); remember(); if (ready()) { paint(); draw() } else door() } redraw(); say(T.binned) }), { ariaLabel: `${T.bin}: ${c.turns[0].q.slice(0, 60)}` }))) : [p('', T.nochats)]]
    }

    // ---------- the settings: the connection, the key, this chat, what is kept ----------
    const choose = () => { const s = el('select', { onchange: press(() => { model = MODELS[s.selectedIndex]; remember(); if (info) draw(); else if (!mine) door(); redraw(); (shown ? view : document).querySelector('select')?.focus() }) }, ...MODELS.map(m => el('option', { textContent: `${m.id.split('/')[1]} (${m.who})`, selected: m === model }))); return el('label', { className: 'row' }, `${T.model} `, s) }
    const out = () => el('details', { className: 'what', ontoggle: e => { if (e.target.open) e.target.replaceChildren(el('summary', { textContent: T.out }), p('low', !outs ? T.none : outs.own ? T.ownouts : T.outs), ...outs ? [el('pre', { textContent: JSON.stringify(outs.own ?? outs, null, 1) })] : []) } }, el('summary', { textContent: T.out }))
    /** Who keeps what, by their own pages. */
    const keeping = () => el('details', { className: 'who' }, el('summary', { textContent: T.whokeeps }), ...T.kept.map(t => p('low', fill(t, model.who))))
    function settings() {
        const s = sum(chat), t = chat.turns.at(-1), list = H.all(), used = info ? Math.max(0, info.limit - (info.left ?? info.limit)) : 0, meter = info && Object.assign(el('meter', { min: 0, max: info.limit, value: used }), { ariaLabel: T.spent }), keep = el('input', { type: 'checkbox', checked: H.keeps(), onchange: press(() => { H.keep(keep.checked, chat); redraw(); view.querySelector('input[type=checkbox]').focus(); say(H.keeps() ? T.keptall : T.kepttab) }) })
        return [el('h1', { textContent: T.settings }),
            part(T.link, p(info || mine ? 'good' : 'said', info ? T.linked : mine ? T.linkown : trouble || T.unlinked), ...info ? [rowed([T.asker, `${model.id.split('/')[1]}, ${model.who}`], [T.checked, when(seen, { timeStyle: 'medium' })], [T.route, !routes ? T.routelater : routes.has(model.id) ? T.routegood : T.routebad])] : [], el('div', { className: 'row' }, info ? button('pick', T.recheck, async () => { try { routes = await clean(MODELS) } catch { routes = null } await check(true); redraw(); say(info ? T.linked : trouble) }) : null, ready() ? null : button('go', T.link2, () => { over('settings'); door() }), mine ? button('pick', T.again, leave) : null, ready() ? button('pick', T.back, () => send({ back: 1 })) : null), ready() && !mine ? choose() : null),
            ...info ? [part(T.key, meter, rowed([T.spent, `$${used.toFixed(4)} / $${info.limit.toFixed(2)}`], [T.rest, `$${(info.left ?? 0).toFixed(4)}`], [T.till, when(info.ends)], [T.resets, info.resets ?? T.never]), p('low', T.waits), p('low', T.manage), button('pick', T.leave, leave))] : [],
            part(T.thischat, rowed([T.asked2, many(chat.turns.length)], [T.tin, many(s.in)], [T.tout, many(s.out)], [T.price, `${s.all ? '' : '\u2265 '}${money(s.usd)}`], ...t?.tokens ? [[T.lastone, fill(T.tokens, many(t.tokens.in), many(t.tokens.out))]] : []), p('low', T.whytokens), out()),
            part(T.may, el('ul', {}, ...tools.map(x => el('li', { textContent: `${x.does ?? x.about} (${x.name})` }))), p('low', T.maynot)),
            part(T.keepchats, el('label', { className: 'row' }, keep, T.keepon), p('low', H.keeps() ? T.keptall : T.kepttab), p('low', fill(T.much, list.length, many(Math.ceil(H.size() / 1000)))), list.length ? button('pick', T.binall, () => { H.clear(); chat = H.fresh(); remember(); if (ready()) { paint(); draw() } else door(); redraw(); say(T.binned) }) : null),
            keeping(), Object.hasOwn(names, HOW) ? way(HOW) : null, p('low', `Ask Send ${VERSION}`)].filter(Boolean)
    }

    // ---------- not chosen yet ----------
    /** The model of the browser itself: what the browser says about it, and the button. It loads nothing before the press. */
    function inside() {
        const box = el('div', { className: 'box way' }, el('h2', { textContent: T.own })), n = ++doors
        const go = async () => {
            const c = loads = new AbortController(), says = p('low', T.starting); box.replaceChildren(el('h2', { textContent: T.own }), says, button('pick', T.cancel, () => c.abort())); box.querySelector('.pick').focus(); say(T.starting)
            try { await start({ lang, signal: c.signal, onLoad: x => { says.textContent = x < 1 ? fill(T.loading, Math.floor(x * 100)) : T.starting } }) } catch { if (n !== doors || !alive()) return; loads = null; return door(c.signal.aborted ? undefined : T.noload) }
            if (n !== doors || !alive() || c.signal.aborted) return; loads = null; mine = true; info = null; remember(); paint(); draw(); foot.querySelector('.ask input').focus()
        }
        state(lang).then(s => { if (n !== doors) return; const can = s === 'available', load = s === 'downloadable' || s === 'downloading'; box.append(p('low', T.owns[load ? 'downloadable' : s]), ...can || load ? [button(can ? 'go' : 'pick', can ? T.use : T.get, go)] : []) }); return box
    }
    /** The two ways, what each costs, and who gets the question. */
    function door(said) {
        info = null; mine = false; trouble = said ?? ''; remember(); loads?.abort(); loads = null; const wait = el('div', { className: 'row' }), go = button('go', T.signin, async () => {
            go.hidden = true; wait.replaceChildren(p('low', T.opened), button('pick', T.cancel, stopSignIn)); let ok, how; try { ok = await signIn() } catch (e) { how = T.fault[e.code] ?? T.fault.other } if (!alive()) return; if (ok) return check(); door(how ?? T.closed)
        })
        foot.replaceChildren(button('pick', T.back, () => send({ back: 1 }))); log.replaceChildren(el('div', { className: 'box' }, el('h1', { textContent: T.title }), said && el('p', { className: 'said', textContent: said }) || null, p('', T.lead), p('low', chat.turns.length ? T.goeson : T.trial)), inside(), el('div', { className: 'box way' }, el('h2', { textContent: T.router }), p('low', T.routers), choose(), p('low', T.keeps), keeping(), go, wait)); topped(); if (said) say(said)
    }
    /** What OpenRouter says about the key. One without a limit, or without an end, is dropped (cl-3.security-accountant, cl-1.security.semgrep). quiet: the chat is drawn already. */
    async function check(quiet) {
        const key = kept(); if (!key) return door(); try { info = await keyInfo({ key }); seen = Date.now() } catch (e) { if (e.code === 'key') drop(); return door(T.fault[e.code] ?? T.fault.other) } if (!alive()) return
        if (info.limit === null || !(Date.parse(info.ends) > 0)) { const how = info.limit === null ? T.end.nolimit : T.end.noend; drop(); return door(how) } mine = false; remember(); if (!quiet) paint(); draw()
    }
    const leave = () => { busy?.abort(); busy = null; if (!mine) { drop(); if (!H.keeps()) H.clear(); chat = H.fresh() } outs = null; if (shown) over(shown); door() }          // signed out: nothing of it stays in this tab. What is kept stands under Chats

    // ---------- asking ----------
    function draw() {
        const old = foot.querySelector('.ask input'); if (!ready()) return
        const box = old ?? el('input', { type: 'text', autocomplete: 'off', maxLength: 600, placeholder: T.box, enterKeyHint: 'send', onkeydown: e => { if (e.key === 'Enter' && !e.isComposing && !busy && alive()) { e.preventDefault(); question(box) } } }); box.setAttribute('aria-label', T.boxes); box.setAttribute('aria-describedby', 'line')
        const had = document.activeElement === old, act = button('go act', busy ? T.stop : T.ask, () => busy ? busy.abort() : question(box)), read = Object.assign(button('go read', T.read, () => last?.focus()), { hidden: !last || !!busy })
        foot.replaceChildren(Object.assign(p('line', mine ? T.ownline : fill(T.line, model.who)), { id: 'line' }), el('div', { className: 'ask' }, box, act, read), el('div', { className: 'low state' }, button('plain', mine ? T.ownname : `${model.id.split('/')[1]} · ${fill(T.left, (info.left ?? 0).toFixed(2))}`, () => over('settings')), el('span', { textContent: fill(T.total, total(chat)) }))); if (had) box.focus(); topped()
    }
    async function question(box) {
        const q = box.value.trim(), key = mine ? null : kept(); if (!q) return box.focus(); if (!key && !mine) return door(T.fault.key); const asked = asks(q), steps = el('ol', { className: 'steps' }), text = p('text', ''), stops = new AbortController(), used = model, here = mine, read = new Set(), shown = [], room = el('div', { className: 'box' }, steps, text), to = chat, before = to.turns.filter(t => t.end === 'done' || t.end === 'went').map(t => ({ question: t.q, text: t.text, steps: t.steps }))
        busy = stops; log.append(asked, room); draw(); let at; const follow = () => { if (at === undefined || Math.abs(log.scrollTop - at) < 2) { asked.scrollIntoView({ block: 'start' }); at = log.scrollTop } }; follow(); say(T.working)          // the question stays at the top while its answer grows, until the person scrolls
        const run = async c => { const x = await ask(c); if (c.name === 'docs.page' && 'came' in x) read.add(c.input.page); if (x.shown) shown.push(x.shown); return x }, onText = (_, all) => { text.textContent = all; follow() }, onStep = c => { text.textContent = ''; const li = el('li', { textContent: about(c.name) }); steps.append(li); return x => stepped(li, c.name, c.input, JSON.stringify(x.came) ?? '', 'no' in x) }
        let r; if (here) r = await own({ question: q, before, lang, names, run, onStep, onText, signal: stops.signal, onOut: m => { outs = { own: m } } })
        else try { routes ??= await clean(MODELS) } catch (e) { r = { end: 'fault', fault: e, text: '', usd: 0, known: true, unsent: true } } if (!here && stops.signal.aborted) r = { end: 'stopped', text: '', usd: 0, known: true }; else if (!r && !routes.has(used.id)) r = { end: 'keeps', text: '', usd: 0, known: true, unsent: true }          // nothing has gone out yet
        r ??= await talk({ question: q, before, page, lang, tools, most: MOST, signal: stops.signal, chat: m => chatting({ key, model: used.id, maxTokens: 1200, more: { provider: { only: [used.at], data_collection: 'deny', zdr: true } }, ...m }), run, onStep, onText,
            onOut: m => { outs = { to: `OpenRouter, ${used.who}`, model: used.id, messages: m, tools: tools.map(t => t.name) } } })
        if (!alive() || busy !== stops) return; busy = null; const more = r.end === 'done' || r.end === 'went' ? '' : r.end === 'looks' ? T.looks[r.kind] : r.end === 'fault' ? T.fault[r.fault?.code] ?? T.fault.other : r.end === 'cost' ? fill(T.end.cost, money(MOST)) : here && r.end === 'stopped' ? T.ownstop : r.end === 'keeps' ? fill(T.end.keeps, used.who) : T.end[r.end]
        const goes = r.end === 'went' ? names[r.steps.at(-1).input.page] ?? r.steps.at(-1).input.page : '', t = { q, text: goes ? [r.text, fill(T.went, goes)].filter(Boolean).join('\n\n') : r.text, steps: r.steps ?? [], end: r.end, more, read: [...read], shown: shown.slice(-4), model: used.id, own: here, usd: r.usd ?? 0, known: r.known !== false, tokens: r.tokens ?? null, at: Date.now() }
        text.textContent = t.text; if (r.end === 'looks') { asked.textContent = '•••'; box.value = ''; room.append(el('p', { className: 'said', textContent: more })) } else if (r.unsent) room.append(el('p', { className: 'said', textContent: more }))
        else { to.turns.push(t); H.save(to); remember(); room.append(...under(t)); follow(); if (!more) box.value = '' }          // what looked like a secret, and what never went out, is not kept
        last = asked; draw(); say(more || T.ready); if (r.fault?.code === 'key') { drop(); return door(T.fault.key) } if (!here && r.end !== 'looks' && r.end !== 'went' && !r.unsent) try { info = await keyInfo({ key }) ?? info; seen = Date.now(); if (alive() && !busy && info && !mine) { draw(); redraw() } } catch { /* the old number stays */ }
    }
    addEventListener('keydown', e => { if (e.key === 'Escape' && alive()) busy ? busy.abort() : shown ? over(shown) : send({ close: 1 }) })
    // the tab had the model of the browser: it goes on when it is still there. Nothing is loaded for it before a question.
    if (tab.own) state(lang).then(s => { if (!alive()) return; if (s !== 'available') return check(); mine = true; paint(); draw() }); else check()
}
