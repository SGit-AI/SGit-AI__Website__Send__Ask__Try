/* back.mjs: where the sign-in of OpenRouter comes back to. It takes the code out of the address first, hands it over inside this address, and closes. It asks nothing of anybody. */
const got = new URLSearchParams(location.search); history.replaceState(null, '', '/back.html')
const code = got.get('code'), state = got.get('state'), way = new BroadcastChannel('ask-back')
if (code && state) way.postMessage({ code, state })
way.close(); document.body.append(Object.assign(document.createElement('p'), { textContent: code ? 'Signed in. You can close this window. / Já entraste. Podes fechar esta janela.' : 'Not signed in. You can close this window. / Não entraste. Podes fechar esta janela.' })); setTimeout(() => close(), 300)
