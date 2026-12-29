/*
 * data.js — Lookup tables for Indian CIN validation.
 *
 * Kept separate from parser.js so codes can be reviewed, updated, or flipped
 * from verified: false to verified: true without touching validation logic.
 *
 * Verification rule (strict):
 *   verified: true  -> Backed by at least one real 21-character CIN record seen
 *                      during research.
 *   verified: false -> No real 21-character CIN record pulled in this build.
 *
 * Warning rule (separate from verified):
 *   warnOnUse: true  -> Real doubt exists (disputed code/meaning, single source,
 *                       merged/unconfirmed UT, or new 16 Feb 2026 ROC code with
 *                       no real CIN example yet). Triggers "Valid with warning".
 *   warnOnUse: false -> Standard, uncontested code — stays "Valid" even if
 *                       verified is still false.
 *
 * Any code NOT present in these tables is treated as "Invalid" with
 * "<CODE> is not a code we recognise".
 */

(function (root) {
  'use strict';

  var CIN_DATA = {
    // Earliest year accepted before rejecting as impossible.
    // India's first Joint Stock Companies Act was enacted in 1850.
    minYear: 1850,
    // Companies incorporated before the Companies Act, 1956 get an info note.
    preModernYear: 1956,

    // Positions 7–8 of a 21-character CIN (ROC jurisdiction code).
    stateCodes: {
      // --- Verified with real 21-character CIN records ---
      CT: {
        label: 'Chhattisgarh',
        verified: true,
        warnOnUse: false,
        source: 'Real CINs: L27106CT1999PLC013756, L27107CT1988PLC004607 (registerkaro.in)',
        note: ''
      },
      DL: {
        label: 'Delhi (ROC Delhi)',
        verified: true,
        warnOnUse: false,
        source: 'Real CINs: L40101DL1975GOI007966 (ntpc.co.in), U74999DL2020OPC375025 (zaubacorp.com)',
        note: ''
      },
      KA: {
        label: 'Karnataka',
        verified: true,
        warnOnUse: false,
        source: 'Real CIN: L01631KA2010PTC096843 (wikipedia.org)',
        note: ''
      },
      KL: {
        label: 'Kerala',
        verified: true,
        warnOnUse: false,
        source: 'Real CIN: U59120KL2024PTC086730 (complykart.com)',
        note: ''
      },
      MH: {
        label: 'Maharashtra (ROC Mumbai)',
        verified: true,
        warnOnUse: false,
        source: 'Real CINs: L22210MH1995PLC084781 (getmyca.com), U40100MH2005SGC153645 (mahadiscom.in)',
        note: ''
      },
      OR: {
        label: 'Odisha',
        verified: true,
        warnOnUse: false,
        legacy: true,
        modernCode: 'OD',
        source: 'Real CIN: L27204OR1981GOI000920 (NALCO)',
        note: 'Legacy code for Odisha; newer CINs use OD.'
      },
      PN: {
        label: 'Maharashtra (ROC Pune)',
        verified: true,
        warnOnUse: false,
        source: 'Real CIN: U52109PN2025PTC241956 (taxguru.in)',
        note: ''
      },
      PY: {
        label: 'Puducherry',
        verified: true,
        warnOnUse: false,
        source: 'Real CIN: U65929PY1989PLC000651 (tofler.in, thecompanycheck.com)',
        note: ''
      },
      TG: {
        label: 'Telangana',
        verified: true,
        warnOnUse: false,
        legacy: true,
        modernCode: 'TS',
        source: 'Real CIN: U72200TG1997FTC023594',
        note: 'Earlier code used for Telangana; newer CINs use TS.'
      },
      TS: {
        label: 'Telangana',
        verified: true,
        warnOnUse: false,
        source: 'Real CIN: L26942TS1979PLC002485',
        note: ''
      },
      TZ: {
        label: 'Tamil Nadu (ROC Coimbatore)',
        verified: true,
        warnOnUse: false,
        source: 'Real CIN: U62099TZ2026PTC038601 (fundraksha.com)',
        note: ''
      },

      // --- Standard state/UT codes (uncontested, no real CIN record pulled yet) ---
      AN: {
        label: 'Andaman and Nicobar Islands',
        verified: false,
        warnOnUse: false,
        source: 'cspratik.com',
        note: ''
      },
      AP: {
        label: 'Andhra Pradesh',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      AR: {
        label: 'Arunachal Pradesh',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      AS: {
        label: 'Assam',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      BR: {
        label: 'Bihar',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      CH: {
        label: 'Chandigarh',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      DD: {
        label: 'Daman and Diu',
        verified: false,
        warnOnUse: true,
        legacy: true,
        modernCode: 'DN',
        source: 'cspratik.com, ddvat.gov.in',
        note: 'Legacy UT code before merger with Dadra and Nagar Haveli; no real CIN record confirmed.'
      },
      DN: {
        label: 'Dadra and Nagar Haveli',
        verified: false,
        warnOnUse: true,
        source: 'ddvat.gov.in and CS guides',
        note: 'Listed for Dadra and Nagar Haveli (and merged UT), but no real CIN record confirmed.'
      },
      GA: {
        label: 'Goa',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      GJ: {
        label: 'Gujarat',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      HP: {
        label: 'Himachal Pradesh',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      HR: {
        label: 'Haryana',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      JH: {
        label: 'Jharkhand',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      JK: {
        label: 'Jammu and Kashmir',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      ML: {
        label: 'Meghalaya',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      MN: {
        label: 'Manipur',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      MP: {
        label: 'Madhya Pradesh',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      MZ: {
        label: 'Mizoram',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      NL: {
        label: 'Nagaland',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      OD: {
        label: 'Odisha',
        verified: false,
        warnOnUse: false,
        source: 'falconebiz.com, indiansalahkar.com',
        note: ''
      },
      PB: {
        label: 'Punjab',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      RJ: {
        label: 'Rajasthan',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      SK: {
        label: 'Sikkim',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      TN: {
        label: 'Tamil Nadu (ROC Chennai)',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in, falconebiz.com',
        note: ''
      },
      TR: {
        label: 'Tripura',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in and CS guides',
        note: ''
      },
      UP: {
        label: 'Uttar Pradesh (ROC Kanpur)',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in, falconebiz.com',
        note: ''
      },
      UR: {
        label: 'Uttarakhand',
        verified: false,
        warnOnUse: false,
        legacy: true,
        modernCode: 'UT',
        source: 'falconebiz.com, companysregistration.com',
        note: 'Legacy code for Uttarakhand; newer CINs use UT.'
      },
      UT: {
        label: 'Uttarakhand',
        verified: false,
        warnOnUse: false,
        source: 'falconebiz.com, companysregistration.com',
        note: ''
      },
      WB: {
        label: 'West Bengal (ROC Kolkata)',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in, falconebiz.com',
        note: ''
      },

      // --- 16 Feb 2026 ROC reorganisation codes (split confirmed by S.O. 6112(E);
      //     2-letter codes reported by secondary guides, no real CIN record pulled yet) ---
      DC: {
        label: 'Delhi (ROC Delhi-II)',
        verified: false,
        warnOnUse: true,
        source: 'falconebiz.com, salarybox.in; split effective 16 Feb 2026 per S.O. 6112(E)',
        note: 'New ROC Delhi-II code reported after the 16 Feb 2026 reorganisation; no real CIN example or official code list confirmed yet.'
      },
      ME: {
        label: 'Maharashtra (ROC Nagpur)',
        verified: false,
        warnOnUse: true,
        source: 'falconebiz.com, rmfintax.com; split effective 16 Feb 2026 per S.O. 6112(E)',
        note: 'New ROC Nagpur code reported after the 16 Feb 2026 reorganisation; no real CIN example or official code list confirmed yet.'
      },
      MR: {
        label: 'Maharashtra (ROC Mumbai-II / Navi Mumbai)',
        verified: false,
        warnOnUse: true,
        source: 'falconebiz.com, rmfintax.com; split effective 16 Feb 2026 per S.O. 6112(E)',
        note: 'New ROC Mumbai-II code reported after the 16 Feb 2026 reorganisation; no real CIN example or official code list confirmed yet.'
      },
      UW: {
        label: 'Uttar Pradesh (ROC Uttar Pradesh-II / Noida)',
        verified: false,
        warnOnUse: true,
        source: 'falconebiz.com, taxguru.in; split effective 16 Feb 2026 per S.O. 6112(E)',
        note: 'New ROC UP-II (Noida) code reported after the 16 Feb 2026 reorganisation; one older summary disagreed and placed it under WB, and no real CIN example is confirmed yet.'
      },
      WR: {
        label: 'West Bengal (ROC Kolkata-II)',
        verified: false,
        warnOnUse: true,
        source: 'falconebiz.com, taxguru.in; split effective 16 Feb 2026 per S.O. 6112(E)',
        note: 'New ROC Kolkata-II code reported after the 16 Feb 2026 reorganisation; no real CIN example or official code list confirmed yet.'
      },

      // --- Plausible but disputed / unconfirmed codes ---
      CG: {
        label: 'Chhattisgarh (unverified alternate)',
        verified: false,
        warnOnUse: true,
        source: 'Referenced in some state/GST guides',
        note: 'Plausible alternate code for Chhattisgarh, but real Chhattisgarh CIN records checked use CT. Verify on mca.gov.in.'
      },
      LA: {
        label: 'Ladakh',
        verified: false,
        warnOnUse: true,
        source: 'filesure.in, zoho.com',
        note: 'Listed in some guides for Ladakh, but no real LA CIN was confirmed (earlier registrations fell under JK).'
      },
      LD: {
        label: 'Lakshadweep',
        verified: false,
        warnOnUse: true,
        source: 'bullseyelocations.com, ddvat.gov.in',
        note: 'Listed in state/UT tables for Lakshadweep, but no real LD CIN was confirmed.'
      }
    },

    // Positions 13–15 of a 21-character CIN (company type / ownership class).
    companyTypeCodes: {
      // --- Verified with real 21-character CIN records ---
      PTC: {
        label: 'Private Limited Company',
        verified: true,
        warnOnUse: false,
        source: 'Real CINs: L01631KA2010PTC096843, U52109PN2025PTC241956',
        note: ''
      },
      PLC: {
        label: 'Public Limited Company',
        verified: true,
        warnOnUse: false,
        source: 'Real CINs: L22210MH1995PLC084781 (TCS), U65929PY1989PLC000651',
        note: ''
      },
      OPC: {
        label: 'One Person Company',
        verified: true,
        warnOnUse: false,
        source: 'Real CIN: U74999DL2020OPC375025 (zaubacorp.com)',
        note: ''
      },
      GOI: {
        label: 'Government of India Company',
        verified: true,
        warnOnUse: false,
        source: 'Real CINs: L40101DL1975GOI007966 (NTPC), L27204OR1981GOI000920 (NALCO)',
        note: ''
      },
      SGC: {
        label: 'State Government Company',
        verified: true,
        warnOnUse: false,
        source: 'Real CIN: U40100MH2005SGC153645 (mahadiscom.in)',
        note: ''
      },
      FTC: {
        label: 'Subsidiary of a Foreign Company (Private)',
        verified: true,
        warnOnUse: false,
        source: 'Real CIN: U72200TG1997FTC023594',
        note: ''
      },

      // --- Standard/uncontested multi-source codes (no real CIN record pulled yet) ---
      NPL: {
        label: 'Not-for-Profit / Section 8 Company',
        verified: false,
        warnOnUse: false,
        source: 'filesure.in, razorpay.com',
        note: ''
      },
      GAP: {
        label: 'General Association — Public (limited by guarantee)',
        verified: false,
        warnOnUse: false,
        source: 'falconebiz.com, razorpay.com, cspratik.com',
        note: ''
      },
      GAT: {
        label: 'General Association — Private (limited by guarantee)',
        verified: false,
        warnOnUse: false,
        source: 'falconebiz.com, razorpay.com, cspratik.com',
        note: ''
      },
      ULL: {
        label: 'Public Company with Unlimited Liability',
        verified: false,
        warnOnUse: false,
        source: 'falconebiz.com, razorpay.com, cspratik.com',
        note: ''
      },
      ULT: {
        label: 'Private Company with Unlimited Liability',
        verified: false,
        warnOnUse: false,
        source: 'falconebiz.com, razorpay.com, cspratik.com',
        note: ''
      },

      // --- Disputed or single-source codes (trigger warning) ---
      FLC: {
        label: 'FLC — Unsettled label (sources differ)',
        verified: false,
        warnOnUse: true,
        source: 'razorpay.com vs. falconebiz.com / legaljini.com',
        note: 'Sources differ on FLC: some define it as Financial Lease Company (public), while others define it as Public Company Subsidiary of a Foreign Company. No real CIN record was confirmed.'
      },
      PLN: {
        label: 'Public Nidhi Company (single-source)',
        verified: false,
        warnOnUse: true,
        source: 'legaljini.com',
        note: 'Only seen in one guide; the real Nidhi company checked (PNL Nidhi Limited) uses PLC. Verify on mca.gov.in.'
      }
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CIN_DATA;
  } else {
    root.CIN_DATA = CIN_DATA;
  }
})(typeof window !== 'undefined' ? window : globalThis);
