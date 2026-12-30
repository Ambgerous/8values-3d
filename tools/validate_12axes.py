# Validate assets/data-12axes.js against the fetched raw English source.
# - question count/geometry: index -> axis = i//24, bucket = (i%24)//3
# - ideologies: order and stats must match 12axes/ideologies.js exactly
# - zh translations: 288 non-empty, per-axis 24
import json
import os
import re
import sys

HERE = os.path.dirname(__file__)
RAW = os.path.join(os.environ.get('TEMP', '.'), '12axes-raw')
PROJ = os.path.abspath(os.path.join(HERE, '..'))

sys.path.insert(0, HERE)
from fetch_12axes import js_array_to_json  # noqa: E402


def main():
    ok = True
    shipped = open(os.path.join(PROJ, 'assets', 'data-12axes.js'), encoding='utf-8').read()
    payload = json.loads(shipped.split('=', 1)[1].strip().rstrip(';'))

    qraw = js_array_to_json(open(os.path.join(RAW, 'questions.js'), encoding='utf-8').read(), 'questions')
    iraw = js_array_to_json(open(os.path.join(RAW, 'ideologies.js'), encoding='utf-8').read(), 'ideologies')

    qs = payload['questions']
    if len(qs) != 288:
        print('FAIL question count', len(qs)); ok = False
    for i, q in enumerate(qs):
        if not q or not q.strip():
            print('FAIL empty zh at', i); ok = False
    per_axis = [0] * 12
    for i in range(288):
        per_axis[i // 24] += 1
    if any(c != 24 for c in per_axis):
        print('FAIL per-axis counts', per_axis); ok = False
    # geometry vs raw
    flat = [(ai, bi, qi) for ai, ax in enumerate(qraw) for bi, b in enumerate(ax) for qi in range(len(b))]
    for i, (ai, bi, qi) in enumerate(flat):
        d_ai, d_bi = i // 24, (i % 24) // 3
        if (ai, bi) != (d_ai, d_bi):
            print(f'FAIL geometry at {i}: raw=({ai},{bi}) derived=({d_ai},{d_bi})'); ok = False
            break

    ide = payload['ideologies']
    if len(ide) != len(iraw):
        print('FAIL ideology count', len(ide), 'vs', len(iraw)); ok = False
    for i, (s, r) in enumerate(zip(ide, iraw)):
        if s['name'] != r['name']:
            print(f'FAIL ideology order at {i}: {s["name"]} vs {r["name"]}'); ok = False
        if s['stats'] != r['stats']:
            print(f'FAIL stats at {i}: {s["stats"]} vs {r["stats"]}'); ok = False
        if not s.get('zh') or not s.get('desc'):
            print(f'FAIL zh/desc missing at {i}'); ok = False

    axes = payload['axes']
    if len(axes) != 12:
        print('FAIL axes count'); ok = False
    agg = payload['meta']['aggregates']
    letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l']
    letter_of = {ax['en'].split('-')[0]: letters[i] for i, ax in enumerate(axes)}
    # cross-check aggregate mapping letters exist in axes (f=Equality, e=Security, k=Protectionist, h=Progressive)
    names = [ax['en'].split('-')[0] for ax in axes]
    for stat, letter in agg.items():
        idx = letters.index(letter)
        expect = {'econ': 'Equality', 'govt': 'Security', 'dipl': 'Protectionist', 'scty': 'Progressive'}[stat]
        if names[idx] != expect:
            print(f'FAIL aggregate {stat} -> {letter} but axis is {names[idx]}'); ok = False

    print('VALIDATION', 'PASSED' if ok else 'FAILED')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
