# RegexLab — Regex Tester, Highlighter & Replacer for VS Code

Test regular expressions against your text, see matches highlighted in the editor,
and replace them — all locally.

## Features

- **Test Regex & Highlight Matches** — enter a pattern + flags, matches are highlighted
  in the editor and listed with capture groups (including named groups)
- Remembers your last pattern and flags between sessions
- **Replace All (Pro)** — replace with `$1`, `$2` backreferences
- **Generate Code Snippet (Pro)** — the same pattern as ready-to-paste code in
  JavaScript, Python, Go, Java or C#

## Free vs Pro

| Feature | Free | Pro |
|---|:---:|:---:|
| Test & highlight matches | ✓ | ✓ |
| Match/group report | ✓ | ✓ |
| Replace all with backreferences | — | ✓ |
| Code snippet generation | — | ✓ |

Pro is a one-time purchase licence sold through Gumroad:
<https://tabulane.gumroad.com/l/regexlab-pro>. Buy the licence there,
then run **RegexLab: Activate License Key** and paste the key from your receipt.
The Marketplace listing itself never asks for your legal name or address.

## Commands

- `RegexLab: Test Regex & Highlight Matches`
- `RegexLab: Clear Highlights`
- `RegexLab: Replace All (Pro)`
- `RegexLab: Generate Code Snippet (Pro)`
- `RegexLab: Activate License Key`
- `RegexLab: Show License Status`

Works on the current selection, or the whole file when nothing is selected.
Flags supported: `d g i m s u v y`.

## Privacy

- Everything runs on your machine; no text leaves the editor.
- The only network request is license verification against Gumroad.
- The license key is stored in VS Code **SecretStorage**.
- Gumroad is the merchant of record; buyers see only the store/profile name
  and a support email.

## License & Terms

The source code in this repository is MIT licensed (see `LICENSE`).

Pro features are commercial software licensed to the purchaser through Gumroad:
one license key per purchaser (or per seat, where seat purchase is enabled),
for use on your own machines. Redistributing the packaged extension (.vsix),
sharing or reselling license keys, and removing copyright notices are not
permitted. Gumroad can revoke keys for purchases that are refunded or charged back.

## More from Tabulane

- [DataConvert](https://marketplace.visualstudio.com/items?itemName=tabulane.dataconvert) — Convert JSON, CSV, TSV and YAML locally.
- [MdTable](https://marketplace.visualstudio.com/items?itemName=tabulane.mdtable) — Format and convert Markdown tables.
- [EnvManager](https://marketplace.visualstudio.com/items?itemName=tabulane.envmanager-pro) — Mask and validate .env files.
- [CronExplain](https://marketplace.visualstudio.com/items?itemName=tabulane.cronexplain) — Explain cron expressions and preview next runs.
- [PortDeck](https://marketplace.visualstudio.com/items?itemName=tabulane.portdeck) — See listening ports and free busy ports.
- [DriftGuard](https://marketplace.visualstudio.com/items?itemName=tabulane.driftguard) — Scan for leaked secrets and .env drift.
- [ReleaseNote](https://marketplace.visualstudio.com/items?itemName=tabulane.releasenote) — Generate release notes from git history.
- [AiCommitMate](https://marketplace.visualstudio.com/items?itemName=tabulane.aicommitmate) — Generate commit messages from your staged diff (BYOK AI).
- [ApiDeck](https://marketplace.visualstudio.com/items?itemName=tabulane.apideck-runner) — Run .http requests and inspect API responses.
- [LogLens](https://marketplace.visualstudio.com/items?itemName=tabulane.loglens-plus) — Filter, summarize and export log files.
- [TeamConfigSync](https://marketplace.visualstudio.com/items?itemName=tabulane.teamconfigsync) — Share and compare VS Code settings with your team.
- [UpdateRadar](https://marketplace.visualstudio.com/items?itemName=tabulane.updateradar) — Check npm dependencies against the registry.

All run locally, with optional Pro licenses via Gumroad.
