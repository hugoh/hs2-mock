const { strict } = require("./strict.js");

/**
 * Nothing runs: a started task is recorded in `ctl.tasks`, and the test ends it
 * with `finish()`, or answers each one with `ctl.respondToTasks()`.
 */
function createTask() {
  const tasks = [];
  let respond = () => undefined;

  function record(launchPath, args, environment, onFinish) {
    let running = true;
    const entry = {
      launchPath,
      args,
      environment,
      inputClosed: false,
      terminated: false,
      waited: false,
      get running() {
        return running;
      },
      finish({ stdout = [], exitCode = 0, reason = "exit", error } = {}) {
        if (!running) return;
        running = false;
        onFinish([stdout].flat().filter(Boolean), exitCode, reason, error);
      },
    };
    return entry;
  }

  function launch(entry) {
    tasks.push(entry);
    const result = respond(entry);
    if (result) queueMicrotask(() => entry.finish(result));
  }

  const module = {
    create(launchPath, args, onTermination, environment, onOutput) {
      let entry = null;
      const task = strict("HSTask", {
        get isRunning() {
          return entry?.running ?? false;
        },
        start() {
          if (entry) return task;
          entry = record(
            launchPath,
            args,
            environment,
            (chunks, code, reason, error) => {
              for (const chunk of chunks) onOutput?.("stdout", chunk);
              const failure = error === undefined ? [] : [error];
              onTermination?.(code, reason, ...failure);
            },
          );
          entry.task = task;
          launch(entry);
          return task;
        },
        terminate() {
          if (entry) entry.terminated = true;
        },
        waitUntilExit() {
          if (entry) entry.waited = true;
        },
        closeInput() {
          if (entry) entry.inputClosed = true;
        },
      });
      return task;
    },
    runAsync(launchPath, args) {
      return new Promise((resolve, reject) => {
        launch(
          record(launchPath, args, null, (chunks, exitCode) => {
            const stdout = chunks.join("");
            if (exitCode === 0) resolve({ exitCode, stdout, stderr: "" });
            else {
              const error = new Error(`${launchPath} exited with ${exitCode}`);
              reject(Object.assign(error, { exitCode }));
            }
          }),
        );
      });
    },
  };

  const respondToTasks = (handler) => {
    respond = handler;
  };
  return { module, ctl: { tasks, respondToTasks } };
}

module.exports = { createTask };
