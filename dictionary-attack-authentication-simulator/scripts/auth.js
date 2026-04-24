import { getDelayMs, isLockedOut, registerAttempt } from "./defenses.js";

const USER_CREDENTIALS = Object.freeze({
  admin: "admin123",
  analyst: "analyst42",
  sre: "bluebird",
  guest: "pixelPuff",
  auditor: "forestKey"
});

export function isRegisteredUsername(rawUsername) {
  const username = String(rawUsername ?? "").trim();
  if (!username) {
    return false;
  }

  return typeof USER_CREDENTIALS[username] === "string";
}

export function validateLogin(rawUsername, rawPassword) {
  const username = String(rawUsername ?? "").trim();
  const password = String(rawPassword ?? "");

  if (isLockedOut()) {
    registerAttempt(false);
    return {
      success: false,
      reason: "locked"
    };
  }

  const expectedPassword = USER_CREDENTIALS[username];
  const success = typeof expectedPassword === "string" && expectedPassword === password;
  registerAttempt(success);

  return success
    ? { success: true, delayMs: getDelayMs(), username, password }
    : { success: false, delayMs: getDelayMs() };
}
