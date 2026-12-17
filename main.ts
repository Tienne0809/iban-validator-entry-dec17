// Bulk IBAN checksum validator.
//
// Reads the single /input/<id>.in file and writes one answer per input
// line to /output/<id>.out: "<CC> VALID", "<CC> INVALID", or
// "XX INVALID" when the first two non-space characters are not both
// ASCII letters. A line is valid when, with spaces removed and letters
// upper-cased, it is 15..34 characters, matches
// /^[A-Z]{2}\d{2}[A-Z0-9]+$/, and the ISO 13616 mod-97 check passes.
//
// The whole input is read once and scanned as raw bytes in a single
// pass. No per-line strings, arrays, or regular expressions are built;
// answers are written straight into a preallocated output buffer.
//
// Mod-97 note: the rearranged number is the body (characters from
// position 4 on) followed by the first four characters. The body is
// reduced as it is scanned; the head contributes six decimal digits
// (two letters worth two digits each, then two check digits), so the
// final value is body * 10^6 + head, and 10^6 mod 97 = 27.

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

// Optional explicit paths are handy for local runs; graded runs pass
// no arguments and use the /input -> /output convention.
let inputPath = process.argv[2];
let outputPath = process.argv[3];
if (inputPath === undefined) {
  const names = readdirSync('/input');
  for (let k = 0; k < names.length; k++) {
    if (names[k].endsWith('.in')) {
      inputPath = '/input/' + names[k];
      outputPath = '/output/' + names[k].slice(0, -3) + '.out';
      break;
    }
  }
}

const buf = readFileSync(inputPath);
const n = buf.length;

// Answers run 9-11 bytes against input lines that are usually far
// longer, so one output byte per input byte is a generous first
// allocation; it doubles if a run of very short lines ever fills it.
// The buffer is uninitialized and only the written prefix is saved.
let out = Buffer.allocUnsafe(n + 16);
let o = 0;
let i = 0;

while (i < n) {
  // One answer needs at most 11 bytes; grow before writing a line
  // that might not fit.
  if (o + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2 + 16);
    out.copy(bigger);
    out = bigger;
  }
  // Skip spaces before the first character of the line.
  let b = buf[i];
  while (b === 32) {
    i++;
    if (i >= n) break;
    b = buf[i];
  }
  if (i >= n) {
    // A trailing run of spaces with no line feed is still one
    // spaces-only line. (Well-formed input ends every line with LF,
    // so this only guards truncated files.)
    out[o] = 88; out[o + 1] = 88; out[o + 2] = 32;
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86;
    out[o + 6] = 65; out[o + 7] = 76; out[o + 8] = 73;
    out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
    break;
  }
  if (b === 10) {
    // Empty or spaces-only line.
    i++;
    out[o] = 88; out[o + 1] = 88; out[o + 2] = 32;
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86;
    out[o + 6] = 65; out[o + 7] = 76; out[o + 8] = 73;
    out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
    continue;
  }

  // First character: must be an ASCII letter for a country code.
  // Clearing bit 5 folds a-z onto A-Z; bytes outside A-Z/a-z never
  // land in 65..90 after the mask (non-ASCII bytes stay >= 128).
  let u = b & 223;
  if (u < 65 || u > 90) {
    const eol = buf.indexOf(10, i);
    i = eol === -1 ? n : eol + 1;
    out[o] = 88; out[o + 1] = 88; out[o + 2] = 32;
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86;
    out[o + 6] = 65; out[o + 7] = 76; out[o + 8] = 73;
    out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
    continue;
  }
  const cc0 = u;
  i++;

  // Second character, again skipping spaces.
  while (i < n && buf[i] === 32) i++;
  if (i >= n) {
    out[o] = 88; out[o + 1] = 88; out[o + 2] = 32;
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86;
    out[o + 6] = 65; out[o + 7] = 76; out[o + 8] = 73;
    out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
    break;
  }
  b = buf[i];
  u = b & 223;
  if (u < 65 || u > 90) {
    const eol = buf.indexOf(10, i);
    i = eol === -1 ? n : eol + 1;
    out[o] = 88; out[o + 1] = 88; out[o + 2] = 32;
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86;
    out[o + 6] = 65; out[o + 7] = 76; out[o + 8] = 73;
    out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
    continue;
  }
  const cc1 = u;
  i++;

  // Two check digits. Anything else here settles the line as invalid
  // under its country code, so the rest can be skipped natively.
  while (i < n && buf[i] === 32) i++;
  b = i < n ? buf[i] : 10;
  if (b < 48 || b > 57) {
    const eol = buf.indexOf(10, i);
    i = eol === -1 ? n : eol + 1;
    out[o] = cc0; out[o + 1] = cc1; out[o + 2] = 32;
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86;
    out[o + 6] = 65; out[o + 7] = 76; out[o + 8] = 73;
    out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
    continue;
  }
  const check0 = b - 48;
  i++;
  while (i < n && buf[i] === 32) i++;
  b = i < n ? buf[i] : 10;
  if (b < 48 || b > 57) {
    const eol = buf.indexOf(10, i);
    i = eol === -1 ? n : eol + 1;
    out[o] = cc0; out[o + 1] = cc1; out[o + 2] = 32;
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86;
    out[o + 6] = 65; out[o + 7] = 76; out[o + 8] = 73;
    out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
    continue;
  }
  const check1 = b - 48;
  i++;

  // Head value: letter values are 10..35 (byte - 55), so the six
  // head digits form ((v0 * 100 + v1) * 10 + check0) * 10 + check1.
  const head = ((cc0 - 55) * 100 + (cc1 - 55)) * 100 + check0 * 10 + check1;

  // Body: alphanumeric characters until the line feed. A letter
  // appends two decimal digits; digits are taken two at a time when
  // they come in pairs, which bodies mostly do, so both paths append
  // exactly two digits per step. The accumulator is reduced mod 97
  // whenever it grows past a million, keeping every intermediate in
  // small-integer range. A bad byte or a 35th character settles the
  // line, and the remainder is skipped with a native search for the
  // line feed.
  let length = 4;
  let acc = 0;
  let bad = false;
  while (i < n) {
    b = buf[i++];
    if (b >= 48 && b <= 57) {
      const b2 = buf[i];
      if (b2 >= 48 && b2 <= 57) {
        acc = acc * 100 + (b - 48) * 10 + (b2 - 48);
        i++;
        length++;
      } else {
        acc = acc * 10 + (b - 48);
      }
    } else {
      u = b & 223;
      if (u >= 65 && u <= 90) {
        acc = acc * 100 + (u - 55);
      } else if (b === 32) {
        continue;
      } else if (b === 10) {
        break;
      } else {
        bad = true;
        const eol = buf.indexOf(10, i);
        i = eol === -1 ? n : eol + 1;
        break;
      }
    }
    length++;
    if (length > 34) {
      bad = true;
      const eol = buf.indexOf(10, i);
      i = eol === -1 ? n : eol + 1;
      break;
    }
    if (acc > 1000000) acc %= 97;
  }

  const valid = !bad && length >= 15 && ((acc % 97) * 27 + head) % 97 === 1;
  out[o] = cc0;
  out[o + 1] = cc1;
  out[o + 2] = 32;
  if (valid) {
    out[o + 3] = 86; out[o + 4] = 65; out[o + 5] = 76;
    out[o + 6] = 73; out[o + 7] = 68; out[o + 8] = 10;
    o += 9;
  } else {
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86;
    out[o + 6] = 65; out[o + 7] = 76; out[o + 8] = 73;
    out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
  }
}

writeFileSync(outputPath, out.subarray(0, o));
