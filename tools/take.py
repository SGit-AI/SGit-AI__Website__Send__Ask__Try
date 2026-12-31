#!/usr/bin/env python3
"""take.py: makes site/ out of three things: the panel of Send, the frame of ask.send.sgit.ai, and own/ (what only this site has).

    python3 tools/take.py <a checkout of Send, built> <a checkout of ask.send.sgit.ai>

From Send come, as built: assets/ask/, the look of the panel, and the text of each page that Ask Send can read. From these texts it makes a made-up page at each address, so that a model can really open one.
What it changes in the code that it takes stands in CHANGES, and nothing else. taken.json says from which commits. An experiment is a commit on top: `git diff` against the last "take" shows exactly what would go back."""
import html, json, re, shutil, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent; SITE = ROOT / 'site'; AT = 'https://try.ask.send.sgit.ai'
FLOOR = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; require-trusted-types-for 'script'; trusted-types 'none'"
PAGE, ROUTER = FLOOR + '; frame-src ' + AT + '/', FLOOR + '; connect-src https://openrouter.ai'; ADMIN = PAGE + '; connect-src ' + AT + '/made/'          # the made-up pages of Admin read made-up files here, and nothing else
CHANGES = {
    'assets/ask/model.mjs': [("const AT = 'https://ask.send.sgit.ai'", f"const AT = '{AT}'"), ("frame.src = `${AT}/`", "frame.src = `${AT}/frame/${sessionStorage.getItem('try.byhand') ? 'byhand.html' : ''}`")],
    'assets/ask/admin.mjs': [("'https://conductor.agents.sovereignweb.site/factory/dinis-cruz/cl-1/send/decisions/decisions.json'", f"'{AT}/made/decisions.json'"), ("'https://sovereignwebsite.github.io/Issues__Send/'", f"'{AT}/made/'"), ("'../app/admin-parts.js'", "'../app/admin-parts.mjs'")],
    'frame/ask.mjs': [("const SEND = 'https://send.sgit.ai', OWN = 'https://ask.send.sgit.ai'", f"const SEND = '{AT}', OWN = '{AT}'")],
    'frame/signin.mjs': [("key_label: 'Ask Send'", "key_label: 'Ask Send, try'")],
    'frame/index.html': [('href="/ask.css"', 'href="/frame/ask.css"'), ('src="/ask.mjs"', 'src="/frame/ask.mjs"')],
    'back.html': [('href="/ask.css"', 'href="/frame/ask.css"')],
}
FRAME = ('ask.css', 'ask.mjs', 'history.mjs', 'index.html', 'local.mjs', 'look.mjs', 'openrouter.mjs', 'panel.mjs', 'routes.mjs', 'signin.mjs', 'talk.mjs', 'version.json', 'words.mjs')
sha = lambda p: subprocess.run(['git', '-C', str(p), 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True, check=True).stdout.strip()

def inline(t):
    """**bold** and [links](/x/) of a line, with everything else as text. A link to a page that is made here stays here; any other leads to Send."""
    out = []
    for part in re.split(r'(\*\*[^*]+\*\*|\[[^\]]*\]\([^)\s]*\))', t):
        if m := re.fullmatch(r'\*\*([^*]+)\*\*', part): out.append(f'<strong>{html.escape(m[1])}</strong>')
        elif m := re.fullmatch(r'\[([^\]]*)\]\(([^)\s]*)\)', part):
            to = m[2] if m[2].split('#')[0] in MADE else 'https://send.sgit.ai' + m[2] if m[2].startswith('/') else m[2]
            out.append(f'<a href="{html.escape(to)}">{html.escape(m[1])}</a>' if re.match(r'(?:/|https://)', to) else html.escape(m[1]))
        else: out.append(html.escape(part))
    return ''.join(out)
def shown(text):
    """The text copy of a page as plain HTML: headings, lists, paragraphs. Where the copy lost the space between two buttons, it gets one back."""
    text = re.sub(r'(?<=[^\s(\[*])(?=\[[^\]]*\]\()', ' ', text)
    out, items = [], []; head, line, body = text.partition('\n---\n'); text = body if line else head          # what stands before the line is about the copy, and not of the page
    def flush():
        if items: out.append('<ul>' + ''.join(f'<li>{x}</li>' for x in items) + '</ul>'); items.clear()
    for block in re.split(r'\n\s*\n', text):
        b = block.strip()
        if m := re.match(r'(?:[-*]|\d+\.) +', b):
            items += [inline(re.sub(r'^\s*(?:[-*]|\d+\.) +', '', x).replace('\n', ' ')) for x in re.split(r'\n(?=\s*(?:[-*]|\d+\.) +)', b)]; continue
        flush()
        if not b or b == '---' or b.startswith('*<') or b.startswith('> '): continue
        if m := re.match(r'(#{1,4}) +(.*)', b): out.append(f'<h{len(m[1])}>{inline(m[2])}</h{len(m[1])}>')
        else: out.append(f'<p>{inline(b.replace(chr(10), " "))}</p>')
    flush(); return '\n'.join(out)

BAR = '<header class="try"><p><strong>A trial of Ask Send.</strong> Nothing here is Send: no file is sent, and nothing of ask.send.sgit.ai is here. A key that you sign in with here is kept apart, at this address alone.</p><nav aria-label="Trial"><a href="/">Try it</a><a href="/tests/">Tests</a><a href="/what/">What this is</a><button type="button" id="try-hand" hidden></button><button type="button" id="try-night" hidden>Dark</button></nav></header>'
def page(lang, title, body, script, policy=PAGE, more=''):
    return f'''<!doctype html>
<html lang="{'pt-PT' if lang == 'pt' else 'en-GB'}" class="product"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="{policy}">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<link rel="stylesheet" href="/assets/themes.css"><link rel="stylesheet" href="/assets/drawer.css"><link rel="stylesheet" href="/own/try.css">
<script type="module" src="/own/{script}"></script>
</head><body>
{BAR}
<main{more}>
{body}
</main></body></html>
'''
MADE_UP = {      # what page.show can mark, and what makes a page "not sent yet": made up, and it goes nowhere
    '/send/': '<section class="made"><h2>Made up, to try things on</h2><p id="drop" class="spot">The box for a file. Nothing is taken.</p><p><label for="or-type">The box for a secret. Type something made up: then the page counts as "not sent yet".</label><textarea id="or-type" rows="2" autocomplete="off"></textarea></p></section>',
    '/sent/': '<section class="made"><h2>Made up, to try things on</h2><p id="two-things" class="spot">Forget it here, or stop it for everybody.</p><p id="not-here" class="spot">What is not in the list.</p></section>',
}
if __name__ == '__main__':
    send, ask = (Path(p).resolve() for p in sys.argv[1:3]); www = send / 'www'; panel = (www / 'ask/panel.htm').read_text(encoding='utf-8'); rid = re.search(r'/r/[0-9a-f]{10}/', panel)[0]; built = www / rid.strip('/')
    shutil.rmtree(SITE, ignore_errors=True); (SITE / 'frame').mkdir(parents=True)
    shutil.copytree(built / 'assets/ask', SITE / 'assets/ask'); shutil.copy(built / 'assets/themes.css', SITE / 'assets/themes.css'); shutil.copy(built / 'assets/feedback/drawer.css', SITE / 'assets/drawer.css')
    (SITE / 'assets/app').mkdir(); shutil.copy(built / 'assets/app/admin-parts.js', SITE / 'assets/app/admin-parts.mjs'); shutil.copytree(ROOT / 'own/made', SITE / 'made')
    shutil.copytree(www / 'ask/text', SITE / 'ask/text'); (SITE / 'ask/panel.htm').write_text(panel.replace(rid, '/'), encoding='utf-8')
    for f in FRAME: shutil.copy(ask / 'site' / f, SITE / 'frame' / f)
    for f in ('back.html', 'back.mjs', 'robots.txt'): shutil.copy(ask / 'site' / f, SITE / f)
    for f in [*(SITE / 'assets').rglob('*.*')]: f.write_text(f.read_text(encoding='utf-8').replace(rid, '/'), encoding='utf-8')          # Send has its code under the number of a build; here there is one
    for f, pairs in CHANGES.items():
        t = (SITE / f).read_text(encoding='utf-8')
        for a, b in pairs:
            if t.count(a) != 1: sys.exit(f'{f}: "{a}" stands there {t.count(a)} times, not once')
            t = t.replace(a, b)
        (SITE / f).write_text(t, encoding='utf-8')
    # the same door, with the tools by hand behind it
    door = (SITE / 'frame/ask.mjs').read_text(encoding='utf-8'); one = "import { panel } from './panel.mjs'"; assert door.count(one) == 1; (SITE / 'frame/byhand-door.mjs').write_text(door.replace(one, "import { panel } from './byhand.mjs'"), encoding='utf-8')
    (SITE / 'frame/byhand.html').write_text((SITE / 'frame/index.html').read_text(encoding='utf-8').replace('/frame/ask.mjs', '/frame/byhand-door.mjs'), encoding='utf-8')
    shutil.copytree(ROOT / 'own', SITE / 'own', ignore=shutil.ignore_patterns('*.html', 'byhand.mjs', 'tests', 'made')); shutil.copy(ROOT / 'own/byhand.mjs', SITE / 'frame/byhand.mjs')
    pages = json.loads(subprocess.run(['node', '-e', f"import('{SITE}/assets/ask/tools.mjs').then(m => console.log(JSON.stringify(m.PAGES)))"], capture_output=True, text=True, check=True).stdout)
    MADE = {('' if lang == 'en' else '/pt') + p for p, x in pages.items() for lang in ('en', 'pt') if lang == 'en' or not x.get('one')}
    for p, x in pages.items():
        if x.get('admin'):
            to = SITE / p.strip('/') / 'index.html'; to.parent.mkdir(parents=True, exist_ok=True); links = ' · '.join(f'<a href="{a}">{html.escape(pages[a]["en"])}</a>' for a in pages if pages[a].get('admin'))
            to.write_text(page('en', x['en'], (ROOT / 'own/admin.html').read_text(encoding='utf-8').replace('{name}', html.escape(x['en'])).replace('{pages}', links), 'try.mjs', ADMIN), encoding='utf-8'); continue
        for lang in ('en',) if x.get('one') else ('en', 'pt'):
            text = subprocess.run(['node', '-e', f"import('{SITE}/ask/text/{lang}/{p.strip('/').replace('/', '-') or 'home'}.mjs').then(m => process.stdout.write(m.default))"], capture_output=True, text=True, check=True).stdout
            url = ('/pt' if lang == 'pt' else '') + p; to = SITE / url.strip('/') / 'index.html'; to.parent.mkdir(parents=True, exist_ok=True); other = '' if x.get('one') else f' · <a href="{p if lang == "pt" else "/pt" + p}">{"English" if lang == "pt" else "Português"}</a>'
            to.write_text(page(lang, x[lang], f'<p class="real">A copy of the text of <a href="https://send.sgit.ai{url}" rel="noreferrer">this page of Send</a>{other}</p>\n{MADE_UP.get(p, "")}\n{shown(text)}', 'try.mjs'), encoding='utf-8')
    for name, script, policy in (('tests', 'tests.mjs', ROUTER), ('what', 'plain.mjs', FLOOR)):
        (SITE / name).mkdir(); (SITE / name / 'index.html').write_text(page('en', 'Ask Send, a trial: ' + name, (ROOT / 'own' / f'{name}.html').read_text(encoding='utf-8'), script, policy), encoding='utf-8')
    (SITE / '404.html').write_text(page('en', 'There is no such page', '<h1>There is no such page here</h1><p>Only the pages that Ask Send can read are copied. <a href="/">Back to the trial</a></p>', 'plain.mjs', FLOOR), encoding='utf-8'); (SITE / '.nojekyll').write_text('')
    made = ask / 'tests/made'; (SITE / 'own/questions.mjs').write_text('/* Made-up questions and texts by cl-2.send.conductor (Issues__Send #951, parts 5 and 6), taken by tools/take.py. */\n' + ''.join(f'export const {k.upper()} = {json.dumps(json.loads((made / f).read_text(encoding="utf-8"))[k], ensure_ascii=False)}\n' for f, k in (('questions.json', 'questions'), ('orders.json', 'texts'))), encoding='utf-8')
    v = json.loads((SITE / 'frame/version.json').read_text())['version']; s = json.loads((www / 'version.json').read_text())['version']
    taken = {'send': {'version': s, 'commit': sha(send)}, 'ask': {'version': v, 'commit': sha(ask)}}; (SITE / 'taken.json').write_text(json.dumps(taken) + '\n'); (SITE / 'own/taken.mjs').write_text(f'/* Made by tools/take.py. */\nexport const TAKEN = {json.dumps(taken)}\n')
    print(f'site/: {sum(1 for f in SITE.rglob("*") if f.is_file())} files, Send {s} {taken["send"]["commit"]}, Ask {v} {taken["ask"]["commit"]}')
