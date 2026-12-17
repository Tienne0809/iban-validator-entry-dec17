# Fastest Bulk IBAN Checksum Validator

[![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Tienne0809/iban-validator-entry-dec17/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Tienne0809/iban-validator-entry-dec17/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Entry for the [make.fun bounty](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9):
validate bulk IBAN candidates by the ISO 13616 mod-97 checksum, least
CPU wins.

## How it works

`main.ts` runs under Node.js 22 with the standard library only:

```sh
node main.ts
```

It reads the single `/input/<id>.in` file and writes one answer per
input line to `/output/<id>.out`: `<CC> VALID`, `<CC> INVALID`, or
`XX INVALID` when the first two non-space characters are not both
ASCII letters. Spaces are stripped and letters upper-cased before the
checks: length 15-34, pattern `^[A-Z]{2}\d{2}[A-Z0-9]+$`, and the
mod-97 checksum of the rearranged number equal to 1.

The whole input is read once and scanned as raw bytes in a single
pass — no per-line strings, arrays, or regular expressions. The head
(country code and check digits) is parsed first; the body is then
reduced mod 97 as it is scanned, taking digits two at a time so each
step appends exactly two decimal digits, and keeping the accumulator
in small-integer range between reductions. Lines that are settled
early (bad leading characters, a bad byte, a 35th character) skip
their remainder with a native search for the line feed. Answers are
written straight into a preallocated output buffer and saved with one
write.

## License

MIT — see [LICENSE](LICENSE).
