const calculator = document.querySelector(".calculator");
const expression = document.querySelector("#expression");
const value = document.querySelector("#value");
const announcement = document.querySelector("#announcement");

const operations = {
  "+": { symbol: "+", spoken: "plus", calculate: (left, right) => left + right },
  "-": { symbol: "−", spoken: "minus", calculate: (left, right) => left - right },
  "*": { symbol: "×", spoken: "times", calculate: (left, right) => left * right },
  "/": { symbol: "÷", spoken: "divided by", calculate: (left, right) => left / right },
};

// Keep numbers short enough for the large display, including division results.
const maxDigits = 12;
let entry = "0";
let pending = null;
let waitingForNumber = false;
let completedExpression = "";
let error = "";

function displayNumber(number) {
  return number.replaceAll("-", "−");
}

function render(message) {
  const shown = displayNumber(entry);
  let draft = shown;
  if (pending) {
    draft = `${displayNumber(pending.left)} ${pending.operation.symbol}`;
    if (!waitingForNumber) draft += ` ${shown}`;
  }

  expression.textContent = error || completedExpression || draft;
  value.textContent = completedExpression ? shown : "";
  value.style.setProperty("--value-length", shown.length);
  announcement.textContent = message ?? (error || entry);
}

function reset() {
  entry = "0";
  pending = null;
  waitingForNumber = false;
  completedExpression = "";
  error = "";
}

function enterNumber(key) {
  if (error || completedExpression) reset();
  if (waitingForNumber) {
    entry = "0";
    waitingForNumber = false;
  }

  if (key === ".") {
    if (entry.includes(".")) return;
    entry += ".";
  } else {
    if (entry.replace(".", "").length >= maxDigits) return;
    entry = entry === "0" ? key : entry + key;
  }
  render();
}

function resolvePending() {
  const { left, operation } = pending;
  const right = entry;
  const result = operation.calculate(Number(left), Number(right));

  pending = null;
  if (operation === operations["/"] && Number(right) === 0) {
    error = "Cannot divide by zero";
  } else if (!Number.isFinite(result)) {
    error = "Number too large";
  } else {
    const rounded = Number.isSafeInteger(result) ? result : Number(result.toPrecision(maxDigits));
    entry = String(rounded);
    completedExpression = `${displayNumber(left)} ${operation.symbol} ${displayNumber(right)} =`;
  }
  return error || `${left} ${operation.spoken} ${right} equals ${entry}`;
}

function selectOperation(operation) {
  if (error) return;
  if (pending && !waitingForNumber) {
    const message = resolvePending();
    if (error) {
      render(message);
      return;
    }
  }

  pending = { left: entry, operation };
  waitingForNumber = true;
  completedExpression = "";
  render(`${entry} ${operation.spoken}`);
}

function press(key) {
  if (/^[0-9.]$/.test(key)) {
    enterNumber(key);
  } else if (Object.hasOwn(operations, key)) {
    selectOperation(operations[key]);
  } else if (key === "=" && pending && !waitingForNumber) {
    render(resolvePending());
  } else if (key === "clear") {
    reset();
    render("Cleared. 0");
  } else if (key === "backspace" && !error && !completedExpression && !waitingForNumber) {
    entry = entry.slice(0, -1) || "0";
    render();
  }
}

calculator.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-key]");
  if (button) press(button.dataset.key);
});

document.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;

  let key = event.key;
  if (key === "Enter") {
    // Let Enter and Space activate a focused button through native button behavior.
    if (event.target instanceof HTMLButtonElement) return;
    key = "=";
  } else if (key === "Escape") {
    key = "clear";
  } else if (key === "Backspace") {
    key = "backspace";
  }

  if (/^[0-9.+*/=\-]$/.test(key) || key === "clear" || key === "backspace") {
    event.preventDefault();
    press(key);
  }
});
