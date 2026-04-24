export function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function getTimestamp() {
  const now = new Date();
  return now.toLocaleTimeString("en-US", { hour12: false });
}

export function logToUI(message) {
  const logContainer = document.querySelector("#log");
  if (!logContainer) {
    return;
  }

  const line = document.createElement("div");
  line.className = "log-line";
  line.textContent = message;
  logContainer.appendChild(line);
  logContainer.scrollTop = logContainer.scrollHeight;
}

export function clearLog() {
  const logContainer = document.querySelector("#log");
  if (!logContainer) {
    return;
  }

  logContainer.replaceChildren();
}
