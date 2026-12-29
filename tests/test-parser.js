'use strict';

// Run with: node tests/test-parser.js

var assert = require('assert');
var CIN_DATA = require('../data.js');
var CINParser = require('../parser.js');

var FIXED_YEAR = 2026;
var passed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('PASS  ' + name);
  } catch (err) {
    console.error('FAIL  ' + name);
    console.error('      ' + err.message);
    process.exitCode = 1;
  }
}

function check(line) {
  return CINParser.parseLine(line, { currentYear: FIXED_YEAR });
}

// --- Valid CINs (all codes verified: true) ---
test('valid listed PLC (TCS, MH verified)', function () {
  var r = check('L22210MH1995PLC084781');
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.entityType, 'Company');
  assert.strictEqual(r.listed, 'Listed');
  assert.strictEqual(r.state, 'Maharashtra (ROC Mumbai)');
  assert.strictEqual(r.year, 1995);
  assert.strictEqual(r.companyType, 'Public Limited Company');
  assert.strictEqual(r.errors.length, 0);
  assert.strictEqual(r.warnings.length, 0);
});

test('valid listed PTC (KA verified)', function () {
  var r = check('L01631KA2010PTC096843');
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.listed, 'Listed');
  assert.strictEqual(r.state, 'Karnataka');
  assert.strictEqual(r.companyType, 'Private Limited Company');
});

test('valid unlisted OPC (DL verified)', function () {
  var r = check('U74999DL2020OPC375025');
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.companyType, 'One Person Company');
});

test('valid GOI (NTPC, DL verified)', function () {
  var r = check('L40101DL1975GOI007966');
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.companyType, 'Government of India Company');
});

test('valid SGC (MH verified)', function () {
  var r = check('U40100MH2005SGC153645');
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.companyType, 'State Government Company');
});

test('valid FTC with legacy TG code stays valid with note', function () {
  var r = check('U72200TG1997FTC023594');
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.companyType, 'Subsidiary of a Foreign Company (Private)');
  assert.ok(r.notes.some(function (n) { return n.indexOf('TS') !== -1; }));
});

test('valid legacy OR code stays valid with note', function () {
  var r = check('L27204OR1981GOI000920');
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.state, 'Odisha');
  assert.ok(r.notes.some(function (n) { return n.indexOf('OD') !== -1; }));
});

test('valid ROC Pune (PN) and ROC Coimbatore (TZ)', function () {
  assert.strictEqual(check('U52109PN2025PTC241956').status, 'valid');
  assert.strictEqual(check('U62099TZ2026PTC038601').status, 'valid');
});

test('valid lowercase and outer spaces produce notes, not errors', function () {
  var r = check('  l22210mh1995plc084781  ');
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.normalized, 'L22210MH1995PLC084781');
  assert.ok(r.notes.some(function (n) { return /outer spaces/i.test(n); }));
  assert.ok(r.notes.some(function (n) { return /lowercase/i.test(n); }));
});

// --- Valid with warning (plausible but unverified codes / unusual values) ---
test('warning for plausible unverified state codes LA, LD, CG', function () {
  ['LA', 'LD', 'CG'].forEach(function (code) {
    var r = check('U74999' + code + '2022PTC123456');
    assert.strictEqual(r.status, 'warning', code + ' should be warning');
    assert.ok(r.warnings.length > 0);
  });
});

test('warning for 2026 split ROC codes DC, MR, ME, UW, WR', function () {
  ['DC', 'MR', 'ME', 'UW', 'WR'].forEach(function (code) {
    var r = check('U62099' + code + '2026PTC000123');
    assert.strictEqual(r.status, 'warning', code + ' should be warning');
    assert.ok(r.warnings[0].indexOf('16 Feb 2026') !== -1);
  });
});

test('warning for FLC with neutral label explaining sources differ', function () {
  var r = check('U65929MH2010FLC123456');
  assert.strictEqual(r.status, 'warning');
  assert.ok(r.companyType.indexOf('sources differ') !== -1);
  assert.ok(r.warnings[0].indexOf('Financial Lease') !== -1);
  assert.ok(r.warnings[0].indexOf('Foreign Company') !== -1);
});

test('warning for 000000 registration number', function () {
  var r = check('U74999MH2020PTC000000');
  assert.strictEqual(r.status, 'warning');
  assert.ok(r.warnings.some(function (w) { return w.indexOf('000000') !== -1; }));
});

test('warning for listed OPC', function () {
  var r = check('L74999DL2020OPC375025');
  assert.strictEqual(r.status, 'warning');
  assert.ok(r.warnings.some(function (w) { return /OPC/.test(w) && /listed/i.test(w); }));
});

test('standard uncontested codes GJ, TN, WB, UP stay valid (verified still false)', function () {
  ['GJ', 'TN', 'WB', 'UP'].forEach(function (code) {
    assert.strictEqual(CIN_DATA.stateCodes[code].verified, false, code + ' verified should stay false');
    assert.strictEqual(CIN_DATA.stateCodes[code].warnOnUse, false, code + ' warnOnUse should be false');
    var r = check('U74999' + code + '2019PTC109123');
    assert.strictEqual(r.status, 'valid', code + ' should not warn');
    assert.strictEqual(r.warnings.length, 0);
  });
});

test('standard uncontested company type NPL stays valid (verified still false)', function () {
  assert.strictEqual(CIN_DATA.companyTypeCodes.NPL.verified, false);
  assert.strictEqual(CIN_DATA.companyTypeCodes.NPL.warnOnUse, false);
  var r = check('U85100MH2010NPL207901');
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.warnings.length, 0);
});

test('warning for PLN (single-source Nidhi code)', function () {
  var r = check('U65929MH2015PLN123456');
  assert.strictEqual(r.status, 'warning');
  assert.ok(r.warnings[0].indexOf('PLC') !== -1);
});

test('warning for DD and DN (merged/unconfirmed UT codes)', function () {
  ['DD', 'DN'].forEach(function (code) {
    var r = check('U74999' + code + '2018PTC123456');
    assert.strictEqual(r.status, 'warning', code + ' should warn');
  });
});

test('legacy UR stays valid with note (warnOnUse false, verified false)', function () {
  assert.strictEqual(CIN_DATA.stateCodes.UR.verified, false);
  var r = check('U74999UR2015PTC123456');
  assert.strictEqual(r.status, 'valid');
  assert.ok(r.notes.some(function (n) { return n.indexOf('UT') !== -1; }));
});

// --- Invalid CINs ---
test('invalid unknown state code ZZ says not a code we recognise', function () {
  var r = check('U74999ZZ2020PTC123456');
  assert.strictEqual(r.status, 'invalid');
  assert.ok(r.errors.some(function (e) { return e.indexOf('not a code we recognise') !== -1; }));
});

test('invalid unconfirmed company type NTR says not a code we recognise', function () {
  var r = check('U74999MH2020NTR123456');
  assert.strictEqual(r.status, 'invalid');
  assert.ok(r.errors.some(function (e) { return e.indexOf('not a code we recognise') !== -1; }));
});

test('invalid future year', function () {
  var r = check('U74999MH2027PTC123456');
  assert.strictEqual(r.status, 'invalid');
  assert.ok(r.errors.some(function (e) { return /future/i.test(e); }));
});

test('invalid year before 1850', function () {
  var r = check('U74999MH1849PTC123456');
  assert.strictEqual(r.status, 'invalid');
  assert.ok(r.errors.some(function (e) { return /1850/.test(e); }));
});

test('reports multiple errors in a single broken CIN', function () {
  var r = check('X74O99ZZ2099XYZ12345I');
  assert.strictEqual(r.status, 'invalid');
  assert.strictEqual(r.errors.length, 6);
  assert.ok(r.errors.some(function (e) { return /O vs 0/.test(e); }));
});

test('invalid wrong length CIN', function () {
  var r = check('L22210MH1995PLC08478');
  assert.strictEqual(r.status, 'invalid');
  assert.ok(r.errors[0].indexOf('20 characters') !== -1);
});

// --- LLPINs ---
test('valid LLPIN', function () {
  var r = check('AAA-1234');
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.entityType, 'LLP');
  assert.strictEqual(r.listed, null);
  assert.strictEqual(r.state, null);
  assert.strictEqual(r.year, null);
  assert.strictEqual(r.companyType, null);
});

test('valid lowercase LLPIN with outer spaces', function () {
  var r = check('  aab-0042 ');
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.normalized, 'AAB-0042');
  assert.strictEqual(r.notes.length, 3); // trimmed + lowercased + LLPIN note
});

test('invalid LLPIN missing hyphen suggests corrected form', function () {
  var r = check('aaa1234');
  assert.strictEqual(r.status, 'invalid');
  assert.strictEqual(r.entityType, 'LLP');
  assert.strictEqual(r.suggestion, 'AAA-1234');
  assert.ok(r.errors[0].indexOf('AAA-1234') !== -1);
});

test('invalid LLPIN with spaces around hyphen suggests corrected form', function () {
  var r = check('AAA - 1234');
  assert.strictEqual(r.status, 'invalid');
  assert.strictEqual(r.suggestion, 'AAA-1234');
});

test('invalid LLPIN wrong counts', function () {
  var r1 = check('AA-1234');
  var r2 = check('AAA-123');
  assert.strictEqual(r1.status, 'invalid');
  assert.strictEqual(r2.status, 'invalid');
});

// --- Unsupported foreign entity IDs ---
test('FCRN is flagged unsupported, not just invalid', function () {
  var r = check('F04662');
  assert.strictEqual(r.status, 'invalid');
  assert.strictEqual(r.isUnsupported, true);
  assert.strictEqual(r.entityType, 'Foreign Company (FCRN)');
  assert.ok(r.errors[0].indexOf('not supported') !== -1);
});

test('domestic LLPIN starting with F is NOT falsely treated as foreign LLP', function () {
  var r = check('FAB-1234');
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.entityType, 'LLP');
  assert.strictEqual(r.isUnsupported, false);
});

test('FLLPIN-like ID (F + 4 digits) is flagged unsupported', function () {
  var r = check('F1234');
  assert.strictEqual(r.status, 'invalid');
  assert.strictEqual(r.isUnsupported, true);
  assert.strictEqual(r.entityType, 'Foreign LLP (FLLPIN)');
  assert.ok(r.errors[0].indexOf('not supported') !== -1);
});

// --- Batch parsing, line numbers, blanks, duplicates ---
test('parseBatch preserves original line numbers and flags duplicates', function () {
  var input = [
    'L22210MH1995PLC084781',
    '',
    '  l22210mh1995plc084781  ',
    'AAA-1234',
    'F04662',
    'U74999LA2022PTC123456'
  ].join('\r\n');

  var batch = CINParser.parseBatch(input, { currentYear: FIXED_YEAR });
  assert.strictEqual(batch.summary.total, 5);
  assert.strictEqual(batch.summary.blankLines, 1);
  assert.strictEqual(batch.summary.duplicates, 1);
  assert.strictEqual(batch.summary.companies, 3);
  assert.strictEqual(batch.summary.llps, 1);
  assert.strictEqual(batch.summary.unsupported, 1);
  assert.strictEqual(batch.summary.valid, 3);
  assert.strictEqual(batch.summary.warning, 1);
  assert.strictEqual(batch.summary.invalid, 1);

  assert.strictEqual(batch.results[0].lineNumber, 1);
  assert.strictEqual(batch.results[1].lineNumber, 3);
  assert.strictEqual(batch.results[1].isDuplicate, true);
  assert.strictEqual(batch.results[1].duplicateOf, 1);
  assert.strictEqual(batch.results[2].lineNumber, 4);
});

console.log('\nTotal passed: ' + passed);
