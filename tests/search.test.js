/*
 * Tests for js/search.js. No dependencies.
 * Run from the project folder:  node tests/search.test.js
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const S = require('../js/search.js');

const csv = fs.readFileSync(path.join(__dirname, '..', 'companies.csv'), 'utf8');
const data = S.loadCompanies(csv);
const index = S.buildIndex(data.companies);

let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed++;
  } catch (err) {
    failures.push(name + '\n    ' + String(err.message).split('\n').join('\n    '));
  }
}

function find(query, filters) {
  return S.search(index, query, filters);
}

function numbers(result) {
  return result.results.map(function (r) {
    return r.company.company_number;
  });
}

function highlighted(result) {
  const text = result.company[result.field];
  return result.ranges.map(function (range) {
    return text.slice(range[0], range[1]);
  });
}

const TIER_ORDER = ['exact_number', 'exact_name', 'starts_with', 'all_words', 'fuzzy'];
const FIELD_ORDER = ['company_number', 'name', 'old_name'];

/* ---------------------------- CSV ---------------------------------- */

test('csv: quoted commas, doubled quotes, CRLF, BOM, no final newline', function () {
  const rows = S.parseCsv('\ufeffa,b\r\n"Smith, Jones & Co","say ""hi"""\r\nlast,row');
  assert.deepStrictEqual(rows, [
    ['a', 'b'],
    ['Smith, Jones & Co', 'say "hi"'],
    ['last', 'row']
  ]);
});

test('csv: line break inside a quoted field', function () {
  assert.deepStrictEqual(S.parseCsv('a,"b\nc"\n'), [['a', 'b\nc']]);
});

test('load: real file gives 600 companies and skips none', function () {
  assert.strictEqual(data.companies.length, 600);
  assert.strictEqual(data.skipped, 0);
  assert.strictEqual(typeof data.companies[0].paid_up_capital_inr, 'number');
});

test('load: missing column is an error', function () {
  assert.throws(function () {
    S.loadCompanies('company_number,name\nU1,Acme Limited\n');
  }, /missing columns/);
});

test('load: an HTML error page is an error', function () {
  assert.throws(function () {
    S.loadCompanies('<!doctype html><html><body>Not found</body></html>');
  });
});

test('load: empty file is an error', function () {
  assert.throws(function () {
    S.loadCompanies('');
  });
  assert.throws(function () {
    S.loadCompanies(S.REQUIRED_COLUMNS.join(',') + '\n');
  });
});

test('load: skips blank lines, rows without number or name, and repeated numbers', function () {
  const text =
    S.REQUIRED_COLUMNS.join(',') +
    '\nU1,"Acme, Sons Limited",,Delhi,2020-01-01,Active,"1,00,000"\n\n' +
    'U1,Copy Limited,,Delhi,2020-01-01,Active,1\n' +
    ',No Number Limited,,Delhi,2020-01-01,Active,1\n' +
    'U2,Beta Limited,,Delhi,2020-01-01,Active,not-a-number\n';
  const out = S.loadCompanies(text);
  assert.strictEqual(out.companies.length, 2);
  assert.strictEqual(out.skipped, 2);
  assert.strictEqual(out.companies[0].name, 'Acme, Sons Limited');
  assert.strictEqual(out.companies[0].paid_up_capital_inr, 100000);
  assert.strictEqual(out.companies[1].paid_up_capital_inr, null);
});

/* ------------------------- Normalising ----------------------------- */

test('normalise: abbreviations, case, punctuation, spaces', function () {
  assert.strictEqual(S.normalizeName('  ACME   (India)  Pvt. Ltd. '), 'acme india private limited');
  assert.strictEqual(S.normalizeName('Acme India Private Limited'), 'acme india private limited');
  assert.strictEqual(S.normalizeName("Reddy's Labs Ltd"), 'reddys labs limited');
});

test('normalise: Limited and Private Limited stay different', function () {
  assert.notStrictEqual(S.normalizeName('Acme Ltd'), S.normalizeName('Acme Pvt Ltd'));
});

/* --------------------------- Numbers ------------------------------- */

test('number: exact, ignoring case, spaces and hyphens', function () {
  ['U63241UP2023PTC100000', 'u63241up2023ptc100000', ' U63241-UP-2023 PTC 100000 '].forEach(function (q) {
    const out = find(q);
    assert.strictEqual(out.results.length, 1, q);
    assert.strictEqual(out.results[0].match, 'exact_number');
    assert.strictEqual(out.results[0].field, 'company_number');
    assert.deepStrictEqual(highlighted(out.results[0]), ['U63241UP2023PTC100000']);
  });
});

test('number: beginning of a number', function () {
  const out = find('U63241');
  assert.ok(out.results.length >= 1);
  out.results.forEach(function (r) {
    assert.strictEqual(r.match, 'starts_with');
    assert.strictEqual(r.field, 'company_number');
    assert.ok(r.company.company_number.startsWith('U63241'));
    assert.deepStrictEqual(highlighted(r), ['U63241']);
  });
});

test('number: part from the middle or end', function () {
  const out = find('100000');
  assert.deepStrictEqual(numbers(out), ['U63241UP2023PTC100000']);
  assert.strictEqual(out.results[0].match, 'all_words');
  assert.deepStrictEqual(highlighted(out.results[0]), ['100000']);
});

test('number: one wrong character and one missing character', function () {
  const wrong = find('U63241UP2023PTC100008');
  assert.strictEqual(wrong.results[0].company.company_number, 'U63241UP2023PTC100000');
  assert.strictEqual(wrong.results[0].match, 'fuzzy');
  assert.strictEqual(wrong.results[0].field, 'company_number');
  const missing = find('U63241UP2023PTC10000');
  assert.strictEqual(missing.results[0].company.company_number, 'U63241UP2023PTC100000');
});

/* ---------------------------- Names -------------------------------- */

test('name: Pvt Ltd, case, punctuation and spacing all give the same exact matches', function () {
  const expected = numbers(find('Chandika Textiles Private Limited'));
  assert.ok(expected.length >= 1);
  [
    'chandika textiles pvt ltd',
    'CHANDIKA   TEXTILES  PVT. LTD.',
    'Chandika-Textiles (Private) Limited',
    '  chandika textiles private limited  '
  ].forEach(function (q) {
    assert.deepStrictEqual(numbers(find(q)), expected, q);
  });
  assert.strictEqual(find('chandika textiles pvt ltd').results[0].match, 'exact_name');
});

test('name: (India) equals India, in both directions', function () {
  const a = find('Girnar Infra (India) Limited');
  const b = find('girnar infra india ltd');
  assert.deepStrictEqual(numbers(a), numbers(b));
  assert.strictEqual(a.results[0].match, 'exact_name');
  const names = a.results
    .filter(function (r) {
      return r.match === 'exact_name';
    })
    .map(function (r) {
      return r.company.name;
    });
  assert.ok(names.indexOf('Girnar Infra (India) Limited') !== -1);
});

test('name: highlight keeps the brackets around (India)', function () {
  const whole = find('tarangini chemicals india').results[0];
  assert.deepStrictEqual(highlighted(whole), ['Tarangini Chemicals (India)']);
  const single = find('india tarangini').results.filter(function (r) {
    return r.company.name.indexOf('(India)') !== -1;
  })[0];
  assert.deepStrictEqual(highlighted(single), ['Tarangini', '(India)']);
});

test('name: without the legal ending is still exact', function () {
  const out = find('Chandika Textiles');
  assert.strictEqual(out.results[0].match, 'exact_name');
  assert.strictEqual(S.normalizeName(out.results[0].company.name), 'chandika textiles private limited');
});

test('name: "Limited" typed for a "Private Limited" company is not exact', function () {
  const out = find('Chandika Textiles Limited');
  assert.ok(out.results.length >= 1);
  out.results.forEach(function (r) {
    const exactName = S.normalizeName(r.company[r.field]) === 'chandika textiles limited';
    assert.strictEqual(r.match === 'exact_name', exactName);
  });
});

test('name: every company sharing an exact name is returned, each once', function () {
  const out = find('Kaveriya Trading Private Limited');
  const exact = out.results.filter(function (r) {
    return r.match === 'exact_name' && r.field === 'name';
  });
  assert.strictEqual(exact.length, 5);
  assert.deepStrictEqual(out.exactNames, { current: 5, former: 0 });
  assert.deepStrictEqual(find('Harbourly Electricals Pvt Ltd').exactNames, { current: 1, former: 2 });
  assert.deepStrictEqual(find('Harbourly Electricals Pvt Ltd', { state: 'Kerala' }).exactNames, { current: 1, former: 2 });
  assert.strictEqual(new Set(numbers(out)).size, out.results.length);
});

test('name: starts with, last word half typed', function () {
  const out = find('kaveriya tra');
  assert.ok(out.results.length >= 5);
  out.results.forEach(function (r) {
    assert.strictEqual(r.match, 'starts_with');
    assert.ok(S.normalizeName(r.company[r.field]).startsWith('kaveriya tra'));
    assert.deepStrictEqual(highlighted(r), ['Kaveriya Tra']);
  });
});

test('name: all words in any order', function () {
  const out = find('trading kaveriya');
  assert.ok(out.results.length >= 5);
  out.results.forEach(function (r) {
    assert.strictEqual(r.match, 'all_words');
    const name = S.normalizeName(r.company[r.field]);
    assert.ok(name.indexOf('kaveriya') !== -1 && name.indexOf('trading') !== -1);
  });
});

test('name: short form of a middle word', function () {
  const out = find('devgiri chem pvt ltd');
  assert.ok(out.results.length >= 5);
  out.results.forEach(function (r) {
    assert.ok(S.normalizeName(r.company[r.field]).indexOf('devgiri chemicals') !== -1);
  });
});

test('name: spelling mistakes', function () {
  ['kaveria tradng', 'Kavreiya Trading Pvt Ltd', 'kaveriya traidng', 'vasundhara chemicals'].forEach(function (q) {
    const out = find(q);
    assert.ok(out.results.length >= 1, q + ' should match');
    out.results.forEach(function (r) {
      assert.strictEqual(r.match, 'fuzzy', q);
      assert.ok(r.edits >= 1);
    });
  });
  const names = find('kaveria tradng').results.map(function (r) {
    return S.normalizeName(r.company[r.field]);
  });
  names.forEach(function (name) {
    assert.ok(name.indexOf('kaveriya trading') === 0, name);
  });
});

test('name: spelling mistakes when the words are out of order', function () {
  ['tradng kaveria', 'chemicals vasundhara', 'pvt ltd kaveria tradng'].forEach(function (q) {
    const out = find(q);
    assert.ok(out.results.length >= 1, q + ' should match');
    assert.strictEqual(out.results[0].match, 'fuzzy', q);
  });
});

test('name: a short word gets no typo allowance', function () {
  assert.strictEqual(find('agx').status, 'no_match');
  const four = find('agrx');
  assert.strictEqual(four.status, 'ok');
  assert.strictEqual(four.results[0].match, 'fuzzy');
});

test('name: a correctly spelt search does not return a near-identical other name', function () {
  const columns = S.REQUIRED_COLUMNS.join(',');
  const small = S.buildIndex(
    S.loadCompanies(
      columns +
        '\nU1,Acme Foods Limited,,Delhi,2020-01-01,Active,1' +
        '\nU2,Acme Goods Limited,,Delhi,2020-01-01,Active,1' +
        '\nU3,Zenith Traders Limited,Acme Foods Pvt Ltd,Delhi,2020-01-01,Active,1\n'
    ).companies
  );
  const exact = S.search(small, 'acme foods');
  assert.deepStrictEqual(
    exact.results.map(function (r) {
      return r.company.company_number + ':' + r.match + ':' + r.field;
    }),
    ['U1:exact_name:name', 'U3:exact_name:old_name']
  );
  const typo = S.search(small, 'acme fods');
  assert.strictEqual(typo.results[0].company.company_number, 'U1');
  assert.strictEqual(typo.results[0].match, 'fuzzy');

  // "Acme Foods Pvt Ltd" is a different name from "Acme Foods Limited".
  const pvt = S.search(small, 'Acme Foods Private Limited');
  assert.deepStrictEqual(
    pvt.results.map(function (r) {
      return r.company.company_number + ':' + r.match + ':' + r.field;
    }),
    ['U3:exact_name:old_name']
  );
  const ltd = S.search(small, 'Acme Foods Ltd');
  assert.strictEqual(ltd.results[0].company.company_number + ':' + ltd.results[0].match, 'U1:exact_name');
  assert.strictEqual(ltd.results[1].company.company_number + ':' + ltd.results[1].match, 'U3:all_words');
});

test('name: a mistake in the word still being typed', function () {
  const out = find('kaveriya tradn');
  assert.ok(out.results.length >= 5);
  assert.strictEqual(out.results[0].match, 'fuzzy');
});

test('name: words split or run together', function () {
  const split = find('blue peak infra');
  assert.ok(split.results.length >= 1);
  split.results.forEach(function (r) {
    assert.ok(S.normalizeName(r.company[r.field]).indexOf('bluepeak infra') === 0);
  });
  assert.ok(find('infra blue peak').results.length >= 1);
  assert.ok(find('kaveriyatrading').results.length >= 5);
  assert.ok(find('blue peek infra').results.length >= 1, 'split and misspelt');
});

test('name: correctly spelt words do not pull in look-alikes', function () {
  ['infra', 'india', 'agro', 'steels'].forEach(function (q) {
    const out = find(q);
    assert.ok(out.results.length >= 1, q);
    out.results.forEach(function (r) {
      assert.notStrictEqual(r.match, 'fuzzy', q + ' matched ' + r.company[r.field]);
    });
  });
});

test('name: results do not vanish while an abbreviation is being typed', function () {
  ['Kaveriya Trading P', 'Kaveriya Trading Pv', 'Kaveriya Trading Pvt', 'Kaveriya Trading Pvt L', 'Kaveriya Trading Pvt Lt', 'Kaveriya Trading Pvt Ltd'].forEach(
    function (q) {
      assert.ok(find(q).results.length >= 5, q);
    }
  );
});

test('name: every prefix of a real name, typed one character at a time, finds it', function () {
  ['Quillon Agro India Private Limited', 'Girnar Infra (India) Limited', 'Everline Foods Pvt Ltd'].forEach(function (full) {
    for (let n = 2; n <= full.length; n++) {
      const q = full.slice(0, n);
      const out = find(q);
      assert.ok(out.results.length >= 1, 'no results for "' + q + '"');
    }
  });
});

/* --------------------------- Ranking ------------------------------- */

test('ranking: tiers never go backwards, and current name comes before old name at equal quality', function () {
  [
    'Udayan Healthcare',
    'Harbourly Electricals Private Limited',
    'kaveriya',
    'parvatiya agro',
    'kaveria tradng',
    'devgiri software pvt ltd',
    'lotusfield health'
  ].forEach(function (q) {
    const results = find(q).results;
    assert.ok(results.length >= 1, q);
    for (let i = 1; i < results.length; i++) {
      const a = results[i - 1];
      const b = results[i];
      const tierA = TIER_ORDER.indexOf(a.match);
      const tierB = TIER_ORDER.indexOf(b.match);
      assert.ok(tierA <= tierB, q + ': tier order at ' + i);
      if (tierA === tierB) {
        assert.ok(a.edits <= b.edits, q + ': typo order at ' + i);
        if (a.edits === b.edits) {
          assert.ok(FIELD_ORDER.indexOf(a.field) <= FIELD_ORDER.indexOf(b.field), q + ': field order at ' + i);
        }
      }
    }
  });
});

test('ranking: old name that is another company\'s current name', function () {
  const out = find('Harbourly Electricals Private Limited');
  assert.strictEqual(out.results[0].company.company_number, 'U78609RJ2019PTC145210');
  assert.strictEqual(out.results[0].match, 'exact_name');
  assert.strictEqual(out.results[0].field, 'name');

  const formerly = out.results.filter(function (r) {
    return r.company.company_number === 'U16488TG1997PTC100685';
  })[0];
  assert.ok(formerly, 'company that used to have this name is listed');
  assert.strictEqual(formerly.company.name, 'Manthan Logistics Private Limited');
  assert.strictEqual(formerly.match, 'exact_name');
  assert.strictEqual(formerly.field, 'old_name');
  assert.deepStrictEqual(highlighted(formerly), ['Harbourly Electricals Private Limited']);

  const firstOld = out.results.findIndex(function (r) {
    return r.match === 'exact_name' && r.field === 'old_name';
  });
  const lastCurrent = out.results
    .map(function (r) {
      return r.match === 'exact_name' && r.field === 'name';
    })
    .lastIndexOf(true);
  assert.ok(lastCurrent < firstOld);
});

test('ranking: old name written as Pvt Ltd is found by the full form', function () {
  const out = find('Everline Foods Private Limited');
  const hit = out.results.filter(function (r) {
    return r.company.company_number === 'U91543WB1991PTC100411';
  })[0];
  assert.ok(hit);
  assert.strictEqual(hit.match, 'exact_name');
  assert.strictEqual(hit.field, 'old_name');
  assert.deepStrictEqual(highlighted(hit), ['Everline Foods Pvt Ltd']);
});

test('ranking: exact number beats everything, exact name beats starts-with', function () {
  const out = find('Kaveriya Trading');
  const firstStartsWith = out.results.findIndex(function (r) {
    return r.match === 'starts_with';
  });
  const lastExact = out.results
    .map(function (r) {
      return r.match;
    })
    .lastIndexOf('exact_name');
  assert.ok(firstStartsWith > lastExact && lastExact >= 4);
  assert.ok(
    out.results.some(function (r) {
      return r.company.name === 'Kaveriya Trading India Private Limited' && r.match === 'starts_with';
    })
  );
});

test('ranking: same query always gives the same order', function () {
  assert.deepStrictEqual(numbers(find('kaveriya trading')), numbers(find('kaveriya trading')));
});

/* ---------------------------- Filters ------------------------------ */

test('filters: state and status narrow the results and report what is hidden', function () {
  const all = find('kaveriya');
  const some = find('kaveriya', { state: 'Maharashtra' });
  assert.ok(some.results.length >= 1 && some.results.length < all.results.length);
  some.results.forEach(function (r) {
    assert.strictEqual(r.company.state, 'Maharashtra');
  });
  assert.strictEqual(some.total, all.total);
  assert.strictEqual(some.hidden, all.total - some.results.length);

  const both = find('kaveriya', { state: 'Maharashtra', status: 'Strike Off' });
  both.results.forEach(function (r) {
    assert.strictEqual(r.company.status, 'Strike Off');
  });
});

test('filters: hiding every match is its own state', function () {
  const out = find('U63241UP2023PTC100000', { state: 'Kerala' });
  assert.strictEqual(out.status, 'filtered_out');
  assert.strictEqual(out.total, 1);
  assert.strictEqual(out.hidden, 1);
  assert.strictEqual(out.results.length, 0);
});

test('filters: with nothing typed, lists the filtered companies A-Z', function () {
  const out = find('', { state: 'Delhi', status: 'Active' });
  assert.strictEqual(out.status, 'browse');
  assert.ok(out.results.length >= 1);
  out.results.forEach(function (r) {
    assert.strictEqual(r.company.state, 'Delhi');
    assert.strictEqual(r.company.status, 'Active');
  });
  const names = out.results.map(function (r) {
    return S.normalizeName(r.company.name);
  });
  assert.deepStrictEqual(names, names.slice().sort());
});

test('filters: lists of states and statuses come from the data', function () {
  assert.strictEqual(index.states.length, 10);
  assert.deepStrictEqual(index.statuses, ['Active', 'Amalgamated', 'Strike Off', 'Under Liquidation']);
});

/* ---------------------------- States ------------------------------- */

test('state: empty input', function () {
  ['', '   ', null, undefined].forEach(function (q) {
    assert.strictEqual(find(q).status, 'empty');
  });
});

test('state: too short, and punctuation only', function () {
  ['k', ' k ', '.', '()', '---'].forEach(function (q) {
    assert.strictEqual(find(q).status, 'too_short', JSON.stringify(q));
  });
});

test('state: very long input is cut to the limit and still searched', function () {
  const long = 'Kaveriya Trading Private Limited ' + 'x'.repeat(500);
  const out = find(long);
  assert.strictEqual(out.query.truncated, true);
  assert.ok(Array.from(out.query.used).length <= S.MAX_QUERY_LENGTH);
  assert.ok(['ok', 'no_match'].indexOf(out.status) !== -1);

  const start = Date.now();
  find('kaveria tradng '.repeat(400));
  find('9'.repeat(5000));
  assert.ok(Date.now() - start < 1000, 'long input stays fast');
});

test('state: no match gives suggestions that themselves find something', function () {
  const out = find('Kaveriya Spaceships Pvt Ltd');
  assert.strictEqual(out.status, 'no_match');
  assert.strictEqual(out.results.length, 0);
  assert.ok(out.suggestions.length >= 1 && out.suggestions.length <= 5);
  out.suggestions.forEach(function (s) {
    assert.ok(/kaveriya/i.test(s.text), s.text);
    assert.strictEqual(find(s.text).status, 'ok', s.text);
  });
});

test('state: badly mistyped number suggests the nearest numbers', function () {
  const out = find('U63241UP2032PTC1000');
  assert.strictEqual(out.status, 'no_match');
  assert.strictEqual(out.suggestions[0].text, 'U63241UP2023PTC100000');
  assert.ok(out.suggestions[0].detail.length > 0);
});

test('state: nonsense gives no match and no suggestions', function () {
  const out = find('qqqq zzzz');
  assert.strictEqual(out.status, 'no_match');
  assert.deepStrictEqual(out.suggestions, []);
});

test('safety: markup in the query is just text', function () {
  const out = find('<script>alert(1)</script>');
  assert.ok(['no_match', 'ok'].indexOf(out.status) !== -1);
  assert.strictEqual(out.query.raw, '<script>alert(1)</script>');
});

/* ----------------------- Whole-data checks ------------------------- */

test('every company is first-tier for its own number', function () {
  data.companies.forEach(function (c) {
    const out = find(c.company_number);
    assert.strictEqual(out.results.length, 1, c.company_number);
    assert.strictEqual(out.results[0].match, 'exact_number');
  });
});

test('every company is an exact match for its own name and its own old name', function () {
  data.companies.forEach(function (c) {
    [['name', c.name], ['old_name', c.old_name]].forEach(function (pair) {
      if (!pair[1]) return;
      const hit = find(pair[1]).results.filter(function (r) {
        return r.company.company_number === c.company_number;
      })[0];
      assert.ok(hit, c.company_number + ' not found by ' + pair[1]);
      assert.strictEqual(hit.match, 'exact_name', pair[1]);
      if (pair[0] === 'name') assert.strictEqual(hit.field, 'name');
    });
  });
});

test('highlight ranges always sit inside the matched text and do not overlap', function () {
  ['kaveriya tra', 'trading kaveriya', 'kaveria tradng', 'india', 'U63', '2023', 'blue peak', 'girnar infra india', 'pvt'].forEach(
    function (q) {
      find(q).results.forEach(function (r) {
        const text = r.company[r.field];
        let previousEnd = 0;
        assert.ok(r.ranges.length >= 1, q);
        r.ranges.forEach(function (range) {
          assert.ok(range[0] >= previousEnd && range[1] > range[0] && range[1] <= text.length, q + ' in ' + text);
          previousEnd = range[1];
        });
      });
    }
  );
});

/* ------------------------------------------------------------------ */

if (failures.length) {
  console.error(failures.length + ' failed, ' + passed + ' passed\n');
  failures.forEach(function (f) {
    console.error('FAIL ' + f + '\n');
  });
  process.exit(1);
}
console.log('All ' + passed + ' tests passed');
