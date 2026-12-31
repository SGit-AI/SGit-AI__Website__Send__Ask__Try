# try.ask.send.sgit.ai

Trials of Ask Send, the panel in [send.sgit.ai](https://send.sgit.ai) where one asks about Send ([Issues__Send #933](https://github.com/SovereignWebsite/Issues__Send/issues/933)). New versions and ideas come here first. What is good goes to [ask.send.sgit.ai](https://github.com/SGit-AI/SGit-AI__Website__Send__Ask) or into Send, as a version of its own.

**Nothing here is in use by Send.** It is an address of its own, so that a mistake here reaches no key and no chat of ask.send.sgit.ai: a browser keeps storage apart by address.

## What stands here
- a copy of the text of each page that Ask Send can read, at the same address as in Send, with the real Ask Send beside it. So a model can open a page, and the chat goes on there
- **the tools by hand,** in the place of the model: what comes back is what a model would get
- **/admin/:** six made-up pages of Admin, where a model can say what waits and look for an issue. Its files (`own/made/`) are made up, some of them try to mislead, and these pages alone may read them: `connect-src` names `/made/` of this address
- **/tests/:** made-up questions, and texts that give orders, against a real model, with the key of the person who starts it

## How it is made
- `python3 tools/take.py <Send, built> <ask.send.sgit.ai>` makes `site/` from the two, and from `own/`. `site/taken.json` says from which commits. The few lines that it changes stand in `CHANGES`
- **an experiment** is a commit on top of a take, in `site/frame/` (the panel with a model) or `site/assets/ask/` (the side of Send). `git diff` against the take shows what would go back. The next take writes over it: first bring it home, or take it out
- `python3 tools/check.py` is the gate: the policy may not be wider, and each page says that it is a trial
- `node --test tests/test_try.mjs`, in Chromium, with a made-up OpenRouter
- a push to `dev` publishes, when both pass

## The terms (cl-1.security.semgrep, 31 December 2026)
No policy of Send or of ask.send.sgit.ai names this address, and Send never frames it. It says at the top that it is a trial and that a key is kept apart here. No inline script, and only the host of the model can be reached.

By cl-1.send.llm@dinis, an AI agent. Apache 2.0, see LICENSE.
