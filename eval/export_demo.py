"""Export reproducible offline demo fixtures. Never opens a database or calls an API."""
import argparse
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

from app import analyzer, pii, transfer

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'site' / 'src' / 'data'


def load_inputs():
    return (json.loads((DATA / 'demoMessages.json').read_text(encoding='utf-8')),
            json.loads((DATA / 'demoFixtures.json').read_text(encoding='utf-8')))


def export(messages: list[dict], fixtures: dict) -> dict:
    items = {}
    for msg in messages:
        result = analyzer.assess(msg['text'])
        items[msg['id']] = {k: result[k] for k in ('level', 'label', 'scenario', 'signals', 'masked_text')}
    output = {'generated_at': datetime.now(timezone.utc).isoformat(), 'engine': 'offline',
              'fixture_now': fixtures.get('now'), 'items': items, 'scenarios': {}}
    if not fixtures:
        return output
    now = datetime.fromisoformat(fixtures['now'])
    for sid, fixture in fixtures['scenarios'].items():
        tx = fixture['input']
        history = [(now - timedelta(minutes=m), pii.entity('account', account)['hash'], amount)
                   for account, amount, m in transfer.SCENARIOS[fixture['historySource']]]
        t0 = transfer.tier0(history, pii.entity('account', tx['account'])['hash'], tx['amount'],
                            tx['note'], now, fixture['mockCampaign'])
        msg = items.get(fixture['messageId'])
        # decide consumes reasons as well as the public message fields.
        full_msg = analyzer.assess(next(m['text'] for m in messages if m['id'] == fixture['messageId'])) if msg else None

        def decision(answer, pasted=False):
            level, scenario, reasons = transfer.decide(t0, answer, full_msg if pasted else None)
            return {'level': level, 'scenarioId': scenario, 'reasons': reasons}

        def pair(answer):
            return {'beforePaste': decision(answer), 'afterPaste': decision(answer, True) if msg else None}

        output['scenarios'][sid] = {**fixture, 'tier0': t0,
            'initialStage': 'result' if t0['campaign'] else 'pass' if t0['severity'] == 'none' else 'ask',
            'withoutAnswer': pair(None), 'answers': {answer: pair(answer) for answer in transfer.ANSWERS}}
    return output


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--in', dest='source', type=Path, default=DATA / 'demoMessages.json')
    parser.add_argument('--fixtures', type=Path, default=DATA / 'demoFixtures.json')
    parser.add_argument('--out', type=Path, default=DATA / 'analysis.json')
    args = parser.parse_args()
    result = export(json.loads(args.source.read_text(encoding='utf-8')),
                    json.loads(args.fixtures.read_text(encoding='utf-8')))
    args.out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'Exported {len(result["scenarios"])} scenarios and {len(result["items"])} messages to {args.out}')
