# Combine converted soldiers into one asset: model_soldiers.json  {id: {...}}
import json, sys, os
out, ids = sys.argv[1], sys.argv[2:]
D = os.path.dirname(os.path.abspath(__file__)); S = {}
for i in ids:
    j = json.load(open(os.path.join(D, f'rb_{i}.json')))
    j['mats'] = [m.split('_', 1)[1].lower() if '_' in m else m.lower() for m in j['mats']]
    S[i] = j
json.dump(S, open(out, 'w'), separators=(',', ':')); print(out, os.path.getsize(out) // 1024, 'KB', {k: (v['mats'], v['height']) for k, v in S.items()})
