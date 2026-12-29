/*
 * app.js — Screen / DOM layer only.
 *
 * All parsing and validation rules live in parser.js (and data.js).
 * This file reads the textarea, calls CINParser.parseBatch(), renders the
 * summary counts, desktop table, and mobile cards (with incremental pagination
 * so 5,000+ lines stay fast), and builds RFC-4180 CSV downloads.
 */

(function () {
  'use strict';

  var PAGE_SIZE = 100;

  // Curated mix demonstrating every status and edge case in one click.
  var SAMPLE_INPUT = [
    'L17110MH1973PLC019786',
    'L40101DL1975GOI007966',
    '  u74999gj2019ptc109123  ',
    'L27204OR1981GOI000920',
    'AAA-1234',
    'l17110mh1973plc019786',
    'U65929MH2010FLC123456',
    'U62099UW2026PTC000123',
    'U74999MH2020PTC000000',
    'aaa1234',
    'U74999ZZ2027PTC123456',
    'F04662'
  ].join('\n');

  var state = {
    results: [],
    summary: null,
    filter: 'all',
    visibleCount: PAGE_SIZE
  };

  // DOM references
  var el = {
    input: document.getElementById('id-input'),
    lineCounter: document.getElementById('line-counter'),
    checkBtn: document.getElementById('check-btn'),
    exampleBtn: document.getElementById('example-btn'),
    clearBtn: document.getElementById('clear-btn'),
    feedback: document.getElementById('input-feedback'),
    emptyState: document.getElementById('empty-state'),
    resultsSection: document.getElementById('results-section'),
    statTotal: document.getElementById('stat-total'),
    statSubMix: document.getElementById('stat-sub-mix'),
    statValid: document.getElementById('stat-valid'),
    statWarning: document.getElementById('stat-warning'),
    statInvalid: document.getElementById('stat-invalid'),
    statSubInvalid: document.getElementById('stat-sub-invalid'),
    countAll: document.getElementById('count-all'),
    countValid: document.getElementById('count-valid'),
    countWarning: document.getElementById('count-warning'),
    countInvalid: document.getElementById('count-invalid'),
    filterBtns: document.querySelectorAll('.filter-btn'),
    duplicateNote: document.getElementById('duplicate-note'),
    batchMeta: document.getElementById('batch-meta'),
    csvBtn: document.getElementById('csv-btn'),
    filterEmpty: document.getElementById('filter-empty'),
    filterEmptyText: document.getElementById('filter-empty-text'),
    resetFilterBtn: document.getElementById('reset-filter-btn'),
    tableWrap: document.getElementById('table-wrap'),
    tableBody: document.getElementById('table-body'),
    cardsList: document.getElementById('cards-list'),
    paginationBar: document.getElementById('pagination-bar'),
    paginationInfo: document.getElementById('pagination-info'),
    showMoreBtn: document.getElementById('show-more-btn'),
    showAllBtn: document.getElementById('show-all-btn')
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function countNonEmptyLines(text) {
    if (!text) return 0;
    var lines = text.split(/\r?\n/);
    var count = 0;
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].trim().length > 0) count++;
    }
    return count;
  }

  function updateLineCounter() {
    var count = countNonEmptyLines(el.input.value);
    el.lineCounter.textContent = count === 1 ? '1 line' : count.toLocaleString('en-IN') + ' lines';
  }

  function showFeedback(message) {
    el.feedback.textContent = message;
    el.feedback.hidden = false;
  }

  function clearFeedback() {
    el.feedback.textContent = '';
    el.feedback.hidden = true;
  }

  function getFilteredResults() {
    if (state.filter === 'all') return state.results;
    return state.results.filter(function (row) {
      return row.status === state.filter;
    });
  }

  function statusBadgeHtml(row) {
    if (row.isUnsupported) {
      return '<span class="badge badge-unsupported">Not supported</span>';
    }
    if (row.status === 'valid') {
      return '<span class="badge badge-valid">Valid</span>';
    }
    if (row.status === 'warning') {
      return '<span class="badge badge-warning">Valid with warning</span>';
    }
    return '<span class="badge badge-invalid">Invalid</span>';
  }

  function statusLabel(row) {
    if (row.isUnsupported) return 'Invalid (not supported)';
    if (row.status === 'valid') return 'Valid';
    if (row.status === 'warning') return 'Valid with warning';
    return 'Invalid';
  }

  function valueOrDash(value) {
    if (value == null || value === '') {
      return '<span class="na">&mdash;</span>';
    }
    return escapeHtml(value);
  }

  function stateDisplay(row) {
    if (!row.state) return '<span class="na">&mdash;</span>';
    return escapeHtml(row.state) + ' <span class="na">(' + escapeHtml(row.stateCode) + ')</span>';
  }

  function companyTypeDisplay(row) {
    if (!row.companyType) return '<span class="na">&mdash;</span>';
    return escapeHtml(row.companyType) + ' <span class="na">(' + escapeHtml(row.companyTypeCode) + ')</span>';
  }

  function messagesHtml(row) {
    var parts = [];

    if (row.errors.length > 0) {
      parts.push(
        '<ul class="msg-list msg-list-errors">' +
        row.errors.map(function (m) { return '<li>' + escapeHtml(m) + '</li>'; }).join('') +
        '</ul>'
      );
    }

    if (row.suggestion) {
      parts.push(
        '<div class="suggestion-pill">Suggested: <code>' + escapeHtml(row.suggestion) + '</code></div>'
      );
    }

    if (row.warnings.length > 0) {
      parts.push(
        '<ul class="msg-list msg-list-warnings">' +
        row.warnings.map(function (m) { return '<li>' + escapeHtml(m) + '</li>'; }).join('') +
        '</ul>'
      );
    }

    if (row.notes.length > 0) {
      parts.push(
        '<ul class="msg-list msg-list-notes">' +
        row.notes.map(function (m) { return '<li>' + escapeHtml(m) + '</li>'; }).join('') +
        '</ul>'
      );
    }

    if (parts.length === 0) {
      return '<span class="na">No issues found</span>';
    }

    return parts.join('');
  }

  function renderRow(row) {
    var rowClass = 'row-' + row.status;
    var dupBadge = row.isDuplicate
      ? '<span class="badge badge-dup">Dup #' + escapeHtml(row.duplicateOf) + '</span>'
      : '';
    var shownId = row.normalized || row.raw.trim();

    return (
      '<tr class="' + rowClass + '">' +
        '<td class="col-line">' + escapeHtml(row.lineNumber) + '</td>' +
        '<td class="col-id">' +
          '<div class="id-text">' + escapeHtml(shownId) + '</div>' +
          (dupBadge ? '<div class="id-meta-row">' + dupBadge + '</div>' : '') +
        '</td>' +
        '<td class="col-status">' + statusBadgeHtml(row) + '</td>' +
        '<td class="col-entity">' + valueOrDash(row.entityType === 'unknown' ? null : row.entityType) + '</td>' +
        '<td class="col-listed">' + valueOrDash(row.listed) + '</td>' +
        '<td class="col-state">' + stateDisplay(row) + '</td>' +
        '<td class="col-year">' + valueOrDash(row.year) + '</td>' +
        '<td class="col-type">' + companyTypeDisplay(row) + '</td>' +
        '<td class="col-details">' + messagesHtml(row) + '</td>' +
      '</tr>'
    );
  }

  function renderCard(row) {
    var cardClass = 'result-card row-' + row.status;
    var dupBadge = row.isDuplicate
      ? '<span class="badge badge-dup">Dup #' + escapeHtml(row.duplicateOf) + '</span>'
      : '';
    var shownId = row.normalized || row.raw.trim();
    var hasMessages = row.errors.length > 0 || row.warnings.length > 0 || row.notes.length > 0 || row.suggestion;

    return (
      '<article class="' + cardClass + '">' +
        '<div class="result-card-top">' +
          '<div class="result-card-id-wrap">' +
            '<div class="result-card-line">Line ' + escapeHtml(row.lineNumber) + dupBadge + '</div>' +
            '<div class="id-text">' + escapeHtml(shownId) + '</div>' +
          '</div>' +
          statusBadgeHtml(row) +
        '</div>' +
        '<dl class="result-card-fields">' +
          '<div><dt>Entity</dt><dd>' + valueOrDash(row.entityType === 'unknown' ? null : row.entityType) + '</dd></div>' +
          '<div><dt>Listing</dt><dd>' + valueOrDash(row.listed) + '</dd></div>' +
          '<div><dt>Year</dt><dd>' + valueOrDash(row.year) + '</dd></div>' +
          '<div><dt>State / ROC</dt><dd>' + stateDisplay(row) + '</dd></div>' +
          '<div class="field-full"><dt>Company type</dt><dd>' + companyTypeDisplay(row) + '</dd></div>' +
        '</dl>' +
        (hasMessages ? '<div class="result-card-messages">' + messagesHtml(row) + '</div>' : '') +
      '</article>'
    );
  }

  function renderSummary(summary) {
    el.statTotal.textContent = summary.total.toLocaleString('en-IN');
    el.statSubMix.textContent =
      summary.companies.toLocaleString('en-IN') + (summary.companies === 1 ? ' company' : ' companies') +
      ' \u00B7 ' +
      summary.llps.toLocaleString('en-IN') + (summary.llps === 1 ? ' LLP' : ' LLPs');

    el.statValid.textContent = summary.valid.toLocaleString('en-IN');
    el.statWarning.textContent = summary.warning.toLocaleString('en-IN');
    el.statInvalid.textContent = summary.invalid.toLocaleString('en-IN');
    el.statSubInvalid.textContent =
      summary.unsupported.toLocaleString('en-IN') + ' unsupported foreign ' +
      (summary.unsupported === 1 ? 'ID' : 'IDs');

    el.countAll.textContent = summary.total.toLocaleString('en-IN');
    el.countValid.textContent = summary.valid.toLocaleString('en-IN');
    el.countWarning.textContent = summary.warning.toLocaleString('en-IN');
    el.countInvalid.textContent = summary.invalid.toLocaleString('en-IN');

    if (summary.duplicates > 0) {
      el.duplicateNote.textContent =
        summary.duplicates.toLocaleString('en-IN') + ' duplicate ' +
        (summary.duplicates === 1 ? 'row' : 'rows') + ' marked';
      el.duplicateNote.hidden = false;
    } else {
      el.duplicateNote.hidden = true;
    }

    var metaParts = [];
    if (summary.blankLines > 0) {
      metaParts.push(
        summary.blankLines.toLocaleString('en-IN') + ' blank ' +
        (summary.blankLines === 1 ? 'line' : 'lines') + ' skipped (original line numbers kept).'
      );
    }
    if (summary.total >= 500) {
      metaParts.push('Large list detected — displaying rows in batches of ' + PAGE_SIZE + ' to keep the page fast. CSV download includes every matching row.');
    }

    if (metaParts.length > 0) {
      el.batchMeta.textContent = metaParts.join(' ');
      el.batchMeta.hidden = false;
    } else {
      el.batchMeta.hidden = true;
    }
  }

  function renderResults() {
    var filtered = getFilteredResults();
    el.csvBtn.disabled = filtered.length === 0;

    // Update filter button active state
    for (var i = 0; i < el.filterBtns.length; i++) {
      var btn = el.filterBtns[i];
      var isActive = btn.getAttribute('data-filter') === state.filter;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    }

    if (filtered.length === 0) {
      el.tableWrap.hidden = true;
      el.cardsList.hidden = true;
      el.cardsList.innerHTML = '';
      el.tableBody.innerHTML = '';
      el.paginationBar.hidden = true;
      el.filterEmpty.hidden = false;
      el.filterEmptyText.textContent =
        state.filter === 'invalid'
          ? 'No invalid numbers found.'
          : 'No rows match this filter.';
      return;
    }

    el.filterEmpty.hidden = true;
    el.tableWrap.hidden = false;
    el.cardsList.hidden = false;

    var sliceEnd = Math.min(state.visibleCount, filtered.length);
    var visibleRows = filtered.slice(0, sliceEnd);

    var tableChunks = [];
    var cardChunks = [];
    for (var j = 0; j < visibleRows.length; j++) {
      tableChunks.push(renderRow(visibleRows[j]));
      cardChunks.push(renderCard(visibleRows[j]));
    }

    el.tableBody.innerHTML = tableChunks.join('');
    el.cardsList.innerHTML = cardChunks.join('');

    if (filtered.length > sliceEnd) {
      var remaining = filtered.length - sliceEnd;
      var nextBatch = Math.min(PAGE_SIZE, remaining);
      el.paginationInfo.textContent =
        'Showing ' + sliceEnd.toLocaleString('en-IN') + ' of ' + filtered.length.toLocaleString('en-IN') + ' rows';
      el.showMoreBtn.textContent = 'Show next ' + nextBatch.toLocaleString('en-IN');
      el.paginationBar.hidden = false;
    } else if (filtered.length > PAGE_SIZE) {
      el.paginationInfo.textContent =
        'Showing all ' + filtered.length.toLocaleString('en-IN') + ' rows';
      el.showMoreBtn.hidden = true;
      el.showAllBtn.hidden = true;
      el.paginationBar.hidden = false;
      return;
    } else {
      el.paginationBar.hidden = true;
    }

    el.showMoreBtn.hidden = false;
    el.showAllBtn.hidden = false;
  }

  function runCheck() {
    clearFeedback();
    var text = el.input.value;

    if (countNonEmptyLines(text) === 0) {
      state.results = [];
      state.summary = null;
      el.resultsSection.hidden = true;
      el.emptyState.hidden = false;
      showFeedback('Paste at least one CIN or LLPIN first — or click "Try an example".');
      el.input.focus();
      return;
    }

    var batch = window.CINParser.parseBatch(text);
    state.results = batch.results;
    state.summary = batch.summary;
    state.filter = 'all';
    state.visibleCount = PAGE_SIZE;

    el.emptyState.hidden = true;
    el.resultsSection.hidden = false;

    renderSummary(batch.summary);
    renderResults();
  }

  function csvCell(value) {
    var str = String(value == null ? '' : value);
    // Basic spreadsheet formula-injection guard on untrusted values.
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function downloadCsv() {
    var rows = getFilteredResults();
    if (rows.length === 0) return;

    var header = [
      'Line',
      'Raw Input',
      'Normalized',
      'Result',
      'Entity Type',
      'Listed',
      'State / ROC',
      'State Code',
      'Year',
      'Company Type',
      'Company Type Code',
      'NIC Code',
      'Registration Number',
      'Duplicate Of Line',
      'Suggestion',
      'Errors',
      'Warnings',
      'Notes'
    ];

    var lines = [header.map(csvCell).join(',')];

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      lines.push([
        r.lineNumber,
        r.raw,
        r.normalized,
        statusLabel(r),
        r.entityType === 'unknown' ? '' : r.entityType,
        r.listed || '',
        r.state || '',
        r.stateCode || '',
        r.year == null ? '' : r.year,
        r.companyType || '',
        r.companyTypeCode || '',
        r.nicCode || '',
        r.registrationNumber || '',
        r.duplicateOf == null ? '' : r.duplicateOf,
        r.suggestion || '',
        r.errors.join(' | '),
        r.warnings.join(' | '),
        r.notes.join(' | ')
      ].map(csvCell).join(','));
    }

    // UTF-8 BOM helps Excel open special characters cleanly.
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;'
    });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    var suffix = state.filter === 'all' ? 'all' : state.filter;
    link.setAttribute('href', url);
    link.setAttribute('download', 'cin-llpin-check-' + suffix + '.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // Event listeners
  el.input.addEventListener('input', function () {
    updateLineCounter();
    if (!el.feedback.hidden) clearFeedback();
  });

  el.input.addEventListener('keydown', function (event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      runCheck();
    }
  });

  el.checkBtn.addEventListener('click', runCheck);

  el.exampleBtn.addEventListener('click', function () {
    el.input.value = SAMPLE_INPUT;
    updateLineCounter();
    runCheck();
  });

  el.clearBtn.addEventListener('click', function () {
    el.input.value = '';
    state.results = [];
    state.summary = null;
    state.filter = 'all';
    state.visibleCount = PAGE_SIZE;
    updateLineCounter();
    clearFeedback();
    el.resultsSection.hidden = true;
    el.emptyState.hidden = false;
    el.input.focus();
  });

  for (var i = 0; i < el.filterBtns.length; i++) {
    el.filterBtns[i].addEventListener('click', function (event) {
      var target = event.currentTarget;
      state.filter = target.getAttribute('data-filter');
      state.visibleCount = PAGE_SIZE;
      renderResults();
    });
  }

  el.resetFilterBtn.addEventListener('click', function () {
    state.filter = 'all';
    state.visibleCount = PAGE_SIZE;
    renderResults();
  });

  el.showMoreBtn.addEventListener('click', function () {
    state.visibleCount += PAGE_SIZE;
    renderResults();
  });

  el.showAllBtn.addEventListener('click', function () {
    state.visibleCount = getFilteredResults().length;
    renderResults();
  });

  el.csvBtn.addEventListener('click', downloadCsv);

  // Initial counter sync (handles browser form restore on reload).
  updateLineCounter();
})();
