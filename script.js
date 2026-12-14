"use strict";

const DEFAULTS = Object.freeze({
  loanAmount: 500000,
  interestRate: 8.5,
  loanTenure: 5,
});

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/**
 * Parses a raw string or number input into a finite number, or returns an error reason.
 * @param {string|number|null|undefined} rawValue
 * @returns {{ value: number|null, errorType: "empty"|"invalid"|null }}
 */
function parseNumericInput(rawValue) {
  if (rawValue === null || rawValue === undefined) {
    return { value: null, errorType: "empty" };
  }

  const normalized = String(rawValue).trim();
  if (normalized === "") {
    return { value: null, errorType: "empty" };
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return { value: null, errorType: "invalid" };
  }

  return { value: parsed, errorType: null };
}

/**
 * Validates loan calculator inputs.
 * @param {{ loanAmount: string|number, interestRate: string|number, loanTenure: string|number }} rawInputs
 * @returns {{ isValid: boolean, errors: { loanAmount: string, interestRate: string, loanTenure: string }, values: { loanAmount: number|null, interestRate: number|null, loanTenure: number|null } }}
 */
function validateInputs(rawInputs) {
  const errors = {
    loanAmount: "",
    interestRate: "",
    loanTenure: "",
  };

  const amountParsed = parseNumericInput(rawInputs.loanAmount);
  const rateParsed = parseNumericInput(rawInputs.interestRate);
  const tenureParsed = parseNumericInput(rawInputs.loanTenure);

  if (amountParsed.errorType === "empty") {
    errors.loanAmount = "Please enter a loan amount.";
  } else if (amountParsed.errorType === "invalid" || amountParsed.value <= 0) {
    errors.loanAmount = "Loan amount must be greater than ₹0.";
  }

  if (rateParsed.errorType === "empty") {
    errors.interestRate = "Please enter an annual interest rate.";
  } else if (rateParsed.errorType === "invalid") {
    errors.interestRate = "Please enter a valid interest rate.";
  } else if (rateParsed.value < 0) {
    errors.interestRate = "Interest rate cannot be negative.";
  }

  if (tenureParsed.errorType === "empty") {
    errors.loanTenure = "Please enter a loan tenure in years.";
  } else if (tenureParsed.errorType === "invalid" || tenureParsed.value <= 0) {
    errors.loanTenure = "Loan tenure must be greater than 0 years.";
  }

  const isValid = !errors.loanAmount && !errors.interestRate && !errors.loanTenure;

  return {
    isValid,
    errors,
    values: {
      loanAmount: amountParsed.value,
      interestRate: rateParsed.value,
      loanTenure: tenureParsed.value,
    },
  };
}

/**
 * Calculates Monthly EMI, Total Interest Payable, and Total Repayment Amount.
 * Standard reducing-balance formula:
 *   EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
 * Zero-interest loan formula:
 *   EMI = P / n
 *
 * @param {number} principal
 * @param {number} annualRate
 * @param {number} tenureYears
 * @returns {{
 *   principal: number,
 *   annualRate: number,
 *   tenureYears: number,
 *   totalMonths: number,
 *   monthlyEmi: number,
 *   totalInterest: number,
 *   totalPayment: number,
 *   principalPercentage: number,
 *   interestPercentage: number
 * }}
 */
function calculateEMI(principal, annualRate, tenureYears) {
  const validation = validateInputs({
    loanAmount: principal,
    interestRate: annualRate,
    loanTenure: tenureYears,
  });

  if (!validation.isValid) {
    const firstError =
      validation.errors.loanAmount ||
      validation.errors.interestRate ||
      validation.errors.loanTenure;
    throw new Error(firstError);
  }

  const p = validation.values.loanAmount;
  const r = validation.values.interestRate / 12 / 100;
  const n = validation.values.loanTenure * 12;

  let monthlyEmi;
  if (r === 0) {
    monthlyEmi = p / n;
  } else {
    const compoundFactor = Math.pow(1 + r, n);
    if (!Number.isFinite(compoundFactor) || compoundFactor === 1) {
      throw new Error("Unable to calculate EMI for the provided values.");
    }
    monthlyEmi = (p * r * compoundFactor) / (compoundFactor - 1);
  }

  const totalPayment = monthlyEmi * n;
  const totalInterest = Math.max(0, totalPayment - p);

  if (
    !Number.isFinite(monthlyEmi) ||
    !Number.isFinite(totalPayment) ||
    !Number.isFinite(totalInterest)
  ) {
    throw new Error("Calculation exceeded numeric limits. Please enter smaller values.");
  }

  const principalPercentage = totalPayment > 0 ? (p / totalPayment) * 100 : 100;
  const interestPercentage = totalPayment > 0 ? (totalInterest / totalPayment) * 100 : 0;

  return {
    principal: p,
    annualRate: validation.values.interestRate,
    tenureYears: validation.values.loanTenure,
    totalMonths: n,
    monthlyEmi,
    totalInterest,
    totalPayment,
    principalPercentage,
    interestPercentage,
  };
}

/**
 * Formats a numeric amount in Indian Rupee currency format.
 * @param {number} amount
 * @returns {string}
 */
function formatINR(amount) {
  if (!Number.isFinite(amount)) {
    return "₹0";
  }
  return inrFormatter.format(Math.round(amount));
}

/**
 * Formats the loan tenure badge label in years and months.
 * @param {number} years
 * @returns {string}
 */
function formatTenureLabel(years) {
  if (!Number.isFinite(years) || years <= 0) {
    return "--";
  }
  const months = Math.round(years * 12);
  const yearUnit = years === 1 ? "Year" : "Years";
  const monthUnit = months === 1 ? "Month" : "Months";
  return `${years} ${yearUnit} (${months} ${monthUnit})`;
}

/**
 * Updates the slider track fill CSS variable to match its current value.
 * @param {HTMLInputElement} slider
 */
function updateSliderFill(slider) {
  const min = Number(slider.min);
  const max = Number(slider.max);
  const val = Number(slider.value);
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min || !Number.isFinite(val)) {
    return;
  }
  const pct = Math.min(100, Math.max(0, ((val - min) / (max - min)) * 100));
  if (slider.style && typeof slider.style.setProperty === "function") {
    slider.style.setProperty("--slider-progress", `${pct}%`);
  }
}

/**
 * Clamps a numeric value to a range slider's bounds and syncs the slider position.
 * @param {HTMLInputElement} slider
 * @param {number|null} numericValue
 */
function syncSliderFromInput(slider, numericValue) {
  if (numericValue === null || !Number.isFinite(numericValue)) {
    return;
  }
  const min = Number(slider.min);
  const max = Number(slider.max);
  const clamped = Math.min(max, Math.max(min, numericValue));
  slider.value = String(clamped);
  updateSliderFill(slider);
}

/**
 * Initializes the EMI Calculator DOM bindings and event listeners.
 * @param {Document} doc
 */
function initCalculator(doc = document) {
  const form = doc.getElementById("emi-form");
  if (!form) {
    return null;
  }

  const fields = {
    loanAmount: {
      input: doc.getElementById("loan-amount"),
      slider: doc.getElementById("loan-amount-slider"),
      group: doc.getElementById("loan-amount-group"),
      error: doc.getElementById("loan-amount-error"),
    },
    interestRate: {
      input: doc.getElementById("interest-rate"),
      slider: doc.getElementById("interest-rate-slider"),
      group: doc.getElementById("interest-rate-group"),
      error: doc.getElementById("interest-rate-error"),
    },
    loanTenure: {
      input: doc.getElementById("loan-tenure"),
      slider: doc.getElementById("loan-tenure-slider"),
      group: doc.getElementById("loan-tenure-group"),
      error: doc.getElementById("loan-tenure-error"),
    },
  };

  const resetBtn = doc.getElementById("reset-btn");
  const tenureDisplay = doc.getElementById("tenure-display");
  const resultsSection = doc.querySelector(".results-section");
  const validationBanner = doc.getElementById("validation-banner");

  const monthlyEmiEl = doc.getElementById("monthly-emi");
  const emiTenureSummaryEl = doc.getElementById("emi-tenure-summary");
  const principalAmountEl = doc.getElementById("principal-amount");
  const totalInterestEl = doc.getElementById("total-interest");
  const totalPaymentEl = doc.getElementById("total-payment");
  const principalBarEl = doc.getElementById("principal-bar");
  const interestBarEl = doc.getElementById("interest-bar");
  const principalPercentEl = doc.getElementById("principal-percent");
  const interestPercentEl = doc.getElementById("interest-percent");
  const breakdownRatioEl = doc.getElementById("breakdown-ratio");

  function renderFieldErrors(errors) {
    Object.keys(fields).forEach((key) => {
      const message = errors[key] || "";
      const { group, error, input } = fields[key];
      error.textContent = message;
      if (message) {
        group.classList.add("has-error");
        input.setAttribute("aria-invalid", "true");
      } else {
        group.classList.remove("has-error");
        input.removeAttribute("aria-invalid");
      }
    });
  }

  function renderInvalidResults(bannerMessage) {
    if (resultsSection) {
      resultsSection.classList.add("is-invalid");
    }
    if (validationBanner) {
      validationBanner.textContent =
        bannerMessage || "Please correct the highlighted fields to view your EMI breakdown.";
      validationBanner.hidden = false;
    }

    monthlyEmiEl.textContent = "--";
    emiTenureSummaryEl.textContent = "Enter valid loan details";
    principalAmountEl.textContent = "--";
    totalInterestEl.textContent = "--";
    totalPaymentEl.textContent = "--";
    principalPercentEl.textContent = "0%";
    interestPercentEl.textContent = "0%";
    breakdownRatioEl.textContent = "--";
    principalBarEl.style.width = "0%";
    interestBarEl.style.width = "0%";
  }

  function renderValidResults(result) {
    if (resultsSection) {
      resultsSection.classList.remove("is-invalid");
    }
    if (validationBanner) {
      validationBanner.hidden = true;
    }

    const roundedTotal = Math.round(result.totalPayment);
    const roundedPrincipal = Math.round(result.principal);
    const roundedInterest =
      result.totalInterest === 0 ? 0 : Math.max(0, roundedTotal - roundedPrincipal);

    const roundedMonths = Math.round(result.totalMonths);
    const monthLabel = roundedMonths === 1 ? "monthly instalment" : "monthly instalments";

    monthlyEmiEl.textContent = formatINR(result.monthlyEmi);
    emiTenureSummaryEl.textContent = `For ${roundedMonths} ${monthLabel}`;
    principalAmountEl.textContent = formatINR(roundedPrincipal);
    totalInterestEl.textContent = formatINR(roundedInterest);
    totalPaymentEl.textContent = formatINR(roundedTotal);

    const principalPctText = `${result.principalPercentage.toFixed(1)}%`;
    const interestPctText = `${result.interestPercentage.toFixed(1)}%`;

    principalPercentEl.textContent = principalPctText;
    interestPercentEl.textContent = interestPctText;
    breakdownRatioEl.textContent = `${principalPctText} Principal / ${interestPctText} Interest`;
    principalBarEl.style.width = `${result.principalPercentage.toFixed(2)}%`;
    interestBarEl.style.width = `${result.interestPercentage.toFixed(2)}%`;
  }

  function updateCalculator() {
    const rawInputs = {
      loanAmount: fields.loanAmount.input.value,
      interestRate: fields.interestRate.input.value,
      loanTenure: fields.loanTenure.input.value,
    };

    const validation = validateInputs(rawInputs);
    renderFieldErrors(validation.errors);

    tenureDisplay.textContent = validation.errors.loanTenure
      ? "--"
      : formatTenureLabel(validation.values.loanTenure);

    if (!validation.isValid) {
      renderInvalidResults();
      return;
    }

    try {
      const result = calculateEMI(
        validation.values.loanAmount,
        validation.values.interestRate,
        validation.values.loanTenure
      );
      renderValidResults(result);
    } catch (error) {
      renderInvalidResults(error.message);
    }
  }

  // Bind input <-> slider synchronization
  Object.keys(fields).forEach((key) => {
    const { input, slider } = fields[key];

    input.addEventListener("input", () => {
      const parsed = parseNumericInput(input.value);
      syncSliderFromInput(slider, parsed.value);
      updateCalculator();
    });

    slider.addEventListener("input", () => {
      input.value = slider.value;
      updateSliderFill(slider);
      updateCalculator();
    });

    updateSliderFill(slider);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    updateCalculator();

    const firstInvalidKey = Object.keys(fields).find((key) =>
      fields[key].group.classList.contains("has-error")
    );
    if (firstInvalidKey && typeof fields[firstInvalidKey].input.focus === "function") {
      fields[firstInvalidKey].input.focus();
    }
  });

  resetBtn.addEventListener("click", () => {
    fields.loanAmount.input.value = String(DEFAULTS.loanAmount);
    fields.interestRate.input.value = String(DEFAULTS.interestRate);
    fields.loanTenure.input.value = String(DEFAULTS.loanTenure);

    Object.keys(fields).forEach((key) => {
      syncSliderFromInput(fields[key].slider, DEFAULTS[key]);
    });

    updateCalculator();
  });

  // Perform initial calculation on load
  updateCalculator();

  return { updateCalculator };
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    initCalculator(document);
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    DEFAULTS,
    parseNumericInput,
    validateInputs,
    calculateEMI,
    formatINR,
    formatTenureLabel,
    initCalculator,
  };
}
