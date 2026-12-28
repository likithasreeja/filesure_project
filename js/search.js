/*
 * Company search logic.
 *
 * No DOM access in this file. In a browser it is available as
 * window.CompanySearch; in Node it can be loaded with require() for tests.
 *
 * Flow: loadCompanies(csvText) -> buildIndex(companies) -> search(index, query, filters)
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CompanySearch = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const REQUIRED_COLUMNS = [
    'company_number',
    'name',
    'old_name',
    'state',
    'incorporated',
    'status',
    'paid_up_capital_inr'
  ];

  const MAX_QUERY_LENGTH = 100;
  const MIN_QUERY_LENGTH = 2;
  const MAX_SUGGESTIONS = 5;

  // Ranking tiers, best first. The number is the sort key.
  const TIER = {
    EXACT_NUMBER: 1,
    EXACT_NAME: 2,
    STARTS_WITH: 3,
    ALL_WORDS: 4,
    FUZZY: 5
  };
  const TIER_NAMES = ['', 'exact_number', 'exact_name', 'starts_with', 'all_words', 'fuzzy'];

  // At equal quality a current-name match ranks above an old-name match.
  const FIELD_RANK = { company_number: 0, name: 1, old_name: 2 };

  // Written-out forms of abbreviations. "Limited" and "Private Limited" stay
  // different on purpose: they are different companies.
  const ABBREVIATIONS = new Map([
    ['pvt', 'private'],
    ['ltd', 'limited']
  ]);

  const WORD_CHARS = /^[\p{L}\p{N}\p{M}]+$/u;
  const APOSTROPHES = "'\u2019\u2018`";

  /* ------------------------------------------------------------------ */
  /* CSV                                                                */
  /* ------------------------------------------------------------------ */

  // RFC 4180 style parser: quoted fields, doubled quotes, commas and line
  // breaks inside quotes, CRLF / LF / CR line endings, optional BOM.
  function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;

    for (; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"' && field === '') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(field);
        field = '';
        rows.push(row);
        row = [];
      } else {
        field += ch;
      }
    }
    if (field !== '' || row.length) {
      row.push(field);
      rows.push(row);
    }
    return rows;
  }

  // Turns CSV text into company objects. Throws if the file is unusable;
  // individual bad rows are skipped and counted.
  function loadCompanies(text) {
    const rows = parseCsv(String(text == null ? '' : text));
    if (!rows.length) throw new Error('The company file is empty.');

    const header = rows[0].map(function (h) {
      return h.trim().toLowerCase();
    });
    const column = {};
    const missing = [];
    REQUIRED_COLUMNS.forEach(function (name) {
      const at = header.indexOf(name);
      if (at === -1) missing.push(name);
      column[name] = at;
    });
    if (missing.length) {
      throw new Error('The company file is missing columns: ' + missing.join(', '));
    }

    const companies = [];
    const seen = new Set();
    let skipped = 0;

    for (let r = 1; r < rows.length; r++) {
      const cells = rows[r];
      if (cells.length === 1 && cells[0].trim() === '') continue;
      const get = function (name) {
        return (cells[column[name]] || '').trim();
      };
      const number = get('company_number');
      const name = get('name');
      const key = number.toUpperCase();
      if (!number || !name || seen.has(key)) {
        skipped++;
        continue;
      }
      seen.add(key);
      const capital = get('paid_up_capital_inr').replace(/[,\s]/g, '');
      companies.push({
        company_number: number,
        name: name,
        old_name: get('old_name'),
        state: get('state'),
        incorporated: get('incorporated'),
        status: get('status'),
        paid_up_capital_inr: /^\d+(\.\d+)?$/.test(capital) ? Number(capital) : null
      });
    }

    if (!companies.length) throw new Error('The company file has no companies.');
    return { companies: companies, skipped: skipped };
  }

  /* ------------------------------------------------------------------ */
  /* Normalising text                                                   */
  /* ------------------------------------------------------------------ */

  function foldChar(ch) {
    if (ch < '\u0080') return ch.toLowerCase();
    return ch
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  // Splits text into words: lower case, accents removed, punctuation treated
  // as a space, apostrophes dropped, abbreviations written out. Each word
  // remembers where it sits in the original text so matches can be highlighted.
  function tokenize(raw) {
    const tokens = [];
    let text = '';
    let start = 0;
    let end = 0;
    let pos = 0;

    function flush() {
      if (!text) return;
      const full = ABBREVIATIONS.get(text);
      tokens.push({
        text: full || text,
        start: start,
        end: end,
        // plain: one original character per normalised character, so a
        // partial match can be highlighted character by character.
        plain: !full && end - start === text.length
      });
      text = '';
    }

    for (const ch of String(raw)) {
      const next = pos + ch.length;
      if (APOSTROPHES.indexOf(ch) === -1) {
        const folded = foldChar(ch);
        if (folded && WORD_CHARS.test(folded)) {
          if (!text) start = pos;
          text += folded;
          end = next;
        } else {
          flush();
        }
      }
      pos = next;
    }
    flush();
    return tokens;
  }

  function normalizeName(raw) {
    return tokenize(raw)
      .map(function (t) {
        return t.text;
      })
      .join(' ');
  }

  // Number of words making up a trailing "Limited" / "Private Limited".
  function legalSuffixLength(words) {
    const n = words.length;
    if (!n || words[n - 1] !== 'limited') return 0;
    return n > 1 && words[n - 2] === 'private' ? 2 : 1;
  }

  function prepareField(raw) {
    if (!raw) return null;
    const tokens = tokenize(raw);
    if (!tokens.length) return null;
    const words = tokens.map(function (t) {
      return t.text;
    });
    const suffix = legalSuffixLength(words);
    return {
      raw: raw,
      tokens: tokens,
      sortKey: words.join(' '),
      compact: words.join(''),
      coreCompact: words.slice(0, words.length - suffix).join('')
    };
  }

  /* ------------------------------------------------------------------ */
  /* Index                                                              */
  /* ------------------------------------------------------------------ */

  function compareText(a, b) {
    return a < b ? -1 : a > b ? 1 : 0;
  }

  function uniqueSorted(values) {
    return Array.from(new Set(values.filter(Boolean))).sort(function (a, b) {
      return a.localeCompare(b);
    });
  }

  // Returns a test for "is this a word, or the start of a word, used in any
  // company name". Spelling correction is only applied to words that fail it.
  function makeKnownWordTest(words) {
    const sorted = Array.from(words).sort();
    return function (word) {
      let lo = 0;
      let hi = sorted.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (sorted[mid] < word) lo = mid + 1;
        else hi = mid;
      }
      return lo < sorted.length && sorted[lo].startsWith(word);
    };
  }

  function buildIndex(companies) {
    const vocabulary = new Set();
    const nameFrequency = new Map();

    const records = companies.map(function (company) {
      const name = prepareField(company.name);
      const old = prepareField(company.old_name);
      const key = String(company.company_number)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');

      if (name) {
        new Set(
          name.tokens.map(function (t) {
            return t.text;
          })
        ).forEach(function (word) {
          nameFrequency.set(word, (nameFrequency.get(word) || 0) + 1);
        });
      }
      [name, old].forEach(function (field) {
        if (field) {
          field.tokens.forEach(function (t) {
            vocabulary.add(t.text);
          });
        }
      });

      return {
        company: company,
        name: name,
        old: old,
        number: {
          raw: company.company_number,
          key: key,
          plain: key.length === String(company.company_number).length
        },
        sortKey: name ? name.sortKey : '',
        active: String(company.status).toLowerCase() === 'active' ? 1 : 0
      };
    });

    // Words found in more than a fifth of all names ("limited", "private",
    // "india") say little about which company is meant. Used for suggestions.
    const generic = new Set();
    nameFrequency.forEach(function (count, word) {
      if (count > records.length * 0.2) generic.add(word);
    });

    return {
      records: records,
      size: records.length,
      states: uniqueSorted(
        companies.map(function (c) {
          return c.state;
        })
      ),
      statuses: uniqueSorted(
        companies.map(function (c) {
          return c.status;
        })
      ),
      isKnownWord: makeKnownWordTest(vocabulary),
      genericWords: generic
    };
  }

  /* ------------------------------------------------------------------ */
  /* Edit distance                                                      */
  /* ------------------------------------------------------------------ */

  // Typos allowed for one word, by its length.
  function wordTypoBudget(length) {
    return length < 4 ? 0 : length < 8 ? 1 : 2;
  }

  // Typos allowed when the whole query is compared with spaces removed.
  // Stricter, because it is only there to catch spacing mistakes.
  function phraseTypoBudget(length) {
    return length < 6 ? 0 : length < 12 ? 1 : 2;
  }

  // One row of the edit-distance table. A swap of two neighbouring
  // characters counts as one edit.
  function nextRow(a, b, i, prev, prev2, width) {
    const cur = new Array(width + 1);
    cur[0] = i;
    for (let j = 1; j <= width; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, prev2[j - 2] + 1);
      }
      cur[j] = value;
    }
    return cur;
  }

  function firstRow(width) {
    const row = new Array(width + 1);
    for (let j = 0; j <= width; j++) row[j] = j;
    return row;
  }

  // Edits needed to turn a into b. Returns max + 1 as soon as it is clear
  // the answer is above max.
  function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev2 = null;
    let prev = firstRow(b.length);
    for (let i = 1; i <= a.length; i++) {
      const cur = nextRow(a, b, i, prev, prev2, b.length);
      if (Math.min.apply(null, cur) > max) return max + 1;
      prev2 = prev;
      prev = cur;
    }
    return Math.min(prev[b.length], max + 1);
  }

  // Edits needed to turn `query` into the best-fitting beginning of `target`.
  // Returns { distance, length } where length is how much of target was used,
  // or null when it takes more than max edits.
  function prefixDistance(query, target, max) {
    const width = Math.min(target.length, query.length + max);
    let prev2 = null;
    let prev = firstRow(width);
    for (let i = 1; i <= query.length; i++) {
      const cur = nextRow(query, target, i, prev, prev2, width);
      if (Math.min.apply(null, cur) > max) return null;
      prev2 = prev;
      prev = cur;
    }
    let best = null;
    for (let j = 0; j <= width; j++) {
      const closer =
        best &&
        prev[j] === best.distance &&
        Math.abs(j - query.length) <= Math.abs(best.length - query.length);
      if (!best || prev[j] < best.distance || closer) {
        best = { distance: prev[j], length: j };
      }
    }
    return best && best.distance <= max ? best : null;
  }

  /* ------------------------------------------------------------------ */
  /* Highlight ranges                                                   */
  /* ------------------------------------------------------------------ */

  // marks: [{ index, length }] where index is a word of the field and length
  // is how many of its characters matched (-1 for the whole word).
  // Returns [start, end) pairs in the field's original text.
  function rangesForMarks(field, marks) {
    const sorted = marks.slice().sort(function (a, b) {
      return a.index - b.index;
    });
    const ranges = [];
    let last = null;
    sorted.forEach(function (mark) {
      const token = field.tokens[mark.index];
      const whole = mark.length < 0 || mark.length >= token.text.length || !token.plain;
      let start = token.start;
      let end = whole ? token.end : token.start + mark.length;
      if (whole) {
        // A whole word in brackets, as in "(India)": include the brackets.
        const bracket = '([{'.indexOf(field.raw[start - 1]);
        if (start > 0 && bracket !== -1 && field.raw[end] === ')]}'[bracket]) {
          start--;
          end++;
        }
      }
      if (last && last.whole && last.index === mark.index - 1) {
        // Neighbouring words: highlight them as one run.
        last.range[1] = end;
      } else {
        last = { range: [start, end] };
        ranges.push(last.range);
      }
      last.index = mark.index;
      last.whole = whole;
    });
    return ranges;
  }

  // Highlight for a match on the first `length` characters of the name with
  // spaces removed.
  function rangesForPrefix(field, length) {
    const marks = [];
    let remaining = length;
    for (let j = 0; j < field.tokens.length && remaining > 0; j++) {
      const size = field.tokens[j].text.length;
      marks.push({ index: j, length: remaining >= size ? -1 : remaining });
      remaining -= size;
    }
    return rangesForMarks(field, marks);
  }

  /* ------------------------------------------------------------------ */
  /* Query                                                              */
  /* ------------------------------------------------------------------ */

  // "Kaveriya Trading Pv" is on its way to "Pvt". Until the abbreviation is
  // complete, keep only the letters it shares with the written-out word, so
  // results do not vanish for one keystroke.
  function partialAbbreviation(word) {
    let result = word;
    ABBREVIATIONS.forEach(function (full, short) {
      if (word.length < short.length && short.startsWith(word)) {
        let shared = 0;
        while (shared < word.length && full[shared] === word[shared]) shared++;
        if (shared > 0 && shared < word.length) result = word.slice(0, shared);
      }
    });
    return result;
  }

  function prepareQuery(index, rawQuery) {
    const raw = String(rawQuery == null ? '' : rawQuery).trim();
    const chars = Array.from(raw);
    const truncated = chars.length > MAX_QUERY_LENGTH;
    const used = truncated ? chars.slice(0, MAX_QUERY_LENGTH).join('').trim() : raw;

    const words = tokenize(used).map(function (t) {
      return t.text;
    });
    if (words.length > 1) {
      words[words.length - 1] = partialAbbreviation(words[words.length - 1]);
    }
    const number = used.toUpperCase().replace(/[^A-Z0-9]/g, '');

    return {
      raw: raw,
      used: used,
      truncated: truncated,
      words: words,
      compact: words.join(''),
      // Words not used in any company name are candidates for spelling correction.
      unknown: words.map(function (word) {
        return !index.isKnownWord(word);
      }),
      number: number,
      looksLikeNumber: /\d/.test(number)
    };
  }

  /* ------------------------------------------------------------------ */
  /* Matching one field                                                 */
  /* ------------------------------------------------------------------ */

  function findUnused(tokens, used, test) {
    for (let j = 0; j < tokens.length; j++) {
      if (!used[j] && test(tokens[j].text)) return j;
    }
    return -1;
  }

  // Matches every query word to a different word of the name, in any order.
  // Returns { edits, marks } or null if some query word has no partner.
  function matchWords(query, field, allowTypos) {
    const tokens = field.tokens;
    const words = query.words;
    const lastIndex = words.length - 1;
    const used = new Array(tokens.length).fill(false);
    const marks = [];
    const pending = [];
    let edits = 0;

    function take(j, length) {
      used[j] = true;
      marks.push({ index: j, length: length });
    }

    // Whole-word matches first, so a partial word cannot steal their partner.
    words.forEach(function (word, k) {
      const j = findUnused(tokens, used, function (t) {
        return t === word;
      });
      if (j === -1) pending.push(k);
      else take(j, -1);
    });

    for (let p = 0; p < pending.length; p++) {
      const k = pending[p];
      const word = words[k];
      const isLast = k === lastIndex;
      let j;

      // Two query words that are one word in the name: "blue peak" / "Bluepeak".
      if (pending[p + 1] === k + 1) {
        const joined = word + words[k + 1];
        const nextIsLast = k + 1 === lastIndex;
        j = findUnused(tokens, used, function (t) {
          return t === joined || (nextIsLast && t.startsWith(joined));
        });
        if (j !== -1) {
          take(j, tokens[j].text === joined ? -1 : joined.length);
          p++;
          continue;
        }
      }

      // One query word that is two words in the name: "kaveriyatrading".
      j = -1;
      for (let a = 0; a + 1 < tokens.length; a++) {
        if (!used[a] && !used[a + 1] && tokens[a].text + tokens[a + 1].text === word) {
          j = a;
          break;
        }
      }
      if (j !== -1) {
        take(j, -1);
        take(j + 1, -1);
        continue;
      }

      // Start of a word: the word still being typed, or a short form ("chem").
      if (isLast || word.length >= 3) {
        j = findUnused(tokens, used, function (t) {
          return t.startsWith(word);
        });
        if (j !== -1) {
          take(j, word.length);
          continue;
        }
      }

      // Spelling mistake, only for words that are not used in any name.
      if (allowTypos && query.unknown[k]) {
        const budget = wordTypoBudget(word.length);
        let best = null;
        for (let c = 0; budget > 0 && c < tokens.length; c++) {
          if (used[c]) continue;
          const target = tokens[c].text;
          const whole = editDistance(word, target, budget);
          if (whole <= budget && (!best || whole < best.distance)) {
            best = { index: c, distance: whole, length: -1 };
          }
          if (isLast && word.length >= 4 && target.length > word.length) {
            const part = prefixDistance(word, target, budget);
            if (part && (!best || part.distance < best.distance)) {
              best = { index: c, distance: part.distance, length: part.length };
            }
          }
        }
        if (best) {
          take(best.index, best.length);
          edits += best.distance;
          continue;
        }
      }

      return null;
    }

    return { edits: edits, marks: marks };
  }

  // Best match of the query against one name (current or old), or null.
  function matchName(query, field) {
    if (!field) return null;
    const q = query.compact;

    // Exact: the whole name, or the name without its "Limited" / "Private
    // Limited" ending. Spaces are ignored. "X Limited" is not an exact match
    // for "X Private Limited".
    if (q === field.compact || q === field.coreCompact) {
      return { tier: TIER.EXACT_NAME, edits: 0, ranges: rangesForPrefix(field, q.length) };
    }

    if (field.compact.startsWith(q)) {
      return { tier: TIER.STARTS_WITH, edits: 0, ranges: rangesForPrefix(field, q.length) };
    }

    const words = matchWords(query, field, false);
    if (words) {
      return { tier: TIER.ALL_WORDS, edits: 0, ranges: rangesForMarks(field, words.marks) };
    }

    // Fuzzy: only when the query has a word that is not used in any name.
    if (query.unknown.indexOf(true) === -1) return null;

    let best = null;
    const typoWords = matchWords(query, field, true);
    if (typoWords) {
      best = {
        tier: TIER.FUZZY,
        edits: typoWords.edits,
        ranges: rangesForMarks(field, typoWords.marks)
      };
    }
    const budget = phraseTypoBudget(q.length);
    if (budget > 0) {
      const phrase = prefixDistance(q, field.compact, budget);
      if (phrase && (!best || phrase.distance < best.edits)) {
        best = {
          tier: TIER.FUZZY,
          edits: phrase.distance,
          ranges: rangesForPrefix(field, phrase.length)
        };
      }
    }
    return best;
  }

  // Best match of the query against the company number, or null.
  function matchNumber(query, number) {
    if (!query.looksLikeNumber || !number.key) return null;
    const q = query.number;
    const key = number.key;
    const whole = [[0, number.raw.length]];

    if (q === key) {
      return { tier: TIER.EXACT_NUMBER, edits: 0, ranges: whole };
    }
    if (key.startsWith(q)) {
      return {
        tier: TIER.STARTS_WITH,
        edits: 0,
        ranges: number.plain ? [[0, q.length]] : whole
      };
    }
    if (q.length >= 4) {
      const at = key.indexOf(q);
      if (at !== -1) {
        return {
          tier: TIER.ALL_WORDS,
          edits: 0,
          ranges: number.plain ? [[at, at + q.length]] : whole
        };
      }
    }
    // A nearly complete number with one or two wrong characters.
    if (q.length >= 8 && Math.abs(q.length - key.length) <= 2) {
      const distance = editDistance(q, key, 2);
      if (distance <= 2) return { tier: TIER.FUZZY, edits: distance, ranges: whole };
    }
    return null;
  }

  /* ------------------------------------------------------------------ */
  /* Ranking                                                            */
  /* ------------------------------------------------------------------ */

  // Final tie-break between otherwise equal matches, and the order used when
  // browsing by filter: name A-Z, active first, newest first, number.
  function compareRecords(a, b) {
    return (
      compareText(a.sortKey, b.sortKey) ||
      b.active - a.active ||
      compareText(b.company.incorporated, a.company.incorporated) ||
      compareText(a.number.key, b.number.key)
    );
  }

  function compareQuality(a, b) {
    return a.tier - b.tier || a.edits - b.edits || a.fieldRank - b.fieldRank;
  }

  function compareMatches(a, b) {
    return compareQuality(a, b) || a.extra - b.extra || compareRecords(a.record, b.record);
  }

  // The best of the three ways a company can match, or null.
  function matchRecord(query, record) {
    let best = null;

    function consider(match, fieldName, matchedLength) {
      if (!match) return;
      match.field = fieldName;
      match.fieldRank = FIELD_RANK[fieldName];
      // How much of the matched text the query does not account for.
      const queryLength = fieldName === 'company_number' ? query.number.length : query.compact.length;
      match.extra = Math.abs(matchedLength - queryLength);
      match.record = record;
      if (!best || compareQuality(match, best) < 0) best = match;
    }

    consider(matchNumber(query, record.number), 'company_number', record.number.key.length);
    consider(matchName(query, record.name), 'name', record.name ? record.name.compact.length : 0);
    consider(matchName(query, record.old), 'old_name', record.old ? record.old.compact.length : 0);
    return best;
  }

  /* ------------------------------------------------------------------ */
  /* Suggestions for a search with no match                             */
  /* ------------------------------------------------------------------ */

  function suggestNumbers(index, query) {
    if (!query.looksLikeNumber || query.number.length < 8) return [];
    const found = [];
    index.records.forEach(function (record) {
      const distance = editDistance(query.number, record.number.key, 5);
      if (distance <= 5) found.push({ record: record, distance: distance });
    });
    found.sort(function (a, b) {
      return a.distance - b.distance || compareRecords(a.record, b.record);
    });
    return found.slice(0, 3).map(function (item) {
      return { text: item.record.company.company_number, detail: item.record.company.name };
    });
  }

  // Closest names when not every word could be matched: names sharing the
  // most distinctive query words, with a more generous typo allowance.
  function suggestNames(index, query) {
    const lastIndex = query.words.length - 1;
    const distinctive = query.words
      .map(function (word, k) {
        return { word: word, isLast: k === lastIndex };
      })
      .filter(function (item) {
        return !index.genericWords.has(item.word);
      });
    if (!distinctive.length) return [];

    function wordScore(item, field) {
      const word = item.word;
      const budget = word.length < 4 ? 0 : Math.min(3, Math.floor(word.length / 3));
      let best = budget + 1;
      for (let j = 0; j < field.tokens.length && best > 0; j++) {
        const target = field.tokens[j].text;
        if (target === word || ((item.isLast || word.length >= 3) && target.startsWith(word))) {
          best = 0;
        } else if (budget > 0) {
          best = Math.min(best, editDistance(word, target, budget));
        }
      }
      return best <= budget ? best : -1;
    }

    const byName = new Map();
    index.records.forEach(function (record) {
      [record.name, record.old].forEach(function (field) {
        if (!field) return;
        let hits = 0;
        let edits = 0;
        distinctive.forEach(function (item) {
          const score = wordScore(item, field);
          if (score >= 0) {
            hits++;
            edits += score;
          }
        });
        if (!hits) return;
        const candidate = {
          text: field.raw,
          key: field.sortKey,
          hits: hits,
          edits: edits,
          extra: Math.abs(field.compact.length - query.compact.length)
        };
        const existing = byName.get(field.sortKey);
        if (!existing || candidate.hits > existing.hits || (candidate.hits === existing.hits && candidate.edits < existing.edits)) {
          byName.set(field.sortKey, candidate);
        }
      });
    });

    return Array.from(byName.values())
      .sort(function (a, b) {
        return b.hits - a.hits || a.edits - b.edits || a.extra - b.extra || compareText(a.key, b.key);
      })
      .slice(0, MAX_SUGGESTIONS)
      .map(function (item) {
        return { text: item.text, detail: '' };
      });
  }

  /* ------------------------------------------------------------------ */
  /* Search                                                             */
  /* ------------------------------------------------------------------ */

  /*
   * search(index, query, { state, status }) returns:
   *   status       'empty'        nothing typed, no filter chosen
   *                'browse'       nothing typed, filter chosen: results lists the filtered companies
   *                'too_short'    fewer than MIN_QUERY_LENGTH letters or digits
   *                'ok'           results has at least one company
   *                'no_match'     nothing matches, see suggestions
   *                'filtered_out' there are matches but the filters hide all of them
   *   query        { raw, used, truncated }  used is what was actually searched
   *   total        matches before filters
   *   hidden       matches removed by filters
   *   results      [{ company, match, field, edits, ranges }] best first
   *                  match: exact_number | exact_name | starts_with | all_words | fuzzy
   *                  field: company_number | name | old_name  (why it matched)
   *                  ranges: [start, end) pairs to highlight in company[field]
   *   exactNames   { current, former } how many companies have exactly this name
   *                now, and how many had it as an old name (before filters)
   *   suggestions  [{ text, detail }] searches to try instead
   */
  function search(index, rawQuery, filters) {
    const query = prepareQuery(index, rawQuery);
    const state = (filters && filters.state) || '';
    const status = (filters && filters.status) || '';

    function passesFilters(company) {
      return (!state || company.state === state) && (!status || company.status === status);
    }

    const out = {
      status: 'empty',
      query: { raw: query.raw, used: query.used, truncated: query.truncated },
      total: 0,
      hidden: 0,
      results: [],
      exactNames: { current: 0, former: 0 },
      suggestions: []
    };

    if (query.used === '') {
      if (state || status) {
        out.status = 'browse';
        out.results = index.records
          .filter(function (record) {
            return passesFilters(record.company);
          })
          .sort(compareRecords)
          .map(function (record) {
            return { company: record.company, match: null, field: null, edits: 0, ranges: [] };
          });
        out.total = out.results.length;
      }
      return out;
    }

    if (query.compact.length < MIN_QUERY_LENGTH) {
      out.status = 'too_short';
      return out;
    }

    const matches = [];
    index.records.forEach(function (record) {
      const match = matchRecord(query, record);
      if (match) matches.push(match);
    });
    matches.sort(compareMatches);

    out.total = matches.length;
    if (!matches.length) {
      out.status = 'no_match';
      const numbers = suggestNumbers(index, query);
      out.suggestions = numbers.concat(suggestNames(index, query)).slice(0, MAX_SUGGESTIONS);
      return out;
    }

    out.results = matches
      .filter(function (match) {
        return passesFilters(match.record.company);
      })
      .map(function (match) {
        return {
          company: match.record.company,
          match: TIER_NAMES[match.tier],
          field: match.field,
          edits: match.edits,
          ranges: match.ranges
        };
      });
    out.hidden = out.total - out.results.length;
    // Counted before filters: it describes the name, not the filtered list.
    matches.forEach(function (match) {
      if (match.tier !== TIER.EXACT_NAME) return;
      if (match.field === 'name') out.exactNames.current++;
      else out.exactNames.former++;
    });
    out.status = out.results.length ? 'ok' : 'filtered_out';
    return out;
  }

  return {
    MAX_QUERY_LENGTH: MAX_QUERY_LENGTH,
    MIN_QUERY_LENGTH: MIN_QUERY_LENGTH,
    REQUIRED_COLUMNS: REQUIRED_COLUMNS,
    parseCsv: parseCsv,
    loadCompanies: loadCompanies,
    normalizeName: normalizeName,
    buildIndex: buildIndex,
    search: search
  };
});
