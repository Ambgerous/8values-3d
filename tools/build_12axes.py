# Build assets/data-12axes.js from the fetched raw files + Chinese translations.
# Validates that translations align 1:1 with the flattened English question list.
import json
import os
import sys

HERE = os.path.dirname(__file__)
RAW = os.path.join(os.environ.get('TEMP', '.'), '12axes-raw')
PROJ = os.path.abspath(os.path.join(HERE, '..'))
OUT = os.path.join(PROJ, 'assets', 'data-12axes.js')


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def main():
    en = load(os.path.join(RAW, '12axes-questions-en.json'))
    zh = load(os.path.join(HERE, '12axes-zh.json'))
    meta = load(os.path.join(HERE, '12axes-zh-meta.json'))
    ide = load(os.path.join(RAW, '12axes-ideologies.json'))

    assert len(en) == 288, f'questions: {len(en)}'
    assert len(zh) == 288, f'translations: {len(zh)} (expected 288)'
    assert len(meta['axes']) == 12, 'axes meta must be 12'
    assert len(meta['ideologies']) == len(ide), 'ideology zh count mismatch'
    for i, z in enumerate(zh):
        assert z and z.strip(), f'empty translation at index {i}'
    for i, ax in enumerate(meta['axes']):
        assert len(ax['labels']) == 7, f'axis {i} labels != 7'

    questions = []
    for i, q in enumerate(en):
        questions.append({
            'axis': q['axis'],
            'bucket': q['bucket'],
            'en': q['en'],
            'zh': zh[i],
        })

    ideologies = []
    for src, zhmeta in zip(ide, meta['ideologies']):
        ideologies.append({
            'name': src['name'],
            'zh': zhmeta['zh'],
            'desc': zhmeta['desc'],
            'link': src.get('link', ''),
            'stats': src['stats'],
        })

    data = {
        'meta': {
            'id': 'axes12',
            'name': '12Axes',
            'zhName': '12 轴扩展版',
            'count': len(questions),
            'answerValues': [2, 1, 0.5, 0, -0.5, -1, -2],
            'aggregates': {'econ': 'f', 'govt': 'e', 'dipl': 'k', 'scty': 'h'},
            'source': 'https://github.com/politicaltests/politicaltests.github.io (12axes/)',
        },
        'axes': meta['axes'],
        'questions': questions,
        'ideologies': ideologies,
    }

    body = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    header = (
        '/*\n'
        ' * 12Axes extended question bank (288 questions, 12 axes, 38 ideologies), built from\n'
        ' * https://github.com/politicaltests/politicaltests.github.io/tree/main/12axes\n'
        ' * (quiz.html + longquiz.html scoring, questions.js, ideologies.js).\n'
        ' * Chinese translations are added for this project.\n'
        ' */\n'
        'window.TWELVEAXES_DATA = '
    )
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(header + body + ';\n')
    print(f'wrote {OUT} ({os.path.getsize(OUT)} bytes)')
    print('questions:', len(questions), 'ideologies:', len(ideologies))
    # sanity: axes distribution
    from collections import Counter
    c = Counter(q['axis'] for q in questions)
    print('per axis:', [c[i] for i in range(12)])


if __name__ == '__main__':
    sys.exit(main())
