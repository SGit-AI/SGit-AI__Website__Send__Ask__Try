/* routes.mjs: does this provider still have a route for this model that keeps nothing? From OpenRouter's public list, asked once in a tab, before the first question goes out (Issues__Send #933).
 *
 * The page promises it by name, and the list can change any day. A route with `safety_retention` may keep a question to look for abuse, and an account allows those unless its owner has chosen otherwise:
 * so one of them is enough to leave the provider out, because OpenRouter chooses among its routes. The question is asked with no key, and says nothing about the person. */
import { HOST, Fault } from './openrouter.mjs'
/** The ids of the models whose provider keeps nothing. Throws a Fault when the list cannot be read: then nothing goes out. */
export async function clean(models, { fetch = globalThis.fetch } = {}) {
    let list; try { const r = await fetch(`${HOST}/endpoints/zdr`, { credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer' }); if (r.ok) list = (await r.json()).data } catch { /* below */ }
    if (!Array.isArray(list)) throw new Fault('network', 'The list of routes could not be read')
    return new Set(models.filter(m => { const mine = list.filter(e => e?.model_id === m.id && typeof e.tag === 'string' && e.tag.split('/')[0] === m.at); return mine.length > 0 && mine.every(e => e.safety_retention === false) }).map(m => m.id))
}
