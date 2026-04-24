import { PASSWORD_LIST } from "../data/passwords.js";
import { isRegisteredUsername, validateLogin } from "./auth.js";
import { resetSimulationSession } from "./defenses.js";
import { sleep, getTimestamp, logToUI } from "./utils.js";

async function waitWhilePaused(controls) {
  const { isPaused, isAborted } = controls;
  while (typeof isPaused === "function" && isPaused()) {
    if (typeof isAborted === "function" && isAborted()) {
      return true;
    }

    await sleep(120);
  }

  return typeof isAborted === "function" && isAborted();
}

export async function runDictionaryAttack(seedUsername = "", controls = {}) {
  const trimmedSeed = String(seedUsername ?? "").trim();
  if (!isRegisteredUsername(trimmedSeed)) {
    return {
      success: false,
      username: null,
      password: null,
      attempts: 0,
      totalCombinations: 0,
      durationMs: 0,
      reason: "user_not_found"
    };
  }

  resetSimulationSession();
  const startedAt = performance.now();
  const candidateUsernames = [trimmedSeed];
  const totalCombinations = candidateUsernames.length * PASSWORD_LIST.length;

  logToUI(
    `[${getTimestamp()}] Starting dictionary attack (session reset: failed-attempt and lockout counters cleared)...`
  );
  logToUI(
    `[${getTimestamp()}] Target user "${trimmedSeed}": ${PASSWORD_LIST.length} password candidates.`
  );

  let attemptNumber = 0;

  for (const username of candidateUsernames) {
    for (const password of PASSWORD_LIST) {
      if (await waitWhilePaused(controls)) {
        logToUI(`[${getTimestamp()}] Attack stopped by user.`);
        return {
          success: false,
          reason: "aborted",
          username: null,
          password: null,
          attempts: attemptNumber,
          totalCombinations,
          durationMs: performance.now() - startedAt
        };
      }

      attemptNumber += 1;
      const result = validateLogin(username, password);
      const marker = result.success ? "✅" : "❌";
      if (result.reason === "locked") {
        logToUI(
          `[${getTimestamp()}] Attempt ${attemptNumber} -> ${username}:${password} ⛔ (account locked; attempts blocked until lockout expires — increase threshold or disable lockout for this demo)`
        );
        await sleep(result.delayMs ?? 250);
        continue;
      }

      logToUI(
        `[${getTimestamp()}] Attempt ${attemptNumber} -> ${username}:${password} ${marker}`
      );

      if (result.success) {
        logToUI(
          `[${getTimestamp()}] Attack complete: credentials discovered (${username}:${password})`
        );
        return {
          success: true,
          username,
          password,
          attempts: attemptNumber,
          totalCombinations,
          durationMs: performance.now() - startedAt
        };
      }

      await sleep(result.delayMs ?? 250);

      if (await waitWhilePaused(controls)) {
        logToUI(`[${getTimestamp()}] Attack stopped by user.`);
        return {
          success: false,
          reason: "aborted",
          username: null,
          password: null,
          attempts: attemptNumber,
          totalCombinations,
          durationMs: performance.now() - startedAt
        };
      }
    }
  }

  logToUI(`[${getTimestamp()}] Attack failed: no credential match found.`);
  return {
    success: false,
    username: null,
    password: null,
    attempts: attemptNumber,
    totalCombinations,
    durationMs: performance.now() - startedAt
  };
}
