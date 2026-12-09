// SPDX-License-Identifier: GPL-3.0-or-later
// The engine worker's entry. All of its logic is in host.ts; this only connects it to the worker
// global. Vite builds it as a module worker from the site's own origin, which the CSP allows
// (worker-src 'self').

import { EngineHost } from "./host";
import type { Request, Response } from "./protocol";

/** The parts of the dedicated worker global this uses (the project's types are the DOM's). */
interface WorkerScope {
  postMessage(message: Response): void;
  onmessage: ((event: MessageEvent<Request>) => void) | null;
}

const scope = self as unknown as WorkerScope;

// A message channel runs a task after the messages already waiting, without setTimeout's clamping.
const channel = new MessageChannel();
const tasks: (() => void)[] = [];
channel.port1.onmessage = () => {
  tasks.shift()?.();
};

const host = new EngineHost({
  post: (response) => {
    scope.postMessage(response);
  },
  schedule: (task) => {
    tasks.push(task);
    channel.port2.postMessage(null);
  },
  now: () => performance.now(),
});

scope.onmessage = (event) => {
  host.handle(event.data);
};
