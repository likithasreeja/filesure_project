# Company search

Search companies by current name, former name or company number.

**Live:** https://filesure-company-search-two-lac.vercel.app

Plain HTML, CSS and JavaScript. No backend and no build step. The data is `companies.csv`, 600 made-up companies.

## How search works

Names and the search text are cleaned the same way before comparing: lower case, punctuation and extra spaces ignored, `Pvt` read as `Private` and `Ltd` as `Limited`. So "(India)" equals "India". "Limited" and "Private Limited" stay different, because they are different companies.

Each company is checked against its current name, its former name and its number, and appears once with its best match. Results are ranked in this order:

1. **Exact number**: the full company number, ignoring case, spaces and hyphens.
2. **Exact name**: the whole name, with or without its "Limited" / "Private Limited" ending.
3. **Starts with**: the name or number begins with the search. The last word can be half typed.
4. **All words**: every search word is in the name, in any order, or the search appears inside the number (4 or more characters).
5. **Fuzzy**: spelling mistakes. One typo is allowed in words of 4 to 7 letters and two in longer words; a near-complete number can have up to two wrong characters.

Within a rank, fewer typos come first, then current-name matches before former-name matches, then names closest in length to the search, then A to Z.

Words split or run together also match ("blue peak" finds "Bluepeak"), and a short form of three or more letters matches the start of a word ("chem" finds "Chemicals").

Each result says which field matched and how, and highlights the matched text. State and status filters apply after matching, so the page can tell you when matches exist but are hidden.

## Known limits

- **Size.** The whole CSV is loaded into the browser. That suits a few thousand companies, not a full national register.
- **Every word must be in the name.** One extra or wrong word gives "no match" with suggestions, not loose results. Searching "X Private Limited" does not return "X Limited".
- **Spelling correction is skipped for real words.** It only applies to words that appear in no company name, so a typo that happens to spell another word in the data is not corrected.
- **Only two abbreviations.** `Pvt` and `Ltd` are understood. Others, such as "(P) Ltd" or "&" for "and", are not.
- **No sound-alike matching.** Names that sound the same but are spelt very differently will not match.
- **Search length.** At least 2 letters or digits are needed, and only the first 100 characters are used.
- **Needs a web address.** Opening `index.html` as a file does not work, because browsers block loading the CSV that way.
- **Testing.** Checked in a Chromium browser at laptop and phone widths. Not yet checked in Safari, Firefox or on a real phone.

## Run it locally

```
python -m http.server 8765
```

Then open http://127.0.0.1:8765/.

Tests for the search logic need only Node:

```
node tests/search.test.js
```

## Files

| File | Purpose |
|---|---|
| `index.html` | Page structure |
| `css/styles.css` | Styles |
| `js/search.js` | Search logic: CSV parsing, matching, ranking. No page code. |
| `js/app.js` | Page behaviour: loads the data, draws results and messages |
| `tests/search.test.js` | Tests for `js/search.js` |
| `companies.csv` | The data |
