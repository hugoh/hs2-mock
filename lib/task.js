const { strict } = require("./strict.js");

function stream(onOutput, chunks, stderr) {
  for (const chunk of chunks) onOutput?.("stdout", chunk);
  if (stderr) onOutput?.("stderr", stderr);
}

/**
 * Nothing runs: a started task is recorded in `ctl.tasks`, and the test ends it
 * with `finish()`, or answers each one with `ctl.respondToTasks()`.
 */
function createTask() {
  const tasks = [];
  let respond = () => undefined;

  function record(launchPath, args, environment, onFinish) {
    let running = true;
    let settle;
    const exited = new Promise((resolve) => {
      settle = resolve;
    });
    const entry = {
      launchPath,
      args,
      environment,
      inputClosed: false,
      terminated: false,
      groupTerminated: false,
      blocked: false,
      exited,
      get running() {
        return running;
      },
      finish({
        stdout = [],
        stderr = "",
        exitCode = 0,
        reason = "exit",
        error,
      } = {}) {
        if (!running) return;
        running = false;
        const chunks = [stdout].flat().filter(Boolean);
        onFinish(chunks, exitCode, reason, error, stderr);
        settle(true);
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
            (chunks, code, reason, error, stderr) => {
              stream(onOutput, chunks, stderr);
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
        terminateProcessGroup() {
          if (!entry) return;
          entry.terminated = true;
          entry.groupTerminated = true;
        },
        blockUntilExit() {
          if (entry) entry.blocked = true;
          return !entry?.running;
        },
        // A positive timeout never runs out: only finish() ends a task.
        waitUntilExit(timeout) {
          if (!entry?.running) return Promise.resolve(true);
          if (timeout <= 0) return Promise.resolve(false);
          return entry.exited;
        },
        closeInput() {
          if (entry) entry.inputClosed = true;
        },
      });
      return task;
    },
    runAsync(launchPath, args, options = null) {
      return new Promise((resolve, reject) => {
        const entry = record(
          launchPath,
          args,
          options?.environment ?? null,
          (chunks, exitCode, reason, _, stderr) => {
            stream(options?.onOutput, chunks, stderr);
            const stdout = chunks.join("");
            if (exitCode === 0) resolve({ exitCode, stdout, stderr });
            else {
              const error = new Error(`${launchPath} exited with ${exitCode}`);
              reject(
                Object.assign(error, { exitCode, stdout, stderr, reason }),
              );
            }
          },
        );
        entry.options = options;
        launch(entry);
      });
    },
  };

  const respondToTasks = (handler) => {
    respond = handler;
  };
  return { module, ctl: { tasks, respondToTasks } };
}

module.exports = { createTask };
