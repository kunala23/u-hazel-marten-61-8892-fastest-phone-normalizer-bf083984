// Fastest Phone Normalizer: one pass over the input bytes, no per-line
// strings or allocations. main.ts only imports this file, so Node's type
// stripping touches one line instead of the whole program (RULES.txt
// notes that this measurably cuts start-up CPU).
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const names = readdirSync(inDir);
let name = names[0];
for (let i = 0; i < names.length; i++) {
  if (names[i].endsWith(".in")) { name = names[i]; break; }
}
const buf = readFileSync(inDir + "/" + name);
const n = buf.length;

// Worst case output is 8 bytes per input byte (an empty line still owes
// an 8-byte INVALID line; a valid answer is shorter than its digits), so
// this allocation can never overflow and needs no per-line size check.
// allocUnsafe does not zero it; only the written prefix is touched.
const out = Buffer.allocUnsafe(n * 8 + 16);
let op = 0;
function writeInvalid() {
  out[op++] = 73; out[op++] = 78; out[op++] = 86; out[op++] = 65;
  out[op++] = 76; out[op++] = 73; out[op++] = 68; out[op++] = 10;
}

// Calling-code table packed into one integer per code:
//   bits 0-1: code length in digits
//   bits 2-13: allowed national lengths (bit 2+L set when L is allowed)
//   bit 14: country has trunk prefix 0
//   bit 15: national number may begin with 0 (Italy only)
// Keyed by the numeric value of the first two digits, or of the first
// three for the 3-digit codes (key + 1000). Returns 0 when no code fits.
// The table is prefix-free, so the first fit is the only fit.
function codeInfo(a, b, c, rest) {
  if (a === 49) return 1 | (1 << 12);                    // 1: 10, no trunk
  if (rest < 2) return 0;
  const two = (a - 48) * 10 + (b - 48);
  switch (two) {
    case 20: return 2 | ((1 << 10 | 1 << 11 | 1 << 12)) | 1 << 14;
    case 27: return 2 | (1 << 11) | 1 << 14;
    case 30: return 2 | (1 << 12);
    case 31: return 2 | (1 << 11) | 1 << 14;
    case 32: return 2 | ((1 << 10 | 1 << 11)) | 1 << 14;
    case 33: return 2 | (1 << 11) | 1 << 14;
    case 34: return 2 | (1 << 11);
    case 39: return 2 | ((1 << 8 | 1 << 9 | 1 << 10 | 1 << 11 | 1 << 12 | 1 << 13)) | 1 << 15;
    case 40: return 2 | (1 << 11) | 1 << 14;
    case 41: return 2 | (1 << 11) | 1 << 14;
    case 44: return 2 | ((1 << 11 | 1 << 12)) | 1 << 14;
    case 45: return 2 | (1 << 10);
    case 46: return 2 | ((1 << 9 | 1 << 10 | 1 << 11)) | 1 << 14;
    case 47: return 2 | (1 << 10);
    case 48: return 2 | (1 << 11);
    case 49: return 2 | ((1 << 8 | 1 << 9 | 1 << 10 | 1 << 11 | 1 << 12 | 1 << 13)) | 1 << 14;
    case 51: return 2 | ((1 << 10 | 1 << 11)) | 1 << 14;
    case 52: return 2 | (1 << 12);
    case 55: return 2 | ((1 << 12 | 1 << 13)) | 1 << 14;
    case 56: return 2 | (1 << 11);
    case 60: return 2 | ((1 << 10 | 1 << 11 | 1 << 12)) | 1 << 14;
    case 61: return 2 | (1 << 11) | 1 << 14;
    case 64: return 2 | ((1 << 10 | 1 << 11 | 1 << 12)) | 1 << 14;
    case 65: return 2 | (1 << 10);
    case 66: return 2 | ((1 << 10 | 1 << 11)) | 1 << 14;
    case 81: return 2 | ((1 << 11 | 1 << 12)) | 1 << 14;
    case 82: return 2 | ((1 << 10 | 1 << 11 | 1 << 12)) | 1 << 14;
    case 84: return 2 | ((1 << 11 | 1 << 12)) | 1 << 14;
    case 86: return 2 | ((1 << 12 | 1 << 13)) | 1 << 14;
    case 90: return 2 | (1 << 12) | 1 << 14;
    case 91: return 2 | (1 << 12) | 1 << 14;
    case 92: return 2 | ((1 << 11 | 1 << 12)) | 1 << 14;
    case 94: return 2 | (1 << 11) | 1 << 14;
  }
  if (rest < 3) return 0;
  switch (two * 10 + (c - 48)) {
    case 212: return 3 | (1 << 11) | 1 << 14;
    case 234: return 3 | ((1 << 10 | 1 << 12)) | 1 << 14;
    case 254: return 3 | (1 << 11) | 1 << 14;
    case 351: return 3 | (1 << 11);
    case 353: return 3 | ((1 << 9 | 1 << 10 | 1 << 11)) | 1 << 14;
    case 380: return 3 | (1 << 11) | 1 << 14;
    case 420: return 3 | (1 << 11);
    case 852: return 3 | (1 << 10);
    case 886: return 3 | ((1 << 10 | 1 << 11)) | 1 << 14;
    case 966: return 3 | (1 << 11) | 1 << 14;
    case 971: return 3 | ((1 << 10 | 1 << 11)) | 1 << 14;
    case 972: return 3 | ((1 << 10 | 1 << 11)) | 1 << 14;
  }
  return 0;
}

// Scratch for the current line's digits (ASCII bytes). A valid line has
// at most 18 number digits (011 + 3-digit code + trunk 0 + 11), so a
// longer run is INVALID whatever else it holds; still count it.
const dig = new Uint8Array(32);

let i = 0;
while (i < n) {
  let dc = 0;          // digit count in the number part
  let plus = 0;
  let bad = 0;
  // Scan one line: up to LF, or to end of file for a final partial line.
  while (i < n) {
    const ch = buf[i];
    if (ch === 10) { i++; break; }
    if (ch >= 48 && ch <= 57) {
      if (dc < 32) dig[dc] = ch;
      dc++;
      i++;
    } else if (ch === 32 || ch === 9 || ch === 45 || ch === 46 ||
               ch === 47 || ch === 40 || ch === 41) {
      i++;                                   // noise: space tab - . / ( )
    } else if (ch === 43) {                  // +
      if (plus || dc > 0) bad = 1;
      plus = 1;
      i++;
    } else if (ch === 13 && (i + 1 >= n || buf[i + 1] === 10)) {
      i++;                                   // CR of a CR LF line end
    } else if ((ch >= 65 && ch <= 90) || (ch >= 97 && ch <= 122) || ch === 35) {
      // First letter or #: the rest of the line must be an extension.
      let j = i;
      const m0 = buf[j] | 32;
      if (ch === 35) {
        j++;                                 // marker #
      } else if (m0 === 120) {
        j++;                                 // marker x
      } else if (m0 === 101 && j + 2 < n &&
                 (buf[j + 1] | 32) === 120 && (buf[j + 2] | 32) === 116) {
        // e x t ... : "ext", "ext." or "extension"
        if (j + 8 < n + 1 && j + 8 <= n &&
            (buf[j + 3] | 32) === 101 && (buf[j + 4] | 32) === 110 &&
            (buf[j + 5] | 32) === 115 && (buf[j + 6] | 32) === 105 &&
            (buf[j + 7] | 32) === 111 && (buf[j + 8] | 32) === 110) {
          j += 9;                            // marker extension
        } else {
          j += 3;                            // marker ext
          if (j < n && buf[j] === 46) j++;   // marker ext.
        }
      } else {
        bad = 1;
        j = i;   // not a marker: skip from here to the line end below
      }
      if (!bad) {
        while (j < n && (buf[j] === 32 || buf[j] === 9)) j++;
        let extDigits = 0;
        while (j < n && buf[j] >= 48 && buf[j] <= 57) { j++; extDigits++; }
        while (j < n && (buf[j] === 32 || buf[j] === 9)) j++;
        if (j < n && buf[j] === 13 && (j + 1 >= n || buf[j + 1] === 10)) j++;
        if (extDigits < 1 || extDigits > 6 || (j < n && buf[j] !== 10)) bad = 1;
      }
      // Skip to the line end either way; the number part is complete.
      while (j < n && buf[j] !== 10) j++;
      i = j < n ? j + 1 : j;
      break;
    } else {
      bad = 1;                               // any other character
      i++;
    }
  }

  if (bad || dc === 0 || dc > 18) { writeInvalid(); continue; }

  // Step 3: international prefix.
  let s = 0;                                 // index of calling code
  if (!plus) {
    if (dig[0] === 48) {
      if (dc >= 2 && dig[1] === 48) s = 2;                       // 00
      else if (dc >= 3 && dig[1] === 49 && dig[2] === 49) s = 3; // 011
      else { writeInvalid(); continue; }                         // trunk 0
    } else if (dc === 10 && dig[0] >= 50) {
      // Ten digits, first 2-9: North American national number.
      out[op++] = 43; out[op++] = 49;
      for (let k = 0; k < 10; k++) out[op++] = dig[k];
      out[op++] = 10;
      continue;
    }
  }

  const rest = dc - s;
  if (rest < 1) { writeInvalid(); continue; }
  const info = codeInfo(dig[s], dig[s + 1], dig[s + 2], rest);
  if (info === 0) { writeInvalid(); continue; }
  const codeLen = info & 3;
  let nat = s + codeLen;                     // index of national part
  let natLen = dc - nat;
  if ((info & (1 << 14)) && natLen > 0 && dig[nat] === 48) {
    nat++; natLen--;                         // drop one trunk 0
  }
  if (natLen < 6 || natLen > 11 || !(info & (1 << (2 + natLen)))) {
    writeInvalid(); continue;
  }
  const first = dig[nat];
  if (codeLen === 1) {
    if (first < 50) { writeInvalid(); continue; }   // +1: begins 2-9
  } else if (first === 48 && !(info & (1 << 15))) {
    writeInvalid(); continue;                       // begins 0 (not Italy)
  }
  out[op++] = 43;
  for (let k = s; k < s + codeLen; k++) out[op++] = dig[k];
  for (let k = nat; k < dc; k++) out[op++] = dig[k];
  out[op++] = 10;
}

const outName = name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out";
writeFileSync(outDir + "/" + outName, out.subarray(0, op));
