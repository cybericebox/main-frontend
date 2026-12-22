#!/bin/sh
# The warm-up flags derive from one seed; this is the rule of scripts/warmup-flags.mjs in shell (sourced by
# docker-entrypoint.sh, compared with the script by tests/warmup.test.ts):
#   h = sha256("<seed>|<n>");  ICE{ word[byte 0] _ word[byte 1] _ word[byte 2] _ hex digits 6..9 }
# The words are the lines of $WARMUP_WORDS (256 of them, one per line).

# warmup_flag SEED N: the flag of task N.
warmup_flag() {
  _h=$(printf '%s|%s' "$1" "$2" | sha256sum | cut -c1-10)
  _out=
  for _i in 1 3 5; do
    _byte=$(printf '%s' "$_h" | cut -c"$_i-$((_i + 1))")
    _out="$_out$(awk -v n="$(($(printf '%d' "0x$_byte") + 1))" 'NR == n { print; exit }' "${WARMUP_WORDS:-/usr/local/share/warmup-words.txt}")_"
  done
  printf 'ICE{%s%s}' "$_out" "$(printf '%s' "$_h" | cut -c7-10)"
}
