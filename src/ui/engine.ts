// SPDX-License-Identifier: GPL-3.0-or-later
// One engine worker for the page, made when it's first needed. Screens come and go as the router
// changes views; the worker, and any puzzle it's prefetching, stays.

import { createEngineClient, type EngineClient } from "../worker/client";

let client: EngineClient | undefined;

export function engine(): EngineClient {
  client ??= createEngineClient();
  return client;
}
