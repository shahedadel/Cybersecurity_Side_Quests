import { isRegisteredUsername, validateLogin } from "./auth.js";
import { runDictionaryAttack } from "./attack.js";
import { configureDefenses, getDefenseStatus, resetSimulationSession } from "./defenses.js";
import { clearLog, getTimestamp, logToUI } from "./utils.js";

const usernameInput = document.querySelector("#username");
const passwordInput = document.querySelector("#password");
const loginBtn = document.querySelector("#loginBtn");
const attackBtn = document.querySelector("#attackBtn");
const statusOutput = document.querySelector("#status");
const lockoutEnabledInput = document.querySelector("#lockoutEnabled");
const lockoutThresholdInput = document.querySelector("#lockoutThreshold");
const baseDelayMsInput = document.querySelector("#baseDelayMs");
const metricAttempts = document.querySelector("#metricAttempts");
const metricDuration = document.querySelector("#metricDuration");
const metricRate = document.querySelector("#metricRate");
const metricOutcome = document.querySelector("#metricOutcome");
const reportOutput = document.querySelector("#report");
const effectLayer = document.querySelector("#effectLayer");
const pauseAttackBtn = document.querySelector("#pauseAttackBtn");
const stopAttackBtn = document.querySelector("#stopAttackBtn");
const resetSessionBtn = document.querySelector("#resetSessionBtn");
const clearLogBtn = document.querySelector("#clearLogBtn");

let attackRunning = false;
let attackPaused = false;
let attackAborted = false;

function setStatus(message, type) {
  statusOutput.textContent = message;
  statusOutput.classList.remove("ok", "fail");

  if (type === "ok") {
    statusOutput.classList.add("ok");
  }

  if (type === "fail") {
    statusOutput.classList.add("fail");
  }
}

function updateMetrics({
  attempts = 0,
  durationMs = 0,
  success = null,
  outcomeLabel = null
} = {}) {
  const durationSeconds = durationMs / 1000;
  const attemptsPerSecond = durationSeconds > 0 ? attempts / durationSeconds : 0;

  metricAttempts.textContent = String(attempts);
  metricDuration.textContent = `${durationSeconds.toFixed(2)}s`;
  metricRate.textContent = attemptsPerSecond.toFixed(2);
  metricOutcome.textContent =
    outcomeLabel ??
    (success === null ? "Idle" : success ? "Compromised" : "Defended");
}

function createPostAttackReport(result) {
  if (result.reason === "aborted") {
    const rate = result.durationMs > 0 ? result.attempts / (result.durationMs / 1000) : 0;
    reportOutput.textContent = [
      "Outcome: Attack stopped by operator",
      `Attempts executed before stop: ${result.attempts}`,
      `Elapsed time: ${(result.durationMs / 1000).toFixed(2)}s`,
      `Attempt velocity: ${rate.toFixed(2)} attempts/sec`,
      "",
      "Tip: Use Pause to inspect the log, then Resume or Stop when you are done."
    ].join("\n");
    return;
  }

  const defenseState = getDefenseStatus();
  const rate = result.durationMs > 0 ? result.attempts / (result.durationMs / 1000) : 0;
  const recommendations = [];

  if (result.reason === "user_not_found") {
    recommendations.push(
      "- Verify the target username exists in the registered username list before running an attack."
    );
    recommendations.push(
      "- Keep username validation strict to prevent accidental scans against unintended accounts."
    );
  } else if (result.success) {
    recommendations.push(
      "- Rotate the compromised password immediately and revoke active sessions for that user."
    );
    recommendations.push(
      "- Require MFA for this account tier to reduce single-factor compromise risk."
    );
    recommendations.push(
      "- Remove weak credential patterns from dictionaries by enforcing stronger password policy checks."
    );
    recommendations.push(
      defenseState.lockoutEnabled
        ? "- Tighten lockout sensitivity or add IP/device-based escalation since compromise still occurred."
        : "- Enable lockout protection and progressive delays to reduce successful brute-force windows."
    );
  } else {
    recommendations.push(
      "- Keep monitoring for repeated credential-stuffing patterns across usernames and source fingerprints."
    );
    recommendations.push(
      defenseState.lockoutEnabled
        ? "- Current lockout is helping; tune threshold and duration to balance security with user friction."
        : "- Consider enabling lockout to strengthen resilience against higher-volume attacks."
    );
    recommendations.push(
      "- Add randomized delay jitter and alerting for sustained failed-attempt bursts."
    );
    recommendations.push(
      "- Continue enforcing MFA and periodic password hygiene audits to preserve this defensive posture."
    );
  }

  const lines = [
    `Outcome: ${result.success ? "Credentials discovered" : "No credentials discovered"}`,
    `Total attempts executed: ${result.attempts} of ${result.totalCombinations}`,
    `Elapsed time: ${(result.durationMs / 1000).toFixed(2)}s`,
    `Attempt velocity: ${rate.toFixed(2)} attempts/sec`,
    result.success
      ? `Compromised credentials: ${result.username}:${result.password}`
      : "Compromised credentials: none",
    "",
    "Recommendations:",
    ...recommendations
  ];

  reportOutput.textContent = lines.join("\n");
}

function renderSuccessConfetti() {
  const petals = ["🌸", "🌺", "🌼", "💮"];
  for (let i = 0; i < 26; i += 1) {
    const petal = document.createElement("span");
    petal.className = "petal";
    petal.textContent = petals[i % petals.length];
    petal.style.left = `${Math.random() * 100}%`;
    petal.style.animationDuration = `${2 + Math.random() * 1.5}s`;
    petal.style.transform = `translateY(0) rotate(${Math.random() * 140}deg)`;
    effectLayer.appendChild(petal);
    setTimeout(() => petal.remove(), 4000);
  }
}

function renderFailurePulse() {
  const pulse = document.createElement("div");
  pulse.className = "fail-pulse";
  effectLayer.appendChild(pulse);
  setTimeout(() => pulse.remove(), 800);
}

function applyDefenseSettings() {
  configureDefenses({
    lockoutEnabled: lockoutEnabledInput.checked,
    lockoutThreshold: Number(lockoutThresholdInput.value),
    baseDelayMs: Number(baseDelayMsInput.value)
  });

  const defenseState = getDefenseStatus();
  logToUI(
    `[${getTimestamp()}] Defense config updated: lockout=${
      defenseState.lockoutEnabled ? "on" : "off"
    }, threshold=${defenseState.lockoutThreshold}, baseDelay=${defenseState.baseDelayMs}ms`
  );
}

function handleManualLogin() {
  const username = usernameInput.value.trim();
  const password = passwordInput.value;
  const result = validateLogin(username, password);

  if (result.success) {
    setStatus("Login successful.", "ok");
    logToUI(`[${getTimestamp()}] Manual login for "${username}" succeeded.`);
    return;
  }

  setStatus("Login failed.", "fail");
  logToUI(`[${getTimestamp()}] Manual login for "${username || "unknown"}" failed.`);
}

function handlePauseAttack() {
  if (!attackRunning) {
    return;
  }

  attackPaused = !attackPaused;
  pauseAttackBtn.textContent = attackPaused ? "Resume" : "Pause";
  logToUI(
    `[${getTimestamp()}] Attack ${attackPaused ? "paused" : "resumed"}.`
  );
}

function handleStopAttack() {
  if (!attackRunning) {
    return;
  }

  attackAborted = true;
  attackPaused = false;
  logToUI(`[${getTimestamp()}] Stop requested — halting attack after the current step.`);
}

function handleResetSession() {
  resetSimulationSession();
  logToUI(
    `[${getTimestamp()}] Session reset: failed-attempt counter cleared and lockout cleared.`
  );
}

function handleClearLog() {
  clearLog();
  logToUI(`[${getTimestamp()}] Log cleared.`);
}

async function handleAttack() {
  const username = usernameInput.value.trim();
  if (!isRegisteredUsername(username)) {
    setStatus("Username not found.", "fail");
    logToUI(
      `[${getTimestamp()}] Attack not started: username not found (enter a registered username from the dictionary).`
    );
    return;
  }

  attackAborted = false;
  attackPaused = false;
  attackRunning = true;
  attackBtn.disabled = true;
  loginBtn.disabled = true;
  pauseAttackBtn.disabled = false;
  stopAttackBtn.disabled = false;
  pauseAttackBtn.textContent = "Pause";

  setStatus("Dictionary attack running...", "fail");
  reportOutput.textContent = "Attack in progress... collecting simulation metrics.";

  try {
    const result = await runDictionaryAttack(username, {
      isPaused: () => attackPaused,
      isAborted: () => attackAborted
    });

    if (result.reason === "aborted") {
      updateMetrics({
        attempts: result.attempts,
        durationMs: result.durationMs,
        success: false,
        outcomeLabel: "Stopped"
      });
      createPostAttackReport(result);
      setStatus("Attack stopped.", "fail");
      return;
    }

    updateMetrics(result);
    createPostAttackReport(result);

    if (result.success) {
      setStatus(
        `Attack succeeded: ${result.username}:${result.password} found.`,
        "ok"
      );
      renderSuccessConfetti();
    } else {
      setStatus("Attack finished: credentials not found in dictionaries.", "fail");
      renderFailurePulse();
    }
  } finally {
    attackRunning = false;
    attackPaused = false;
    attackAborted = false;
    pauseAttackBtn.disabled = true;
    stopAttackBtn.disabled = true;
    pauseAttackBtn.textContent = "Pause";
    attackBtn.disabled = false;
    loginBtn.disabled = false;
  }
}

loginBtn.addEventListener("click", handleManualLogin);
attackBtn.addEventListener("click", handleAttack);
pauseAttackBtn.addEventListener("click", handlePauseAttack);
stopAttackBtn.addEventListener("click", handleStopAttack);
resetSessionBtn.addEventListener("click", handleResetSession);
clearLogBtn.addEventListener("click", handleClearLog);
lockoutEnabledInput.addEventListener("change", applyDefenseSettings);
lockoutThresholdInput.addEventListener("change", applyDefenseSettings);
baseDelayMsInput.addEventListener("change", applyDefenseSettings);

updateMetrics();
applyDefenseSettings();
logToUI(`[${getTimestamp()}] Simulator ready.`);
