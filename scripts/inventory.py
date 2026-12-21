"""Build the standalone inventory from the public source list only."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def build():
    rows = []
    for source in json.loads((ROOT / 'data/sources.json').read_bytes()):
        if source['kind'] == 'portal':
            continue
        rows.append(dict(id=source['id'], date=source['sitting_date'], assembly=str(source['assembly']),
                         label=source['edition'].replace('_', ' ').capitalize(), pages=source['page_count'],
                         url=source['url'], sha256=source['sha256']))
    html = (ROOT / 'scripts/inventory.html').read_text(encoding='utf-8')
    return (html.replace('__MARK__', (ROOT / 'web/mark.svg').read_text(encoding='utf-8'))
            .replace('__PARSER__', (ROOT / 'scripts/inventory.js').read_text(encoding='utf-8'))
            .replace('__LIBRARY__', json.dumps(rows, separators=(',', ':')).replace('<', r'\u003c'))).encode()


def windows_package(target):
    target.mkdir(parents=True, exist_ok=False)
    for name in ('Download.cmd', 'Catalogue.cmd', 'records.csv', 'README.txt'):
        body = (ROOT / 'windows' / name).read_bytes().replace(b'\r\n', b'\n')
        (target / name).write_bytes(body.replace(b'\n', b'\r\n'))
    (target / 'Inventory.html').write_bytes(build())


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('target', type=Path, help='New folder for the standalone Windows kit')
    windows_package(parser.parse_args().target)
