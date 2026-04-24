const defenseState = {
  failedAttempts: 0,
  lockoutThreshold: 5,
  lockoutEnabled: false,
  lockoutUntil: 0,
  lockoutDurationMs: 10_000,
  baseDelayMs: 220
};

export function registerAttempt(success) {
  if (success) {
    defenseState.failedAttempts = 0;
    return;
  }

  defenseState.failedAttempts += 1;

  if (
    defenseState.lockoutEnabled &&
    defenseState.failedAttempts >= defenseState.lockoutThreshold
  ) {
    defenseState.lockoutUntil = Date.now() + defenseState.lockoutDurationMs;
  }
}

export function isLockedOut() {
  return Date.now() < defenseState.lockoutUntil;
}

export function getDelayMs() {
  const progressiveDelay = defenseState.failedAttempts * 80;
  return defenseState.baseDelayMs + progressiveDelay;
}

export function getDefenseStatus() {
  return {
    failedAttempts: defenseState.failedAttempts,
    lockoutEnabled: defenseState.lockoutEnabled,
    lockoutThreshold: defenseState.lockoutThreshold,
    lockoutDurationMs: defenseState.lockoutDurationMs,
    baseDelayMs: defenseState.baseDelayMs,
    lockedOut: isLockedOut(),
    lockoutUntil: defenseState.lockoutUntil
  };
}

export function resetSimulationSession() {
  defenseState.failedAttempts = 0;
  defenseState.lockoutUntil = 0;
}

export function configureDefenses(config = {}) {
  if (typeof config.lockoutEnabled === "boolean") {
    defenseState.lockoutEnabled = config.lockoutEnabled;
  }

  if (typeof config.lockoutThreshold === "number" && config.lockoutThreshold > 0) {
    defenseState.lockoutThreshold = config.lockoutThreshold;
  }

  if (typeof config.lockoutDurationMs === "number" && config.lockoutDurationMs >= 0) {
    defenseState.lockoutDurationMs = config.lockoutDurationMs;
  }

  if (typeof config.baseDelayMs === "number" && config.baseDelayMs >= 0) {
    defenseState.baseDelayMs = config.baseDelayMs;
  }
}
