/* plain.mjs: the bar at the top: light or dark, and what stands in the drawer behind /model: Ask Send with a model, or its tools by hand. Both are kept for this tab alone. */
const get = k => { try { return sessionStorage.getItem(k) } catch { return null } }, set = (k, v) => { try { v ? sessionStorage.setItem(k, '1') : sessionStorage.removeItem(k) } catch { /* it is as at first */ } }
export function bar(panel) {
    const root = document.documentElement, night = document.querySelector('#try-night'), hand = document.querySelector('#try-hand')
    const look = () => { const on = !!get('try.night'); root.dataset.theme = on ? 'night' : 'day'; night.setAttribute('aria-pressed', on) }; night.hidden = false; night.onclick = () => { set('try.night', !get('try.night')); look() }; look()
    if (!panel) return; const say = () => { hand.textContent = get('try.byhand') ? 'Use the model' : 'Use the tools by hand' }; hand.hidden = false; say(); hand.onclick = () => { set('try.byhand', !get('try.byhand')); set('send.sgit.ai.ask-model', false); try { sessionStorage.setItem('send.sgit.ai.ask-model', 'true') } catch { /* one types /model */ } location.reload() }
}
if (!document.querySelector('script[src="/own/try.mjs"]')) bar(false)
