#!/usr/bin/env python3
"""Back-reference check for a markdown decision log.

Usage:
    python scripts/doc-scans/back_reference_scan.py FIRST LAST [options]

Rule (document-stage checklist, section 3): a decision that narrows, widens, changes or
replaces an older decision leaves a back-reference in the older row's impact column
(the last cell). For every row <prefix>-n with FIRST <= n <= LAST, the script finds the
older IDs the row names next to a relation word and checks that the older row's impact
column names <prefix>-n back.

Default pass: only mentions within --window characters of a relation word count, and a
mention next to the word for an eliminated option is skipped (quoting an eliminated
option does not change the older decision).
--all pass: every mention of an older ID is a candidate. Relation-word windows miss
phrasings such as "narrows the wording of X"; the conflict scan runs this pass. Output is
long; relation-word pairs are listed first and every line is read by a human.

Options:
  --file PATH         decision log (default Docs/PRODUCT_DISCOVERY_STATUS.md)
  --prefix P          ID prefix (default K)
  --relation REGEX    relation words (default: Turkish stems for narrow, widen, change,
                      revert, invalidate, replace, reopen)
  --eliminated REGEX  word marking an eliminated option (default: elenen)
  --window N          characters around a mention searched for a relation word (default 60)
  --body-columns A:B  1-based, inclusive cell range read as the row body (default 4:5,
                      the decision and rationale cells of the six-column log)
  --judged PATH       pairs already read and dropped; lines `<new> <old> # reason`
  --all               all-mentions pass

Exit code: 0 when nothing is missing, 1 when any back-reference is missing, 2 on usage error.
"""
import argparse
import re
import sys

DEFAULT_RELATION = (r'daralt|genişlet|değiştir|geri al|geçersiz|yerine|'
                    r'elenen seçeneğini|yeniden açar|hükmünü')


def split_cells(line):
    parts = re.split(r'(?<!\\)\|', line.rstrip('\r\n'))
    if parts and parts[0].strip() == '':
        parts = parts[1:]
    if parts and parts[-1].strip() == '':
        parts = parts[:-1]
    return [part.strip() for part in parts]


def load_rows(path, prefix):
    rows = {}
    row_start = re.compile(r'^\|\s*%s-(\d+)\s*(?<!\\)\|' % re.escape(prefix))
    with open(path, encoding='utf-8', newline='') as handle:
        for line in handle:
            match = row_start.match(line)
            if match:
                # duplicate IDs are kept (decision_log_lint.py reports them)
                rows.setdefault(int(match.group(1)), []).append(split_cells(line))
    return rows


def load_judged(path):
    judged = set()
    if not path:
        return judged
    try:
        with open(path, encoding='utf-8') as handle:
            for line in handle:
                fields = line.split('#', 1)[0].split()
                if len(fields) == 2:
                    judged.add((int(fields[0]), int(fields[1])))
    except FileNotFoundError:
        pass
    return judged


def main():
    # Windows consoles default to a legacy code page; IDs and marks need UTF-8
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('first', type=int)
    parser.add_argument('last', type=int)
    parser.add_argument('--file', default='Docs/PRODUCT_DISCOVERY_STATUS.md')
    parser.add_argument('--prefix', default='K')
    parser.add_argument('--relation', default=DEFAULT_RELATION)
    parser.add_argument('--eliminated', default='elenen')
    parser.add_argument('--window', type=int, default=60)
    parser.add_argument('--body-columns', default='4:5')
    parser.add_argument('--judged')
    parser.add_argument('--all', action='store_true')
    args = parser.parse_args()

    start, end = (int(x) for x in args.body_columns.split(':'))
    relation = re.compile(args.relation, re.IGNORECASE)
    eliminated = re.compile(args.eliminated, re.IGNORECASE)
    mention = re.compile(r'\b%s-(\d+)\b' % re.escape(args.prefix))
    rows = load_rows(args.file, args.prefix)
    judged = load_judged(args.judged)

    result = {'pairs': 0, 'dropped': 0, 'missing': []}
    for number in sorted(rows):
        if number < args.first or number > args.last:
            continue
        for cells in rows[number]:
            body = ' '.join(cells[start - 1:end])
            scan_row(number, body, args, rows, relation, eliminated, mention, judged, result)
    pairs, dropped, missing = result['pairs'], result['dropped'], result['missing']

    missing.sort(key=lambda item: (not item[2], item[0], item[1]))
    print('pairs: %d; missing back-reference: %d%s%s' % (
        pairs, len(missing), ' (all mentions)' if args.all else '',
        '; judged and dropped: %d' % dropped if dropped else ''))
    for number, old, related in missing:
        print('%s-%d -> %s-%d: the impact column of %s-%d does not name %s-%d%s' % (
            args.prefix, number, args.prefix, old, args.prefix, old, args.prefix, number,
            '' if related or not args.all else ' [no relation word]'))
    return 1 if missing else 0


def scan_row(number, body, args, rows, relation, eliminated, mention, judged, result):
    """Collect the back-reference pairs of one decision row."""
    back = re.compile(r'\b%s-%d\b' % (re.escape(args.prefix), number))
    seen = set()
    for found in mention.finditer(body):
        old = int(found.group(1))
        if old >= number or old in seen or old not in rows:
            continue
        around = body[max(0, found.start() - args.window):found.end() + args.window]
        before = body[max(0, found.start() - args.window):found.start()]
        # an eliminated option quotes an older decision; it does not change it
        related = bool(relation.search(around)) and not eliminated.search(before)
        if not related and not args.all:
            continue
        seen.add(old)
        result['pairs'] += 1
        if any(back.search(cells[-1]) for cells in rows[old]):
            continue
        if (number, old) in judged:
            result['dropped'] += 1
            continue
        result['missing'].append((number, old, related))


if __name__ == '__main__':
    sys.exit(main())
