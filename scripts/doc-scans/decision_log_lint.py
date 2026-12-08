#!/usr/bin/env python3
"""Mechanical checks for a markdown decision log table.

Usage:
    python scripts/doc-scans/decision_log_lint.py [options]

Checks (all run unless switched off; each prints its own summary):
  1. Duplicate IDs   - every row whose first cell is `<prefix>-<n>` must be unique.
                       Run before merging a docs branch: parallel branches that write
                       decisions must use separate number ranges.
  2. Column count    - every decision row must have exactly --columns cells. Escaped
                       pipes (`\\|`) are not separators. A bare `|` inside a cell splits
                       the row and hides the impact column, so it is reported here.
  3. Warning list    - with --warn-list FILE, the IDs of rows whose topic cell carries
                       the warning mark (default "⚠") are compared with the IDs listed in
                       FILE (any `<prefix>-<n>` in the file counts). Both directions are
                       reported: marked but not listed, listed but not marked.
  4. Section check   - with --section-check FIRST SECTION, checklist items
                       (`- [ ] **title**` / `- [x] **title**`) whose bold title names an ID
                       >= FIRST but which sit under a numbered `## N.` heading other than
                       SECTION are listed. A phase's process items belong in its own section.

Options:
  --file PATH            decision log (default Docs/PRODUCT_DISCOVERY_STATUS.md)
  --prefix P             ID prefix (default K)
  --columns N            expected cell count of a decision row (default 6)
  --topic-column N       1-based cell index of the topic cell (default 3)
  --warn-mark S          warning mark (default ⚠)
  --warn-list PATH       file holding the shown warning list (enables check 3)
  --section-check FIRST SECTION   enables check 4

Exit code: 0 when every enabled check is clean, 1 when any finding, 2 on usage error.
Findings are candidates: a human reads each one before changing the log.
"""
import argparse
import re
import sys


def split_cells(line):
    """Split a markdown table row on unescaped pipes; drop the outer empty cells."""
    parts = re.split(r'(?<!\\)\|', line.rstrip('\r\n'))
    if parts and parts[0].strip() == '':
        parts = parts[1:]
    if parts and parts[-1].strip() == '':
        parts = parts[:-1]
    return [part.strip() for part in parts]


def read_lines(path):
    with open(path, encoding='utf-8', newline='') as handle:
        return handle.read().split('\n')


def decision_rows(lines, prefix):
    row_start = re.compile(r'^\|\s*%s-(\d+)\s*(?<!\\)\|' % re.escape(prefix))
    for number, line in enumerate(lines, 1):
        match = row_start.match(line)
        if match:
            yield number, int(match.group(1)), line


def check_duplicates(rows, prefix):
    seen = {}
    for line_no, ident, _ in rows:
        seen.setdefault(ident, []).append(line_no)
    dups = {k: v for k, v in seen.items() if len(v) > 1}
    print('duplicate IDs: %d' % len(dups))
    for ident in sorted(dups):
        print('  %s-%d on lines %s' % (prefix, ident, ', '.join(map(str, dups[ident]))))
    return bool(dups)


def check_columns(rows, prefix, expected):
    bad = []
    for line_no, ident, line in rows:
        count = len(split_cells(line))
        if count != expected:
            bad.append((line_no, ident, count))
    print('rows with a wrong column count (expected %d): %d' % (expected, len(bad)))
    for line_no, ident, count in bad:
        print('  line %d, %s-%d: %d cells (look for an unescaped |)' % (line_no, prefix, ident, count))
    return bool(bad)


def check_warn_list(rows, prefix, topic_index, mark, list_path):
    marked = set()
    for _, ident, line in rows:
        cells = split_cells(line)
        if len(cells) >= topic_index and mark in cells[topic_index - 1]:
            marked.add(ident)
    listed = set()
    with open(list_path, encoding='utf-8') as handle:
        for found in re.finditer(r'\b%s-(\d+)\b' % re.escape(prefix), handle.read()):
            listed.add(int(found.group(1)))
    not_listed = sorted(marked - listed)
    not_marked = sorted(listed - marked)
    print('warning list: %d marked rows, %d listed IDs; marked but not listed: %d; listed but not marked: %d'
          % (len(marked), len(listed), len(not_listed), len(not_marked)))
    for ident in not_listed:
        print('  marked, missing from the list: %s-%d' % (prefix, ident))
    for ident in not_marked:
        print('  listed, topic cell has no mark: %s-%d' % (prefix, ident))
    return bool(not_listed or not_marked)


def check_sections(lines, prefix, first, own):
    heading = re.compile(r'^## (\d+)\. ')
    item = re.compile(r'^- \[[ xX]\] \*\*(.+?)\*\*')
    ident_re = re.compile(r'\b%s-(\d+)\b' % re.escape(prefix))
    section = None
    found = []
    for number, line in enumerate(lines, 1):
        head = heading.match(line)
        if head:
            section = head.group(1)
            continue
        match = item.match(line)
        if not match or section is None or section == own:
            continue
        if any(int(k) >= first for k in ident_re.findall(match.group(1))):
            found.append((number, section, match.group(1)[:90]))
    print('items outside section %s naming %s-%d or later: %d' % (own, prefix, first, len(found)))
    for number, sec, title in found:
        print('  line %d, section %s: %s' % (number, sec, title))
    return bool(found)


def main():
    # Windows consoles default to a legacy code page; IDs and marks need UTF-8
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(add_help=True, description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--file', default='Docs/PRODUCT_DISCOVERY_STATUS.md')
    parser.add_argument('--prefix', default='K')
    parser.add_argument('--columns', type=int, default=6)
    parser.add_argument('--topic-column', type=int, default=3)
    parser.add_argument('--warn-mark', default='⚠')
    parser.add_argument('--warn-list')
    parser.add_argument('--section-check', nargs=2, metavar=('FIRST', 'SECTION'))
    args = parser.parse_args()

    try:
        lines = read_lines(args.file)
    except OSError as error:
        print('cannot read %s: %s' % (args.file, error))
        return 2
    rows = list(decision_rows(lines, args.prefix))
    print('decision rows: %d (%s)' % (len(rows), args.file))
    failed = check_duplicates(rows, args.prefix)
    failed |= check_columns(rows, args.prefix, args.columns)
    if args.warn_list:
        failed |= check_warn_list(rows, args.prefix, args.topic_column, args.warn_mark, args.warn_list)
    if args.section_check:
        failed |= check_sections(lines, args.prefix, int(args.section_check[0]), args.section_check[1])
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
