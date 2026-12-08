#!/usr/bin/env python3
"""Feedback term scan: find every place an upper document states a rule a decision changed.

Usage:
    python scripts/doc-scans/term_scan.py TERMS_FILE DOC [DOC ...] [--context N] [--summary-only]

When a decision widens or narrows a rule, the rule must change on all of its faces in the
upper documents, not only where its name appears (document-stage checklist, section 3).
TERMS_FILE holds one term per line:
  - plain text is matched case-insensitively with Turkish case folding (I/ı, İ/i);
  - a line starting with `re:` is a regular expression (case-insensitive);
  - blank lines and lines starting with `#` are ignored.
Write the rule's object and operation, not only its name ("kalemi seçer", "onay bölümü"),
both forms of stems that change their last consonant (kayıt / kayd), inflected verb forms
(re:yetme(?:yen|z)), and the terms of the closed lists and count sentences in the changed
rule's section.

Output: per term the match count and every match as `file:line: snippet`, then a summary
line (terms, matches, terms with no match). Every match is read and either updated or
dropped with a reason; the summary goes next to the feedback table.
The script only reads; it never writes the documents.

Exit code: 0 always when files are readable (a zero-match term is information, not an
error); 2 on usage or read error.
"""
import argparse
import re
import sys


def turkish_fold(text):
    return text.replace('I', 'ı').replace('İ', 'i').lower()


def load_terms(path):
    terms = []
    with open(path, encoding='utf-8') as handle:
        for raw in handle:
            line = raw.strip()
            if not line or line.startswith('#'):
                continue
            if line.startswith('re:'):
                terms.append((line, re.compile(line[3:], re.IGNORECASE)))
            else:
                terms.append((line, re.compile(re.escape(turkish_fold(line)))))
    return terms


def main():
    # Windows consoles default to a legacy code page; IDs and marks need UTF-8
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('terms')
    parser.add_argument('docs', nargs='+')
    parser.add_argument('--context', type=int, default=60, help='characters shown around a match')
    parser.add_argument('--summary-only', action='store_true')
    args = parser.parse_args()

    try:
        terms = load_terms(args.terms)
        documents = []
        for path in args.docs:
            with open(path, encoding='utf-8', newline='') as handle:
                documents.append((path, handle.read().split('\n')))
    except OSError as error:
        print('cannot read: %s' % error)
        return 2

    total = 0
    empty = []
    for label, pattern in terms:
        plain = not label.startswith('re:')
        hits = []
        for path, lines in documents:
            for number, line in enumerate(lines, 1):
                haystack = turkish_fold(line) if plain else line
                for match in pattern.finditer(haystack):
                    start = max(0, match.start() - args.context)
                    snippet = line[start:match.end() + args.context].strip()
                    hits.append('%s:%d: %s' % (path, number, snippet))
        total += len(hits)
        if not hits:
            empty.append(label)
        print('== %s: %d' % (label, len(hits)))
        if not args.summary_only:
            for hit in hits:
                print('  ' + hit)
    print('summary: %d terms, %d matches, %d terms without a match%s' % (
        len(terms), total, len(empty), (' (' + '; '.join(empty) + ')') if empty else ''))
    return 0


if __name__ == '__main__':
    sys.exit(main())
