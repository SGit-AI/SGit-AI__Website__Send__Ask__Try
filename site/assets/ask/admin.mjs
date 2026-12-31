/* ask/admin.mjs, with its comments: website/assets/ask/admin.mjs of github.com/SGit-AI/SGit-AI__Website__Send */
import { read, words as form, list, has } from '../app/admin-parts.mjs'
import { same, words } from './find.mjs'
import { w } from './words.mjs'
const DECISIONS = 'https://try.ask.send.sgit.ai/made/decisions.json', ISSUES = 'https://try.ask.send.sgit.ai/made/'
export const WAITS = 30, FOUND = 10, LONG = 5000
const SHORT = form(400), TEXT = form(2000), maybe = f => x => x === undefined || f(x), number = x => Number.isInteger(x) && x > 0 && x < 100000, day = x => typeof x === 'string' && /^20\d\d-\d\d-\d\d(T\d\d:\d\d(:\d\d)?Z)?$/.test(x)
const FORMS = {
    waits: has({ v: x => x === 1, checked_at: maybe(day), waiting: list(has({ agent: SHORT, title: SHORT, since: maybe(day), context: list(TEXT, 20), why: TEXT, unlocks: maybe(TEXT), counts: maybe(x => typeof x === 'boolean'), about: maybe(SHORT) }), 200) }),
    issues: has({ issues: list(has({ number, title: SHORT, status: SHORT, source: SHORT }), 20000) }),
    one: has({ description: maybe(form(100000)), links: maybe(list(has({ verb: SHORT, target: SHORT }), 500)) })
}
const kept = new Map(), once = (key, address, f, most) => { if (!kept.has(key)) kept.set(key, read(address, f, most).then(r => r.data).catch(e => { kept.delete(key); throw e })); return kept.get(key) }
const cut = (t, n) => t.length > n ? `${t.slice(0, n)} [cut here: the page has all of it]` : t, stamp = t => t ? t.replace('T', ' ').replace(/(:\d\d)(:\d\d)?Z$/, '$1 UTC') : ''
const COUNTS = w('Your answer on that page counts: the agent acts on it.'), NOTE = w('Your answer on that page is a note, and not yet a yes: the agent asks you in its own session too.'), OF = w('The file is from {}'), OUTSIDE = w('This one came from outside. Read it on the page.')
const WHO = 'agents wrote this, and nobody checked it'

async function waits(which, lang) {
    const d = await once('waits', DECISIONS, FORMS.waits, 200000), all = d.waiting.slice(0, WAITS), from = d.checked_at ? OF[lang].replace('{}', stamp(d.checked_at)) : '', counts = q => (q.counts === true && !q.about ? COUNTS : NOTE)[lang], page = '/admin/decisions/'
    if (!which) return { came: { who: WHO, file_from: stamp(d.checked_at), only: 'the open questions on the page For you', waiting: d.waiting.length, questions: all.map((q, i) => ({ number: i + 1, agent: q.agent, title: q.title, since: stamp(q.since) })) }, shown: { title: w('What waits, as it stands in the file')[lang], from, page, more: d.waiting.length - all.length, rows: all.map((q, i) => ({ text: `${i + 1}. ${q.title}`, low: [q.agent, stamp(q.since)].filter(Boolean).join(' · ') })) } }
    const q = all[which - 1]; if (!q) return { came: { none: `There is no question ${which}. There are ${all.length}.` } }
    let left = LONG; const context = q.context.map(c => { const t = cut(c, Math.max(0, left)); left -= c.length; return t }).filter(t => !t.startsWith(' [cut'))
    return { came: { who: WHO, file_from: stamp(d.checked_at), number: which, agent: q.agent, title: q.title, since: stamp(q.since), context, why: q.why, unlocks: q.unlocks ?? '' }, shown: { title: w('The question, as it stands in the file')[lang], from, page, more: 0, says: counts(q), rows: [{ text: `${which}. ${q.title}`, low: [q.agent, stamp(q.since)].filter(Boolean).join(' · ') }, ...context.map(text => ({ text, low: '' })), { text: q.why, low: w('Why it waits')[lang] }, ...q.unlocks ? [{ text: q.unlocks, low: w('What it unlocks')[lang] }] : []] } }
}
const ours = i => i.source === 'folder', state = i => i.status === 'closed' ? 'closed' : 'open', STATE = { open: w('It is open'), closed: w('It is closed') }, row = (i, lang) => ({ text: `${i.number}: ${i.title}`, low: STATE[state(i)][lang] })
async function find(about, lang) {
    const all = (await once('issues', ISSUES + 'issues.json', FORMS.issues, 5000000)).issues.filter(ours), n = /^\D{0,7}(\d{1,5})$/.exec(about.trim())?.[1], asked = words(about, 'en'), points = i => { const t = words(i.title, 'en'); return asked.filter(a => t.some(b => same(a, b))).length }
    const hits = n ? all.filter(i => i.number === Number(n)) : all.map(i => ({ i, n: points(i) })).filter(x => x.n > 0 && x.n >= asked.length / 2).sort((a, b) => b.n - a.n || (state(b.i) === 'open') - (state(a.i) === 'open') || b.i.number - a.i.number).map(x => x.i), few = hits.slice(0, FOUND)
    return { came: { who: WHO, looked_in: 'the titles of our issues', found: hits.length, issues: few.map(i => ({ number: i.number, title: i.title, state: state(i) })) }, ...few.length && { shown: { title: w('Issues with these words in the title')[lang], from: '', page: '/admin/issues/', more: hits.length - few.length, rows: few.map(i => row(i, lang)) } } }
}
async function issue(n, lang) {
    const all = (await once('issues', ISSUES + 'issues.json', FORMS.issues, 5000000)).issues, i = all.find(i => i.number === n); if (!i) return { came: { none: `There is no issue ${n}.` } }
    if (!ours(i)) return { came: { number: n, state: state(i), outside: 'It came from outside, so its words are not given here. The person reads it on the page Issues.' }, shown: { title: `${n}`, from: '', page: '/admin/issues/', more: 0, says: OUTSIDE[lang], rows: [] } }
    const one = await once(`issue ${n}`, `${ISSUES}issues/send-${n}/issue.json`, FORMS.one, 200000), up = (one.links ?? []).filter(l => l.verb === 'part-of').map(l => all.find(x => ours(x) && `send-${x.number}` === l.target)).filter(Boolean).slice(0, 5)
    return { came: { who: WHO, number: n, title: i.title, state: state(i), text: cut(one.description ?? '', LONG), part_of: up.map(x => ({ number: x.number, title: x.title })) }, shown: { title: w('The issue, as it stands in the file')[lang], from: '', page: '/admin/issues/', more: 0, rows: [row(i, lang), ...one.description ? [{ text: cut(one.description, 600), low: '' }] : []] } }
}
export const admin = ({ name, input }, lang) => name === 'waits.list' ? waits(0, lang) : name === 'waits.read' ? waits(Number(input.which), lang) : name === 'issues.find' ? find(input.about, lang) : issue(Number(input.number), lang)
