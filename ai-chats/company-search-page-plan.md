# Company search page plan

## User

Build a company search web page. It should be good enough to go live
on filesure.in. Users are CAs, lawyers and business owners, using it
for the first time with no instructions, on laptop and phone.

Data: companies.csv in this folder (600 made-up companies). Columns:
company_number, name, old_name, state, incorporated, status,
paid_up_capital_inr.

Must have:
- Search by current name, old name or company number, tolerating
  spelling mistakes and partial input
- Treat "Pvt Ltd" = "Private Limited", "Ltd" = "Limited",
  "(India)" = "India"; ignore case, punctuation and extra spaces
- Filters for state and status
- Each result shows name, old name, number, state, date, status and
  capital, so near-identical companies can be told apart
- Say why it matched (current name, old name or number)
- Ranking: exact number, exact name, starts with, all words, fuzzy.
  Current-name matches rank above old-name matches of equal quality
- Clear states for empty input, very long input, no match (suggest
  what to try), filters hiding all matches, and CSV load failure

Watch out: many companies share a name, and some old names are another
company's current name.

Tech: plain HTML, CSS and JavaScript, no backend, no build step,
relative paths so it works on GitHub Pages. Keep search logic in its
own file, separate from the UI. Escape anything shown on the page.

Before writing code, give me your plan: files, how scoring works, and
the risks. Wait for my OK.

## Assistant

I'll look at the data first so the plan is grounded in what's actually in the CSV.

### Tool Glob File Search

```
{"targetDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","globPattern":"*"}
```

### Tool Run Terminal Command V2

```
{"command":"Get-ChildItem -Force | Select-Object Mode, Length, Name | Format-Table -AutoSize; Get-Content companies.csv -TotalCount 15; (Get-Content companies.csv | Measure-Object -Line).Lines; (Get-Item companies.csv).Length","workingDirectory":"","timeout":30000,"isBackground":false,"description":"List folder and preview companies.csv"}
```

### Tool Run Terminal Command V2

```
{"command":"$r = Import-Csv companies.csv; \"rows: $($r.Count)\"; \"--- states\"; $r | Group-Object state | Sort-Object Count -Descending | ForEach-Object { \"{0,4}  [{1}]\" -f $_.Count, $_.Name }; \"--- status\"; $r | Group-Object status | Sort-Object Count -Descending | ForEach-Object { \"{0,4}  [{1}]\" -f $_.Count, $_.Name }; \"--- dup company_number\"; ($r | Group-Object company_number | Where-Object Count -gt 1 | Measure-Object).Count; \"--- number formats not matching CIN\"; $r | Where-Object { $_.company_number -notmatch '^[LU]\\d{5}[A-Z]{2}\\d{4}[A-Z]{3}\\d{6}$' } | Select-Object -First 20 | ForEach-Object { \"[\" + $_.company_number + \"]\" }; \"--- date formats not yyyy-mm-dd\"; $r | Where-Object { $_.incorporated -notmatch '^\\d{4}-\\d{2}-\\d{2}$' } | Select-Object -First 20 | ForEach-Object { \"[\" + $_.incorporated + \"] \" + $_.name }; \"--- capital not digits\"; $r | Where-Object { $_.paid_up_capital_inr -notmatch '^\\d+$' } | Select-Object -First 20 | ForEach-Object { \"[\" + $_.paid_up_capital_inr + \"] \" + $_.name }; \"--- capital range\"; $c = $r | Where-Object { $_.paid_up_capital_inr -match '^\\d+$' } | ForEach-Object { [long]$_.paid_up_capital_inr }; ($c | Measure-Object -Minimum -Maximum) | ForEach-Object { \"$($_.Minimum) .. $($_.Maximum)\" }; \"--- old_name filled\"; ($r | Where-Object { $_.old_name -ne '' }).Count","workingDirectory":"","timeout":30000,"isBackground":false,"description":"Profile CSV columns and formats"}
```

### Tool Run Terminal Command V2

```
{"command":"$r = Import-Csv companies.csv; \"--- exact duplicate current names (raw)\"; $g = $r | Group-Object name | Where-Object Count -gt 1 | Sort-Object Count -Descending; \"groups: $($g.Count), rows: $(($g | Measure-Object Count -Sum).Sum)\"; $g | Select-Object -First 12 | ForEach-Object { \"{0,3}  {1}\" -f $_.Count, $_.Name }; \"--- names with odd chars (non letter/space)\"; $r | Where-Object { $_.name -match '[^A-Za-z ]' } | Select-Object -First 40 | ForEach-Object { \"[\" + $_.name + \"]\" }; \"count: \" + ($r | Where-Object { $_.name -match '[^A-Za-z ]' }).Count; \"--- old names with odd chars\"; $r | Where-Object { $_.old_name -match '[^A-Za-z ]' } | Select-Object -First 40 | ForEach-Object { \"[\" + $_.old_name + \"]\" }; \"count: \" + ($r | Where-Object { $_.old_name -match '[^A-Za-z ]' }).Count; \"--- leading/trailing/double spaces\"; ($r | Where-Object { $_.name -match '^\\s|\\s$|\\s{2,}' -or $_.old_name -match '^\\s|\\s$|\\s{2,}' }).Count; \"--- case variants\"; $r | Where-Object { $_.name -cmatch '^[A-Z\\s\\W]+$' -or $_.name -cmatch '^[a-z\\s\\W]+$' } | Select-Object -First 10 | ForEach-Object { \"[\" + $_.name + \"]\" }; \"--- name suffix tail tokens\"; $r | ForEach-Object { ($_.name -split '\\s+' | Select-Object -Last 2) -join ' ' } | Group-Object | Sort-Object Count -Descending | ForEach-Object { \"{0,4}  [{1}]\" -f $_.Count, $_.Name }; \"--- old name tail tokens\"; $r | Where-Object { $_.old_name } | ForEach-Object { ($_.old_name -split '\\s+' | Select-Object -Last 2) -join ' ' } | Group-Object | Sort-Object Count -Descending | ForEach-Object { \"{0,4}  [{1}]\" -f $_.Count, $_.Name }","workingDirectory":"","timeout":30000,"isBackground":false,"description":"Profile name duplicates and oddities"}
```

### Tool Run Terminal Command V2

```
{"command":"Get-Command python, python3, py, node -ErrorAction SilentlyContinue | Select-Object Name, Source | Format-Table -AutoSize; $b = [System.IO.File]::ReadAllBytes(\"$PWD\\companies.csv\"); \"first bytes: \" + (($b[0..5] | ForEach-Object { $_.ToString('X2') }) -join ' '); \"CR count: \" + ($b | Where-Object { $_ -eq 13 }).Count; \"LF count: \" + ($b | Where-Object { $_ -eq 10 }).Count; \"quote count: \" + ($b | Where-Object { $_ -eq 34 }).Count; \"non-ascii: \" + ($b | Where-Object { $_ -gt 127 }).Count; \"last byte: \" + $b[-1]","workingDirectory":"","timeout":30000,"isBackground":false,"description":"Check tooling and CSV byte-level details"}
```

### Tool Run Terminal Command V2

```
{"command":"@'\nconst fs=require('fs');\nconst lines=fs.readFileSync('companies.csv','utf8').trim().split('\\n').slice(1).map(l=>l.split(','));\nconst norm=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean).map(t=>t==='pvt'?'private':t==='ltd'?'limited':t).join(' ');\nconst rows=lines.map(c=>({num:c[0],name:c[1],old:c[2],state:c[3],inc:c[4],status:c[5],cap:c[6],n:norm(c[1]),o:norm(c[2]||'')}));\nconsole.log('cols per row distinct:',[...new Set(lines.map(l=>l.length))]);\nconst by={};rows.forEach(r=>(by[r.n]=by[r.n]||[]).push(r));\nconst groups=Object.values(by).filter(g=>g.length>1);\nconsole.log('normalized dup name groups:',groups.length,'rows:',groups.reduce((a,g)=>a+g.length,0),'max:',Math.max(...groups.map(g=>g.length)));\nconst mixed=groups.filter(g=>new Set(g.map(r=>r.name)).size>1);\nconsole.log('groups that are dup only after normalization:',mixed.length);\nmixed.slice(0,4).forEach(g=>console.log('  ',[...new Set(g.map(r=>r.name))].join(' | ')));\nconst same=groups.filter(g=>g.some((a,i)=>g.some((b,j)=>j>i&&a.state===b.state)));\nconsole.log('dup groups with two rows in same state:',same.length);\nconst same2=groups.filter(g=>g.some((a,i)=>g.some((b,j)=>j>i&&a.state===b.state&&a.status===b.status)));\nconsole.log('dup groups same state+status:',same2.length);\nconst oldIsCur=rows.filter(r=>r.o&&by[r.o]);\nconsole.log('old names equal to some current name:',oldIsCur.length);\noldIsCur.slice(0,6).forEach(r=>console.log('  ',r.num,'|',r.name,'| old:',r.old,'=> current of',by[r.o].map(x=>x.num+(x.num===r.num?'(self)':'')).join(',')));\nconsole.log('old == own current:',rows.filter(r=>r.o&&r.o===r.n).length);\nconst ob={};rows.filter(r=>r.o).forEach(r=>(ob[r.o]=ob[r.o]||[]).push(r));\nconsole.log('old names shared by >1 company:',Object.values(ob).filter(g=>g.length>1).length);\nconst tok={};rows.forEach(r=>r.n.split(' ').forEach(t=>tok[t]=(tok[t]||0)+1));\nconsole.log('distinct name tokens:',Object.keys(tok).length);\nconsole.log(Object.entries(tok).sort((a,b)=>b[1]-a[1]).map(e=>e[0]+':'+e[1]).join(' '));\nconst otok={};rows.filter(r=>r.o).forEach(r=>r.o.split(' ').forEach(t=>{if(!tok[t])otok[t]=(otok[t]||0)+1}));\nconsole.log('tokens only in old names:',JSON.stringify(otok));\nconsole.log('CIN prefix L/U:',rows.filter(r=>r.num[0]==='L').length,rows.filter(r=>r.num[0]==='U').length);\nconsole.log('CIN state codes:',[...new Set(rows.map(r=>r.num.slice(6,8)+'='+r.state))].join(' '));\nconsole.log('CIN year != inc year:',rows.filter(r=>r.num.slice(8,12)!==r.inc.slice(0,4)).length);\nconsole.log('CIN type codes:',JSON.stringify(rows.reduce((a,r)=>(a[r.num.slice(12,15)]=(a[r.num.slice(12,15)]||0)+1,a),{})));\nconsole.log('last6 unique:',new Set(rows.map(r=>r.num.slice(15))).size,'range',rows.map(r=>r.num.slice(15)).sort()[0],rows.map(r=>r.num.slice(15)).sort().pop());\nconsole.log('inc range:',rows.map(r=>r.inc).sort()[0],rows.map(r=>r.inc).sort().pop());\nconsole.log('invalid dates:',rows.filter(r=>isNaN(Date.parse(r.inc))||new Date(r.inc).toISOString().slice(0,10)!==r.inc).length);\nconsole.log('PLC but name has private / PTC but no private:',rows.filter(r=>r.num.slice(12,15)==='PLC'&&/private/.test(r.n)).length,rows.filter(r=>r.num.slice(12,15)==='PTC'&&!/private/.test(r.n)).length);\n'@ | Set-Content -Encoding utf8 $env:TEMP\\prof.js; node $env:TEMP\\prof.js","workingDirectory":"","timeout":30000,"isBackground":false,"description":"Profile normalized duplicates and old-name collisions"}
```

## Assistant

I've read the CSV but written no code yet. Here is the plan, and I'll wait for your OK.

## What the data looks like

- **Rows:** 600 companies, 10 states, 4 statuses (Active, Amalgamated, Strike Off, Under Liquidation). Every number is a unique 21-character CIN, dates are all `YYYY-MM-DD`, and capital is always whole rupees.
- **Shared names:** 321 of the 600 companies share their name with at least one other, up to 5 per name. Seven of those pairs have the same state and status too, so only number, date and capital tell them apart.
- **"(India)" collisions:** 7 name groups only become identical once "(India)" is treated as "India".
- **Old names:** 90 companies have one, 35 written as "Pvt Ltd". 53 of the 90 are another company's current name.
- **Vocabulary:** names are built from only 40 distinct words, so loose fuzzy matching would return a wall of results.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page structure: search box, two filters, status area, results list |
| `css/styles.css` | Mobile-first layout; no external fonts or CDNs |
| `js/search.js` | All search logic, no DOM access: CSV parsing, normalising, matching, ranking |
| `js/app.js` | UI only: loads the CSV, reads inputs, renders results and states |
| `tests/search.test.js` | Plain Node tests for `search.js`, no dependencies; not needed by the site |
| `companies.csv` | Unchanged |

## How scoring works

**Normalising** applies to both the query and the names. It lowercases, turns punctuation into spaces, collapses spaces, then maps `pvt` to `private` and `ltd` to `limited`. "(India)" becomes "india" through the punctuation step. "Limited" and "Private Limited" stay different, because they are different companies.

Each company is checked against current name, old name and number. It appears once, with its best match.

| Tier | Rule | Example |
|---|---|---|
| 1. Exact number | Query, stripped to letters and digits, equals the full number | `u63241up2023ptc100000` |
| 2. Exact name | Normalised query equals the normalised name. If the query has no "Limited" or "Private Limited" ending, the name's ending is ignored too | "kaveriya trading", "Kaveriya Trading Pvt. Ltd" |
| 3. Starts with | Name starts with the query (last word may be half-typed), or number starts with the query | "kaveriya tra", `U63241` |
| 4. All words | Every query word is in the name, in any order, or the query appears inside the number (4+ characters) | "trading kaveriya", `100000` |
| 5. Fuzzy | Every query word matches a name word with typos allowed: none for words up to 3 letters, 1 for 4–7, 2 for 8+. Also a near-complete number with 1–2 wrong characters | "kaveria tradng" |

Order within a tier:
1. Fewer typos.
2. Current name before old name.
3. Fewer extra words in the name.
4. Name A–Z.
5. Active first, then newest incorporation, then number.

**Match reason:** each result carries a label such as "Current name · exact", "Former name · starts with" or "Company number · exact", with the matched text highlighted. When several results share an exact name, a line above them says so and points to number, state and date.

**Filters** apply after matching, so the page knows when matches exist but are hidden.

## Page states

- **Loading:** search box disabled until the CSV is ready.
- **Empty input:** short prompt with three clickable example searches (a name, an old name, a number).
- **One character:** "keep typing".
- **Very long input:** searches the first 100 characters and says so.
- **No match:** shows the closest names as "did you mean" links, plus tips (try fewer words, check the number, clear filters).
- **Filters hiding everything:** "N matches hidden by your filters" with a Clear filters button.
- **CSV failure:** plain message with a Retry button. This also covers a file with missing columns.

Results show 25 at a time with a "Show more" button and a count.

## Risks

- **Opening the file directly won't work.** Browsers block loading the CSV from `file://`, so double-clicking `index.html` shows the load-failure state. It needs a local server to preview, which I'll use for testing; GitHub Pages is fine.
- **Scale.** Shipping the whole CSV to the browser is fine for 600 rows and up to tens of thousands. It will not work for the full MCA register of millions; that needs a backend.
- **Fuzzy noise.** With only 40 distinct words, I'm keeping typo limits tight and requiring every query word to match. The cost is that an extra wrong word gives "no match" with suggestions rather than loose results.
- **Real data will be messier.** This file has no quoted fields, but real names contain commas, so I'll write a proper CSV parser that handles quotes, Windows line endings and a BOM. Bad rows are skipped, not fatal.
- **Your ranking list doesn't say where partial numbers go.** I've put "number starts with" in tier 3 and "number contains" in tier 4.
- **Branding.** I don't have filesure.in's logo, colours or fonts, so the page will be clean and neutral unless you send them.
- **Escaping.** All data and the echoed query are written as text nodes, never as HTML.

## Defaults you may want to change

- Active companies come first only as a final tie-break between otherwise identical matches.
- Choosing a filter with no search text lists that filter's companies A–Z.
- The query and filters are kept in the URL, so a search can be shared as a link.
- Only the three abbreviations you listed are handled; "(P) Ltd" is not.

I'll verify with the Node tests and in a browser at laptop and phone widths before calling it done.

OK to build?

## User

yes build

## Assistant

Building now: search logic first, then tests, then the UI.

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\search.js","streamContent":"/*\n * Company search logic.\n *\n * No DOM access in this file. In a browser it is available as\n * window.CompanySearch; in Node it can be loaded with require() for tests.\n *\n * Flow: loadCompanies(csvText) -> buildIndex(companies) -> search(index, query, filters)\n */\n(function (root, factory) {\n  'use strict';\n  if (typeof module === 'object' && module.exports) {\n    module.exports = factory();\n  } else {\n    root.CompanySearch = factory();\n  }\n})(typeof self !== 'undefined' ? self : this, function () {\n  'use strict';\n\n  const REQUIRED_COLUMNS = [\n    'company_number',\n    'name',\n    'old_name',\n    'state',\n    'incorporated',\n    'status',\n    'paid_up_capital_inr'\n  ];\n\n  const MAX_QUERY_LENGTH = 100;\n  const MIN_QUERY_LENGTH = 2;\n  const MAX_SUGGESTIONS = 5;\n\n  // Ranking tiers, best first. The number is the sort key.\n  const TIER = {\n    EXACT_NUMBER: 1,\n    EXACT_NAME: 2,\n    STARTS_WITH: 3,\n    ALL_WORDS: 4,\n    FUZZY: 5\n  };\n  const TIER_NAMES = ['', 'exact_number', 'exact_name', 'starts_with', 'all_words', 'fuzzy'];\n\n  // At equal quality a current-name match ranks above an old-name match.\n  const FIELD_RANK = { company_number: 0, name: 1, old_name: 2 };\n\n  // Written-out forms of abbreviations. \"Limited\" and \"Private Limited\" stay\n  // different on purpose: they are different companies.\n  const ABBREVIATIONS = new Map([\n    ['pvt', 'private'],\n    ['ltd', 'limited']\n  ]);\n\n  const WORD_CHARS = /^[\\p{L}\\p{N}\\p{M}]+$/u;\n  const APOSTROPHES = \"'\\u2019\\u2018`\";\n\n  /* ------------------------------------------------------------------ */\n  /* CSV                                                                */\n  /* ------------------------------------------------------------------ */\n\n  // RFC 4180 style parser: quoted fields, doubled quotes, commas and line\n  // breaks inside quotes, CRLF / LF / CR line endings, optional BOM.\n  function parseCsv(text) {\n    const rows = [];\n    let row = [];\n    let field = '';\n    let inQuotes = false;\n    let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;\n\n    for (; i < text.length; i++) {\n      const ch = text[i];\n      if (inQuotes) {\n        if (ch === '\"') {\n          if (text[i + 1] === '\"') {\n            field += '\"';\n            i++;\n          } else {\n            inQuotes = false;\n          }\n        } else {\n          field += ch;\n        }\n      } else if (ch === '\"' && field === '') {\n        inQuotes = true;\n      } else if (ch === ',') {\n        row.push(field);\n        field = '';\n      } else if (ch === '\\n' || ch === '\\r') {\n        if (ch === '\\r' && text[i + 1] === '\\n') i++;\n        row.push(field);\n        field = '';\n        rows.push(row);\n        row = [];\n      } else {\n        field += ch;\n      }\n    }\n    if (field !== '' || row.length) {\n      row.push(field);\n      rows.push(row);\n    }\n    return rows;\n  }\n\n  // Turns CSV text into company objects. Throws if the file is unusable;\n  // individual bad rows are skipped and counted.\n  function loadCompanies(text) {\n    const rows = parseCsv(String(text == null ? '' : text));\n    if (!rows.length) throw new Error('The company file is empty.');\n\n    const header = rows[0].map(function (h) {\n      return h.trim().toLowerCase();\n    });\n    const column = {};\n    const missing = [];\n    REQUIRED_COLUMNS.forEach(function (name) {\n      const at = header.indexOf(name);\n      if (at === -1) missing.push(name);\n      column[name] = at;\n    });\n    if (missing.length) {\n      throw new Error('The company file is missing columns: ' + missing.join(', '));\n    }\n\n    const companies = [];\n    const seen = new Set();\n    let skipped = 0;\n\n    for (let r = 1; r < rows.length; r++) {\n      const cells = rows[r];\n      if (cells.length === 1 && cells[0].trim() === '') continue;\n      const get = function (name) {\n        return (cells[column[name]] || '').trim();\n      };\n      const number = get('company_number');\n      const name = get('name');\n      const key = number.toUpperCase();\n      if (!number || !name || seen.has(key)) {\n        skipped++;\n        continue;\n      }\n      seen.add(key);\n      const capital = get('paid_up_capital_inr').replace(/[,\\s]/g, '');\n      companies.push({\n        company_number: number,\n        name: name,\n        old_name: get('old_name'),\n        state: get('state'),\n        incorporated: get('incorporated'),\n        status: get('status'),\n        paid_up_capital_inr: /^\\d+(\\.\\d+)?$/.test(capital) ? Number(capital) : null\n      });\n    }\n\n    if (!companies.length) throw new Error('The company file has no companies.');\n    return { companies: companies, skipped: skipped };\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* Normalising text                                                   */\n  /* ------------------------------------------------------------------ */\n\n  function foldChar(ch) {\n    if (ch < '\\u0080') return ch.toLowerCase();\n    return ch\n      .normalize('NFKD')\n      .replace(/[\\u0300-\\u036f]/g, '')\n      .toLowerCase();\n  }\n\n  // Splits text into words: lower case, accents removed, punctuation treated\n  // as a space, apostrophes dropped, abbreviations written out. Each word\n  // remembers where it sits in the original text so matches can be highlighted.\n  function tokenize(raw) {\n    const tokens = [];\n    let text = '';\n    let start = 0;\n    let end = 0;\n    let pos = 0;\n\n    function flush() {\n      if (!text) return;\n      const full = ABBREVIATIONS.get(text);\n      tokens.push({\n        text: full || text,\n        start: start,\n        end: end,\n        // plain: one original character per normalised character, so a\n        // partial match can be highlighted character by character.\n        plain: !full && end - start === text.length\n      });\n      text = '';\n    }\n\n    for (const ch of String(raw)) {\n      const next = pos + ch.length;\n      if (APOSTROPHES.indexOf(ch) === -1) {\n        const folded = foldChar(ch);\n        if (folded && WORD_CHARS.test(folded)) {\n          if (!text) start = pos;\n          text += folded;\n          end = next;\n        } else {\n          flush();\n        }\n      }\n      pos = next;\n    }\n    flush();\n    return tokens;\n  }\n\n  function normalizeName(raw) {\n    return tokenize(raw)\n      .map(function (t) {\n        return t.text;\n      })\n      .join(' ');\n  }\n\n  // Number of words making up a trailing \"Limited\" / \"Private Limited\".\n  function legalSuffixLength(words) {\n    const n = words.length;\n    if (!n || words[n - 1] !== 'limited') return 0;\n    return n > 1 && words[n - 2] === 'private' ? 2 : 1;\n  }\n\n  function prepareField(raw) {\n    if (!raw) return null;\n    const tokens = tokenize(raw);\n    if (!tokens.length) return null;\n    const words = tokens.map(function (t) {\n      return t.text;\n    });\n    const suffix = legalSuffixLength(words);\n    return {\n      raw: raw,\n      tokens: tokens,\n      sortKey: words.join(' '),\n      compact: words.join(''),\n      coreCompact: words.slice(0, words.length - suffix).join('')\n    };\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* Index                                                              */\n  /* ------------------------------------------------------------------ */\n\n  function compareText(a, b) {\n    return a < b ? -1 : a > b ? 1 : 0;\n  }\n\n  function uniqueSorted(values) {\n    return Array.from(new Set(values.filter(Boolean))).sort(function (a, b) {\n      return a.localeCompare(b);\n    });\n  }\n\n  // Returns a test for \"is this a word, or the start of a word, used in any\n  // company name\". Spelling correction is only applied to words that fail it.\n  function makeKnownWordTest(words) {\n    const sorted = Array.from(words).sort();\n    return function (word) {\n      let lo = 0;\n      let hi = sorted.length;\n      while (lo < hi) {\n        const mid = (lo + hi) >> 1;\n        if (sorted[mid] < word) lo = mid + 1;\n        else hi = mid;\n      }\n      return lo < sorted.length && sorted[lo].startsWith(word);\n    };\n  }\n\n  function buildIndex(companies) {\n    const vocabulary = new Set();\n    const nameFrequency = new Map();\n\n    const records = companies.map(function (company) {\n      const name = prepareField(company.name);\n      const old = prepareField(company.old_name);\n      const key = String(company.company_number)\n        .toUpperCase()\n        .replace(/[^A-Z0-9]/g, '');\n\n      if (name) {\n        new Set(\n          name.tokens.map(function (t) {\n            return t.text;\n          })\n        ).forEach(function (word) {\n          nameFrequency.set(word, (nameFrequency.get(word) || 0) + 1);\n        });\n      }\n      [name, old].forEach(function (field) {\n        if (field) {\n          field.tokens.forEach(function (t) {\n            vocabulary.add(t.text);\n          });\n        }\n      });\n\n      return {\n        company: company,\n        name: name,\n        old: old,\n        number: {\n          raw: company.company_number,\n          key: key,\n          plain: key.length === String(company.company_number).length\n        },\n        sortKey: name ? name.sortKey : '',\n        active: String(company.status).toLowerCase() === 'active' ? 1 : 0\n      };\n    });\n\n    // Words found in more than a fifth of all names (\"limited\", \"private\",\n    // \"india\") say little about which company is meant. Used for suggestions.\n    const generic = new Set();\n    nameFrequency.forEach(function (count, word) {\n      if (count > records.length * 0.2) generic.add(word);\n    });\n\n    return {\n      records: records,\n      size: records.length,\n      states: uniqueSorted(\n        companies.map(function (c) {\n          return c.state;\n        })\n      ),\n      statuses: uniqueSorted(\n        companies.map(function (c) {\n          return c.status;\n        })\n      ),\n      isKnownWord: makeKnownWordTest(vocabulary),\n      genericWords: generic\n    };\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* Edit distance                                                      */\n  /* ------------------------------------------------------------------ */\n\n  // Typos allowed for one word, by its length.\n  function wordTypoBudget(length) {\n    return length < 4 ? 0 : length < 8 ? 1 : 2;\n  }\n\n  // Typos allowed when the whole query is compared with spaces removed.\n  // Stricter, because it is only there to catch spacing mistakes.\n  function phraseTypoBudget(length) {\n    return length < 6 ? 0 : length < 12 ? 1 : 2;\n  }\n\n  // One row of the edit-distance table. A swap of two neighbouring\n  // characters counts as one edit.\n  function nextRow(a, b, i, prev, prev2, width) {\n    const cur = new Array(width + 1);\n    cur[0] = i;\n    for (let j = 1; j <= width; j++) {\n      const cost = a[i - 1] === b[j - 1] ? 0 : 1;\n      let value = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);\n      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {\n        value = Math.min(value, prev2[j - 2] + 1);\n      }\n      cur[j] = value;\n    }\n    return cur;\n  }\n\n  function firstRow(width) {\n    const row = new Array(width + 1);\n    for (let j = 0; j <= width; j++) row[j] = j;\n    return row;\n  }\n\n  // Edits needed to turn a into b. Returns max + 1 as soon as it is clear\n  // the answer is above max.\n  function editDistance(a, b, max) {\n    if (Math.abs(a.length - b.length) > max) return max + 1;\n    let prev2 = null;\n    let prev = firstRow(b.length);\n    for (let i = 1; i <= a.length; i++) {\n      const cur = nextRow(a, b, i, prev, prev2, b.length);\n      if (Math.min.apply(null, cur) > max) return max + 1;\n      prev2 = prev;\n      prev = cur;\n    }\n    return Math.min(prev[b.length], max + 1);\n  }\n\n  // Edits needed to turn `query` into the best-fitting beginning of `target`.\n  // Returns { distance, length } where length is how much of target was used,\n  // or null when it takes more than max edits.\n  function prefixDistance(query, target, max) {\n    const width = Math.min(target.length, query.length + max);\n    let prev2 = null;\n    let prev = firstRow(width);\n    for (let i = 1; i <= query.length; i++) {\n      const cur = nextRow(query, target, i, prev, prev2, width);\n      if (Math.min.apply(null, cur) > max) return null;\n      prev2 = prev;\n      prev = cur;\n    }\n    let best = null;\n    for (let j = 0; j <= width; j++) {\n      const closer =\n        best &&\n        prev[j] === best.distance &&\n        Math.abs(j - query.length) <= Math.abs(best.length - query.length);\n      if (!best || prev[j] < best.distance || closer) {\n        best = { distance: prev[j], length: j };\n      }\n    }\n    return best && best.distance <= max ? best : null;\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* Highlight ranges                                                   */\n  /* ------------------------------------------------------------------ */\n\n  // marks: [{ index, length }] where index is a word of the field and length\n  // is how many of its characters matched (-1 for the whole word).\n  // Returns [start, end) pairs in the field's original text.\n  function rangesForMarks(field, marks) {\n    const sorted = marks.slice().sort(function (a, b) {\n      return a.index - b.index;\n    });\n    const ranges = [];\n    let last = null;\n    sorted.forEach(function (mark) {\n      const token = field.tokens[mark.index];\n      const whole = mark.length < 0 || mark.length >= token.text.length || !token.plain;\n      const end = whole ? token.end : token.start + mark.length;\n      if (last && last.whole && last.index === mark.index - 1) {\n        // Neighbouring words: highlight them as one run.\n        last.range[1] = end;\n      } else {\n        last = { range: [token.start, end] };\n        ranges.push(last.range);\n      }\n      last.index = mark.index;\n      last.whole = whole;\n    });\n    return ranges;\n  }\n\n  // Highlight for a match on the first `length` characters of the name with\n  // spaces removed.\n  function rangesForPrefix(field, length) {\n    const marks = [];\n    let remaining = length;\n    for (let j = 0; j < field.tokens.length && remaining > 0; j++) {\n      const size = field.tokens[j].text.length;\n      marks.push({ index: j, length: remaining >= size ? -1 : remaining });\n      remaining -= size;\n    }\n    return rangesForMarks(field, marks);\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* Query                                                              */\n  /* ------------------------------------------------------------------ */\n\n  // \"Kaveriya Trading Pv\" is on its way to \"Pvt\". Until the abbreviation is\n  // complete, keep only the letters it shares with the written-out word, so\n  // results do not vanish for one keystroke.\n  function partialAbbreviation(word) {\n    let result = word;\n    ABBREVIATIONS.forEach(function (full, short) {\n      if (word.length < short.length && short.startsWith(word)) {\n        let shared = 0;\n        while (shared < word.length && full[shared] === word[shared]) shared++;\n        if (shared > 0 && shared < word.length) result = word.slice(0, shared);\n      }\n    });\n    return result;\n  }\n\n  function prepareQuery(index, rawQuery) {\n    const raw = String(rawQuery == null ? '' : rawQuery).trim();\n    const chars = Array.from(raw);\n    const truncated = chars.length > MAX_QUERY_LENGTH;\n    const used = truncated ? chars.slice(0, MAX_QUERY_LENGTH).join('').trim() : raw;\n\n    const words = tokenize(used).map(function (t) {\n      return t.text;\n    });\n    if (words.length) {\n      words[words.length - 1] = partialAbbreviation(words[words.length - 1]);\n    }\n    const number = used.toUpperCase().replace(/[^A-Z0-9]/g, '');\n\n    return {\n      raw: raw,\n      used: used,\n      truncated: truncated,\n      words: words,\n      compact: words.join(''),\n      hasSuffix: legalSuffixLength(words) > 0,\n      // Words not used in any company name are candidates for spelling correction.\n      unknown: words.map(function (word) {\n        return !index.isKnownWord(word);\n      }),\n      number: number,\n      looksLikeNumber: /\\d/.test(number)\n    };\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* Matching one field                                                 */\n  /* ------------------------------------------------------------------ */\n\n  function findUnused(tokens, used, test) {\n    for (let j = 0; j < tokens.length; j++) {\n      if (!used[j] && test(tokens[j].text)) return j;\n    }\n    return -1;\n  }\n\n  // Matches every query word to a different word of the name, in any order.\n  // Returns { edits, marks } or null if some query word has no partner.\n  function matchWords(query, field, allowTypos) {\n    const tokens = field.tokens;\n    const words = query.words;\n    const lastIndex = words.length - 1;\n    const used = new Array(tokens.length).fill(false);\n    const marks = [];\n    const pending = [];\n    let edits = 0;\n\n    function take(j, length) {\n      used[j] = true;\n      marks.push({ index: j, length: length });\n    }\n\n    // Whole-word matches first, so a partial word cannot steal their partner.\n    words.forEach(function (word, k) {\n      const j = findUnused(tokens, used, function (t) {\n        return t === word;\n      });\n      if (j === -1) pending.push(k);\n      else take(j, -1);\n    });\n\n    for (let p = 0; p < pending.length; p++) {\n      const k = pending[p];\n      const word = words[k];\n      const isLast = k === lastIndex;\n      let j;\n\n      // Two query words that are one word in the name: \"blue peak\" / \"Bluepeak\".\n      if (pending[p + 1] === k + 1) {\n        const joined = word + words[k + 1];\n        const nextIsLast = k + 1 === lastIndex;\n        j = findUnused(tokens, used, function (t) {\n          return t === joined || (nextIsLast && t.startsWith(joined));\n        });\n        if (j !== -1) {\n          take(j, tokens[j].text === joined ? -1 : joined.length);\n          p++;\n          continue;\n        }\n      }\n\n      // One query word that is two words in the name: \"kaveriyatrading\".\n      j = -1;\n      for (let a = 0; a + 1 < tokens.length; a++) {\n        if (!used[a] && !used[a + 1] && tokens[a].text + tokens[a + 1].text === word) {\n          j = a;\n          break;\n        }\n      }\n      if (j !== -1) {\n        take(j, -1);\n        take(j + 1, -1);\n        continue;\n      }\n\n      // Start of a word: the word still being typed, or a short form (\"chem\").\n      if (isLast || word.length >= 3) {\n        j = findUnused(tokens, used, function (t) {\n          return t.startsWith(word);\n        });\n        if (j !== -1) {\n          take(j, word.length);\n          continue;\n        }\n      }\n\n      // Spelling mistake, only for words that are not used in any name.\n      if (allowTypos && query.unknown[k]) {\n        const budget = wordTypoBudget(word.length);\n        let best = null;\n        for (let c = 0; budget > 0 && c < tokens.length; c++) {\n          if (used[c]) continue;\n          const target = tokens[c].text;\n          const whole = editDistance(word, target, budget);\n          if (whole <= budget && (!best || whole < best.distance)) {\n            best = { index: c, distance: whole, length: -1 };\n          }\n          if (isLast && word.length >= 4 && target.length > word.length) {\n            const part = prefixDistance(word, target, budget);\n            if (part && (!best || part.distance < best.distance)) {\n              best = { index: c, distance: part.distance, length: part.length };\n            }\n          }\n        }\n        if (best) {\n          take(best.index, best.length);\n          edits += best.distance;\n          continue;\n        }\n      }\n\n      return null;\n    }\n\n    return { edits: edits, marks: marks };\n  }\n\n  // Best match of the query against one name (current or old), or null.\n  function matchName(query, field) {\n    if (!field) return null;\n    const q = query.compact;\n\n    // Exact. Spaces are ignored. If the query has no \"Limited\" / \"Private\n    // Limited\" ending, the name's ending is ignored too.\n    if (q === (query.hasSuffix ? field.compact : field.coreCompact) || q === field.compact) {\n      return { tier: TIER.EXACT_NAME, edits: 0, ranges: rangesForPrefix(field, q.length) };\n    }\n\n    if (field.compact.startsWith(q)) {\n      return { tier: TIER.STARTS_WITH, edits: 0, ranges: rangesForPrefix(field, q.length) };\n    }\n\n    const words = matchWords(query, field, false);\n    if (words) {\n      return { tier: TIER.ALL_WORDS, edits: 0, ranges: rangesForMarks(field, words.marks) };\n    }\n\n    // Fuzzy: only when the query has a word that is not used in any name.\n    if (query.unknown.indexOf(true) === -1) return null;\n\n    let best = null;\n    const typoWords = matchWords(query, field, true);\n    if (typoWords) {\n      best = {\n        tier: TIER.FUZZY,\n        edits: typoWords.edits,\n        ranges: rangesForMarks(field, typoWords.marks)\n      };\n    }\n    const budget = phraseTypoBudget(q.length);\n    if (budget > 0) {\n      const phrase = prefixDistance(q, field.compact, budget);\n      if (phrase && (!best || phrase.distance < best.edits)) {\n        best = {\n          tier: TIER.FUZZY,\n          edits: phrase.distance,\n          ranges: rangesForPrefix(field, phrase.length)\n        };\n      }\n    }\n    return best;\n  }\n\n  // Best match of the query against the company number, or null.\n  function matchNumber(query, number) {\n    if (!query.looksLikeNumber || !number.key) return null;\n    const q = query.number;\n    const key = number.key;\n    const whole = [[0, number.raw.length]];\n\n    if (q === key) {\n      return { tier: TIER.EXACT_NUMBER, edits: 0, ranges: whole };\n    }\n    if (q.length >= 3 && key.startsWith(q)) {\n      return {\n        tier: TIER.STARTS_WITH,\n        edits: 0,\n        ranges: number.plain ? [[0, q.length]] : whole\n      };\n    }\n    if (q.length >= 4) {\n      const at = key.indexOf(q);\n      if (at !== -1) {\n        return {\n          tier: TIER.ALL_WORDS,\n          edits: 0,\n          ranges: number.plain ? [[at, at + q.length]] : whole\n        };\n      }\n    }\n    // A nearly complete number with one or two wrong characters.\n    if (q.length >= 8 && Math.abs(q.length - key.length) <= 2) {\n      const distance = editDistance(q, key, 2);\n      if (distance <= 2) return { tier: TIER.FUZZY, edits: distance, ranges: whole };\n    }\n    return null;\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* Ranking                                                            */\n  /* ------------------------------------------------------------------ */\n\n  // Final tie-break between otherwise equal matches, and the order used when\n  // browsing by filter: name A-Z, active first, newest first, number.\n  function compareRecords(a, b) {\n    return (\n      compareText(a.sortKey, b.sortKey) ||\n      b.active - a.active ||\n      compareText(b.company.incorporated, a.company.incorporated) ||\n      compareText(a.number.key, b.number.key)\n    );\n  }\n\n  function compareQuality(a, b) {\n    return a.tier - b.tier || a.edits - b.edits || a.fieldRank - b.fieldRank;\n  }\n\n  function compareMatches(a, b) {\n    return compareQuality(a, b) || a.extra - b.extra || compareRecords(a.record, b.record);\n  }\n\n  // The best of the three ways a company can match, or null.\n  function matchRecord(query, record) {\n    let best = null;\n\n    function consider(match, fieldName, matchedLength) {\n      if (!match) return;\n      match.field = fieldName;\n      match.fieldRank = FIELD_RANK[fieldName];\n      // How much of the matched text the query does not account for.\n      match.extra = Math.abs(matchedLength - (fieldName === 'company_number' ? query.number.length : query.compact.length));\n      match.record = record;\n      if (!best || compareQuality(match, best) < 0) best = match;\n    }\n\n    consider(matchNumber(query, record.number), 'company_number', record.number.key.length);\n    consider(matchName(query, record.name), 'name', record.name ? record.name.compact.length : 0);\n    consider(matchName(query, record.old), 'old_name', record.old ? record.old.compact.length : 0);\n    return best;\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* Suggestions for a search with no match                             */\n  /* ------------------------------------------------------------------ */\n\n  function suggestNumbers(index, query) {\n    if (!query.looksLikeNumber || query.number.length < 8) return [];\n    const found = [];\n    index.records.forEach(function (record) {\n      const distance = editDistance(query.number, record.number.key, 5);\n      if (distance <= 5) found.push({ record: record, distance: distance });\n    });\n    found.sort(function (a, b) {\n      return a.distance - b.distance || compareRecords(a.record, b.record);\n    });\n    return found.slice(0, 3).map(function (item) {\n      return { text: item.record.company.company_number, detail: item.record.company.name };\n    });\n  }\n\n  // Closest names when not every word could be matched: names sharing the\n  // most distinctive query words, with a more generous typo allowance.\n  function suggestNames(index, query) {\n    const lastIndex = query.words.length - 1;\n    const distinctive = query.words\n      .map(function (word, k) {\n        return { word: word, isLast: k === lastIndex };\n      })\n      .filter(function (item) {\n        return !index.genericWords.has(item.word);\n      });\n    if (!distinctive.length) return [];\n\n    function wordScore(item, field) {\n      const word = item.word;\n      const budget = word.length < 4 ? 0 : Math.min(3, Math.floor(word.length / 3));\n      let best = budget + 1;\n      for (let j = 0; j < field.tokens.length && best > 0; j++) {\n        const target = field.tokens[j].text;\n        if (target === word || ((item.isLast || word.length >= 3) && target.startsWith(word))) {\n          best = 0;\n        } else if (budget > 0) {\n          best = Math.min(best, editDistance(word, target, budget));\n        }\n      }\n      return best <= budget ? best : -1;\n    }\n\n    const byName = new Map();\n    index.records.forEach(function (record) {\n      [record.name, record.old].forEach(function (field) {\n        if (!field) return;\n        let hits = 0;\n        let edits = 0;\n        distinctive.forEach(function (item) {\n          const score = wordScore(item, field);\n          if (score >= 0) {\n            hits++;\n            edits += score;\n          }\n        });\n        if (!hits) return;\n        const candidate = {\n          text: field.raw,\n          key: field.sortKey,\n          hits: hits,\n          edits: edits,\n          extra: Math.abs(field.compact.length - query.compact.length)\n        };\n        const existing = byName.get(field.sortKey);\n        if (!existing || candidate.hits > existing.hits || (candidate.hits === existing.hits && candidate.edits < existing.edits)) {\n          byName.set(field.sortKey, candidate);\n        }\n      });\n    });\n\n    return Array.from(byName.values())\n      .sort(function (a, b) {\n        return b.hits - a.hits || a.edits - b.edits || a.extra - b.extra || compareText(a.key, b.key);\n      })\n      .slice(0, MAX_SUGGESTIONS)\n      .map(function (item) {\n        return { text: item.text, detail: '' };\n      });\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* Search                                                             */\n  /* ------------------------------------------------------------------ */\n\n  /*\n   * search(index, query, { state, status }) returns:\n   *   status       'empty'        nothing typed, no filter chosen\n   *                'browse'       nothing typed, filter chosen: results lists the filtered companies\n   *                'too_short'    fewer than MIN_QUERY_LENGTH letters or digits\n   *                'ok'           results has at least one company\n   *                'no_match'     nothing matches, see suggestions\n   *                'filtered_out' there are matches but the filters hide all of them\n   *   query        { raw, used, truncated }  used is what was actually searched\n   *   total        matches before filters\n   *   hidden       matches removed by filters\n   *   results      [{ company, match, field, edits, ranges }] best first\n   *                  match: exact_number | exact_name | starts_with | all_words | fuzzy\n   *                  field: company_number | name | old_name  (why it matched)\n   *                  ranges: [start, end) pairs to highlight in company[field]\n   *   exactNameCount  how many results are exact name matches\n   *   suggestions  [{ text, detail }] searches to try instead\n   */\n  function search(index, rawQuery, filters) {\n    const query = prepareQuery(index, rawQuery);\n    const state = (filters && filters.state) || '';\n    const status = (filters && filters.status) || '';\n\n    function passesFilters(company) {\n      return (!state || company.state === state) && (!status || company.status === status);\n    }\n\n    const out = {\n      status: 'empty',\n      query: { raw: query.raw, used: query.used, truncated: query.truncated },\n      total: 0,\n      hidden: 0,\n      results: [],\n      exactNameCount: 0,\n      suggestions: []\n    };\n\n    if (query.used === '') {\n      if (state || status) {\n        out.status = 'browse';\n        out.results = index.records\n          .filter(function (record) {\n            return passesFilters(record.company);\n          })\n          .sort(compareRecords)\n          .map(function (record) {\n            return { company: record.company, match: null, field: null, edits: 0, ranges: [] };\n          });\n        out.total = out.results.length;\n      }\n      return out;\n    }\n\n    if (query.compact.length < MIN_QUERY_LENGTH) {\n      out.status = 'too_short';\n      return out;\n    }\n\n    const matches = [];\n    index.records.forEach(function (record) {\n      const match = matchRecord(query, record);\n      if (match) matches.push(match);\n    });\n    matches.sort(compareMatches);\n\n    out.total = matches.length;\n    if (!matches.length) {\n      out.status = 'no_match';\n      const numbers = suggestNumbers(index, query);\n      out.suggestions = numbers.concat(suggestNames(index, query)).slice(0, MAX_SUGGESTIONS);\n      return out;\n    }\n\n    out.results = matches\n      .filter(function (match) {\n        return passesFilters(match.record.company);\n      })\n      .map(function (match) {\n        return {\n          company: match.record.company,\n          match: TIER_NAMES[match.tier],\n          field: match.field,\n          edits: match.edits,\n          ranges: match.ranges\n        };\n      });\n    out.hidden = out.total - out.results.length;\n    out.exactNameCount = out.results.filter(function (result) {\n      return result.match === 'exact_name';\n    }).length;\n    out.status = out.results.length ? 'ok' : 'filtered_out';\n    return out;\n  }\n\n  return {\n    MAX_QUERY_LENGTH: MAX_QUERY_LENGTH,\n    MIN_QUERY_LENGTH: MIN_QUERY_LENGTH,\n    REQUIRED_COLUMNS: REQUIRED_COLUMNS,\n    parseCsv: parseCsv,\n    loadCompanies: loadCompanies,\n    normalizeName: normalizeName,\n    buildIndex: buildIndex,\n    search: search\n  };\n});\n"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\search.js","streamContent":"    if (words.length > 1) {\n      words[words.length - 1] = partialAbbreviation(words[words.length - 1]);\n    }"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\search.js","streamContent":"    if (key.startsWith(q)) {"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\search.js","streamContent":"      const queryLength = fieldName === 'company_number' ? query.number.length : query.compact.length;\n      match.extra = Math.abs(matchedLength - queryLength);"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\tests\\search.test.js","streamContent":"/*\n * Tests for js/search.js. No dependencies.\n * Run from the project folder:  node tests/search.test.js\n */\n'use strict';\n\nconst assert = require('assert');\nconst fs = require('fs');\nconst path = require('path');\nconst S = require('../js/search.js');\n\nconst csv = fs.readFileSync(path.join(__dirname, '..', 'companies.csv'), 'utf8');\nconst data = S.loadCompanies(csv);\nconst index = S.buildIndex(data.companies);\n\nlet passed = 0;\nconst failures = [];\n\nfunction test(name, fn) {\n  try {\n    fn();\n    passed++;\n  } catch (err) {\n    failures.push(name + '\\n    ' + String(err.message).split('\\n').join('\\n    '));\n  }\n}\n\nfunction find(query, filters) {\n  return S.search(index, query, filters);\n}\n\nfunction numbers(result) {\n  return result.results.map(function (r) {\n    return r.company.company_number;\n  });\n}\n\nfunction highlighted(result) {\n  const text = result.company[result.field];\n  return result.ranges.map(function (range) {\n    return text.slice(range[0], range[1]);\n  });\n}\n\nconst TIER_ORDER = ['exact_number', 'exact_name', 'starts_with', 'all_words', 'fuzzy'];\nconst FIELD_ORDER = ['company_number', 'name', 'old_name'];\n\n/* ---------------------------- CSV ---------------------------------- */\n\ntest('csv: quoted commas, doubled quotes, CRLF, BOM, no final newline', function () {\n  const rows = S.parseCsv('\\ufeffa,b\\r\\n\"Smith, Jones & Co\",\"say \"\"hi\"\"\"\\r\\nlast,row');\n  assert.deepStrictEqual(rows, [\n    ['a', 'b'],\n    ['Smith, Jones & Co', 'say \"hi\"'],\n    ['last', 'row']\n  ]);\n});\n\ntest('csv: line break inside a quoted field', function () {\n  assert.deepStrictEqual(S.parseCsv('a,\"b\\nc\"\\n'), [['a', 'b\\nc']]);\n});\n\ntest('load: real file gives 600 companies and skips none', function () {\n  assert.strictEqual(data.companies.length, 600);\n  assert.strictEqual(data.skipped, 0);\n  assert.strictEqual(typeof data.companies[0].paid_up_capital_inr, 'number');\n});\n\ntest('load: missing column is an error', function () {\n  assert.throws(function () {\n    S.loadCompanies('company_number,name\\nU1,Acme Limited\\n');\n  }, /missing columns/);\n});\n\ntest('load: an HTML error page is an error', function () {\n  assert.throws(function () {\n    S.loadCompanies('<!doctype html><html><body>Not found</body></html>');\n  });\n});\n\ntest('load: empty file is an error', function () {\n  assert.throws(function () {\n    S.loadCompanies('');\n  });\n  assert.throws(function () {\n    S.loadCompanies(S.REQUIRED_COLUMNS.join(',') + '\\n');\n  });\n});\n\ntest('load: skips blank lines, rows without number or name, and repeated numbers', function () {\n  const text =\n    S.REQUIRED_COLUMNS.join(',') +\n    '\\nU1,\"Acme, Sons Limited\",,Delhi,2020-01-01,Active,\"1,00,000\"\\n\\n' +\n    'U1,Copy Limited,,Delhi,2020-01-01,Active,1\\n' +\n    ',No Number Limited,,Delhi,2020-01-01,Active,1\\n' +\n    'U2,Beta Limited,,Delhi,2020-01-01,Active,not-a-number\\n';\n  const out = S.loadCompanies(text);\n  assert.strictEqual(out.companies.length, 2);\n  assert.strictEqual(out.skipped, 2);\n  assert.strictEqual(out.companies[0].name, 'Acme, Sons Limited');\n  assert.strictEqual(out.companies[0].paid_up_capital_inr, 100000);\n  assert.strictEqual(out.companies[1].paid_up_capital_inr, null);\n});\n\n/* ------------------------- Normalising ----------------------------- */\n\ntest('normalise: abbreviations, case, punctuation, spaces', function () {\n  assert.strictEqual(S.normalizeName('  ACME   (India)  Pvt. Ltd. '), 'acme india private limited');\n  assert.strictEqual(S.normalizeName('Acme India Private Limited'), 'acme india private limited');\n  assert.strictEqual(S.normalizeName(\"Reddy's Labs Ltd\"), 'reddys labs limited');\n});\n\ntest('normalise: Limited and Private Limited stay different', function () {\n  assert.notStrictEqual(S.normalizeName('Acme Ltd'), S.normalizeName('Acme Pvt Ltd'));\n});\n\n/* --------------------------- Numbers ------------------------------- */\n\ntest('number: exact, ignoring case, spaces and hyphens', function () {\n  ['U63241UP2023PTC100000', 'u63241up2023ptc100000', ' U63241-UP-2023 PTC 100000 '].forEach(function (q) {\n    const out = find(q);\n    assert.strictEqual(out.results.length, 1, q);\n    assert.strictEqual(out.results[0].match, 'exact_number');\n    assert.strictEqual(out.results[0].field, 'company_number');\n    assert.deepStrictEqual(highlighted(out.results[0]), ['U63241UP2023PTC100000']);\n  });\n});\n\ntest('number: beginning of a number', function () {\n  const out = find('U63241');\n  assert.ok(out.results.length >= 1);\n  out.results.forEach(function (r) {\n    assert.strictEqual(r.match, 'starts_with');\n    assert.strictEqual(r.field, 'company_number');\n    assert.ok(r.company.company_number.startsWith('U63241'));\n    assert.deepStrictEqual(highlighted(r), ['U63241']);\n  });\n});\n\ntest('number: part from the middle or end', function () {\n  const out = find('100000');\n  assert.deepStrictEqual(numbers(out), ['U63241UP2023PTC100000']);\n  assert.strictEqual(out.results[0].match, 'all_words');\n  assert.deepStrictEqual(highlighted(out.results[0]), ['100000']);\n});\n\ntest('number: one wrong character and one missing character', function () {\n  const wrong = find('U63241UP2023PTC100008');\n  assert.strictEqual(wrong.results[0].company.company_number, 'U63241UP2023PTC100000');\n  assert.strictEqual(wrong.results[0].match, 'fuzzy');\n  assert.strictEqual(wrong.results[0].field, 'company_number');\n  const missing = find('U63241UP2023PTC10000');\n  assert.strictEqual(missing.results[0].company.company_number, 'U63241UP2023PTC100000');\n});\n\n/* ---------------------------- Names -------------------------------- */\n\ntest('name: Pvt Ltd, case, punctuation and spacing all give the same exact matches', function () {\n  const expected = numbers(find('Chandika Textiles Private Limited'));\n  assert.ok(expected.length >= 1);\n  [\n    'chandika textiles pvt ltd',\n    'CHANDIKA   TEXTILES  PVT. LTD.',\n    'Chandika-Textiles (Private) Limited',\n    '  chandika textiles private limited  '\n  ].forEach(function (q) {\n    assert.deepStrictEqual(numbers(find(q)), expected, q);\n  });\n  assert.strictEqual(find('chandika textiles pvt ltd').results[0].match, 'exact_name');\n});\n\ntest('name: (India) equals India, in both directions', function () {\n  const a = find('Girnar Infra (India) Limited');\n  const b = find('girnar infra india ltd');\n  assert.deepStrictEqual(numbers(a), numbers(b));\n  assert.strictEqual(a.results[0].match, 'exact_name');\n  const names = a.results\n    .filter(function (r) {\n      return r.match === 'exact_name';\n    })\n    .map(function (r) {\n      return r.company.name;\n    });\n  assert.ok(names.indexOf('Girnar Infra (India) Limited') !== -1);\n});\n\ntest('name: without the legal ending is still exact', function () {\n  const out = find('Chandika Textiles');\n  assert.strictEqual(out.results[0].match, 'exact_name');\n  assert.strictEqual(S.normalizeName(out.results[0].company.name), 'chandika textiles private limited');\n});\n\ntest('name: \"Limited\" typed for a \"Private Limited\" company is not exact', function () {\n  const out = find('Chandika Textiles Limited');\n  assert.ok(out.results.length >= 1);\n  out.results.forEach(function (r) {\n    const exactName = S.normalizeName(r.company[r.field]) === 'chandika textiles limited';\n    assert.strictEqual(r.match === 'exact_name', exactName);\n  });\n});\n\ntest('name: every company sharing an exact name is returned, each once', function () {\n  const out = find('Kaveriya Trading Private Limited');\n  const exact = out.results.filter(function (r) {\n    return r.match === 'exact_name' && r.field === 'name';\n  });\n  assert.strictEqual(exact.length, 5);\n  assert.strictEqual(out.exactNameCount >= 5, true);\n  assert.strictEqual(new Set(numbers(out)).size, out.results.length);\n});\n\ntest('name: starts with, last word half typed', function () {\n  const out = find('kaveriya tra');\n  assert.ok(out.results.length >= 5);\n  out.results.forEach(function (r) {\n    assert.strictEqual(r.match, 'starts_with');\n    assert.ok(S.normalizeName(r.company[r.field]).startsWith('kaveriya tra'));\n    assert.deepStrictEqual(highlighted(r), ['Kaveriya Tra']);\n  });\n});\n\ntest('name: all words in any order', function () {\n  const out = find('trading kaveriya');\n  assert.ok(out.results.length >= 5);\n  out.results.forEach(function (r) {\n    assert.strictEqual(r.match, 'all_words');\n    const name = S.normalizeName(r.company[r.field]);\n    assert.ok(name.indexOf('kaveriya') !== -1 && name.indexOf('trading') !== -1);\n  });\n});\n\ntest('name: short form of a middle word', function () {\n  const out = find('devgiri chem pvt ltd');\n  assert.ok(out.results.length >= 5);\n  out.results.forEach(function (r) {\n    assert.ok(S.normalizeName(r.company[r.field]).indexOf('devgiri chemicals') !== -1);\n  });\n});\n\ntest('name: spelling mistakes', function () {\n  ['kaveria tradng', 'Kavreiya Trading Pvt Ltd', 'kaveriya traidng', 'vasundhara chemicals'].forEach(function (q) {\n    const out = find(q);\n    assert.ok(out.results.length >= 1, q + ' should match');\n    out.results.forEach(function (r) {\n      assert.strictEqual(r.match, 'fuzzy', q);\n      assert.ok(r.edits >= 1);\n    });\n  });\n  const names = find('kaveria tradng').results.map(function (r) {\n    return S.normalizeName(r.company[r.field]);\n  });\n  names.forEach(function (name) {\n    assert.ok(name.indexOf('kaveriya trading') === 0, name);\n  });\n});\n\ntest('name: a mistake in the word still being typed', function () {\n  const out = find('kaveriya tradn');\n  assert.ok(out.results.length >= 5);\n  assert.strictEqual(out.results[0].match, 'fuzzy');\n});\n\ntest('name: words split or run together', function () {\n  const split = find('blue peak infra');\n  assert.ok(split.results.length >= 1);\n  split.results.forEach(function (r) {\n    assert.ok(S.normalizeName(r.company[r.field]).indexOf('bluepeak infra') === 0);\n  });\n  assert.ok(find('infra blue peak').results.length >= 1);\n  assert.ok(find('kaveriyatrading').results.length >= 5);\n  assert.ok(find('blue peek infra').results.length >= 1, 'split and misspelt');\n});\n\ntest('name: correctly spelt words do not pull in look-alikes', function () {\n  ['infra', 'india', 'agro', 'steels'].forEach(function (q) {\n    const out = find(q);\n    assert.ok(out.results.length >= 1, q);\n    out.results.forEach(function (r) {\n      assert.notStrictEqual(r.match, 'fuzzy', q + ' matched ' + r.company[r.field]);\n    });\n  });\n});\n\ntest('name: results do not vanish while an abbreviation is being typed', function () {\n  ['Kaveriya Trading P', 'Kaveriya Trading Pv', 'Kaveriya Trading Pvt', 'Kaveriya Trading Pvt L', 'Kaveriya Trading Pvt Lt', 'Kaveriya Trading Pvt Ltd'].forEach(\n    function (q) {\n      assert.ok(find(q).results.length >= 5, q);\n    }\n  );\n});\n\ntest('name: every prefix of a real name, typed one character at a time, finds it', function () {\n  ['Quillon Agro India Private Limited', 'Girnar Infra (India) Limited', 'Everline Foods Pvt Ltd'].forEach(function (full) {\n    for (let n = 2; n <= full.length; n++) {\n      const q = full.slice(0, n);\n      const out = find(q);\n      assert.ok(out.results.length >= 1, 'no results for \"' + q + '\"');\n    }\n  });\n});\n\n/* --------------------------- Ranking ------------------------------- */\n\ntest('ranking: tiers never go backwards, and current name comes before old name at equal quality', function () {\n  [\n    'Udayan Healthcare',\n    'Harbourly Electricals Private Limited',\n    'kaveriya',\n    'parvatiya agro',\n    'kaveria tradng',\n    'devgiri software pvt ltd',\n    'lotusfield health'\n  ].forEach(function (q) {\n    const results = find(q).results;\n    assert.ok(results.length >= 1, q);\n    for (let i = 1; i < results.length; i++) {\n      const a = results[i - 1];\n      const b = results[i];\n      const tierA = TIER_ORDER.indexOf(a.match);\n      const tierB = TIER_ORDER.indexOf(b.match);\n      assert.ok(tierA <= tierB, q + ': tier order at ' + i);\n      if (tierA === tierB) {\n        assert.ok(a.edits <= b.edits, q + ': typo order at ' + i);\n        if (a.edits === b.edits) {\n          assert.ok(FIELD_ORDER.indexOf(a.field) <= FIELD_ORDER.indexOf(b.field), q + ': field order at ' + i);\n        }\n      }\n    }\n  });\n});\n\ntest('ranking: old name that is another company\\'s current name', function () {\n  const out = find('Harbourly Electricals Private Limited');\n  assert.strictEqual(out.results[0].company.company_number, 'U78609RJ2019PTC145210');\n  assert.strictEqual(out.results[0].match, 'exact_name');\n  assert.strictEqual(out.results[0].field, 'name');\n\n  const formerly = out.results.filter(function (r) {\n    return r.company.company_number === 'U16488TG1997PTC100685';\n  })[0];\n  assert.ok(formerly, 'company that used to have this name is listed');\n  assert.strictEqual(formerly.company.name, 'Manthan Logistics Private Limited');\n  assert.strictEqual(formerly.match, 'exact_name');\n  assert.strictEqual(formerly.field, 'old_name');\n  assert.deepStrictEqual(highlighted(formerly), ['Harbourly Electricals Private Limited']);\n\n  const firstOld = out.results.findIndex(function (r) {\n    return r.match === 'exact_name' && r.field === 'old_name';\n  });\n  const lastCurrent = out.results\n    .map(function (r) {\n      return r.match === 'exact_name' && r.field === 'name';\n    })\n    .lastIndexOf(true);\n  assert.ok(lastCurrent < firstOld);\n});\n\ntest('ranking: old name written as Pvt Ltd is found by the full form', function () {\n  const out = find('Everline Foods Private Limited');\n  const hit = out.results.filter(function (r) {\n    return r.company.company_number === 'U91543WB1991PTC100411';\n  })[0];\n  assert.ok(hit);\n  assert.strictEqual(hit.match, 'exact_name');\n  assert.strictEqual(hit.field, 'old_name');\n  assert.deepStrictEqual(highlighted(hit), ['Everline Foods Pvt Ltd']);\n});\n\ntest('ranking: exact number beats everything, exact name beats starts-with', function () {\n  const out = find('Kaveriya Trading');\n  const firstStartsWith = out.results.findIndex(function (r) {\n    return r.match === 'starts_with';\n  });\n  const lastExact = out.results\n    .map(function (r) {\n      return r.match;\n    })\n    .lastIndexOf('exact_name');\n  assert.ok(firstStartsWith > lastExact && lastExact >= 4);\n  assert.ok(\n    out.results.some(function (r) {\n      return r.company.name === 'Kaveriya Trading India Private Limited' && r.match === 'starts_with';\n    })\n  );\n});\n\ntest('ranking: same query always gives the same order', function () {\n  assert.deepStrictEqual(numbers(find('kaveriya trading')), numbers(find('kaveriya trading')));\n});\n\n/* ---------------------------- Filters ------------------------------ */\n\ntest('filters: state and status narrow the results and report what is hidden', function () {\n  const all = find('kaveriya');\n  const some = find('kaveriya', { state: 'Maharashtra' });\n  assert.ok(some.results.length >= 1 && some.results.length < all.results.length);\n  some.results.forEach(function (r) {\n    assert.strictEqual(r.company.state, 'Maharashtra');\n  });\n  assert.strictEqual(some.total, all.total);\n  assert.strictEqual(some.hidden, all.total - some.results.length);\n\n  const both = find('kaveriya', { state: 'Maharashtra', status: 'Strike Off' });\n  both.results.forEach(function (r) {\n    assert.strictEqual(r.company.status, 'Strike Off');\n  });\n});\n\ntest('filters: hiding every match is its own state', function () {\n  const out = find('U63241UP2023PTC100000', { state: 'Kerala' });\n  assert.strictEqual(out.status, 'filtered_out');\n  assert.strictEqual(out.total, 1);\n  assert.strictEqual(out.hidden, 1);\n  assert.strictEqual(out.results.length, 0);\n});\n\ntest('filters: with nothing typed, lists the filtered companies A-Z', function () {\n  const out = find('', { state: 'Delhi', status: 'Active' });\n  assert.strictEqual(out.status, 'browse');\n  assert.ok(out.results.length >= 1);\n  out.results.forEach(function (r) {\n    assert.strictEqual(r.company.state, 'Delhi');\n    assert.strictEqual(r.company.status, 'Active');\n  });\n  const names = out.results.map(function (r) {\n    return S.normalizeName(r.company.name);\n  });\n  assert.deepStrictEqual(names, names.slice().sort());\n});\n\ntest('filters: lists of states and statuses come from the data', function () {\n  assert.strictEqual(index.states.length, 10);\n  assert.deepStrictEqual(index.statuses, ['Active', 'Amalgamated', 'Strike Off', 'Under Liquidation']);\n});\n\n/* ---------------------------- States ------------------------------- */\n\ntest('state: empty input', function () {\n  ['', '   ', null, undefined].forEach(function (q) {\n    assert.strictEqual(find(q).status, 'empty');\n  });\n});\n\ntest('state: too short, and punctuation only', function () {\n  ['k', ' k ', '.', '()', '---'].forEach(function (q) {\n    assert.strictEqual(find(q).status, 'too_short', JSON.stringify(q));\n  });\n});\n\ntest('state: very long input is cut to the limit and still searched', function () {\n  const long = 'Kaveriya Trading Private Limited ' + 'x'.repeat(500);\n  const out = find(long);\n  assert.strictEqual(out.query.truncated, true);\n  assert.ok(Array.from(out.query.used).length <= S.MAX_QUERY_LENGTH);\n  assert.ok(['ok', 'no_match'].indexOf(out.status) !== -1);\n\n  const start = Date.now();\n  find('kaveria tradng '.repeat(400));\n  find('9'.repeat(5000));\n  assert.ok(Date.now() - start < 1000, 'long input stays fast');\n});\n\ntest('state: no match gives suggestions that themselves find something', function () {\n  const out = find('Kaveriya Spaceships Pvt Ltd');\n  assert.strictEqual(out.status, 'no_match');\n  assert.strictEqual(out.results.length, 0);\n  assert.ok(out.suggestions.length >= 1 && out.suggestions.length <= 5);\n  out.suggestions.forEach(function (s) {\n    assert.ok(/kaveriya/i.test(s.text), s.text);\n    assert.strictEqual(find(s.text).status, 'ok', s.text);\n  });\n});\n\ntest('state: badly mistyped number suggests the nearest numbers', function () {\n  const out = find('U63241UP2032PTC1000');\n  assert.strictEqual(out.status, 'no_match');\n  assert.strictEqual(out.suggestions[0].text, 'U63241UP2023PTC100000');\n  assert.ok(out.suggestions[0].detail.length > 0);\n});\n\ntest('state: nonsense gives no match and no suggestions', function () {\n  const out = find('qqqq zzzz');\n  assert.strictEqual(out.status, 'no_match');\n  assert.deepStrictEqual(out.suggestions, []);\n});\n\ntest('safety: markup in the query is just text', function () {\n  const out = find('<script>alert(1)</script>');\n  assert.ok(['no_match', 'ok'].indexOf(out.status) !== -1);\n  assert.strictEqual(out.query.raw, '<script>alert(1)</script>');\n});\n\n/* ----------------------- Whole-data checks ------------------------- */\n\ntest('every company is first-tier for its own number', function () {\n  data.companies.forEach(function (c) {\n    const out = find(c.company_number);\n    assert.strictEqual(out.results.length, 1, c.company_number);\n    assert.strictEqual(out.results[0].match, 'exact_number');\n  });\n});\n\ntest('every company is an exact match for its own name and its own old name', function () {\n  data.companies.forEach(function (c) {\n    [['name', c.name], ['old_name', c.old_name]].forEach(function (pair) {\n      if (!pair[1]) return;\n      const hit = find(pair[1]).results.filter(function (r) {\n        return r.company.company_number === c.company_number;\n      })[0];\n      assert.ok(hit, c.company_number + ' not found by ' + pair[1]);\n      assert.strictEqual(hit.match, 'exact_name', pair[1]);\n      if (pair[0] === 'name') assert.strictEqual(hit.field, 'name');\n    });\n  });\n});\n\ntest('highlight ranges always sit inside the matched text and do not overlap', function () {\n  ['kaveriya tra', 'trading kaveriya', 'kaveria tradng', 'india', 'U63', '2023', 'blue peak', 'girnar infra india', 'pvt'].forEach(\n    function (q) {\n      find(q).results.forEach(function (r) {\n        const text = r.company[r.field];\n        let previousEnd = 0;\n        assert.ok(r.ranges.length >= 1, q);\n        r.ranges.forEach(function (range) {\n          assert.ok(range[0] >= previousEnd && range[1] > range[0] && range[1] <= text.length, q + ' in ' + text);\n          previousEnd = range[1];\n        });\n      });\n    }\n  );\n});\n\n/* ------------------------------------------------------------------ */\n\nif (failures.length) {\n  console.error(failures.length + ' failed, ' + passed + ' passed\\n');\n  failures.forEach(function (f) {\n    console.error('FAIL ' + f + '\\n');\n  });\n  process.exit(1);\n}\nconsole.log('All ' + passed + ' tests passed');\n"}
```

### Tool Run Terminal Command V2

```
{"command":"node tests/search.test.js","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":30000,"isBackground":false,"description":"Run search logic tests"}
```

## Assistant

All 46 pass on the first run, which I don't trust yet. I'll eyeball real output and break the logic on purpose to confirm the tests can fail.

### Tool Run Terminal Command V2

```
{"command":"@'\nconst fs=require('fs');const S=require('./js/search.js');\nconst idx=S.buildIndex(S.loadCompanies(fs.readFileSync('companies.csv','utf8')).companies);\nfunction show(q,f,limit){const o=S.search(idx,q,f);const by={};o.results.forEach(r=>{const k=r.match+'/'+r.field;by[k]=(by[k]||0)+1});\n console.log('\\n=== '+JSON.stringify(q)+(f?' '+JSON.stringify(f):'')+' -> '+o.status+' total='+o.total+' shown='+o.results.length+' '+JSON.stringify(by));\n o.results.slice(0,limit||6).forEach(r=>{const t=r.company[r.field];let h='',p=0;r.ranges.forEach(([s,e])=>{h+=t.slice(p,s)+'['+t.slice(s,e)+']';p=e});h+=t.slice(p);\n  console.log('  '+(r.match+'/'+r.field+(r.edits?'~'+r.edits:'')).padEnd(26)+h.padEnd(50)+' | '+r.company.name+' | '+r.company.company_number+' '+r.company.state+' '+r.company.status+' '+r.company.incorporated)});\n if(o.suggestions.length)console.log('  suggestions:',o.suggestions.map(s=>s.text+(s.detail?' ('+s.detail+')':'')).join(' ; '));}\nshow('Udayan Healthcare',null,8);\nshow('Harbourly Electricals Private Limited',null,6);\nshow('kaveriya trading',null,12);\nshow('kaveria tradng');\nshow('blue peek infra');\nshow('tarangini chemicals india');\nshow('vasundra chem');\nshow('infra');\nshow('U63');\nshow('2023PTC',null,3);\nshow('kaveriya foods');\nshow('Kaveriya Spaceships Pvt Ltd');\nshow('sahyadri');\nshow('sahyadria logistcs');\nshow('pvt ltd',null,3);\nshow('lotus field healthcare');\nshow('west brook');\nshow('westbrok steel');\nshow('udyan');\nshow('U63241UP2023PTC10000O');\nconst qs=['kaveriya trading','kaveria tradng pvt ltd','U63241UP2023PTC100008','x'.repeat(100),'kaveria tradng '.repeat(7)];\nfor(const q of qs){const t=process.hrtime.bigint();for(let i=0;i<50;i++)S.search(idx,q);console.log('ms/search',(Number(process.hrtime.bigint()-t)/1e6/50).toFixed(2),JSON.stringify(q.slice(0,30)));}\n'@ | Set-Content -Encoding utf8 $env:TEMP\\probe.js; Copy-Item $env:TEMP\\probe.js .\\_probe.js; node _probe.js; Remove-Item _probe.js","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":30000,"isBackground":false,"description":"Probe real search output and timing"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\search.js","streamContent":"      const whole = mark.length < 0 || mark.length >= token.text.length || !token.plain;\n      let start = token.start;\n      let end = whole ? token.end : token.start + mark.length;\n      if (whole) {\n        // A whole word in brackets, as in \"(India)\": include the brackets.\n        const bracket = '([{'.indexOf(field.raw[start - 1]);\n        if (start > 0 && bracket !== -1 && field.raw[end] === ')]}'[bracket]) {\n          start--;\n          end++;\n        }\n      }\n      if (last && last.whole && last.index === mark.index - 1) {\n        // Neighbouring words: highlight them as one run.\n        last.range[1] = end;\n      } else {\n        last = { range: [start, end] };\n        ranges.push(last.range);\n      }"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\tests\\search.test.js","streamContent":"  assert.ok(names.indexOf('Girnar Infra (India) Limited') !== -1);\n});\n\ntest('name: highlight keeps the brackets around (India)', function () {\n  const whole = find('tarangini chemicals india').results[0];\n  assert.deepStrictEqual(highlighted(whole), ['Tarangini Chemicals (India)']);\n  const single = find('india tarangini').results.filter(function (r) {\n    return r.company.name.indexOf('(India)') !== -1;\n  })[0];\n  assert.deepStrictEqual(highlighted(single), ['Tarangini', '(India)']);\n});"}
```

### Tool Run Terminal Command V2

```
{"command":"node tests/search.test.js; $src = \"js\\search.js\"; $bak = \"$env:TEMP\\search.bak.js\"; Copy-Item $src $bak -Force; $orig = [IO.File]::ReadAllText((Resolve-Path $src)); $mutations = @(@(\"rank old name above current\", \"{ company_number: 0, name: 1, old_name: 2 }\", \"{ company_number: 0, name: 2, old_name: 1 }\"), @(\"drop pvt abbreviation\", \"['pvt', 'private'],\", \"\"), @(\"exact name loses to starts-with\", \"EXACT_NAME: 2,`n    STARTS_WITH: 3,\", \"EXACT_NAME: 3,`n    STARTS_WITH: 2,\"), @(\"no typo tolerance\", \"return length < 4 ? 0 : length < 8 ? 1 : 2;\", \"return 0;\"), @(\"filters ignored\", \"return (!state || company.state === state) && (!status || company.status === status);\", \"return true;\"), @(\"fuzzy for known words\", \"if (query.unknown.indexOf(true) === -1) return null;\", \"\"), @(\"suffix always ignored\", \"q === (query.hasSuffix ? field.compact : field.coreCompact)\", \"q === field.coreCompact\")); foreach ($m in $mutations) { $needle = $m[1] -replace \"`n\", \"`n\"; if (-not $orig.Contains($needle)) { $needle = $needle -replace \"`n\", \"`r`n\" }; if (-not $orig.Contains($needle)) { \"MUTATION NOT APPLIED: $($m[0])\"; continue }; [IO.File]::WriteAllText((Resolve-Path $src), $orig.Replace($needle, ($m[2] -replace \"`n\", \"`n\"))); $out = node tests/search.test.js 2>&1 | Select-Object -First 1; \"{0,-34} -> {1}\" -f $m[0], $out }; [IO.File]::WriteAllText((Resolve-Path $src), $orig); \"restored:\"; node tests/search.test.js; (Get-FileHash $src).Hash -eq (Get-FileHash $bak).Hash","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":30000,"isBackground":false,"description":"Run tests, then mutation-check them"}
```

### Tool Get Mcp Tools

```
{"server":"cursor","toolName":"AwaitShell"}
```

### Tool Await

```
{"taskId":"551723","blockUntilMs":30000}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\search.js","streamContent":"    if (q === field.compact || q === field.coreCompact) {"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\search.js","streamContent":"    // Exact: the whole name, or the name without its \"Limited\" / \"Private\n    // Limited\" ending. Spaces are ignored. \"X Limited\" is not an exact match\n    // for \"X Private Limited\"."}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\search.js","streamContent":"      compact: words.join(''),\n      // Words not used"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\tests\\search.test.js","streamContent":"test('name: spelling mistakes when the words are out of order', function () {\n  ['tradng kaveria', 'chemicals vasundhara', 'pvt ltd kaveria tradng'].forEach(function (q) {\n    const out = find(q);\n    assert.ok(out.results.length >= 1, q + ' should match');\n    assert.strictEqual(out.results[0].match, 'fuzzy', q);\n  });\n});\n\ntest('name: a short word gets no typo allowance', function () {\n  assert.strictEqual(find('agr0 xyz').status, 'no_match');\n  assert.strictEqual(find('kaveriya agx').status, 'no_match');\n});\n\ntest('name: a correctly spelt search does not return a near-identical other name', function () {\n  const columns = S.REQUIRED_COLUMNS.join(',');\n  const small = S.buildIndex(\n    S.loadCompanies(\n      columns +\n        '\\nU1,Acme Foods Limited,,Delhi,2020-01-01,Active,1' +\n        '\\nU2,Acme Goods Limited,,Delhi,2020-01-01,Active,1' +\n        '\\nU3,Zenith Traders Limited,Acme Foods Pvt Ltd,Delhi,2020-01-01,Active,1\\n'\n    ).companies\n  );\n  const exact = S.search(small, 'acme foods');\n  assert.deepStrictEqual(\n    exact.results.map(function (r) {\n      return r.company.company_number + ':' + r.match + ':' + r.field;\n    }),\n    ['U1:exact_name:name']\n  );\n  const typo = S.search(small, 'acme fods');\n  assert.strictEqual(typo.results[0].company.company_number, 'U1');\n  assert.strictEqual(typo.results[0].match, 'fuzzy');\n\n  // \"Acme Foods Pvt Ltd\" is a different name from \"Acme Foods Limited\".\n  const pvt = S.search(small, 'Acme Foods Private Limited');\n  assert.strictEqual(pvt.results[0].company.company_number, 'U3');\n  assert.strictEqual(pvt.results[0].match, 'exact_name');\n  assert.strictEqual(pvt.results[0].field, 'old_name');\n  assert.strictEqual(pvt.results[1].company.company_number, 'U1');\n  assert.strictEqual(pvt.results[1].match, 'all_words');\n});\n\ntest('name: a mistake in the word still being typed', function () {"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\tests\\search.test.js","streamContent":"  assert.strictEqual(find('agx').status, 'no_match');\n  const four = find('agrx');\n  assert.strictEqual(four.status, 'ok');\n  assert.strictEqual(four.results[0].match, 'fuzzy');\n});"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\tests\\search.test.js","streamContent":"    ['U1:exact_name:name', 'U3:exact_name:old_name']\n  );"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\tests\\search.test.js","streamContent":"  // \"Acme Foods Pvt Ltd\" is a different name from \"Acme Foods Limited\".\n  const pvt = S.search(small, 'Acme Foods Private Limited');\n  assert.deepStrictEqual(\n    pvt.results.map(function (r) {\n      return r.company.company_number + ':' + r.match + ':' + r.field;\n    }),\n    ['U3:exact_name:old_name']\n  );\n  const ltd = S.search(small, 'Acme Foods Ltd');\n  assert.strictEqual(ltd.results[0].company.company_number + ':' + ltd.results[0].match, 'U1:exact_name');\n  assert.strictEqual(ltd.results[1].company.company_number + ':' + ltd.results[1].match, 'U3:all_words');\n});"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\index.html","streamContent":"<!doctype html>\n<html lang=\"en-IN\">\n<head>\n  <meta charset=\"utf-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <title>Company Search | FileSure</title>\n  <meta name=\"description\" content=\"Search companies by name, former name or company number.\">\n  <link rel=\"stylesheet\" href=\"css/styles.css\">\n  <script src=\"js/search.js\" defer></script>\n  <script src=\"js/app.js\" defer></script>\n</head>\n<body>\n  <header class=\"site-header\">\n    <div class=\"wrap\">\n      <p class=\"brand\">FileSure</p>\n      <h1>Company search</h1>\n      <p class=\"lede\">Find a company by its name, a former name or its company number.</p>\n    </div>\n  </header>\n\n  <main class=\"wrap\">\n    <form id=\"search-form\" class=\"search\" role=\"search\" novalidate>\n      <label class=\"label\" for=\"q\">Company name or number</label>\n      <div class=\"search-box\">\n        <svg class=\"search-icon\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" aria-hidden=\"true\" focusable=\"false\">\n          <circle cx=\"11\" cy=\"11\" r=\"7\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"/>\n          <path d=\"M16.5 16.5 21 21\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/>\n        </svg>\n        <input id=\"q\" name=\"q\" type=\"search\" inputmode=\"search\" enterkeyhint=\"search\"\n               autocomplete=\"off\" autocapitalize=\"off\" autocorrect=\"off\" spellcheck=\"false\"\n               maxlength=\"300\" placeholder=\"Loading companies…\" disabled>\n        <button id=\"clear-q\" class=\"clear-input\" type=\"button\" aria-label=\"Clear search\" hidden>\n          <svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\" focusable=\"false\">\n            <path d=\"M6 6l12 12M18 6 6 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/>\n          </svg>\n        </button>\n      </div>\n\n      <div class=\"filters\">\n        <div class=\"field\">\n          <label class=\"label\" for=\"state\">State</label>\n          <select id=\"state\" name=\"state\" disabled>\n            <option value=\"\">All states</option>\n          </select>\n        </div>\n        <div class=\"field\">\n          <label class=\"label\" for=\"status\">Status</label>\n          <select id=\"status\" name=\"status\" disabled>\n            <option value=\"\">All statuses</option>\n          </select>\n        </div>\n        <button id=\"clear-filters\" class=\"button button--quiet\" type=\"button\" hidden>Clear filters</button>\n      </div>\n    </form>\n\n    <p id=\"summary\" class=\"summary\" role=\"status\" aria-live=\"polite\"></p>\n    <div id=\"notices\" class=\"notices\"></div>\n    <section id=\"panel\" class=\"panel\" aria-live=\"polite\">\n      <h2>Loading companies…</h2>\n    </section>\n    <ol id=\"results\" class=\"results\" aria-label=\"Search results\"></ol>\n    <div class=\"more\">\n      <button id=\"more\" class=\"button\" type=\"button\" hidden>Show more</button>\n    </div>\n\n    <noscript>\n      <section class=\"panel panel--error\">\n        <h2>This search needs JavaScript</h2>\n        <p>Turn on JavaScript in your browser settings and reload the page.</p>\n      </section>\n    </noscript>\n  </main>\n</body>\n</html>\n"}
```

### Tool Run Terminal Command V2

```
{"command":"\"baseline: \" + (node tests/search.test.js 2>&1 | Select-Object -First 30 | Out-String); $src = (Resolve-Path \"js\\search.js\").Path; $orig = [IO.File]::ReadAllText($src); $mutations = @(@(\"no typo tolerance\", \"return length < 4 ? 0 : length < 8 ? 1 : 2;\", \"return 0;\"), @(\"fuzzy for known words\", \"if (query.unknown.indexOf(true) === -1) return null;\", \"\"), @(\"core match removed\", \"q === field.compact || q === field.coreCompact\", \"q === field.compact\"), @(\"bracket highlight removed\", \"if (start > 0 && bracket !== -1\", \"if (false && bracket !== -1\")); try { foreach ($m in $mutations) { if (-not $orig.Contains($m[1])) { \"MUTATION NOT APPLIED: $($m[0])\"; continue }; [IO.File]::WriteAllText($src, $orig.Replace($m[1], $m[2])); $out = node tests/search.test.js 2>&1 | Select-Object -First 1; \"{0,-28} -> {1}\" -f $m[0], $out } } finally { [IO.File]::WriteAllText($src, $orig) }; \"restored: \" + ([IO.File]::ReadAllText($src) -eq $orig)","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":120000,"isBackground":false,"description":"Re-run tests and remaining mutations"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\app.js","streamContent":"/*\n * Page behaviour: loads the CSV, reads the search box and filters, and draws\n * results and messages. All matching and ranking lives in search.js.\n *\n * Everything from the CSV or typed by the user is put on the page as text\n * (textContent / text nodes), never as HTML.\n */\n(function () {\n  'use strict';\n\n  const DATA_URL = 'companies.csv';\n  const PAGE_SIZE = 25;\n  const LOAD_TIMEOUT_MS = 20000;\n  const TYPING_DELAY_MS = 120;\n\n  const Search = window.CompanySearch;\n\n  function byId(id) {\n    return document.getElementById(id);\n  }\n\n  const ui = {\n    form: byId('search-form'),\n    input: byId('q'),\n    clearInput: byId('clear-q'),\n    state: byId('state'),\n    status: byId('status'),\n    clearFilters: byId('clear-filters'),\n    summary: byId('summary'),\n    notices: byId('notices'),\n    panel: byId('panel'),\n    results: byId('results'),\n    more: byId('more')\n  };\n\n  let index = null;\n  let current = null;\n  let shown = 0;\n  let typingTimer = 0;\n\n  /* ------------------------------------------------------------------ */\n  /* Small helpers                                                      */\n  /* ------------------------------------------------------------------ */\n\n  function el(tag, className, text) {\n    const node = document.createElement(tag);\n    if (className) node.className = className;\n    if (text != null) node.textContent = text;\n    return node;\n  }\n\n  function empty(node) {\n    while (node.firstChild) node.removeChild(node.firstChild);\n  }\n\n  function button(label, className, onClick) {\n    const node = el('button', className, label);\n    node.type = 'button';\n    node.addEventListener('click', onClick);\n    return node;\n  }\n\n  function plural(count, one, many) {\n    return count.toLocaleString('en-IN') + ' ' + (count === 1 ? one : many);\n  }\n\n  function quoted(text) {\n    return '\\u201c' + text + '\\u201d';\n  }\n\n  // Text with the matched parts wrapped in <mark>. ranges are [start, end).\n  function highlight(text, ranges) {\n    const fragment = document.createDocumentFragment();\n    let at = 0;\n    (ranges || []).forEach(function (range) {\n      if (range[0] > at) fragment.appendChild(document.createTextNode(text.slice(at, range[0])));\n      fragment.appendChild(el('mark', '', text.slice(range[0], range[1])));\n      at = range[1];\n    });\n    if (at < text.length) fragment.appendChild(document.createTextNode(text.slice(at)));\n    return fragment;\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* Formatting                                                         */\n  /* ------------------------------------------------------------------ */\n\n  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];\n  const rupees = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });\n\n  // \"2023-07-22\" -> \"22 Jul 2023\". Anything else is shown as it is.\n  function formatDate(value) {\n    const parts = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(value || '');\n    if (!parts || !MONTHS[Number(parts[2]) - 1]) return value || 'Not available';\n    return Number(parts[3]) + ' ' + MONTHS[Number(parts[2]) - 1] + ' ' + parts[1];\n  }\n\n  // 14200000 -> \"₹1,42,00,000 (1.42 crore)\"\n  function formatCapital(value) {\n    if (value == null) return 'Not available';\n    const full = '\\u20b9' + rupees.format(value);\n    const round = function (n) {\n      return String(Math.round(n * 100) / 100);\n    };\n    if (value >= 1e7) return full + ' (' + round(value / 1e7) + ' crore)';\n    if (value >= 1e5) return full + ' (' + round(value / 1e5) + ' lakh)';\n    return full;\n  }\n\n  const STATUS_CLASS = {\n    'active': 'badge--active',\n    'strike off': 'badge--struck',\n    'under liquidation': 'badge--liquidation',\n    'amalgamated': 'badge--merged'\n  };\n\n  const FIELD_LABEL = {\n    name: 'current name',\n    old_name: 'former name',\n    company_number: 'company number'\n  };\n\n  function matchLabel(result) {\n    switch (result.match) {\n      case 'exact_number':\n      case 'exact_name':\n        return 'exact match';\n      case 'starts_with':\n        return 'starts with your search';\n      case 'all_words':\n        return result.field === 'company_number' ? 'contains your search' : 'contains your search words';\n      default:\n        return 'similar spelling';\n    }\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* One result                                                         */\n  /* ------------------------------------------------------------------ */\n\n  function fact(label, valueNode, className) {\n    const row = el('div', 'fact' + (className ? ' ' + className : ''));\n    row.appendChild(el('dt', '', label));\n    const dd = el('dd');\n    dd.appendChild(valueNode);\n    row.appendChild(dd);\n    return row;\n  }\n\n  function card(result) {\n    const company = result.company;\n    const rangesFor = function (field) {\n      return result.field === field ? result.ranges : [];\n    };\n\n    const item = el('li', 'card');\n\n    const head = el('div', 'card-head');\n    const name = el('h2', 'card-name');\n    name.appendChild(highlight(company.name, rangesFor('name')));\n    head.appendChild(name);\n    const statusKey = String(company.status).toLowerCase();\n    head.appendChild(el('span', 'badge ' + (STATUS_CLASS[statusKey] || 'badge--other'), company.status || 'Status not available'));\n    item.appendChild(head);\n\n    const former = el('p', 'card-former');\n    if (company.old_name) {\n      former.appendChild(el('span', 'card-former-label', 'Formerly '));\n      const oldName = el('span', 'card-former-name');\n      oldName.appendChild(highlight(company.old_name, rangesFor('old_name')));\n      former.appendChild(oldName);\n    } else {\n      former.classList.add('card-former--none');\n      former.textContent = 'No former name';\n    }\n    item.appendChild(former);\n\n    if (result.field) {\n      const why = el('p', 'why why--' + (result.field === 'old_name' ? 'former' : result.field === 'name' ? 'current' : 'number'));\n      why.appendChild(document.createTextNode('Matched on '));\n      why.appendChild(el('strong', '', FIELD_LABEL[result.field]));\n      why.appendChild(document.createTextNode(' \\u00b7 ' + matchLabel(result)));\n      item.appendChild(why);\n    }\n\n    const facts = el('dl', 'facts');\n    const number = el('span', 'mono');\n    number.appendChild(highlight(company.company_number, rangesFor('company_number')));\n    facts.appendChild(fact('Company number', number, 'fact--wide'));\n    facts.appendChild(fact('State', document.createTextNode(company.state || 'Not available')));\n    const date = el('time', '', formatDate(company.incorporated));\n    if (/^\\d{4}-\\d{2}-\\d{2}$/.test(company.incorporated)) date.dateTime = company.incorporated;\n    facts.appendChild(fact('Incorporated', date));\n    facts.appendChild(fact('Paid-up capital', document.createTextNode(formatCapital(company.paid_up_capital_inr)), 'fact--wide'));\n    item.appendChild(facts);\n\n    return item;\n  }\n\n  function showMoreResults() {\n    const next = current.results.slice(shown, shown + PAGE_SIZE);\n    const fragment = document.createDocumentFragment();\n    next.forEach(function (result) {\n      fragment.appendChild(card(result));\n    });\n    ui.results.appendChild(fragment);\n    shown += next.length;\n\n    const left = current.results.length - shown;\n    ui.more.hidden = left <= 0;\n    if (left > 0) {\n      ui.more.textContent = 'Show ' + Math.min(PAGE_SIZE, left) + ' more (' + left.toLocaleString('en-IN') + ' left)';\n    }\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* Messages                                                           */\n  /* ------------------------------------------------------------------ */\n\n  function showPanel(kind, title, children) {\n    empty(ui.panel);\n    ui.panel.className = 'panel' + (kind ? ' panel--' + kind : '');\n    ui.panel.appendChild(el('h2', '', title));\n    (children || []).forEach(function (child) {\n      if (child) ui.panel.appendChild(child);\n    });\n    ui.panel.hidden = false;\n  }\n\n  function addNotice(text) {\n    ui.notices.appendChild(el('p', 'notice', text));\n  }\n\n  function runSearch(text) {\n    ui.input.value = text;\n    render();\n    window.scrollTo(0, 0);\n  }\n\n  // A row of buttons that each run a search. items: [{ text, detail }]\n  function searchButtons(label, items) {\n    const box = el('div', 'tries');\n    box.appendChild(el('p', 'tries-label', label));\n    const list = el('ul', 'tries-list');\n    items.forEach(function (item) {\n      const li = el('li');\n      const node = button(item.text, 'try', function () {\n        runSearch(item.text);\n      });\n      if (item.detail) {\n        node.appendChild(el('span', 'try-detail', item.detail));\n      }\n      li.appendChild(node);\n      list.appendChild(li);\n    });\n    box.appendChild(list);\n    return box;\n  }\n\n  function tips(lines) {\n    const list = el('ul', 'tips');\n    lines.forEach(function (line) {\n      list.appendChild(el('li', '', line));\n    });\n    return list;\n  }\n\n  function filterText(filters) {\n    const parts = [];\n    if (filters.state) parts.push('State: ' + filters.state);\n    if (filters.status) parts.push('Status: ' + filters.status);\n    return parts.join(', ');\n  }\n\n  function clearFilters() {\n    ui.state.value = '';\n    ui.status.value = '';\n    render();\n  }\n\n  function examples() {\n    const companies = index.records.map(function (record) {\n      return record.company;\n    });\n    const withFormer = companies.filter(function (company) {\n      return company.old_name;\n    })[0];\n    const items = [{ text: companies[0].name, detail: '' }];\n    if (withFormer) items.push({ text: withFormer.old_name, detail: 'a former name' });\n    items.push({ text: companies[0].company_number, detail: 'a company number' });\n    return items;\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* Drawing the page for the current search                            */\n  /* ------------------------------------------------------------------ */\n\n  function render() {\n    if (!index) return;\n    window.clearTimeout(typingTimer);\n\n    const filters = { state: ui.state.value, status: ui.status.value };\n    const filtersOn = Boolean(filters.state || filters.status);\n    current = Search.search(index, ui.input.value, filters);\n    const searched = quoted(current.query.used);\n\n    ui.clearInput.hidden = ui.input.value === '';\n    ui.clearFilters.hidden = !filtersOn;\n    ui.summary.textContent = '';\n    empty(ui.notices);\n    empty(ui.results);\n    ui.panel.hidden = true;\n    ui.more.hidden = true;\n    shown = 0;\n    saveToAddress(filters);\n\n    if (current.query.truncated) {\n      addNotice(\n        'That is a long search. Only the first ' + Search.MAX_QUERY_LENGTH + ' characters were used. A name or a company number is enough.'\n      );\n    }\n\n    switch (current.status) {\n      case 'empty':\n        showPanel('', 'Search ' + plural(index.size, 'company', 'companies'), [\n          el('p', '', 'Type a company name, a former name or a company number. Spelling mistakes and part of a name are fine.'),\n          searchButtons('Try one of these:', examples())\n        ]);\n        break;\n\n      case 'too_short':\n        showPanel('', 'Keep typing', [\n          el('p', '', 'Enter at least ' + Search.MIN_QUERY_LENGTH + ' letters or digits to search.')\n        ]);\n        break;\n\n      case 'browse':\n        if (!current.results.length) {\n          showPanel('', 'No companies for these filters', [\n            el('p', '', 'There are no companies with ' + filterText(filters) + '.'),\n            button('Clear filters', 'button', clearFilters)\n          ]);\n          break;\n        }\n        ui.summary.textContent =\n          'Showing all ' + plural(current.results.length, 'company', 'companies') + ' with ' + filterText(filters) +\n          '. Type a name or number to search within them.';\n        showMoreResults();\n        break;\n\n      case 'no_match':\n        showPanel('', 'No companies match ' + searched, [\n          current.suggestions.length ? searchButtons('Did you mean:', current.suggestions) : null,\n          el('p', 'tips-label', 'Things to try:'),\n          tips([\n            'Check the spelling, or type fewer words. The first word or two of the name is often enough.',\n            'The company may have changed its name. Try the other name you know it by.',\n            'For a company number, enter all 21 characters, for example ' + index.records[0].company.company_number + '.'\n          ])\n        ]);\n        break;\n\n      case 'filtered_out':\n        showPanel('', 'Your filters are hiding every match', [\n          el(\n            'p',\n            '',\n            plural(current.total, 'company matches', 'companies match') + ' ' + searched + ', but ' +\n              (current.total === 1 ? 'it is' : 'they are all') + ' hidden by your filters (' + filterText(filters) + ').'\n          ),\n          button('Clear filters and show ' + (current.total === 1 ? 'it' : 'them'), 'button', clearFilters)\n        ]);\n        break;\n\n      default:\n        ui.summary.textContent =\n          plural(current.results.length, 'company matches', 'companies match') + ' ' + searched +\n          (current.hidden ? '. ' + plural(current.hidden, 'more is', 'more are') + ' hidden by your filters.' : '');\n        if (current.exactNameCount > 1) {\n          addNotice(\n            current.exactNameCount + ' companies match this name exactly. Check the company number, state and incorporation date to pick the right one.'\n          );\n        }\n        showMoreResults();\n    }\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* Address bar: keeps the search in the link so it can be shared      */\n  /* ------------------------------------------------------------------ */\n\n  function saveToAddress(filters) {\n    const params = new URLSearchParams();\n    const text = ui.input.value.trim();\n    if (text) params.set('q', text);\n    if (filters.state) params.set('state', filters.state);\n    if (filters.status) params.set('status', filters.status);\n    const query = params.toString();\n    try {\n      window.history.replaceState(null, '', window.location.pathname + (query ? '?' + query : '') + window.location.hash);\n    } catch (err) {\n      /* Not allowed in some embedded views. The search still works. */\n    }\n  }\n\n  function readFromAddress() {\n    const params = new URLSearchParams(window.location.search);\n    ui.input.value = (params.get('q') || '').slice(0, ui.input.maxLength > 0 ? ui.input.maxLength : 300);\n    ['state', 'status'].forEach(function (name) {\n      const wanted = params.get(name) || '';\n      const known = Array.prototype.some.call(ui[name].options, function (option) {\n        return option.value === wanted;\n      });\n      ui[name].value = known ? wanted : '';\n    });\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* Loading the data                                                   */\n  /* ------------------------------------------------------------------ */\n\n  function setEnabled(enabled) {\n    ui.input.disabled = !enabled;\n    ui.state.disabled = !enabled;\n    ui.status.disabled = !enabled;\n    ui.input.placeholder = enabled ? 'Name or company number' : 'Loading companies\\u2026';\n  }\n\n  function fillSelect(select, values) {\n    while (select.options.length > 1) select.remove(1);\n    values.forEach(function (value) {\n      select.add(new Option(value, value));\n    });\n  }\n\n  function showLoadError() {\n    index = null;\n    setEnabled(false);\n    ui.input.placeholder = 'Search is unavailable';\n    ui.summary.textContent = '';\n    empty(ui.notices);\n    empty(ui.results);\n    ui.more.hidden = true;\n    const openedAsFile = window.location.protocol === 'file:';\n    showPanel('error', 'We could not load the company list', [\n      el(\n        'p',\n        '',\n        openedAsFile\n          ? 'This page was opened as a file on your computer. It has to be opened from a web address to load its data.'\n          : 'Search is not available right now. Check your internet connection and try again.'\n      ),\n      openedAsFile ? null : button('Try again', 'button', load)\n    ]);\n  }\n\n  function load() {\n    setEnabled(false);\n    showPanel('', 'Loading companies\\u2026', []);\n\n    if (!Search || typeof window.fetch !== 'function') {\n      showLoadError();\n      return;\n    }\n\n    const controller = typeof AbortController === 'function' ? new AbortController() : null;\n    const timeout = window.setTimeout(function () {\n      if (controller) controller.abort();\n    }, LOAD_TIMEOUT_MS);\n\n    window\n      .fetch(DATA_URL, { cache: 'no-cache', signal: controller ? controller.signal : undefined })\n      .then(function (response) {\n        if (!response.ok) throw new Error('Could not fetch ' + DATA_URL + ': HTTP ' + response.status);\n        return response.text();\n      })\n      .then(function (text) {\n        window.clearTimeout(timeout);\n        const data = Search.loadCompanies(text);\n        if (data.skipped && window.console) {\n          console.warn(data.skipped + ' rows in ' + DATA_URL + ' were skipped (no number, no name, or a repeated number).');\n        }\n        index = Search.buildIndex(data.companies);\n        fillSelect(ui.state, index.states);\n        fillSelect(ui.status, index.statuses);\n        readFromAddress();\n        setEnabled(true);\n        render();\n        // Ready to type on a laptop. On a phone this would open the keyboard over the page.\n        if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {\n          ui.input.focus();\n        }\n      })\n      .catch(function (err) {\n        window.clearTimeout(timeout);\n        if (window.console) console.error(err);\n        showLoadError();\n      });\n  }\n\n  /* ------------------------------------------------------------------ */\n  /* Events                                                             */\n  /* ------------------------------------------------------------------ */\n\n  ui.input.addEventListener('input', function () {\n    ui.clearInput.hidden = ui.input.value === '';\n    window.clearTimeout(typingTimer);\n    typingTimer = window.setTimeout(render, TYPING_DELAY_MS);\n  });\n\n  ui.form.addEventListener('submit', function (event) {\n    event.preventDefault();\n    render();\n    // On a phone, put the keyboard away so the results can be seen.\n    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ui.input.blur();\n  });\n\n  ui.clearInput.addEventListener('click', function () {\n    ui.input.value = '';\n    render();\n    ui.input.focus();\n  });\n\n  ui.state.addEventListener('change', render);\n  ui.status.addEventListener('change', render);\n  ui.clearFilters.addEventListener('click', clearFilters);\n  ui.more.addEventListener('click', showMoreResults);\n\n  load();\n})();\n"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\index.html","streamContent":"    <section id=\"panel\" class=\"panel\" aria-live=\"polite\" hidden></section>"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\app.js","streamContent":"            'For a company number, enter all ' + index.records[0].company.company_number.length + ' characters, for example ' +\n              index.records[0].company.company_number + '.'"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\css\\styles.css","streamContent":"/* Company search. Written for a phone first; wider screens are handled at the end. */\n\n:root {\n  color-scheme: light;\n  --page: #f4f6f9;\n  --surface: #ffffff;\n  --ink: #16202e;\n  --muted: #566074;\n  --line: #d5dbe5;\n  --line-strong: #8a94a6;\n  --accent: #1b4fd1;\n  --accent-dark: #153c9f;\n  --accent-tint: #e9effd;\n  --mark: #ffe27a;\n  --radius: 10px;\n  --font: system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif;\n  --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, \"Liberation Mono\", monospace;\n}\n\n*,\n*::before,\n*::after {\n  box-sizing: border-box;\n}\n\nhtml {\n  -webkit-text-size-adjust: 100%;\n  text-size-adjust: 100%;\n}\n\nbody {\n  margin: 0;\n  font-family: var(--font);\n  font-size: 16px;\n  line-height: 1.5;\n  color: var(--ink);\n  background: var(--page);\n}\n\n[hidden] {\n  display: none !important;\n}\n\nh1,\nh2,\np,\nul,\nol,\ndl,\ndd {\n  margin: 0;\n}\n\nul,\nol {\n  padding: 0;\n  list-style: none;\n}\n\nbutton,\ninput,\nselect {\n  font: inherit;\n  color: inherit;\n}\n\n:focus-visible {\n  outline: 3px solid var(--accent);\n  outline-offset: 2px;\n}\n\n.wrap {\n  width: 100%;\n  max-width: 880px;\n  margin: 0 auto;\n  padding: 0 16px;\n}\n\n/* Header */\n\n.site-header {\n  padding: 20px 0 16px;\n  background: var(--surface);\n  border-bottom: 1px solid var(--line);\n}\n\n.brand {\n  font-size: 0.8125rem;\n  font-weight: 700;\n  letter-spacing: 0.08em;\n  text-transform: uppercase;\n  color: var(--accent);\n}\n\nh1 {\n  font-size: 1.5rem;\n  line-height: 1.25;\n}\n\n.lede {\n  margin-top: 4px;\n  color: var(--muted);\n}\n\nmain {\n  padding-top: 20px;\n  padding-bottom: 48px;\n}\n\n/* Search box and filters */\n\n.label {\n  display: block;\n  margin-bottom: 6px;\n  font-size: 0.875rem;\n  font-weight: 600;\n}\n\n.search-box {\n  position: relative;\n}\n\n.search-icon {\n  position: absolute;\n  top: 50%;\n  left: 14px;\n  transform: translateY(-50%);\n  color: var(--muted);\n  pointer-events: none;\n}\n\n#q {\n  width: 100%;\n  height: 52px;\n  padding: 0 48px 0 44px;\n  font-size: 1.0625rem;\n  background: var(--surface);\n  border: 1.5px solid var(--line-strong);\n  border-radius: var(--radius);\n  -webkit-appearance: none;\n  appearance: none;\n}\n\n#q::-webkit-search-cancel-button,\n#q::-webkit-search-decoration {\n  -webkit-appearance: none;\n  appearance: none;\n}\n\n#q::placeholder {\n  color: var(--muted);\n  opacity: 1;\n}\n\n#q:focus {\n  border-color: var(--accent);\n  outline: 3px solid var(--accent-tint);\n  outline-offset: 0;\n}\n\n#q:disabled,\nselect:disabled {\n  background: #eceff4;\n  cursor: not-allowed;\n}\n\n.clear-input {\n  position: absolute;\n  top: 4px;\n  right: 4px;\n  width: 44px;\n  height: 44px;\n  display: grid;\n  place-items: center;\n  color: var(--muted);\n  background: none;\n  border: 0;\n  border-radius: 8px;\n  cursor: pointer;\n}\n\n.clear-input:hover {\n  color: var(--ink);\n  background: var(--page);\n}\n\n.filters {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 12px;\n  margin-top: 14px;\n}\n\n.field {\n  min-width: 0;\n}\n\nselect {\n  width: 100%;\n  height: 46px;\n  padding: 0 36px 0 12px;\n  background-color: var(--surface);\n  background-image: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%23566074' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\");\n  background-repeat: no-repeat;\n  background-position: right 12px center;\n  border: 1.5px solid var(--line-strong);\n  border-radius: var(--radius);\n  text-overflow: ellipsis;\n  -webkit-appearance: none;\n  appearance: none;\n  cursor: pointer;\n}\n\n/* Buttons */\n\n.button {\n  min-height: 46px;\n  padding: 0 18px;\n  font-weight: 600;\n  color: #fff;\n  background: var(--accent);\n  border: 1.5px solid var(--accent);\n  border-radius: var(--radius);\n  cursor: pointer;\n}\n\n.button:hover {\n  background: var(--accent-dark);\n  border-color: var(--accent-dark);\n}\n\n.button--quiet {\n  grid-column: 1 / -1;\n  color: var(--accent-dark);\n  background: var(--surface);\n}\n\n.button--quiet:hover {\n  color: var(--accent-dark);\n  background: var(--accent-tint);\n}\n\n/* Result count and notices */\n\n.summary {\n  margin-top: 20px;\n  font-weight: 600;\n}\n\n.summary:empty {\n  display: none;\n}\n\n.notice {\n  margin-top: 12px;\n  padding: 10px 14px;\n  font-size: 0.9375rem;\n  background: #fff6d9;\n  border: 1px solid #e6c860;\n  border-radius: var(--radius);\n}\n\n/* Messages: start, keep typing, no match, filters, load failure */\n\n.panel {\n  margin-top: 20px;\n  padding: 20px 16px;\n  background: var(--surface);\n  border: 1px solid var(--line);\n  border-radius: var(--radius);\n}\n\n.panel h2 {\n  font-size: 1.1875rem;\n  line-height: 1.3;\n  overflow-wrap: anywhere;\n}\n\n.panel > * + * {\n  margin-top: 12px;\n}\n\n.panel--error {\n  border-color: #d9827b;\n  background: #fff5f4;\n}\n\n.tries-label,\n.tips-label {\n  font-size: 0.875rem;\n  font-weight: 600;\n}\n\n.tries-list {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n  margin-top: 8px;\n}\n\n.try {\n  max-width: 100%;\n  min-height: 44px;\n  padding: 8px 14px;\n  text-align: left;\n  font-weight: 600;\n  color: var(--accent-dark);\n  background: var(--accent-tint);\n  border: 1px solid #bfd0f8;\n  border-radius: var(--radius);\n  overflow-wrap: anywhere;\n  cursor: pointer;\n}\n\n.try:hover {\n  background: #dbe5fc;\n}\n\n.try-detail {\n  display: block;\n  font-size: 0.8125rem;\n  font-weight: 400;\n  color: var(--muted);\n}\n\n.tips {\n  margin-top: 6px;\n  padding-left: 20px;\n  list-style: disc;\n  color: var(--muted);\n}\n\n.tips li + li {\n  margin-top: 4px;\n}\n\n/* Results */\n\n.results {\n  display: grid;\n  gap: 12px;\n  margin-top: 12px;\n}\n\n.card {\n  padding: 16px;\n  background: var(--surface);\n  border: 1px solid var(--line);\n  border-radius: var(--radius);\n}\n\n.card-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 6px 12px;\n}\n\n.card-name {\n  flex: 1 1 200px;\n  min-width: 0;\n  font-size: 1.0625rem;\n  line-height: 1.35;\n  overflow-wrap: anywhere;\n}\n\n.card-former {\n  margin-top: 2px;\n  font-size: 0.9375rem;\n  overflow-wrap: anywhere;\n}\n\n.card-former-label,\n.card-former--none {\n  color: var(--muted);\n}\n\nmark {\n  padding: 0 1px;\n  color: inherit;\n  background: var(--mark);\n  border-radius: 3px;\n}\n\n.badge {\n  flex: none;\n  padding: 2px 10px;\n  font-size: 0.8125rem;\n  font-weight: 700;\n  white-space: nowrap;\n  border: 1px solid transparent;\n  border-radius: 999px;\n}\n\n.badge--active {\n  color: #0c5c33;\n  background: #e1f4e8;\n  border-color: #a9d9bb;\n}\n\n.badge--struck {\n  color: #97211b;\n  background: #fde9e7;\n  border-color: #f0b5b0;\n}\n\n.badge--liquidation {\n  color: #7a4700;\n  background: #fff0d1;\n  border-color: #ecc983;\n}\n\n.badge--merged,\n.badge--other {\n  color: #35425c;\n  background: #e9edf5;\n  border-color: #c3cbdb;\n}\n\n.why {\n  display: inline-block;\n  margin-top: 10px;\n  padding: 3px 10px;\n  font-size: 0.8125rem;\n  border-radius: 6px;\n}\n\n.why--current,\n.why--number {\n  color: #173a8f;\n  background: var(--accent-tint);\n}\n\n.why--former {\n  color: #6b3f00;\n  background: #fff0d1;\n}\n\n.facts {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 10px 16px;\n  margin-top: 12px;\n  padding-top: 12px;\n  border-top: 1px solid var(--line);\n}\n\n.fact {\n  min-width: 0;\n}\n\n.fact--wide {\n  grid-column: 1 / -1;\n}\n\n.fact dt {\n  font-size: 0.75rem;\n  font-weight: 600;\n  letter-spacing: 0.03em;\n  text-transform: uppercase;\n  color: var(--muted);\n}\n\n.fact dd {\n  font-size: 0.9375rem;\n  overflow-wrap: anywhere;\n}\n\n.mono {\n  font-family: var(--mono);\n  font-size: 0.9375rem;\n  letter-spacing: 0.02em;\n}\n\n.more {\n  margin-top: 16px;\n  text-align: center;\n}\n\n.more .button {\n  width: 100%;\n}\n\n/* Laptop and wider */\n\n@media (min-width: 640px) {\n  .site-header {\n    padding: 28px 0 22px;\n  }\n\n  h1 {\n    font-size: 1.875rem;\n  }\n\n  main {\n    padding-top: 28px;\n  }\n\n  .filters {\n    grid-template-columns: minmax(0, 240px) minmax(0, 240px) auto;\n    align-items: end;\n    justify-content: start;\n  }\n\n  .button--quiet {\n    grid-column: auto;\n  }\n\n  .panel {\n    padding: 24px;\n  }\n\n  .card {\n    padding: 18px 20px;\n  }\n\n  .card-name {\n    font-size: 1.125rem;\n  }\n\n  .facts {\n    grid-template-columns: 1.7fr 1fr 1fr 1.6fr;\n  }\n\n  .fact--wide {\n    grid-column: auto;\n  }\n\n  .more .button {\n    width: auto;\n    min-width: 240px;\n  }\n}\n\n@media (prefers-reduced-motion: no-preference) {\n  .button,\n  .try,\n  .clear-input {\n    transition: background-color 0.12s ease;\n  }\n}\n"}
```

## Assistant

Now serving it locally and checking it in a real browser.

### Tool Run Terminal Command V2

```
{"command":"python -m http.server 8765 --bind 127.0.0.1","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":0,"isBackground":true,"description":"Start local static server on port 8765"}
```

### Tool Get Mcp Tools

```
{"server":"cursor-ide-browser"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_tabs","args":{"action":"new","url":"http://127.0.0.1:8765/index.html"},"providerIdentifier":"cursor-ide-browser","toolName":"browser_tabs"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_type","args":{"ref":"e2","text":"harbourly electricals pvt ltd","slowly":true,"take_screenshot_afterwards":true},"providerIdentifier":"cursor-ide-browser","toolName":"browser_type"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\css\\styles.css","streamContent":"  margin: 0 auto;\n  padding-left: 16px;\n  padding-right: 16px;\n}"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_take_screenshot","args":{"filename":"desktop-old-name.png"},"providerIdentifier":"cursor-ide-browser","toolName":"browser_take_screenshot"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\search.js","streamContent":"    out.results.forEach(function (result) {\n      if (result.match !== 'exact_name') return;\n      if (result.field === 'name') out.exactNames.current++;\n      else out.exactNames.former++;\n    });"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\search.js","streamContent":"      results: [],\n      exactNames: { current: 0, former: 0 },\n      suggestions: []"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\search.js","streamContent":"   *   exactNames   { current, former } how many results have exactly this name\n   *                now, and how many had it as an old name"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\tests\\search.test.js","streamContent":"  assert.deepStrictEqual(out.exactNames, { current: 5, former: 0 });\n  assert.deepStrictEqual(find('Harbourly Electricals Pvt Ltd').exactNames, { current: 1, former: 2 });\n  assert.deepStrictEqual(find('Harbourly Electricals Pvt Ltd', { state: 'Kerala' }).exactNames, { current: 0, former: 1 });"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\app.js","streamContent":"        addSharedNameNotice(current.exactNames);\n        showMoreResults();"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\app.js","streamContent":"  // Names are not unique, and one company's old name can be another's\n  // current name. Say so when the search is an exact name.\n  function addSharedNameNotice(exact) {\n    const check = ' Check the company number, state and incorporation date to pick the right one.';\n    const had = plural(exact.former, 'company', 'companies') + ' had it as a former name.';\n    if (exact.current && exact.former) {\n      addNotice(plural(exact.current, 'company has', 'companies have') + ' this name now, and ' + had + check);\n    } else if (exact.current > 1) {\n      addNotice(plural(exact.current, 'company has', 'companies have') + ' this name.' + check);\n    } else if (exact.former) {\n      addNotice('No company has this name now. ' + had + (exact.former > 1 ? check : ''));\n    }\n  }\n\n  function runSearch(text) {"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\search.js","streamContent":"    // Counted before filters: it describes the name, not the filtered list.\n    matches.forEach(function (match) {\n      if (match.tier !== TIER.EXACT_NAME) return;\n      if (match.field === 'name') out.exactNames.current++;\n      else out.exactNames.former++;\n    });"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\search.js","streamContent":"   *   exactNames   { current, former } how many companies have exactly this name\n   *                now, and how many had it as an old name (before filters)"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\tests\\search.test.js","streamContent":"  assert.deepStrictEqual(find('Harbourly Electricals Pvt Ltd', { state: 'Kerala' }).exactNames, { current: 1, former: 2 });"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_cdp","args":{"method":"Emulation.setDeviceMetricsOverride","params":{"width":375,"height":740,"deviceScaleFactor":2,"mobile":true}},"providerIdentifier":"cursor-ide-browser","toolName":"browser_cdp"}
```

### Tool Run Terminal Command V2

```
{"command":"node tests/search.test.js","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":60000,"isBackground":false,"description":"Run search tests after notice change"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_navigate","args":{"url":"http://127.0.0.1:8765/?q=Harbourly+Electricals+Pvt+Ltd&state=Kerala","take_screenshot_afterwards":true},"providerIdentifier":"cursor-ide-browser","toolName":"browser_navigate"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_navigate","args":{"url":"http://127.0.0.1:8765/?q=u63241up2023ptc100000&state=Kerala&status=Active","take_screenshot_afterwards":true},"providerIdentifier":"cursor-ide-browser","toolName":"browser_navigate"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_navigate","args":{"url":"http://127.0.0.1:8765/?q=Kaveriya+Spaceships+%3Cb%3EPvt%3C%2Fb%3E+Ltd","take_screenshot_afterwards":true},"providerIdentifier":"cursor-ide-browser","toolName":"browser_navigate"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_cdp","args":{"method":"Network.enable","params":{}},"providerIdentifier":"cursor-ide-browser","toolName":"browser_cdp"}
```

### Tool Ripgrep Raw Search

```
{"pattern":"innerHTML|outerHTML|insertAdjacentHTML|document\\.write|\\beval\\(|new Function|setAttribute\\(","path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","glob":"*.{js,html}","outputMode":"content","caseInsensitive":false,"multiline":false,"offset":0}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_cdp","args":{"method":"Network.setBlockedURLs","params":{"urls":["*companies.csv*"]}},"providerIdentifier":"cursor-ide-browser","toolName":"browser_cdp"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_navigate","args":{"url":"http://127.0.0.1:8765/?q=kaveriya","take_screenshot_afterwards":true},"providerIdentifier":"cursor-ide-browser","toolName":"browser_navigate"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_cdp","args":{"method":"Network.setBlockedURLs","params":{"urls":[]}},"providerIdentifier":"cursor-ide-browser","toolName":"browser_cdp"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_click","args":{"ref":"e5","element":"Try again button","take_screenshot_afterwards":true},"providerIdentifier":"cursor-ide-browser","toolName":"browser_click"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_cdp","args":{"method":"Runtime.evaluate","params":{"returnByValue":true,"awaitPromise":true,"expression":"(async () => { const $ = id => document.getElementById(id); const wait = ms => new Promise(r => setTimeout(r, ms)); const out = {}; const snap = () => ({ cards: document.querySelectorAll('#results .card').length, summary: $('summary').textContent, panel: $('panel').hidden ? null : $('panel').textContent.slice(0, 160), notices: $('notices').textContent.slice(0, 200), more: $('more').hidden ? null : $('more').textContent, clearQ: !$('clear-q').hidden, clearF: !$('clear-filters').hidden, url: location.search }); const type = async v => { $('q').value = v; $('q').dispatchEvent(new Event('input', { bubbles: true })); await wait(200); }; const pick = async (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change', { bubbles: true })); await wait(20); }; out.start = snap(); $('more').click(); out.afterMore = snap(); await type('k'); out.oneChar = snap(); await type('   '); out.spaces = snap(); await type('Kaveriya Trading Private Limited ' + 'and some more words '.repeat(6)); out.long = snap(); out.longValueLen = $('q').value.length; await type(''); await pick('state', 'Delhi'); await pick('status', 'Active'); out.browse = snap(); await type('pvt ltd'); out.many = snap(); $('clear-filters').click(); await wait(20); out.cleared = snap(); $('clear-q').click(); await wait(20); out.empty = snap(); out.focused = document.activeElement.id; out.overflowX = document.documentElement.scrollWidth > document.documentElement.clientWidth; await type('U63241UP2023PTC100000'); out.number = snap(); out.marks = [...document.querySelectorAll('#results mark')].map(m => m.textContent); return out; })()"}},"providerIdentifier":"cursor-ide-browser","toolName":"browser_cdp"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\js\\app.js","streamContent":"    if (left > PAGE_SIZE) {\n      ui.more.textContent = 'Show ' + PAGE_SIZE + ' more (' + left.toLocaleString('en-IN') + ' left)';\n    } else if (left > 0) {\n      ui.more.textContent = 'Show the last ' + left;\n    }"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_navigate","args":{"url":"http://127.0.0.1:8765/?q=kaveria+tradng+pvt+ltd"},"providerIdentifier":"cursor-ide-browser","toolName":"browser_navigate"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_take_screenshot","args":{"filename":"company-search-phone.png"},"providerIdentifier":"cursor-ide-browser","toolName":"browser_take_screenshot"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_cdp","args":{"method":"Emulation.clearDeviceMetricsOverride","params":{}},"providerIdentifier":"cursor-ide-browser","toolName":"browser_cdp"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_navigate","args":{"url":"http://127.0.0.1:8765/?q=Udayan+Healthcare","take_screenshot_afterwards":true},"providerIdentifier":"cursor-ide-browser","toolName":"browser_navigate"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_cdp","args":{"method":"Emulation.setDeviceMetricsOverride","params":{"width":1280,"height":800,"deviceScaleFactor":1,"mobile":false},"take_screenshot_afterwards":true},"providerIdentifier":"cursor-ide-browser","toolName":"browser_cdp"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_take_screenshot","args":{"filename":"company-search-laptop.png","fullPage":true},"providerIdentifier":"cursor-ide-browser","toolName":"browser_take_screenshot"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_cdp","args":{"method":"Emulation.clearDeviceMetricsOverride","params":{}},"providerIdentifier":"cursor-ide-browser","toolName":"browser_cdp"}
```

### Tool Run Terminal Command V2

```
{"command":"node --check js/app.js; node --check js/search.js; node tests/search.test.js; Stop-Process -Id 27152 -Force -ErrorAction SilentlyContinue; \"server stopped: \" + (-not (Get-Process -Id 27152 -ErrorAction SilentlyContinue)); Get-ChildItem -Recurse -File | ForEach-Object { \"{0,7}  {1}\" -f $_.Length, $_.FullName.Substring($PWD.Path.Length + 1) }","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":90000,"isBackground":false,"description":"Final syntax check, tests, stop server, list files"}
```

### Tool Run Terminal Command V2

```
{"command":"$c = Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue; if ($c) { $c | ForEach-Object { $p = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue; \"listening pid $($_.OwningProcess) $($p.ProcessName)\"; if ($p.ProcessName -like 'python*') { Stop-Process -Id $_.OwningProcess -Force } }; Start-Sleep -Milliseconds 500 }; \"still listening on 8765: \" + [bool](Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue); \"pid 27152 alive: \" + [bool](Get-Process -Id 27152 -ErrorAction SilentlyContinue)","workingDirectory":"","timeout":30000,"isBackground":false,"description":"Confirm the local server is stopped"}
```

## Assistant

The search page is built and working: all 50 logic tests pass, and I checked every state in a browser at laptop and phone widths. It has not been deployed, and I only tested in a Chromium browser — not on a real phone, Safari or Firefox.

![Laptop view: a name shared by several companies](C:\Users\geeth\AppData\Local\Temp\cursor\screenshots\company-search-laptop.png)

![Phone view: a misspelt search](C:\Users\geeth\AppData\Local\Temp\cursor\screenshots\company-search-phone.png)

## What was checked

- **Logic tests:** cover every ranking tier, the abbreviations, filters, each page state and CSV parsing. Every company is found by its own number, name and old name. I also broke the logic on purpose in eight ways; the tests missed three at first, so I added cases and removed one redundant condition.
- **In the browser:** empty, one character, long input, no match with suggestions, filters hiding all matches, browse by filter, "Show more", shared links, and CSV failure followed by a successful retry. There is no sideways scrolling at 375px.
- **Escaping:** a search containing `<b>` tags shows as plain text, and the code never writes HTML from data.

## Differences from the plan

- **Short forms work for any word of three or more letters**, not just the last one, so "devgiri chem pvt ltd" finds Devgiri Chemicals.
- **Split or joined words match**: "blue peak infra" finds Bluepeak Infra, even with a typo.
- **Spelling correction only applies to words that appear in no company name.** Searching "infra" returns the 51 Infra companies and not look-alikes such as Indrayani.
- **A notice appears when a name is shared**, for example "4 companies have this name now, and 1 company had it as a former name". It counts "Limited" and "Private Limited" together when the search leaves the ending off.

## Things to know

- Every word you type must be in the name. Searching "X Private Limited" will not return "X Limited"; it gives the no-match suggestions instead.
- The header uses the plain text "FileSure" and a neutral blue, since I had no brand assets.
- The page shows no "data as of" date because the CSV has none.
- The folder is not a git repo, so nothing has been pushed to GitHub Pages. All paths are relative, but I did not test it under a sub-folder URL.

## To run it

From the project folder:

```
python -m http.server 8765
```

Then open http://127.0.0.1:8765/. Opening `index.html` by double-click shows the load-failure message, as flagged in the plan. Tests run with `node tests/search.test.js`.

Files are in `C:\Users\geeth\OneDrive\Desktop\project`:
- `index.html`
- `css\styles.css`
- `js\search.js`
- `js\app.js`
- `tests\search.test.js`

## Background task: Run tests, then mutation-check them

## Assistant

That notification is for the first mutation-check run, which I had already accounted for: it finished cleanly and restored `js\search.js` to its original contents.

Its result was the one I reported: three of the seven deliberate breakages slipped past the tests at that point. I then added test cases and removed a redundant condition, and the follow-up run caught all the remaining ones. The current state is unchanged from my last message: all 50 tests pass and no follow-up is needed.

## Background task: Start local static server on port 8765 (failed)

exit_code=4294967295

## Assistant

That "error" is the local preview server I started for browser testing and then stopped on purpose once the checks were done. The non-zero exit code is just what a force-stopped process reports; nothing failed.

Port 8765 is free again. To preview the page, start the server yourself from the project folder with `python -m http.server 8765` and open http://127.0.0.1:8765/.

## User

i got ilke this

## Assistant

That's because I stopped the preview server after testing, so nothing is listening on that address. I'll start it again and leave it running.

### Tool Run Terminal Command V2

```
{"command":"python -m http.server 8765 --bind 127.0.0.1","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":0,"isBackground":true,"description":"Start local preview server on port 8765"}
```

### Tool Run Terminal Command V2

```
{"command":"Start-Sleep -Seconds 2; foreach ($u in 'http://127.0.0.1:8765/', 'http://127.0.0.1:8765/companies.csv', 'http://127.0.0.1:8765/js/search.js', 'http://127.0.0.1:8765/js/app.js', 'http://127.0.0.1:8765/css/styles.css') { try { $r = Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 10; \"{0}  {1}  {2} bytes\" -f $r.StatusCode, $u, $r.RawContentLength } catch { \"FAILED  $u  $($_.Exception.Message)\" } }","workingDirectory":"","timeout":30000,"isBackground":false,"description":"Check the preview server is answering"}
```

## Assistant

The server is running again and answering. Press **Reload** on that tab, or open http://127.0.0.1:8765/, and the search page will load.

It will stay up until this session ends or you ask me to stop it. If it's gone later, start it yourself from the project folder:

```
python -m http.server 8765
```

Keep that terminal window open while you use the page.

## User

git init
git add .
git commit -m "Company search"
git branch -M main
git remote add origin https://github.com/likithasreeja/filesure_project 
git push -u origin main

### Tool Run Terminal Command V2

```
{"command":"git --version; git rev-parse --is-inside-work-tree 2>&1; \"user.name: \" + (git config --global user.name); \"user.email: \" + (git config --global user.email); Get-ChildItem -Force -Recurse -File | ForEach-Object { $_.FullName.Substring($PWD.Path.Length + 1) }","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":30000,"isBackground":false,"description":"Check git setup and files before init"}
```

### Tool Run Terminal Command V2

```
{"command":"git init; git add .; git status --short; git commit --trailer \"Co-authored-by: Grok Build <cursoragent@cursor.com>\" -m \"Company search\"; git branch -M main; git remote add origin https://github.com/likithasreeja/filesure_project; git remote -v","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":30000,"isBackground":false,"description":"Init repo, commit, set main and remote"}
```

### Tool Run Terminal Command V2

```
{"command":"git ls-remote origin 2>&1 | Out-String; \"ls-remote exit: $LASTEXITCODE\"","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":60000,"isBackground":false,"description":"Check the GitHub remote before pushing"}
```

### Tool Run Terminal Command V2

```
{"command":"git push -u origin main 2>&1 | Out-String; \"push exit: $LASTEXITCODE\"","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":120000,"isBackground":false,"description":"Push main to GitHub"}
```

### Tool Run Terminal Command V2

```
{"command":"git status -sb; git log --oneline -1; \"remote main: \" + (git ls-remote origin refs/heads/main)","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":60000,"isBackground":false,"description":"Confirm the push landed on GitHub"}
```

## Assistant

All six commands ran and the code is on GitHub: commit `1acfc94` ("Company search") is on `main` at [likithasreeja/filesure_project](https://github.com/likithasreeja/filesure_project), and the local branch tracks it.

The commit contains the six project files. The red text in the push output was just PowerShell displaying git's normal progress messages; the push exited cleanly.

The site is not live yet, because GitHub Pages is off by default. To turn it on, go to the repo's Settings → Pages, choose "Deploy from a branch", pick `main` and `/ (root)`, and save. It should then appear at https://likithasreeja.github.io/filesure_project/ within a minute or two. I haven't tested the page at that sub-folder address.

## User

Deploy this static site to Vercel using the Vercel CLI, as a
production deployment. No framework or build step. Tell me when I
need to log in, and don't ask me to paste any password or token
here. Make sure .vercel is in .gitignore. After deploying, check
that the public production URL loads the page and companies.csv
without signing in, then give me that URL. Commit and push any
file changes.

### Tool Run Terminal Command V2

```
{"command":"node --version; npm --version; $v = Get-Command vercel -ErrorAction SilentlyContinue; if ($v) { \"vercel found: $($v.Source)\"; vercel --version 2>&1 | Out-String } else { \"vercel CLI not installed\" }; git status -sb; Test-Path .gitignore; Test-Path .vercel; Test-Path vercel.json","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":60000,"isBackground":false,"description":"Check Vercel CLI, node and repo state"}
```

## Assistant

The Vercel CLI isn't installed, so I'll install it and add the `.gitignore` entry.

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\.gitignore","streamContent":".vercel\n"}
```

### Tool Run Terminal Command V2

```
{"command":"npm install -g vercel 2>&1 | Select-Object -Last 8 | Out-String; vercel --version 2>&1 | Out-String","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":240000,"isBackground":false,"description":"Install the Vercel CLI globally"}
```

### Tool Run Terminal Command V2

```
{"command":"cmd /c \"vercel whoami 2>&1\"; \"exit: $LASTEXITCODE\"","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":60000,"isBackground":false,"description":"Check whether Vercel is logged in"}
```

### Tool Run Terminal Command V2

```
{"command":"cmd /c \"vercel link --help 2>&1\"; cmd /c \"vercel deploy --help 2>&1\"; cmd /c \"vercel teams ls 2>&1\"","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":90000,"isBackground":false,"description":"Read Vercel link/deploy options and list teams"}
```

## Assistant

Vercel is already signed in on this machine as `likithasreeja125-7767`, so no login is needed. I'll do a dry run first to confirm what Vercel detects and which files it would upload.

### Tool Run Terminal Command V2

```
{"command":"cmd /c \"vercel link --yes --project filesure-company-search 2>&1\"; \"link exit: $LASTEXITCODE\"; if (Test-Path .vercel\\project.json) { Get-Content .vercel\\project.json | Out-String }","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":120000,"isBackground":false,"description":"Link folder to a Vercel project"}
```

### Tool Run Terminal Command V2

```
{"command":"\"--- .gitignore\"; Get-Content .gitignore; \"--- files\"; Get-ChildItem -Force -File | ForEach-Object { \"{0,7}  {1}\" -f $_.Length, $_.Name }; \"--- .env.local keys (values not shown)\"; Get-Content .env.local | ForEach-Object { ($_ -split '=', 2)[0] }; \"--- dry run\"; cmd /c \"vercel deploy --prod --dry --json 2>&1\"","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":120000,"isBackground":false,"description":"Inspect gitignore and Vercel dry run"}
```

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\.gitignore","streamContent":".vercel\n.env*\n"}
```

### Tool Run Terminal Command V2

```
{"command":"cmd /c \"vercel deploy --prod --yes 2>&1\"; \"deploy exit: $LASTEXITCODE\"","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":300000,"isBackground":false,"description":"Deploy to Vercel production"}
```

### Tool Read File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\.gitignore"}
```

### Tool Run Terminal Command V2

```
{"command":"$base = 'https://filesure-company-search-two-lac.vercel.app'; $map = [ordered]@{ '/' = 'index.html'; '/companies.csv' = 'companies.csv'; '/js/search.js' = 'js\\search.js'; '/js/app.js' = 'js\\app.js'; '/css/styles.css' = 'css\\styles.css' }; foreach ($p in $map.Keys) { try { $r = Invoke-WebRequest -Uri ($base + $p) -UseBasicParsing -MaximumRedirection 0 -TimeoutSec 30 -Headers @{ 'Cache-Control' = 'no-cache' }; $bytes = $r.RawContentStream.ToArray(); $remote = [BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($bytes)).Replace('-', ''); $local = (Get-FileHash $map[$p] -Algorithm SHA256).Hash; \"{0}  {1,-16} {2,6} bytes  {3,-34} same as local: {4}\" -f $r.StatusCode, $p, $bytes.Length, $r.Headers['Content-Type'], ($remote -eq $local) } catch { \"FAILED  $p  $($_.Exception.Message)\" } }; $csv = Invoke-WebRequest -Uri ($base + '/companies.csv') -UseBasicParsing -TimeoutSec 30; $text = [Text.Encoding]::UTF8.GetString($csv.RawContentStream.ToArray()); \"csv first line: \" + ($text -split \"`n\")[0]; \"csv data rows: \" + ((($text.Trim()) -split \"`n\").Count - 1); $html = (Invoke-WebRequest -Uri ($base + '/') -UseBasicParsing -TimeoutSec 30).Content; \"html title: \" + ([regex]::Match($html, '<title>(.*?)</title>').Groups[1].Value); \"login page markers: \" + [bool]($html -match 'vercel\\.com/(sso|login)|Authentication Required|Log in to Vercel')","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":120000,"isBackground":false,"description":"Fetch production URL without credentials"}
```

## Assistant

Public, unauthenticated requests return the page and the CSV, byte-identical to the local files. Now a real browser check, then the commit.

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\.gitignore","streamContent":".vercel\n.env*\n"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_navigate","args":{"url":"https://filesure-company-search-two-lac.vercel.app/?q=udayan+healthcare","take_screenshot_afterwards":true},"providerIdentifier":"cursor-ide-browser","toolName":"browser_navigate"}
```

### Tool Mcp

```
{"name":"cursor-ide-browser-browser_cdp","args":{"method":"Runtime.evaluate","params":{"returnByValue":true,"awaitPromise":true,"expression":"(async () => { for (let i = 0; i < 40 && document.getElementById('q').disabled && !document.querySelector('.panel--error'); i++) await new Promise(r => setTimeout(r, 250)); const $ = id => document.getElementById(id); return { url: location.href, inputEnabled: !$('q').disabled, states: $('state').options.length - 1, statuses: $('status').options.length - 1, summary: $('summary').textContent, notice: $('notices').textContent, cards: document.querySelectorAll('#results .card').length, firstCard: (document.querySelector('#results .card') || {}).textContent, error: !!document.querySelector('.panel--error'), csv: performance.getEntriesByType('resource').filter(e => e.name.endsWith('companies.csv')).map(e => ({ name: e.name, status: e.responseStatus, bytes: e.decodedBodySize })) }; })()"}},"providerIdentifier":"cursor-ide-browser","toolName":"browser_cdp"}
```

### Tool Run Terminal Command V2

```
{"command":"git status --short --ignored; \"---\"; git add .gitignore; git status --short; git commit --trailer \"Co-authored-by: Grok Build <cursoragent@cursor.com>\" -m \"Ignore Vercel local files\" 2>&1 | Out-String; git push 2>&1 | Out-String; \"push exit: $LASTEXITCODE\"; git status -sb; \"remote main: \" + (git ls-remote origin refs/heads/main); \"tracked files:\"; git ls-files","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":120000,"isBackground":false,"description":"Commit and push the .gitignore"}
```

### Tool Run Terminal Command V2

```
{"command":"Start-Sleep -Seconds 20; cmd /c \"vercel ls filesure-company-search 2>&1\"; \"---\"; $base = 'https://filesure-company-search-two-lac.vercel.app'; foreach ($p in '/', '/companies.csv') { try { $r = Invoke-WebRequest -Uri ($base + $p) -UseBasicParsing -MaximumRedirection 0 -TimeoutSec 30; \"{0}  {1,-15} {2} bytes  {3}\" -f $r.StatusCode, $p, $r.RawContentStream.Length, $r.Headers['Content-Type'] } catch { \"FAILED  $p  $($_.Exception.Message)\" } }","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":120000,"isBackground":false,"description":"List Vercel deployments and re-check production"}
```

## Assistant

The site is live at **https://filesure-company-search-two-lac.vercel.app** and loads without signing in.

You never needed to log in: the Vercel CLI was already signed in on this machine as `likithasreeja125-7767`.

- **Public check:** requests with no credentials returned 200 for the page, `companies.csv` (600 rows), both scripts and the stylesheet, all byte-identical to the local files and with no redirect to a login page.
- **Browser check:** the live page loaded the CSV and returned the expected five results for "udayan healthcare".
- **Deployment settings:** Vercel detected the site as "Other" with no framework, and no build step runs.
- **Git:** `.gitignore` now contains `.vercel` and `.env*`, committed as `ce971ad` ("Ignore Vercel local files") and pushed to `main`.

Things that happened that you didn't explicitly ask for:

- **CLI install:** the Vercel CLI wasn't installed, so I installed it globally with npm.
- **Project name:** I named the Vercel project `filesure-company-search` rather than the folder default `project`. Vercel added the `-two-lac` suffix to the address itself.
- **GitHub is now connected to the Vercel project.** Linking did this automatically, so every push to `main` now deploys to production. My `.gitignore` push already triggered a second production deployment, which is the current one and passes the same public check.
- **`.env.local`:** the CLI created this file in the project folder, holding a Vercel token. It is ignored by git and was not uploaded. The site doesn't need it, so you can delete it.

Share the address above, not the longer per-deployment addresses: Vercel reported sign-in protection on the deployment, and I only checked the production address.

Vercel also recommends turning on two-factor authentication for your account, which you would do in [your account settings](https://vercel.com/account/settings/authentication?setup=authenticator).

## User

Add https://filesure-company-search-two-lac.vercel.app as the live
link in the README, with a short note on how search works and its
known limits. Then commit and push.

### Tool Edit File V2

````
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\README.md","streamContent":"# Company search\n\nSearch companies by current name, former name or company number.\n\n**Live:** https://filesure-company-search-two-lac.vercel.app\n\nPlain HTML, CSS and JavaScript. No backend and no build step. The data is `companies.csv`, 600 made-up companies.\n\n## How search works\n\nNames and the search text are cleaned the same way before comparing: lower case, punctuation and extra spaces ignored, `Pvt` read as `Private` and `Ltd` as `Limited`. So \"(India)\" equals \"India\". \"Limited\" and \"Private Limited\" stay different, because they are different companies.\n\nEach company is checked against its current name, its former name and its number, and appears once with its best match. Results are ranked in this order:\n\n1. **Exact number**: the full company number, ignoring case, spaces and hyphens.\n2. **Exact name**: the whole name, with or without its \"Limited\" / \"Private Limited\" ending.\n3. **Starts with**: the name or number begins with the search. The last word can be half typed.\n4. **All words**: every search word is in the name, in any order, or the search appears inside the number (4 or more characters).\n5. **Fuzzy**: spelling mistakes. One typo is allowed in words of 4 to 7 letters and two in longer words; a near-complete number can have up to two wrong characters.\n\nWithin a rank, fewer typos come first, then current-name matches before former-name matches, then shorter names, then A to Z.\n\nWords split or run together also match (\"blue peak\" finds \"Bluepeak\"), and a short form of three or more letters matches the start of a word (\"chem\" finds \"Chemicals\").\n\nEach result says which field matched and how, and highlights the matched text. State and status filters apply after matching, so the page can tell you when matches exist but are hidden.\n\n## Known limits\n\n- **Size.** The whole CSV is loaded into the browser. That suits a few thousand companies, not a full national register.\n- **Every word must be in the name.** One extra or wrong word gives \"no match\" with suggestions, not loose results. Searching \"X Private Limited\" does not return \"X Limited\".\n- **Spelling correction is skipped for real words.** It only applies to words that appear in no company name, so a typo that happens to spell another word in the data is not corrected.\n- **Only two abbreviations.** `Pvt` and `Ltd` are understood. Others, such as \"(P) Ltd\" or \"&\" for \"and\", are not.\n- **No sound-alike matching.** Names that sound the same but are spelt very differently will not match.\n- **Search length.** At least 2 letters or digits are needed, and only the first 100 characters are used.\n- **Needs a web address.** Opening `index.html` as a file does not work, because browsers block loading the CSV that way.\n- **Testing.** Checked in a Chromium browser at laptop and phone widths. Not yet checked in Safari, Firefox or on a real phone.\n\n## Run it locally\n\n```\npython -m http.server 8765\n```\n\nThen open http://127.0.0.1:8765/.\n\nTests for the search logic need only Node:\n\n```\nnode tests/search.test.js\n```\n\n## Files\n\n| File | Purpose |\n|---|---|\n| `index.html` | Page structure |\n| `css/styles.css` | Styles |\n| `js/search.js` | Search logic: CSV parsing, matching, ranking. No page code. |\n| `js/app.js` | Page behaviour: loads the data, draws results and messages |\n| `tests/search.test.js` | Tests for `js/search.js` |\n| `companies.csv` | The data |\n"}
````

### Tool Edit File V2

```
{"path":"C:\\Users\\geeth\\OneDrive\\Desktop\\project\\README.md","streamContent":"then current-name matches before former-name matches, then names closest in length to the search, then A to Z."}
```

### Tool Run Terminal Command V2

```
{"command":"git status --short; git add README.md; git commit --trailer \"Co-authored-by: Grok Build <cursoragent@cursor.com>\" -m \"Add README with live link, how search works and known limits\" 2>&1 | Out-String; git push 2>&1 | Out-String; \"push exit: $LASTEXITCODE\"; git status -sb; git log --oneline -3; \"remote main: \" + (git ls-remote origin refs/heads/main)","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":120000,"isBackground":false,"description":"Commit and push the README"}
```

### Tool Run Terminal Command V2

```
{"command":"Start-Sleep -Seconds 25; cmd /c \"vercel ls filesure-company-search 2>&1\" | Select-Object -First 8; \"---\"; $base = 'https://filesure-company-search-two-lac.vercel.app'; foreach ($p in '/', '/companies.csv') { try { $r = Invoke-WebRequest -Uri ($base + $p) -UseBasicParsing -MaximumRedirection 0 -TimeoutSec 30; \"{0}  {1,-15} {2} bytes\" -f $r.StatusCode, $p, $r.RawContentStream.Length } catch { \"FAILED  $p  $($_.Exception.Message)\" } }","workingDirectory":"C:\\Users\\geeth\\OneDrive\\Desktop\\project","timeout":120000,"isBackground":false,"description":"Confirm production after the README push"}
```

## Assistant

The README is added, committed as `f91cea6` and pushed to `main` on [likithasreeja/filesure_project](https://github.com/likithasreeja/filesure_project).

It has the live link at the top, then a short section on how search works (the cleaning rules and the five ranking tiers) and a "Known limits" section with eight entries. I also added two short sections you didn't ask for: how to run it locally and a file list. Say if you'd rather drop them.

The push triggered a new Vercel production deployment, and the live site still returns the page and `companies.csv` without signing in.