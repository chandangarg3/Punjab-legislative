"""Synthetic probes for document boundaries and publication isolation."""
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import build_static, coverage_index, exchanges, prepare_review, preview


class ExchangeTest(unittest.TestCase):
    def test_colon_in_instruction_and_interruption(self):
        lines = {(1, 5): '*1234. ਸਵਾਲ', (1, 6): 'ਜਾਣਕਾਰੀ ਦਿੱਤੀ ਜਾਵੇ:-',
                 (1, 7): 'ਵੇਰਵੇ', (1, 8): 'ਮਾਣਯੋਗ ਸਪੀਕਰ: ਟਿੱਪਣੀ',
                 (2, 1): 'ਸਰਦਾਰ ਨਾਮ: ਜਵਾਬ', (2, 2): 'ਲੜੀ ਨੰ: ਵੇਰਵੇ',
                 (2, 3): 'ਪ੍ਰੋਫੈਸਰ ਨਾਮ: ਹੋਰ ਸਵਾਲ', (2, 4): 'other'}
        row, = prepare_review.anchors(((p, i, line) for (p, i), line in lines.items()), "starred")
        self.assertEqual((row["response_pdf_page"], row["response_line"]), (2, 1))
        block = exchanges.spans(dict(records=[dict(row, id="a")]), lines)["a"]
        self.assertEqual(block["question"], [(1, 5), (1, 6), (1, 7)])
        self.assertEqual(block["reply"], [(2, 1), (2, 2)])

    def test_annexure_fences_and_identity(self):
        lines = {(1, 9): 'first', (1, 10): 'reply', (1, 11): 'No. 1234', (1, 12): 'skip this',
                 (5, 2): 'annex', (5, 3): 'later', (5, 4): '-------', (5, 5): 'skip'}
        one = dict(id='one', reference_only=False, pdf_page=1, line=9, heading='first',
                   response_pdf_page=1, response_line=10, response_heading='reply')
        two = dict(one, id='two', question_number='1234', reference_pdf_page=1, reference_line=11,
                   pdf_page=5, line=2, heading='annex', response_pdf_page=5, response_line=3,
                   response_heading='later')
        packet = dict(records=[two, one])
        spans = exchanges.spans(packet, lines)
        self.assertEqual(spans['one']['reply'], [(1, 10)])
        self.assertEqual(spans['two']['reply'], [(5, 3)])
        with self.assertRaises(ValueError):
            exchanges.spans(packet, {**lines, (5, 2): 'wrong'})

    def test_terms_must_share_field_and_record(self):
        rows = {'item': {'question': {1: {'market'}}, 'reply': {1: {'water'}, 2: {'road'}}},
                'other': {'question': {1: {'rural'}}, 'reply': {1: {'ਪਾਣੀ', '123'}}}}
        self.assertEqual(exchanges.find(rows, 'road water', 'both'), [dict(id='item', matches={'reply': [1, 2]})])
        self.assertEqual(exchanges.find(rows, 'ਪਾਣੀ ੧੨੩', 'reply'), [dict(id='other', matches={'reply': [1]})])
        for term in ('market water', 'market rural', '!', ''):
            self.assertFalse(exchanges.find(rows, term, 'both'))
        self.assertFalse(exchanges.find(rows, 'water', 'question'))
        for term, field in [('x'*161, 'reply'), (None, 'both'), ('abc', 'unexpected')]:
            with self.assertRaises(ValueError):
                exchanges.find(rows, term, field)

    def test_ocr_rejects_ambiguous_match(self):
        line = "ਸਰਕਾਰੀ ਸਕੂਲ ਵਿੱਚ ਪਾਣੀ"
        self.assertEqual(exchanges.align([line], [dict(text=line)]), {1:[line]})
        self.assertFalse(exchanges.align([line, line], [dict(text=line)]))


class InventoryTest(unittest.TestCase):
    def test_repeated_numbers_different_editions_and_scheduled_day(self):
        a = dict(assembly=16, session=2, id='a', edition='unedited', sitting_date='2024-01-01',
                 sha256='sha', url='https://example.org/a', page_count=8)
        b = dict(a, id='b', sitting_date='2024-01-02')
        c = dict(b, id='c', edition='official_report')
        sources = [a,b,c]
        leads = [('b', 8, '2024-01-03')]
        entry = dict(source_id='a', sha256='sha', question_number='1', question_type='starred',
                     response_pdf_page=None, flags=['reference_only'])
        result = coverage_index.inventory(sources, [entry, dict(entry, source_id='c')], {}, leads)
        self.assertEqual(result[0]['distinct'], 1)
        self.assertEqual(len(result[0]['days']), 3)
        rows = list(coverage_index.export(result, sources))
        self.assertEqual(rows[2]['coverage'], 'scheduled_only')
        self.assertIsNone(rows[2]['links'])
        self.assertEqual(rows[0]['links'], 0)
        self.assertEqual(rows[1]['evidence'].count('#page='), 2)
        sources.append(dict(a, id='d', sitting_date='2024-01-03'))
        updated = coverage_index.inventory(sources, [], {}, leads)
        self.assertFalse(updated[0]['days'][-1]['scheduled'])
        with self.assertRaises(ValueError):
            coverage_index.inventory(sources, [dict(entry, sha256='other')], {}, leads)

    def test_static_root_and_isolation(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp) / 'Punjab-legislative'
            build_static.build(folder)
            self.assertTrue((folder / 'index.html').exists())
            self.assertFalse((folder / 'review').exists())
            self.assertFalse(any(p.suffix in {'.pdf','.py','.csv'} for p in folder.rglob('*')))
            self.assertEqual(json.loads((folder / 'data/sources.json').read_bytes()),
                             json.loads((preview.ROOT/'data/sources.json').read_bytes()))
            for js in folder.glob('*.js'):
                self.assertNotIn('../data/', js.read_text())
            with self.assertRaises(FileExistsError):
                build_static.build(folder)
            with patch.object(preview, 'routes', return_value={'/review/pages.json':b'{}'}):
                with self.assertRaises(ValueError):
                    build_static.build(Path(tmp)/'leak')


class SchemeEvidenceTest(unittest.TestCase):
    def test_tags_bound_to_edition_field_and_page(self):
        src = dict(sha256='x', assembly=16, page_count=5)
        tag = dict(field='reply', pdf_page=3, label=['Test', 'ਜਾਂਚ'])
        item = preview.draft_fields(src, dict(sha256='x', schemes=[tag]), {})
        self.assertEqual(item['schemes'], [tag])
        self.assertFalse(preview.draft_fields(src, dict(sha256='y', schemes=[tag]), {})['schemes'])
        preview.check_tag_pages([dict(id='a', **item)], {'a': {'reply': {3: set()}}})
        for bad in ({}, {'a':{'reply': {2: set()}}}, {'a':{'question': {3: set()}}}):
            with self.assertRaises(ValueError):
                preview.check_tag_pages([dict(id='a', **item)], bad)
        for changed in [dict(label=['only']), dict(field='extra'), dict(pdf_page=6), dict(raw='quote')]:
            with self.assertRaises(ValueError):
                preview.draft_fields(src, dict(sha256='x', schemes=[dict(tag, **changed)]), {})
