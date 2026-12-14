"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const {
  DEFAULTS,
  validateInputs,
  calculateEMI,
  formatINR,
  formatTenureLabel,
  initCalculator,
} = require("../script.js");

function assertApproxEqual(actual, expected, tolerance = 0.01) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `Expected ${actual} to be within ${tolerance} of ${expected}`
  );
}

/**
 * Creates a lightweight DOM mock matching the element IDs and APIs used by script.js.
 */
function createMockDocument() {
  const elements = new Map();

  function makeClassList() {
    const classes = new Set();
    return {
      add: (...names) => names.forEach((n) => classes.add(n)),
      remove: (...names) => names.forEach((n) => classes.delete(n)),
      contains: (name) => classes.has(name),
    };
  }

  function makeElement(id, initialProps = {}) {
    const listeners = {};
    const attributes = {};
    const el = {
      id,
      value: "",
      textContent: "",
      min: "",
      max: "",
      hidden: false,
      style: {
        setProperty(k, v) {
          this[k] = v;
        },
      },
      classList: makeClassList(),
      addEventListener(event, handler) {
        listeners[event] = listeners[event] || [];
        listeners[event].push(handler);
      },
      dispatchEvent(eventObj) {
        const handlers = listeners[eventObj.type] || [];
        handlers.forEach((fn) => fn(eventObj));
      },
      setAttribute(name, value) {
        attributes[name] = String(value);
      },
      removeAttribute(name) {
        delete attributes[name];
      },
      getAttribute(name) {
        return attributes[name];
      },
      focus() {
        el.focused = true;
      },
      ...initialProps,
    };
    elements.set(id, el);
    return el;
  }

  makeElement("emi-form");
  makeElement("loan-amount", { value: String(DEFAULTS.loanAmount), min: "1" });
  makeElement("loan-amount-slider", {
    value: String(DEFAULTS.loanAmount),
    min: "10000",
    max: "10000000",
  });
  makeElement("loan-amount-group");
  makeElement("loan-amount-error");

  makeElement("interest-rate", { value: String(DEFAULTS.interestRate), min: "0", max: "50" });
  makeElement("interest-rate-slider", {
    value: String(DEFAULTS.interestRate),
    min: "0",
    max: "30",
  });
  makeElement("interest-rate-group");
  makeElement("interest-rate-error");

  makeElement("loan-tenure", { value: String(DEFAULTS.loanTenure), min: "0.5", max: "40" });
  makeElement("loan-tenure-slider", {
    value: String(DEFAULTS.loanTenure),
    min: "1",
    max: "30",
  });
  makeElement("loan-tenure-group");
  makeElement("loan-tenure-error");

  makeElement("reset-btn");
  makeElement("tenure-display");
  makeElement("validation-banner");
  makeElement("monthly-emi");
  makeElement("emi-tenure-summary");
  makeElement("principal-amount");
  makeElement("total-interest");
  makeElement("total-payment");
  makeElement("principal-bar");
  makeElement("interest-bar");
  makeElement("principal-percent");
  makeElement("interest-percent");
  makeElement("breakdown-ratio");

  const resultsSection = makeElement("results-section-proxy");

  return {
    getElementById: (id) => elements.get(id) || null,
    querySelector: (selector) => (selector === ".results-section" ? resultsSection : null),
    _elements: elements,
    _resultsSection: resultsSection,
  };
}

test("Normal loan calculation matches standard EMI formula", () => {
  // P = 5,00,000, Annual Rate = 8.5%, Tenure = 5 years (60 months)
  const result = calculateEMI(500000, 8.5, 5);

  assert.equal(result.totalMonths, 60);
  assertApproxEqual(result.monthlyEmi, 10258.27, 0.01);
  assertApproxEqual(result.totalPayment, 615495.94, 0.05);
  assertApproxEqual(result.totalInterest, 115495.94, 0.05);
  assert.ok(Number.isFinite(result.monthlyEmi));
});

test("Zero-interest loan divides principal evenly across all months", () => {
  const result = calculateEMI(120000, 0, 1);

  assert.equal(result.totalMonths, 12);
  assert.equal(result.monthlyEmi, 10000);
  assert.equal(result.totalInterest, 0);
  assert.equal(result.totalPayment, 120000);
  assert.equal(result.principalPercentage, 100);
  assert.equal(result.interestPercentage, 0);
});

test("Different loan tenures calculate accurately including fractional years", () => {
  const oneYear = calculateEMI(200000, 10, 1);
  assert.equal(oneYear.totalMonths, 12);
  assertApproxEqual(oneYear.monthlyEmi, 17583.18, 0.01);

  const twentyYears = calculateEMI(5000000, 8.5, 20);
  assert.equal(twentyYears.totalMonths, 240);
  assertApproxEqual(twentyYears.monthlyEmi, 43391.16, 0.02);

  const halfYear = calculateEMI(60000, 12, 0.5);
  assert.equal(halfYear.totalMonths, 6);
  assertApproxEqual(halfYear.monthlyEmi, 10352.9, 0.02);
});

test("Decimal interest rates are handled with precision", () => {
  const result = calculateEMI(1000000, 7.35, 10);

  assert.equal(result.totalMonths, 120);
  assertApproxEqual(result.monthlyEmi, 11792.04, 0.01);
  assertApproxEqual(result.totalInterest, 415044.25, 0.05);
});

test("Invalid loan amounts, negative rates, and invalid tenures fail validation", () => {
  const zeroLoan = validateInputs({ loanAmount: 0, interestRate: 8.5, loanTenure: 5 });
  assert.equal(zeroLoan.isValid, false);
  assert.match(zeroLoan.errors.loanAmount, /greater than/i);

  const negativeLoan = validateInputs({ loanAmount: -50000, interestRate: 8.5, loanTenure: 5 });
  assert.equal(negativeLoan.isValid, false);
  assert.match(negativeLoan.errors.loanAmount, /greater than/i);

  const negativeRate = validateInputs({ loanAmount: 500000, interestRate: -2, loanTenure: 5 });
  assert.equal(negativeRate.isValid, false);
  assert.match(negativeRate.errors.interestRate, /cannot be negative/i);

  const zeroTenure = validateInputs({ loanAmount: 500000, interestRate: 8.5, loanTenure: 0 });
  assert.equal(zeroTenure.isValid, false);
  assert.match(zeroTenure.errors.loanTenure, /greater than 0/i);

  assert.throws(() => calculateEMI(0, 8.5, 5));
  assert.throws(() => calculateEMI(-1000, 8.5, 5));
  assert.throws(() => calculateEMI(500000, -1, 5));
  assert.throws(() => calculateEMI(500000, 8.5, 0));
});

test("Empty and non-numeric inputs produce clear validation messages and prevent NaN/Infinity", () => {
  const emptyAll = validateInputs({ loanAmount: "", interestRate: "   ", loanTenure: "" });
  assert.equal(emptyAll.isValid, false);
  assert.ok(emptyAll.errors.loanAmount.length > 0);
  assert.ok(emptyAll.errors.interestRate.length > 0);
  assert.ok(emptyAll.errors.loanTenure.length > 0);

  assert.throws(() => calculateEMI("", 8.5, 5));
  assert.throws(() => calculateEMI(NaN, 8.5, 5));
  assert.throws(() => calculateEMI(Infinity, 8.5, 5));
});

test("Indian Rupee currency and tenure formatting work correctly", () => {
  assert.equal(formatINR(500000), "₹5,00,000");
  assert.equal(formatINR(10258.27), "₹10,258");
  assert.equal(formatTenureLabel(1), "1 Year (12 Months)");
  assert.equal(formatTenureLabel(5), "5 Years (60 Months)");
});

test("index.html contains all element IDs expected by script.js", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const requiredIds = [
    "emi-form",
    "loan-amount",
    "loan-amount-slider",
    "loan-amount-group",
    "loan-amount-error",
    "interest-rate",
    "interest-rate-slider",
    "interest-rate-group",
    "interest-rate-error",
    "loan-tenure",
    "loan-tenure-slider",
    "loan-tenure-group",
    "loan-tenure-error",
    "reset-btn",
    "tenure-display",
    "validation-banner",
    "monthly-emi",
    "emi-tenure-summary",
    "principal-amount",
    "total-interest",
    "total-payment",
    "principal-bar",
    "interest-bar",
    "principal-percent",
    "interest-percent",
    "breakdown-ratio",
  ];

  for (const id of requiredIds) {
    assert.ok(html.includes(`id="${id}"`), `Missing expected id="${id}" in index.html`);
  }
});

test("Displayed DOM results stay synchronized with calculation logic, sliders, errors, and reset", () => {
  const doc = createMockDocument();
  initCalculator(doc);

  // Initial default state matches calculateEMI(DEFAULTS)
  const defaultCalc = calculateEMI(DEFAULTS.loanAmount, DEFAULTS.interestRate, DEFAULTS.loanTenure);
  assert.equal(doc.getElementById("monthly-emi").textContent, formatINR(defaultCalc.monthlyEmi));
  assert.equal(doc.getElementById("principal-amount").textContent, formatINR(DEFAULTS.loanAmount));
  assert.equal(doc.getElementById("total-payment").textContent, formatINR(defaultCalc.totalPayment));

  // Slider change updates input value and recalculates
  const amountSlider = doc.getElementById("loan-amount-slider");
  amountSlider.value = "1000000";
  amountSlider.dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("loan-amount").value, "1000000");

  const updatedCalc = calculateEMI(1000000, DEFAULTS.interestRate, DEFAULTS.loanTenure);
  assert.equal(doc.getElementById("monthly-emi").textContent, formatINR(updatedCalc.monthlyEmi));
  assert.equal(doc.getElementById("total-payment").textContent, formatINR(updatedCalc.totalPayment));

  // Manual zero-interest input syncs slider and shows zero interest
  const rateInput = doc.getElementById("interest-rate");
  rateInput.value = "0";
  rateInput.dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("interest-rate-slider").value, "0");
  assert.equal(doc.getElementById("total-interest").textContent, "₹0");

  // Empty input shows error and prevents NaN/Infinity display
  const amountInput = doc.getElementById("loan-amount");
  amountInput.value = "";
  amountInput.dispatchEvent({ type: "input" });
  assert.equal(doc.getElementById("monthly-emi").textContent, "--");
  assert.equal(doc.getElementById("validation-banner").hidden, false);
  assert.ok(doc.getElementById("loan-amount-group").classList.contains("has-error"));

  // Reset restores defaults and clears errors
  doc.getElementById("reset-btn").dispatchEvent({ type: "click" });
  assert.equal(doc.getElementById("loan-amount").value, String(DEFAULTS.loanAmount));
  assert.equal(doc.getElementById("interest-rate").value, String(DEFAULTS.interestRate));
  assert.equal(doc.getElementById("loan-tenure").value, String(DEFAULTS.loanTenure));
  assert.equal(doc.getElementById("validation-banner").hidden, true);
  assert.equal(doc.getElementById("monthly-emi").textContent, formatINR(defaultCalc.monthlyEmi));
});
