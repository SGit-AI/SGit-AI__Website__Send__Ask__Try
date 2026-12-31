#!/usr/bin/env python3
"""The gate of try.ask.send.sgit.ai: python3 tools/check.py. A trial may be unfinished, but its policy may not be wider (cl-1.security.semgrep, 31 December 2026)."""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent; SITE = ROOT / 'site'; sys.path.insert(0, str(ROOT / 'tools')); from take import FLOOR, PAGE, ROUTER, ADMIN, AT
bad, KINDS = [], {'.html', '.htm', '.mjs', '.css', '.json', '.txt', ''}
FRAMED = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src https://openrouter.ai; base-uri 'none'; form-action 'none'; require-trusted-types-for 'script'; trusted-types 'none'"; SHUT = FRAMED.replace(' connect-src https://openrouter.ai;', '')
want = lambda f: FRAMED if f in ('frame/index.html', 'frame/byhand.html') else SHUT if f in ('back.html', 'ask/panel.htm') else ROUTER if f == 'tests/index.html' else FLOOR if f in ('what/index.html', '404.html') else ADMIN if f.startswith('admin/') else PAGE
for p in sorted(SITE.rglob('*')):
    f = p.relative_to(SITE).as_posix()
    if p.name.startswith('.') and p.name != '.nojekyll': bad.append(f'{f}: a hidden file would be published')
    if p.is_symlink() or p.is_file() and p.suffix not in KINDS: bad.append(f'{f}: a kind of file that does not belong here')
    if not p.is_file() or p.name == '.nojekyll': continue
    t = p.read_text(encoding='utf-8')
    if re.search(r'/r/[0-9a-f]{10}/', t): bad.append(f'{f}: an address of a build of Send, which is not here')
    if p.suffix in ('.html', '.htm'):
        first = re.search(r'<head><meta charset="utf-8">\s*<meta http-equiv="Content-Security-Policy" content="([^"]*)">', t)
        if not first or first[1] != want(f): bad.append(f'{f}: the policy is not the one of tools/check.py, or not at the top')
        if re.search(r'<style|\sstyle=|\son[a-z]+=|<iframe|<form|<img|<script(?![^>]*\bsrc="/)', t): bad.append(f'{f}: something that belongs in no page here')
        if 'noindex' not in t: bad.append(f'{f}: search engines may list it')
        if want(f) in (PAGE, ROUTER, FLOOR, ADMIN) and 'A trial of Ask Send.' not in t: bad.append(f'{f}: it does not say that it is a trial')
    elif p.suffix == '.mjs' and not f.startswith('ask/text/'):
        code = re.sub(r'/\*.*?\*/', '', t, flags=re.S)
        for rule, free, why in ((r'innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\b|\bFunction\(|createPolicy', (), 'markup or code from a string'), (r'\bfetch\(', ('assets/app/admin-parts.mjs', 'frame/openrouter.mjs', 'frame/routes.mjs', 'frame/signin.mjs'), 'asks for something'), (r'localStorage', ('frame/history.mjs', 'assets/ask/page.mjs'), 'keeps something'), (r'XMLHttpRequest|WebSocket|EventSource|sendBeacon|document\.cookie|indexedDB', (), 'a way out, or a store')):
            if f not in free and re.search(rule, code): bad.append(f'{f}: {why}')
        if 'https://ask.send.sgit.ai' in code: bad.append(f'{f}: it names ask.send.sgit.ai')
if 'https://send.sgit.ai' in (SITE / 'frame/ask.mjs').read_text(encoding='utf-8').split("const SEND")[1].split('\n')[0]: bad.append('frame/ask.mjs: it would speak with Send')
json.loads((SITE / 'taken.json').read_text())
for b in bad: print(f'::error::{b}')
print('gate: ' + ('FAILED' if bad else 'PASSED')); sys.exit(bool(bad))
