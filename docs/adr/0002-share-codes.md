# 0002: A puzzle's address holds one short code

- Status: accepted (maintainer, 2026-12-10)
- Date: 2026-12-10
- Tracker: T-0036
- Changes: the brief's "Routing" section, which gives a shared puzzle's address as `/play?level=hard&seed=48213&g=1`

## Context

A share link names one puzzle by three values: the level, the seed and the generator version. The brief put them in three query parameters, so a link reads `/play?level=hard&seed=48213&g=1`, and a seed can take ten digits. The maintainer asked for one value with an encoding that makes it shorter.

## Decision

The address is `/play?p=<code>`, for example `/play?p=17bdb`.

- **The alphabet** is Crockford's base 32: the digits and the lowercase letters without `i`, `l`, `o` and `u`. Codes read aloud and type without mix-ups. Reading takes capitals, and `i`, `l` and `o` as the digits they look like.
- **The first character is the generator version.** Versions 1 to 31 take one character.
- **The rest is one number:** seed × 5 + the level's place (Easy 0, Medium 1, Hard 2, Expert 3, Master 4), in base 32 with the most significant digit first. The largest seed, 2³² − 1, on Master is `kzzzzzz`, so a code has 2 to 8 characters, and the query at most 10 (`p=1kzzzzzz`) against 32 for the three parameters.
- **A code from another version** opens the panel for an older link, as `g` did.
- **A code that isn't one asks for nothing:** a character outside the alphabet, the wrong length, or a seed past the last. The play view then does what it does with no address.
- **The old links still open.** `/play?level=…&seed=…&g=…` reads as before, and the address becomes the code once the puzzle is made. A level alone, `/play?level=hard`, still asks for a new puzzle of that level.
- **No check character.** A typo gives another valid puzzle or an error, and links are copied, not typed.

## When the version passes 31

A version of 32 or more doesn't fit the first character. That would take a new format, told apart by a character that no version-1-to-31 code starts with: `0`, since no version is 0. For example, `0` followed by the version's length and digits. Nothing needs it before then.

## Consequences

- Links are shorter and are one value.
- `src/game/link.ts` writes and reads codes (`shareCode`, `puzzleLink`, `readLink`), and its tests cover every level, the first and the last seed, capitals and look-alike letters, other versions and malformed codes. The browser tests open an old link and see the address become the code.
- The seed itself doesn't change, so the recorded seed list and saved games are untouched.
