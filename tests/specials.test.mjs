import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { activeOffers, dealershipDate, validateSpecials } from "../specials.js";
const data = JSON.parse(
  await readFile(new URL("../data/specials.json", import.meta.url)),
);

test("December lease offers preserve the spreadsheet figures and eligibility", () => {
  assert.deepEqual(validateSpecials(data), []);
  assert.deepEqual(
    data.offers.map((o) => [
      o.stockNumber,
      o.monthlyPayment,
      o.paymentIncludingTax,
      o.dueAtSigning,
      o.downPayment ?? null,
      o.termMonths,
      o.lender,
      o.notes ?? null,
    ]),
    [
      ["T270028", 233, 247, 2999, 2253, 39, "ADVIA CU", null],
      ["T273827", 259, 275, 2999, 2227, 39, "ADVIA CU", null],
      ["T270047", 302, 320, 2999, 2184, 39, "ADVIA CU", null],
      ["T261100", 359, 380, 2999, 2127, 39, "TOYOTA LEASE TRUST", null],
      ["T260832", 475, 503, 2999, 2011, 39, "TOYOTA LEASE TRUST", null],
      ["VW26223", 455, 482, 4999, null, 36, "VW", null],
      ["VW27008", 289, 306, 4999, null, 39, "ADVIA CU", null],
      ["VW26421", 320, 339, 4999, null, 36, "VW", null],
      ["VW26027", 315, 333, 4999, null, 48, "VW", null],
      ["VW27012", 589, 623, 4999, null, 36, "VW", null],
      ["VW27055", 439, 467, 4999, null, 36, "VW", null],
      [
        "2019-26",
        279,
        299,
        2809.09,
        1999,
        24,
        "MSFCU",
        "GM EMPLOYEE DISCOUNT, GM CARD SIGNUP",
      ],
      [
        "2783-26",
        309,
        327,
        3019.81,
        1999,
        36,
        "GM FINANCIAL",
        "GM EMPLOYEE DISCOUNT, LEASE LOYALTY OR LEASE CONQUEST, GM CARD SIGNUP PROGRAM, PREVIOUS CTP UNIT, REMAINDER OF 10,000 MILES PER YEAR TO DRIVE",
      ],
      [
        "68-27",
        199,
        211,
        2866.31,
        1999,
        36,
        "GM FINANCIAL",
        "GM EMPLOYEE DISCOUNT, LEASE LOYALTY OR LEASE CONQUEST, GM CARD SIGN UP, PREVIOUS CTP VEHICLE, REMAINDER OF 10,000 MILES PER YEAR TO DRIVE",
      ],
      [
        "3024-26",
        219,
        239,
        2885.98,
        1999,
        36,
        "GM FINANCIAL",
        "GM EMPLOYEE DISCOUNT, LEASE LOYALTY OR LEASE CONQUEST, GM CARD SIGNUP",
      ],
      [
        "207-27",
        498,
        529,
        2086.47,
        999,
        36,
        "ALLY",
        "GM EMPLOYEE DISCOUNT, GM CARD SIGNUP",
      ],
      [
        "2599-26",
        587,
        619,
        7360.93,
        5999,
        39,
        "ALLY",
        "GM EMPLOYEE DISCOUNT, GM CARD SIGNUP PROGRAM",
      ],
      [
        "2713-26",
        169,
        179,
        948.49,
        0,
        24,
        "GM FINANCIAL",
        "GM EMPLOYEE DISCOUNT, CHEVROLET LEASE LOYALTY, GM COSTCO EXCUTIVE MEMBER DISCOUNT, GM CARD SIGN UP",
      ],
      [
        "1724-26",
        259,
        275,
        3007.43,
        1999,
        24,
        "GM FINANCIAL",
        "GM EMPLOYEE DISCOUNT, CHEVROLET LEASE LOYALTY, GM COSTCO EXECUTIVE MEMBER, GM CARD SIGNUP, PREVIOUS CTP UNIT, REMAINDER OF 10,000 MILES PER YEAR TO DRIVE",
      ],
    ],
  );
  const dates = {
    toyota: "2026-12-31",
    volkswagen: "2027-01-03",
    chevrolet: "2027-01-04",
  };
  for (const [brand, count] of Object.entries({
    toyota: 5,
    volkswagen: 6,
    chevrolet: 8,
  })) {
    assert.equal(
      data.offers.filter((o) => o.manufacturer === brand).length,
      count,
    );
  }
  for (const offer of data.offers) {
    assert.equal(offer.type, "lease");
    assert.equal(offer.annualMileage, 10000);
    assert.equal(offer.expiresOn, dates[offer.manufacturer]);
    assert.equal(offer.signingAmountType, "total-out-of-pocket");
    for (const field of ["msrp", "apr", "purchasePrice"])
      assert.equal(offer[field], undefined, `${offer.id} ${field}`);
  }
});

test("expiration is inclusive in dealership time and never deletes records", () => {
  const before = JSON.stringify(data);
  assert.equal(dealershipDate(new Date("2027-01-01T04:59:59Z")), "2026-12-31");
  for (const [time, count] of [
    ["2027-01-01T04:59:59Z", 19],
    ["2027-01-01T05:00:00Z", 14],
    ["2027-01-04T04:59:59Z", 14],
    ["2027-01-04T05:00:00Z", 8],
    ["2027-01-05T04:59:59Z", 8],
    ["2027-01-05T05:00:00Z", 0],
  ]) {
    assert.equal(activeOffers(data, { now: new Date(time) }).length, count);
  }
  assert.equal(JSON.stringify(data), before);
});
test("filters combine and support future brands, types, and multiple offers per vehicle", () => {
  const future = {
    ...data,
    offers: [
      ...data.offers,
      ...["finance", "purchase"].map((type) => ({
        ...data.offers[0],
        id: type,
        manufacturer: "volkswagen",
        type,
      })),
    ],
  };
  const now = new Date("2026-12-05T12:00:00Z");
  assert.deepEqual(validateSpecials(future), []);
  assert.equal(activeOffers(future, { now }).length, 21);
  assert.equal(
    activeOffers(future, { now, manufacturer: "volkswagen", type: "finance" })
      .length,
    1,
  );
  assert.equal(
    activeOffers(future, { now, manufacturer: "toyota", type: "purchase" })
      .length,
    0,
  );
});
test("validation rejects invalid dates, duplicates, unknown categories and invalid money", () => {
  for (const change of [
    { expiresOn: "2026-02-30" },
    { manufacturer: "unknown" },
    { type: "unknown" },
    { monthlyPayment: -1 },
    { vinLast8: "bad" },
    { source: null },
  ]) {
    assert.ok(
      validateSpecials({ ...data, offers: [{ ...data.offers[0], ...change }] })
        .length,
    );
  }
  assert.ok(
    validateSpecials({ ...data, offers: [data.offers[0], data.offers[0]] })
      .length,
  );
});

test("lease detail validation distinguishes unknown, zero, confirmed N/A and invalid values", () => {
  const offer = structuredClone(
    data.offers.find((o) => o.manufacturer === "volkswagen"),
  );
  offer.leaseDetails = {
    creditTier: null,
    securityDeposit: 0,
    residualValue: "N/A",
    moneyFactor: 0.00125,
    residualPercentage: 55,
    lienholder: "Confirmed company",
  };
  assert.deepEqual(validateSpecials({ ...data, offers: [offer] }), []);
  for (const changes of [
    { rebate: -1 },
    { paymentPrecision: 1 },
    { signingAmountType: "down-plus-fees" },
    { leaseDetails: { residualPercentage: 101 } },
    { leaseDetails: { moneyFactor: "TBD" } },
    { leaseDetails: { unrecognized: null } },
    {
      source: {
        kind: "approved-internal",
        title: "Provided figures",
        section: "Offers",
        providedOn: "invalid",
      },
    },
  ])
    assert.ok(
      validateSpecials({ ...data, offers: [{ ...offer, ...changes }] }).length,
    );
});
