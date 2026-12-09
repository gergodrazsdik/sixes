// SPDX-License-Identifier: GPL-3.0-or-later
// Versioned reads and writes of localStorage: the game in progress, the scores and the settings.

export { browserStorage, type KeyValue } from "./store";
export {
  emptyScores,
  openDocuments,
  type Documents,
  type GameResult,
  type LevelScore,
  type SavedGame,
  type Scores,
  type Settings,
} from "./documents";
