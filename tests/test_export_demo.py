from datetime import datetime, timezone
from unittest.mock import patch

from eval import export_demo


def test_export_real_results_without_database_or_network():
    with patch('sqlite3.connect', side_effect=AssertionError('No DB')), patch('socket.socket', side_effect=AssertionError('No network')):
        out = export_demo.export(*export_demo.load_inputs())
    assert out['engine'] == 'offline'
    s = out['scenarios']
    assert s['normal']['initialStage'] == 'pass'
    assert s['task']['tier0']['severity'] == 'strong'
    assert s['task']['initialStage'] == 'ask'
    assert len(s['task']['answers']) == 7
    assert all(v['beforePaste']['level'] == 'red' for v in s['task']['answers'].values())
    assert s['deposit']['answers']['deposit']['beforePaste']['level'] == 'yellow'
    assert s['notification']['initialStage'] == 'result'
    for item in out['items'].values():
        assert all(x['quote'] in item['masked_text'] for x in item['signals'])


def test_export_is_reproducible_and_matches_core():
    from app import transfer
    args = export_demo.load_inputs()
    a, b = export_demo.export(*args), export_demo.export(*args)
    a.pop('generated_at'); b.pop('generated_at')
    assert a == b
    for sc in a['scenarios'].values():
        for answer, results in sc['answers'].items():
            level, scenario, reasons = transfer.decide(sc['tier0'], answer)
            assert results['beforePaste'] == {'level': level, 'scenarioId': scenario, 'reasons': reasons}
