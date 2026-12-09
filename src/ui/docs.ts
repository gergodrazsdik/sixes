// SPDX-License-Identifier: GPL-3.0-or-later
// The page's stored documents (src/storage): the game in progress, the scores and the settings.

import { browserStorage, openDocuments } from "../storage";

export const docs = openDocuments(browserStorage());
