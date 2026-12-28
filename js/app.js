/*
 * Page behaviour: loads the CSV, reads the search box and filters, and draws
 * results and messages. All matching and ranking lives in search.js.
 *
 * Everything from the CSV or typed by the user is put on the page as text
 * (textContent / text nodes), never as HTML.
 */
(function () {
  'use strict';

  const DATA_URL = 'companies.csv';
  const PAGE_SIZE = 25;
  const LOAD_TIMEOUT_MS = 20000;
  const TYPING_DELAY_MS = 120;

  const Search = window.CompanySearch;

  function byId(id) {
    return document.getElementById(id);
  }

  const ui = {
    form: byId('search-form'),
    input: byId('q'),
    clearInput: byId('clear-q'),
    state: byId('state'),
    status: byId('status'),
    clearFilters: byId('clear-filters'),
    summary: byId('summary'),
    notices: byId('notices'),
    panel: byId('panel'),
    results: byId('results'),
    more: byId('more')
  };

  let index = null;
  let current = null;
  let shown = 0;
  let typingTimer = 0;

  /* ------------------------------------------------------------------ */
  /* Small helpers                                                      */
  /* ------------------------------------------------------------------ */

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function empty(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function button(label, className, onClick) {
    const node = el('button', className, label);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
  }

  function plural(count, one, many) {
    return count.toLocaleString('en-IN') + ' ' + (count === 1 ? one : many);
  }

  function quoted(text) {
    return '\u201c' + text + '\u201d';
  }

  // Text with the matched parts wrapped in <mark>. ranges are [start, end).
  function highlight(text, ranges) {
    const fragment = document.createDocumentFragment();
    let at = 0;
    (ranges || []).forEach(function (range) {
      if (range[0] > at) fragment.appendChild(document.createTextNode(text.slice(at, range[0])));
      fragment.appendChild(el('mark', '', text.slice(range[0], range[1])));
      at = range[1];
    });
    if (at < text.length) fragment.appendChild(document.createTextNode(text.slice(at)));
    return fragment;
  }

  /* ------------------------------------------------------------------ */
  /* Formatting                                                         */
  /* ------------------------------------------------------------------ */

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const rupees = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

  // "2023-07-22" -> "22 Jul 2023". Anything else is shown as it is.
  function formatDate(value) {
    const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
    if (!parts || !MONTHS[Number(parts[2]) - 1]) return value || 'Not available';
    return Number(parts[3]) + ' ' + MONTHS[Number(parts[2]) - 1] + ' ' + parts[1];
  }

  // 14200000 -> "₹1,42,00,000 (1.42 crore)"
  function formatCapital(value) {
    if (value == null) return 'Not available';
    const full = '\u20b9' + rupees.format(value);
    const round = function (n) {
      return String(Math.round(n * 100) / 100);
    };
    if (value >= 1e7) return full + ' (' + round(value / 1e7) + ' crore)';
    if (value >= 1e5) return full + ' (' + round(value / 1e5) + ' lakh)';
    return full;
  }

  const STATUS_CLASS = {
    'active': 'badge--active',
    'strike off': 'badge--struck',
    'under liquidation': 'badge--liquidation',
    'amalgamated': 'badge--merged'
  };

  const FIELD_LABEL = {
    name: 'current name',
    old_name: 'former name',
    company_number: 'company number'
  };

  function matchLabel(result) {
    switch (result.match) {
      case 'exact_number':
      case 'exact_name':
        return 'exact match';
      case 'starts_with':
        return 'starts with your search';
      case 'all_words':
        return result.field === 'company_number' ? 'contains your search' : 'contains your search words';
      default:
        return 'similar spelling';
    }
  }

  /* ------------------------------------------------------------------ */
  /* One result                                                         */
  /* ------------------------------------------------------------------ */

  function fact(label, valueNode, className) {
    const row = el('div', 'fact' + (className ? ' ' + className : ''));
    row.appendChild(el('dt', '', label));
    const dd = el('dd');
    dd.appendChild(valueNode);
    row.appendChild(dd);
    return row;
  }

  function card(result) {
    const company = result.company;
    const rangesFor = function (field) {
      return result.field === field ? result.ranges : [];
    };

    const item = el('li', 'card');

    const head = el('div', 'card-head');
    const name = el('h2', 'card-name');
    name.appendChild(highlight(company.name, rangesFor('name')));
    head.appendChild(name);
    const statusKey = String(company.status).toLowerCase();
    head.appendChild(el('span', 'badge ' + (STATUS_CLASS[statusKey] || 'badge--other'), company.status || 'Status not available'));
    item.appendChild(head);

    const former = el('p', 'card-former');
    if (company.old_name) {
      former.appendChild(el('span', 'card-former-label', 'Formerly '));
      const oldName = el('span', 'card-former-name');
      oldName.appendChild(highlight(company.old_name, rangesFor('old_name')));
      former.appendChild(oldName);
    } else {
      former.classList.add('card-former--none');
      former.textContent = 'No former name';
    }
    item.appendChild(former);

    if (result.field) {
      const why = el('p', 'why why--' + (result.field === 'old_name' ? 'former' : result.field === 'name' ? 'current' : 'number'));
      why.appendChild(document.createTextNode('Matched on '));
      why.appendChild(el('strong', '', FIELD_LABEL[result.field]));
      why.appendChild(document.createTextNode(' \u00b7 ' + matchLabel(result)));
      item.appendChild(why);
    }

    const facts = el('dl', 'facts');
    const number = el('span', 'mono');
    number.appendChild(highlight(company.company_number, rangesFor('company_number')));
    facts.appendChild(fact('Company number', number, 'fact--wide'));
    facts.appendChild(fact('State', document.createTextNode(company.state || 'Not available')));
    const date = el('time', '', formatDate(company.incorporated));
    if (/^\d{4}-\d{2}-\d{2}$/.test(company.incorporated)) date.dateTime = company.incorporated;
    facts.appendChild(fact('Incorporated', date));
    facts.appendChild(fact('Paid-up capital', document.createTextNode(formatCapital(company.paid_up_capital_inr)), 'fact--wide'));
    item.appendChild(facts);

    return item;
  }

  function showMoreResults() {
    const next = current.results.slice(shown, shown + PAGE_SIZE);
    const fragment = document.createDocumentFragment();
    next.forEach(function (result) {
      fragment.appendChild(card(result));
    });
    ui.results.appendChild(fragment);
    shown += next.length;

    const left = current.results.length - shown;
    ui.more.hidden = left <= 0;
    if (left > PAGE_SIZE) {
      ui.more.textContent = 'Show ' + PAGE_SIZE + ' more (' + left.toLocaleString('en-IN') + ' left)';
    } else if (left > 0) {
      ui.more.textContent = 'Show the last ' + left;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Messages                                                           */
  /* ------------------------------------------------------------------ */

  function showPanel(kind, title, children) {
    empty(ui.panel);
    ui.panel.className = 'panel' + (kind ? ' panel--' + kind : '');
    ui.panel.appendChild(el('h2', '', title));
    (children || []).forEach(function (child) {
      if (child) ui.panel.appendChild(child);
    });
    ui.panel.hidden = false;
  }

  function addNotice(text) {
    ui.notices.appendChild(el('p', 'notice', text));
  }

  // Names are not unique, and one company's old name can be another's
  // current name. Say so when the search is an exact name.
  function addSharedNameNotice(exact) {
    const check = ' Check the company number, state and incorporation date to pick the right one.';
    const had = plural(exact.former, 'company', 'companies') + ' had it as a former name.';
    if (exact.current && exact.former) {
      addNotice(plural(exact.current, 'company has', 'companies have') + ' this name now, and ' + had + check);
    } else if (exact.current > 1) {
      addNotice(plural(exact.current, 'company has', 'companies have') + ' this name.' + check);
    } else if (exact.former) {
      addNotice('No company has this name now. ' + had + (exact.former > 1 ? check : ''));
    }
  }

  function runSearch(text) {
    ui.input.value = text;
    render();
    window.scrollTo(0, 0);
  }

  // A row of buttons that each run a search. items: [{ text, detail }]
  function searchButtons(label, items) {
    const box = el('div', 'tries');
    box.appendChild(el('p', 'tries-label', label));
    const list = el('ul', 'tries-list');
    items.forEach(function (item) {
      const li = el('li');
      const node = button(item.text, 'try', function () {
        runSearch(item.text);
      });
      if (item.detail) {
        node.appendChild(el('span', 'try-detail', item.detail));
      }
      li.appendChild(node);
      list.appendChild(li);
    });
    box.appendChild(list);
    return box;
  }

  function tips(lines) {
    const list = el('ul', 'tips');
    lines.forEach(function (line) {
      list.appendChild(el('li', '', line));
    });
    return list;
  }

  function filterText(filters) {
    const parts = [];
    if (filters.state) parts.push('State: ' + filters.state);
    if (filters.status) parts.push('Status: ' + filters.status);
    return parts.join(', ');
  }

  function clearFilters() {
    ui.state.value = '';
    ui.status.value = '';
    render();
  }

  function examples() {
    const companies = index.records.map(function (record) {
      return record.company;
    });
    const withFormer = companies.filter(function (company) {
      return company.old_name;
    })[0];
    const items = [{ text: companies[0].name, detail: '' }];
    if (withFormer) items.push({ text: withFormer.old_name, detail: 'a former name' });
    items.push({ text: companies[0].company_number, detail: 'a company number' });
    return items;
  }

  /* ------------------------------------------------------------------ */
  /* Drawing the page for the current search                            */
  /* ------------------------------------------------------------------ */

  function render() {
    if (!index) return;
    window.clearTimeout(typingTimer);

    const filters = { state: ui.state.value, status: ui.status.value };
    const filtersOn = Boolean(filters.state || filters.status);
    current = Search.search(index, ui.input.value, filters);
    const searched = quoted(current.query.used);

    ui.clearInput.hidden = ui.input.value === '';
    ui.clearFilters.hidden = !filtersOn;
    ui.summary.textContent = '';
    empty(ui.notices);
    empty(ui.results);
    ui.panel.hidden = true;
    ui.more.hidden = true;
    shown = 0;
    saveToAddress(filters);

    if (current.query.truncated) {
      addNotice(
        'That is a long search. Only the first ' + Search.MAX_QUERY_LENGTH + ' characters were used. A name or a company number is enough.'
      );
    }

    switch (current.status) {
      case 'empty':
        showPanel('', 'Search ' + plural(index.size, 'company', 'companies'), [
          el('p', '', 'Type a company name, a former name or a company number. Spelling mistakes and part of a name are fine.'),
          searchButtons('Try one of these:', examples())
        ]);
        break;

      case 'too_short':
        showPanel('', 'Keep typing', [
          el('p', '', 'Enter at least ' + Search.MIN_QUERY_LENGTH + ' letters or digits to search.')
        ]);
        break;

      case 'browse':
        if (!current.results.length) {
          showPanel('', 'No companies for these filters', [
            el('p', '', 'There are no companies with ' + filterText(filters) + '.'),
            button('Clear filters', 'button', clearFilters)
          ]);
          break;
        }
        ui.summary.textContent =
          'Showing all ' + plural(current.results.length, 'company', 'companies') + ' with ' + filterText(filters) +
          '. Type a name or number to search within them.';
        showMoreResults();
        break;

      case 'no_match':
        showPanel('', 'No companies match ' + searched, [
          current.suggestions.length ? searchButtons('Did you mean:', current.suggestions) : null,
          el('p', 'tips-label', 'Things to try:'),
          tips([
            'Check the spelling, or type fewer words. The first word or two of the name is often enough.',
            'The company may have changed its name. Try the other name you know it by.',
            'For a company number, enter all ' + index.records[0].company.company_number.length + ' characters, for example ' +
              index.records[0].company.company_number + '.'
          ])
        ]);
        break;

      case 'filtered_out':
        showPanel('', 'Your filters are hiding every match', [
          el(
            'p',
            '',
            plural(current.total, 'company matches', 'companies match') + ' ' + searched + ', but ' +
              (current.total === 1 ? 'it is' : 'they are all') + ' hidden by your filters (' + filterText(filters) + ').'
          ),
          button('Clear filters and show ' + (current.total === 1 ? 'it' : 'them'), 'button', clearFilters)
        ]);
        break;

      default:
        ui.summary.textContent =
          plural(current.results.length, 'company matches', 'companies match') + ' ' + searched +
          (current.hidden ? '. ' + plural(current.hidden, 'more is', 'more are') + ' hidden by your filters.' : '');
        addSharedNameNotice(current.exactNames);
        showMoreResults();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Address bar: keeps the search in the link so it can be shared      */
  /* ------------------------------------------------------------------ */

  function saveToAddress(filters) {
    const params = new URLSearchParams();
    const text = ui.input.value.trim();
    if (text) params.set('q', text);
    if (filters.state) params.set('state', filters.state);
    if (filters.status) params.set('status', filters.status);
    const query = params.toString();
    try {
      window.history.replaceState(null, '', window.location.pathname + (query ? '?' + query : '') + window.location.hash);
    } catch (err) {
      /* Not allowed in some embedded views. The search still works. */
    }
  }

  function readFromAddress() {
    const params = new URLSearchParams(window.location.search);
    ui.input.value = (params.get('q') || '').slice(0, ui.input.maxLength > 0 ? ui.input.maxLength : 300);
    ['state', 'status'].forEach(function (name) {
      const wanted = params.get(name) || '';
      const known = Array.prototype.some.call(ui[name].options, function (option) {
        return option.value === wanted;
      });
      ui[name].value = known ? wanted : '';
    });
  }

  /* ------------------------------------------------------------------ */
  /* Loading the data                                                   */
  /* ------------------------------------------------------------------ */

  function setEnabled(enabled) {
    ui.input.disabled = !enabled;
    ui.state.disabled = !enabled;
    ui.status.disabled = !enabled;
    ui.input.placeholder = enabled ? 'Name or company number' : 'Loading companies\u2026';
  }

  function fillSelect(select, values) {
    while (select.options.length > 1) select.remove(1);
    values.forEach(function (value) {
      select.add(new Option(value, value));
    });
  }

  function showLoadError() {
    index = null;
    setEnabled(false);
    ui.input.placeholder = 'Search is unavailable';
    ui.summary.textContent = '';
    empty(ui.notices);
    empty(ui.results);
    ui.more.hidden = true;
    const openedAsFile = window.location.protocol === 'file:';
    showPanel('error', 'We could not load the company list', [
      el(
        'p',
        '',
        openedAsFile
          ? 'This page was opened as a file on your computer. It has to be opened from a web address to load its data.'
          : 'Search is not available right now. Check your internet connection and try again.'
      ),
      openedAsFile ? null : button('Try again', 'button', load)
    ]);
  }

  function load() {
    setEnabled(false);
    showPanel('', 'Loading companies\u2026', []);

    if (!Search || typeof window.fetch !== 'function') {
      showLoadError();
      return;
    }

    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timeout = window.setTimeout(function () {
      if (controller) controller.abort();
    }, LOAD_TIMEOUT_MS);

    window
      .fetch(DATA_URL, { cache: 'no-cache', signal: controller ? controller.signal : undefined })
      .then(function (response) {
        if (!response.ok) throw new Error('Could not fetch ' + DATA_URL + ': HTTP ' + response.status);
        return response.text();
      })
      .then(function (text) {
        window.clearTimeout(timeout);
        const data = Search.loadCompanies(text);
        if (data.skipped && window.console) {
          console.warn(data.skipped + ' rows in ' + DATA_URL + ' were skipped (no number, no name, or a repeated number).');
        }
        index = Search.buildIndex(data.companies);
        fillSelect(ui.state, index.states);
        fillSelect(ui.status, index.statuses);
        readFromAddress();
        setEnabled(true);
        render();
        // Ready to type on a laptop. On a phone this would open the keyboard over the page.
        if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
          ui.input.focus();
        }
      })
      .catch(function (err) {
        window.clearTimeout(timeout);
        if (window.console) console.error(err);
        showLoadError();
      });
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                             */
  /* ------------------------------------------------------------------ */

  ui.input.addEventListener('input', function () {
    ui.clearInput.hidden = ui.input.value === '';
    window.clearTimeout(typingTimer);
    typingTimer = window.setTimeout(render, TYPING_DELAY_MS);
  });

  ui.form.addEventListener('submit', function (event) {
    event.preventDefault();
    render();
    // On a phone, put the keyboard away so the results can be seen.
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ui.input.blur();
  });

  ui.clearInput.addEventListener('click', function () {
    ui.input.value = '';
    render();
    ui.input.focus();
  });

  ui.state.addEventListener('change', render);
  ui.status.addEventListener('change', render);
  ui.clearFilters.addEventListener('click', clearFilters);
  ui.more.addEventListener('click', showMoreResults);

  load();
})();
