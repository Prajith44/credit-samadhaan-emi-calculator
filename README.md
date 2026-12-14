# 💳 Credit Samadhaan EMI Calculator

## 📖 Project Overview

The **Credit Samadhaan EMI Calculator** is a clean, responsive, fintech-inspired web application built with vanilla HTML5, CSS3, and JavaScript. It helps users calculate their monthly Equated Monthly Instalment (EMI), total interest payable, and total repayment amount in Indian Rupees (`₹`) with real-time slider synchronization, input validation, and an interactive visual breakdown of principal versus interest.

## ✨ Key Features

- **Synchronized Inputs & Range Sliders:** Adjust **Loan Amount (`₹`)**, **Annual Interest Rate (`%`)**, and **Loan Tenure (`Years`)** via manual numeric entry or range sliders that stay synchronized in real time.
- **Instant & Explicit Recalculation:** Results update automatically as values change, alongside dedicated **Calculate EMI** and **Reset** controls.
- **Zero-Interest Loan Support:** Handles `0%` annual interest loans separately using `Principal / Total Months`.
- **Indian Currency Formatting:** Formats monetary values using `en-IN` locale separators and the `₹` symbol (e.g., `₹5,00,000`).
- **Visual Payment Breakdown:** Displays a proportional progress bar and percentage split between Principal Amount and Total Interest.
- **Input Validation & Error Handling:** Rejects empty, non-numeric, negative interest rate, and `<= 0` loan amount or tenure values with clear field-level error messages while preventing `NaN` or `Infinity` outputs.
- **Responsive Design:** Adapts cleanly across desktop, tablet (`<= 840px`), and mobile (`<= 480px`) screen sizes.

## 🛠️ Technologies Used

- **HTML5** (`index.html`) — Semantic page structure and accessible form controls
- **CSS3** (`style.css`) — Responsive Grid/Flexbox layout, custom slider styling, and fintech color palette
- **Vanilla JavaScript (ES6+)** (`script.js`) — EMI calculation logic, input validation, currency formatting, and DOM state synchronization
- **Node.js Built-in Test Runner** (`tests/emi.test.js`) — Zero-dependency unit and mocked DOM integration tests using `node:test` and `node:assert/strict`

## 📸 Application Screenshots

![Credit Samadhaan EMI Calculator Desktop View](./assets/emi-calculator.png)

## 📐 EMI Calculation Formula

For interest-bearing loans (`r > 0`), the calculator uses the standard reducing-balance EMI formula:

```text
EMI = P × r × (1 + r)^n / ((1 + r)^n - 1)
```

Where:
- `P` = Principal loan amount (`₹`)
- `r` = Monthly interest rate (`Annual Interest Rate / 12 / 100`)
- `n` = Total number of monthly instalments (`Loan Tenure in Years × 12`)

For **zero-interest loans** (`r = 0`):

```text
EMI = P / n
```

Derived totals:
- **Total Payment** = `EMI × n`
- **Total Interest Payable** = `Total Payment - P`

## 📁 Project Structure

```text
emi-calculator/
├── assets/
│   └── emi-calculator.png   # Verified desktop UI screenshot
├── tests/
│   └── emi.test.js          # Unit and DOM integration tests
├── .gitignore               # Excluded temporary and editor files
├── index.html               # Semantic HTML5 structure
├── style.css                # Responsive fintech CSS3 styles
├── script.js                # EMI calculation, validation, and UI sync logic
└── README.md                # Project documentation
```

## 🚀 Getting Started

### Prerequisites

- Any modern web browser (Chrome, Edge, Firefox, or Safari)
- *(Optional, for running automated tests or a local HTTP server)* [Node.js](https://nodejs.org/) v18+ or [Python](https://www.python.org/) 3

### Installation

Clone the repository:

```bash
git clone https://github.com/Prajith44/credit-samadhaan-emi-calculator.git
cd credit-samadhaan-emi-calculator
```

No external packages or build tools are required.

## ▶️ How to Run the Application

### Option 1: Open directly in a browser
Open `index.html` directly in your preferred web browser.

### Option 2: Serve over a local HTTP server
Using Python:

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8000` in your browser.

## 🧪 Testing and Validation

Run the automated test suite using Node.js:

```bash
node tests/emi.test.js
```

The test suite (`9` tests) verifies:
- Standard reducing-balance EMI calculation accuracy
- Zero-interest loan calculation (`P / n`)
- Whole and fractional loan tenures (`1`, `20`, `0.5` years)
- Decimal interest rates (`7.35%`)
- Validation for `<= 0` loan amounts/tenures, negative interest rates, and empty/non-numeric inputs
- Indian Rupee (`en-IN`) currency and tenure label formatting
- Consistency between `index.html` element IDs, slider/input synchronization, error states, and `Reset` behavior

## 🔮 Future Improvements

- **Amortization Schedule:** Add a month-by-month or year-by-year principal and interest repayment table.
- **Prepayment Simulation:** Allow users to model extra monthly or lump-sum prepayments and view interest saved.
- **Loan Comparison Mode:** Support comparing two loan offers side by side.
- **Dark Mode Toggle:** Add an optional theme switcher while keeping the clean fintech baseline.

## 👤 Author Information

- **GitHub:** [Prajith44](https://github.com/Prajith44)
- **Repository:** [credit-samadhaan-emi-calculator](https://github.com/Prajith44/credit-samadhaan-emi-calculator)
