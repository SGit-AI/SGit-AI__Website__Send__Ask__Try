/* signin.mjs: the key of the person, from the sign-in of OpenRouter. Their guide: https://openrouter.ai/docs/guides/overview/auth/oauth
 *
 * The key waits in the sessionStorage of this address, in this tab, and nowhere else. The verifier never leaves this file's memory. The window of the sign-in comes back to /back.html,
 * which hands the code over inside this address (BroadcastChannel); it is taken only with the state of the sign-in that is open, once, and changed for a key with the verifier. */
import { HOST, Fault } from './openrouter.mjs'
const KEPT = 'ask.key', WAY = 'ask-back'
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), fresh = () => b64(crypto.getRandomValues(new Uint8Array(32)))
export const kept = () => { try { return sessionStorage.getItem(KEPT) } catch { return null } }
export const drop = () => { try { sessionStorage.removeItem(KEPT) } catch { /* nothing is there */ } }
let open = null
export const stop = () => { open?.end(); open = null }

/** Opens the window of OpenRouter, at a press. It answers with true when a key is there, with false when the person closed the window, and throws a Fault. limit in dollars; the person can change both there. */
export async function signIn({ limit = '1', fetch = globalThis.fetch } = {}) {
    stop(); const win = window.open('', '_blank', 'popup,width=520,height=760'); if (!win) throw new Fault('network', 'The browser did not open the window')          // at once, or the browser thinks that nobody pressed
    const verifier = fresh(), state = fresh(), way = new BroadcastChannel(WAY); let look
    try {
        const code = await new Promise((ok, no) => {
            open = { end: () => ok(null) }; way.onmessage = ({ data: m }) => { if (m && typeof m === 'object' && m.state === state && typeof m.code === 'string' && /^[\w.~-]{4,512}$/.test(m.code)) ok(m.code) }
            look = setInterval(() => { if (win.closed) setTimeout(() => ok(null), 1500) }, 500)
            crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)).then(h => { win.location.replace(`https://openrouter.ai/auth?${new URLSearchParams({ callback_url: `${location.origin}/back.html`, code_challenge: b64(h), code_challenge_method: 'S256', key_label: 'Ask Send, try', limit, expiration: '1-day', state })}`) }).catch(no)
        }); if (!code) return false
        let r; try { r = await fetch(`${HOST}/auth/keys`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, code_verifier: verifier, code_challenge_method: 'S256' }), credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer' }) } catch { throw new Fault('network', 'OpenRouter could not be reached') }
        let key; try { key = (await r.json()).key } catch { /* below */ } if (!r.ok || typeof key !== 'string' || !/^[\x21-\x7e]{8,512}$/.test(key)) throw new Fault('key', 'OpenRouter gave no key', { status: r.status }); sessionStorage.setItem(KEPT, key); return true
    } finally { clearInterval(look); way.close(); open = null }
}
