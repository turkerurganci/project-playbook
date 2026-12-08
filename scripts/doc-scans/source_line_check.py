#!/usr/bin/env python3
"""Source-line check: every decision ID named in a section body is also on its source line.

Usage:
    python scripts/doc-scans/source_line_check.py FILE [FILE ...] [options]

Documents that close their sections with a source line (default marker "Kaynak:") must
list every decision the section body names. A section is the text between two headings
(or between a heading and the source line). For each source line, the IDs named in the
section body since the previous boundary are compared with the IDs on the source line.
Ranges on the source line (`K-10…K-14`, `K-10...K-14`, `K-10–K-14`) are expanded.
Sections without a source line are not checked (they are listed with --list-unsourced).

Options:
  --prefix P          ID prefix (default K)
  --marker S          source-line marker (default "Kaynak:")
  --min N / --max N   check only IDs in this range (e.g. the current phase's decisions)
  --list-unsourced    also list sections whose body names IDs but which have no source line

Exit code: 0 when nothing is missing, 1 when any ID is missing, 2 on usage error.
Output lines are candidates; a human reads each before editing the document.
"""
import argparse
import re
import sys

HEADING = re.compile(r'^#{1,6} ')
RANGE_SEP = '(?:…|\\.\\.\\.|–|—|-)'


def ids_in(text, prefix):
    return {int(x) for x in re.findall(r'\b%s-(\d+)\b' % re.escape(prefix), text)}


def expand_ranges(text, prefix):
    found = ids_in(text, prefix)
    pattern = re.compile(r'\b%s-(\d+)\s*%s\s*%s-(\d+)\b' % (re.escape(prefix), RANGE_SEP, re.escape(prefix)))
    for match in pattern.finditer(text):
        low, high = int(match.group(1)), int(match.group(2))
        if low < high and high - low < 5000:
            found.update(range(low, high + 1))
    return found


def check_file(path, args):
    with open(path, encoding='utf-8', newline='') as handle:
        lines = handle.read().split('\n')
    missing_total = 0
    body_ids = {}
    section_title = '(top)'
    section_line = 1
    unsourced = []

    def in_scope(ident):
        return (args.min is None or ident >= args.min) and (args.max is None or ident <= args.max)

    for number, line in enumerate(lines, 1):
        if HEADING.match(line):
            if body_ids and args.list_unsourced:
                unsourced.append((section_line, section_title, len(body_ids)))
            body_ids = {}
            section_title = line.strip()[:80]
            section_line = number
            continue
        if args.marker in line:
            listed = expand_ranges(line, args.prefix)
            missing = sorted(i for i in body_ids if in_scope(i) and i not in listed)
            for ident in missing:
                print('%s:%d (%s): %s-%d named on line %d, missing from the source line'
                      % (path, number, section_title, args.prefix, ident, body_ids[ident]))
            missing_total += len(missing)
            body_ids = {}
            continue
        for ident in ids_in(line, args.prefix):
            body_ids.setdefault(ident, number)
    if body_ids and args.list_unsourced:
        unsourced.append((section_line, section_title, len(body_ids)))
    for line_no, title, count in unsourced:
        print('%s:%d (%s): names %d IDs, no source line' % (path, line_no, title, count))
    return missing_total


def main():
    # Windows consoles default to a legacy code page; IDs and marks need UTF-8
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('files', nargs='+')
    parser.add_argument('--prefix', default='K')
    parser.add_argument('--marker', default='Kaynak:')
    parser.add_argument('--min', type=int)
    parser.add_argument('--max', type=int)
    parser.add_argument('--list-unsourced', action='store_true')
    args = parser.parse_args()
    total = 0
    for path in args.files:
        try:
            total += check_file(path, args)
        except OSError as error:
            print('cannot read %s: %s' % (path, error))
            return 2
    print('missing from source lines: %d' % total)
    return 1 if total else 0


if __name__ == '__main__':
    sys.exit(main())
