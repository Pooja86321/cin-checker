/*
 * parser.js — Pure parsing and validation logic for Indian CINs and LLPINs.
 *
 * No DOM access here (never touches document or window UI).
 * Works both in the browser via plain <script> tags and in Node via require().
 *
 * Result statuses:
 *   'valid'   -> Structure valid and no code flagged with warnOnUse: true.
 *   'warning' -> Structure valid, but includes a code flagged warnOnUse: true
 *                (real doubt) or an unusual value (e.g. 000000 reg no, OPC listed).
 *   'invalid' -> Broken structure, future/impossible year, unknown code with
 *                no evidence, or unsupported foreign entity ID (FCRN / FLLPIN).
 */

(function (root) {
  'use strict';

  function getDefaultData() {
    if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
      return require('./data.js');
    }
    return root.CIN_DATA;
  }

  function hasDigitLookalikes(str) {
    return /[OIL]/.test(str);
  }

  function digitErrorHint(str) {
    if (hasDigitLookalikes(str)) {
      return ' Check for letter/digit mix-ups such as O vs 0 or I/L vs 1.';
    }
    return '';
  }

  function createEmptyResult(rawInput, lineNumber) {
    return {
      lineNumber: lineNumber,
      raw: rawInput,
      normalized: '',
      status: 'invalid',       // 'valid' | 'warning' | 'invalid'
      entityType: 'unknown',   // 'Company' | 'LLP' | 'Foreign Company (FCRN)' | 'Foreign LLP (FLLPIN)' | 'unknown'
      isUnsupported: false,
      isDuplicate: false,
      duplicateOf: null,
      listed: null,            // 'Listed' | 'Unlisted' | null
      state: null,             // label string or null
      stateCode: null,
      year: null,              // number or null
      companyType: null,       // label string or null
      companyTypeCode: null,
      nicCode: null,
      registrationNumber: null,
      segments: null,          // breakdown object for UI display
      suggestion: null,        // e.g. 'AAA-1234' when LLPIN hyphen is missing
      errors: [],
      warnings: [],
      notes: []
    };
  }

  function finaliseStatus(result) {
    if (result.errors.length > 0) {
      result.status = 'invalid';
    } else if (result.warnings.length > 0) {
      result.status = 'warning';
    } else {
      result.status = 'valid';
    }
    return result;
  }

  function parseCIN(value, result, data, currentYear) {
    result.entityType = 'Company';

    // Slice into the 6 standard CIN parts so we can report ALL issues at once.
    var listingChar = value.slice(0, 1);
    var nicCode = value.slice(1, 6);
    var stateCode = value.slice(6, 8);
    var yearStr = value.slice(8, 12);
    var typeCode = value.slice(12, 15);
    var regNumber = value.slice(15, 21);

    result.nicCode = nicCode;
    result.stateCode = stateCode;
    result.companyTypeCode = typeCode;
    result.registrationNumber = regNumber;
    result.segments = {
      listing: listingChar,
      nic: nicCode,
      state: stateCode,
      year: yearStr,
      type: typeCode,
      regNo: regNumber
    };

    // 1. Listing status (position 1)
    if (listingChar === 'L') {
      result.listed = 'Listed';
    } else if (listingChar === 'U') {
      result.listed = 'Unlisted';
    } else {
      result.errors.push(
        'Position 1 must be L (Listed) or U (Unlisted), found "' + listingChar + '".'
      );
    }

    // 2. Industry / NIC code (positions 2–6)
    if (!/^\d{5}$/.test(nicCode)) {
      result.errors.push(
        'Positions 2–6 (industry code) must be 5 digits, found "' + nicCode + '".' +
        digitErrorHint(nicCode)
      );
    } else if (nicCode === '00000') {
      result.warnings.push('Industry code 00000 is unusual — verify on mca.gov.in.');
    }

    // 3. State / ROC code (positions 7–8)
    if (!/^[A-Z]{2}$/.test(stateCode)) {
      result.errors.push(
        'Positions 7–8 (state/ROC code) must be 2 letters, found "' + stateCode + '".'
      );
    } else {
      var stateEntry = data.stateCodes[stateCode];
      if (!stateEntry) {
        result.errors.push(
          '"' + stateCode + '" is not a code we recognise (positions 7–8).'
        );
      } else {
        result.state = stateEntry.label;
        if (stateEntry.warnOnUse) {
          result.warnings.push(
            'State/ROC code "' + stateCode + '" (' + stateEntry.label + '): ' +
            stateEntry.note
          );
        } else if (stateEntry.legacy && stateEntry.note) {
          result.notes.push(stateEntry.note);
        }
      }
    }

    // 4. Year of incorporation (positions 9–12)
    if (!/^\d{4}$/.test(yearStr)) {
      result.errors.push(
        'Positions 9–12 (year of incorporation) must be 4 digits, found "' + yearStr + '".' +
        digitErrorHint(yearStr)
      );
    } else {
      var yearNum = Number(yearStr);
      result.year = yearNum;
      if (yearNum > currentYear) {
        result.errors.push(
          'Year ' + yearStr + ' is in the future (current year is ' + currentYear + ').'
        );
      } else if (yearNum < data.minYear) {
        result.errors.push(
          'Year ' + yearStr + ' is earlier than Indian company registration began (' + data.minYear + ').'
        );
      } else if (yearNum < data.preModernYear) {
        result.notes.push('Pre-1956 registration (prior to the Companies Act, 1956).');
      }
    }

    // 5. Company type / ownership code (positions 13–15)
    if (!/^[A-Z]{3}$/.test(typeCode)) {
      result.errors.push(
        'Positions 13–15 (company type) must be 3 letters, found "' + typeCode + '".'
      );
    } else {
      var typeEntry = data.companyTypeCodes[typeCode];
      if (!typeEntry) {
        result.errors.push(
          '"' + typeCode + '" is not a code we recognise (positions 13–15).'
        );
      } else {
        result.companyType = typeEntry.label;
        if (typeEntry.warnOnUse) {
          result.warnings.push(
            'Company type "' + typeCode + '": ' + typeEntry.note
          );
        }
      }
    }

    // Cross-field sanity check: an OPC cannot normally be listed.
    if (listingChar === 'L' && typeCode === 'OPC') {
      result.warnings.push(
        'An OPC (One Person Company) cannot normally be listed on a stock exchange.'
      );
    }

    // 6. Registration number (positions 16–21)
    if (!/^\d{6}$/.test(regNumber)) {
      result.errors.push(
        'Positions 16–21 (registration number) must be 6 digits, found "' + regNumber + '".' +
        digitErrorHint(regNumber)
      );
    } else if (regNumber === '000000') {
      result.warnings.push(
        'Registration number 000000 is unusual — verify on mca.gov.in.'
      );
    }

    return finaliseStatus(result);
  }

  function parseLLPIN(value, result) {
    result.entityType = 'LLP';
    // LLPIN does not encode listing status, state, year, or company type.
    if (/^[A-Z]{3}-\d{4}$/.test(value)) {
      result.segments = {
        prefix: value.slice(0, 3),
        number: value.slice(4, 8)
      };
      result.notes.push('LLPIN does not encode listing status, state, year, or company type.');
      return finaliseStatus(result);
    }

    // Missing hyphen: AAA1234 -> suggest AAA-1234
    if (/^[A-Z]{3}\d{4}$/.test(value)) {
      var corrected = value.slice(0, 3) + '-' + value.slice(3);
      result.suggestion = corrected;
      result.errors.push(
        'Missing hyphen in LLPIN. Expected format AAA-1234 (suggested: ' + corrected + ').'
      );
      return finaliseStatus(result);
    }

    // Spaces around hyphen: AAA - 1234 -> suggest AAA-1234
    var compactMatch = value.match(/^([A-Z]{3})\s*-\s*(\d{4})$/);
    if (compactMatch) {
      var fixed = compactMatch[1] + '-' + compactMatch[2];
      result.suggestion = fixed;
      result.errors.push(
        'Unexpected spaces around hyphen in LLPIN. Expected format AAA-1234 (suggested: ' + fixed + ').'
      );
      return finaliseStatus(result);
    }

    // General malformed LLPIN with hyphen (e.g. AA-1234, AAA-123, 12A-1234)
    var parts = value.split('-');
    if (parts.length !== 2) {
      result.errors.push('LLPIN must have exactly one hyphen in the format AAA-1234.');
    } else {
      var letters = parts[0];
      var digits = parts[1];
      if (!/^[A-Z]{3}$/.test(letters)) {
        result.errors.push(
          'First part of LLPIN must be 3 letters, found "' + letters + '".'
        );
      }
      if (!/^\d{4}$/.test(digits)) {
        result.errors.push(
          'Last part of LLPIN must be 4 digits, found "' + digits + '".' +
          digitErrorHint(digits)
        );
      }
    }

    return finaliseStatus(result);
  }

  function looksLikeForeignCompany(value) {
    // Verified real FCRN example pattern: F04662 (letter F + 5 digits).
    return /^F\d{5}$/.test(value);
  }

  function looksLikeForeignLLP(value) {
    // Best-effort heuristic for FLLPIN (exact MCA pattern not confirmed).
    // Deliberately avoids F[A-Z]{2}-\d{4} so domestic LLPINs starting with F
    // (like FAA-1234) are never falsely rejected as foreign LLPs.
    return /^F[A-Z]{3}-\d{4}$/.test(value) || /^F\d{4}$/.test(value);
  }

  function looksLikeLLPIN(value) {
    if (/^[A-Z]{3}\d{4}$/.test(value)) return true;
    if (/^[A-Z]{3}\s*-\s*\d{4}$/.test(value)) return true;
    // Short hyphenated alphanumeric codes that resemble an LLPIN attempt.
    if (value.indexOf('-') !== -1 && value.length <= 12 && /^[A-Z0-9\s-]+$/.test(value)) {
      return true;
    }
    return false;
  }

  function parseLine(rawInput, options) {
    var opts = options || {};
    var lineNumber = typeof opts.lineNumber === 'number' ? opts.lineNumber : 1;
    var data = opts.data || getDefaultData();
    var currentYear = typeof opts.currentYear === 'number'
      ? opts.currentYear
      : new Date().getFullYear();

    var raw = String(rawInput == null ? '' : rawInput);
    var result = createEmptyResult(raw, lineNumber);

    var trimmed = raw.trim();
    if (trimmed.length === 0) {
      result.errors.push('Line is empty.');
      return finaliseStatus(result);
    }

    if (trimmed !== raw) {
      result.notes.push('Trimmed outer spaces.');
    }

    var upper = trimmed.toUpperCase();
    if (upper !== trimmed) {
      result.notes.push('Converted from lowercase.');
    }

    result.normalized = upper;

    // 1. Check foreign entity IDs first so we say "not supported" clearly.
    if (looksLikeForeignCompany(upper)) {
      result.entityType = 'Foreign Company (FCRN)';
      result.isUnsupported = true;
      result.errors.push(
        'Looks like a Foreign Company Registration Number (FCRN). Foreign entity IDs are not supported — this checker only covers domestic CINs and LLPINs.'
      );
      return finaliseStatus(result);
    }

    if (looksLikeForeignLLP(upper)) {
      result.entityType = 'Foreign LLP (FLLPIN)';
      result.isUnsupported = true;
      result.errors.push(
        'Looks like a Foreign LLP Identification Number (FLLPIN). Foreign entity IDs are not supported — this checker only covers domestic CINs and LLPINs.'
      );
      return finaliseStatus(result);
    }

    // 2. Check for internal spaces (outside the LLPIN hyphen spacing case).
    if (looksLikeLLPIN(upper)) {
      return parseLLPIN(upper, result);
    }

    if (/\s/.test(upper)) {
      result.errors.push(
        'Unexpected spaces inside the number. Paste one CIN (21 characters) or LLPIN (AAA-1234) per line.'
      );
      return finaliseStatus(result);
    }

    // 3. Reject unexpected punctuation/symbols early.
    if (!/^[A-Z0-9]+$/.test(upper)) {
      result.errors.push(
        'Contains unexpected characters. A CIN uses only letters and digits; an LLPIN uses AAA-1234.'
      );
      return finaliseStatus(result);
    }

    // 4. Exact 21-character CIN parsing.
    if (upper.length === 21) {
      return parseCIN(upper, result, data, currentYear);
    }

    // 5. Wrong length — give a clear, specific explanation.
    if (upper.length >= 15 && upper.length <= 25) {
      result.entityType = 'Company';
      result.errors.push(
        'Expected a 21-character CIN, found ' + upper.length + ' characters.'
      );
      return finaliseStatus(result);
    }

    result.errors.push(
      'Unrecognised format (' + upper.length + ' characters). Expected a 21-character CIN or an LLPIN like AAA-1234.'
    );
    return finaliseStatus(result);
  }

  function parseBatch(text, options) {
    var opts = options || {};
    var input = String(text == null ? '' : text);
    var lines = input.split(/\r?\n/);
    var seen = Object.create(null);
    var results = [];
    var blankLines = 0;

    var summary = {
      total: 0,
      valid: 0,
      warning: 0,
      invalid: 0,
      unsupported: 0,
      companies: 0,
      llps: 0,
      duplicates: 0,
      blankLines: 0
    };

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (line.trim().length === 0) {
        blankLines++;
        continue;
      }

      var parsed = parseLine(line, {
        lineNumber: i + 1,
        data: opts.data,
        currentYear: opts.currentYear
      });

      var key = parsed.normalized;
      if (key && seen[key]) {
        parsed.isDuplicate = true;
        parsed.duplicateOf = seen[key];
        parsed.notes.push('Duplicate of line ' + seen[key] + '.');
        summary.duplicates++;
      } else if (key) {
        seen[key] = parsed.lineNumber;
      }

      summary.total++;
      if (parsed.status === 'valid') summary.valid++;
      else if (parsed.status === 'warning') summary.warning++;
      else summary.invalid++;

      if (parsed.isUnsupported) summary.unsupported++;
      if (parsed.entityType === 'Company') summary.companies++;
      else if (parsed.entityType === 'LLP') summary.llps++;

      results.push(parsed);
    }

    summary.blankLines = blankLines;
    return { results: results, summary: summary };
  }

  var CINParser = {
    parseLine: parseLine,
    parseBatch: parseBatch
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CINParser;
  } else {
    root.CINParser = CINParser;
  }
})(typeof window !== 'undefined' ? window : globalThis);
