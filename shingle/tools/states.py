#!/usr/bin/env python3
"""Builds states.js from five open datasets on GitHub (all CC BY 4.0).

Clone these into one folder, then run: python3 -I tools/states.py <that folder>
  bragoatski/foundit-business-fees            LLC fees (FoundIt)
  prebuiltmedia/us-llc-fees-by-state          LLC fees (StateOwl)
  medvizo-inc/us-llc-state-fees               LLC fees and yearly cost (BaseAcross)
  onyx-digital-holdings/us-employer-cost-dataset     wages and payroll tax (LeadChange Group)
  founden-bot/us-skilled-trades-pay-licensing-2027   contractor licensing (TradesJobs.Now)
"""
import csv, json, re, sys, collections
R = sys.argv[1].rstrip('/') + '/'
rows = lambda p: list(csv.DictReader(open(R + p, encoding='utf-8')))

# The contractor rules are sentences in the dataset, so they were read and turned into numbers by hand.
# code: (job price that triggers it, 'ge' at or above / 'gt' above, per 'job' or 'year', first fee or None if not listed, must show liability insurance)
REG = {
 'AL': (10000,'gt','job',350,0), 'AK': (0,'ge','job',350,1), 'AZ': (1000,'ge','job',None,0), 'AR': (2000,'gt','job',50,0), 'CA': (1000,'ge','job',650,0),
 'CT': (1000,'gt','year',220,1), 'DE': (0,'ge','job',275,0), 'DC': (0,'ge','job',99,1), 'FL': (2500,'ge','job',None,1), 'GA': (2500,'gt','job',None,1),
 'HI': (1000,'gt','job',None,1), 'ID': (2000,'ge','job',120,1), 'IA': (2000,'ge','year',50,0), 'LA': (7500,'gt','job',None,1), 'MD': (0,'ge','job',None,1),
 'MA': (500,'gt','job',250,0), 'MI': (600,'ge','job',None,0), 'MN': (15000,'ge','year',None,1), 'MS': (10000,'gt','job',50,1), 'MT': (2500,'ge','job',70,0),
 'NE': (5000,'ge','year',40,0), 'NV': (1000,'ge','job',None,0), 'NJ': (0,'ge','job',110,1), 'NM': (0,'ge','job',130,0), 'NC': (40000,'ge','job',None,0),
 'ND': (4000,'gt','job',None,1), 'OR': (0,'ge','job',400,1), 'PA': (5000,'ge','year',50,1), 'RI': (500,'ge','job',None,0), 'SC': (5000,'gt','job',None,0),
 'TN': (25000,'ge','job',250,1), 'UT': (7000,'ge','job',226,1), 'VT': (10000,'ge','job',75,1), 'VA': (1000,'gt','job',260,0), 'WA': (500,'ge','job',None,1), 'WV': (5000,'ge','job',None,0),
}
A = collections.defaultdict(dict)
for r in rows('bragoatski/foundit-business-fees/state-business-fees.csv'):
    if r['entity'] == 'llc': A[r['state_code']][r['fee']] = r
B = {r['abbr']: r for r in rows('prebuiltmedia/us-llc-fees-by-state/data/us-llc-fees.csv')}
C = {r['code']: r for r in rows('medvizo-inc/us-llc-state-fees/data/us-llc-state-fees.csv')}
L = {r['state_code']: r for r in rows('founden-bot/us-skilled-trades-pay-licensing-2027/data/contractor-licenses-2027.csv')}
W = collections.defaultdict(dict)
for r in rows('onyx-digital-holdings/us-employer-cost-dataset/us-employer-cost-2026-2027.csv'):
    if r['jurisdiction_type'] == 'state': W[r['jurisdiction']][r['measure'], r['year']] = r
num = lambda v: float(v) if v not in ('', None) else None
tidy = lambda v: int(v) if v == int(v) else round(v, 2)
def agree(vals, k, what):
    """Take the figure at least two sources share. With no agreement, take the last one and say so."""
    v = [x for x in vals if x is not None]
    for x in v:
        if sum(abs(x - y) < .01 for y in v) >= 2: return x
    print('  no two sources agree:', k, what, vals); return v[-1]
out = {}
for k in sorted(B, key=lambda k: B[k]['state']):
    c, w, l = C[k], W[k], L[k]
    fee = agree([num(A[k]['Formation filing fee']['amount_usd']), num(B[k]['formation_fee_usd']), num(c['filing_fee_usd'])], k, 'LLC filing')
    m = re.match(r'\$([\d.,]+) (a year|every two years)', c['recurring_charge']); none = c['recurring_charge'] == 'None'
    assert m or none or c['recurring_charge'].startswith('No fee'), (k, c['recurring_charge'])
    big = num(m[1].replace(',', '')) if m else 0
    a = sum(num(r['amount_usd']) or 0 for f, r in A[k].items() if f.startswith('Annual'))
    rep = None if none else agree([a, num(B[k]['report_fee_usd']), big], k, 'yearly')
    if k == 'KY': rep = big  # the other two leave out Kentucky's $175 minimum LLC tax, which is owed every year
    wage = next(x for x in (num(w.get(('minimum_wage', y), {}).get(f)) for y, f in (('2027', 'value'), ('2027', 'value_2026_in_effect'), ('2026', 'value'))) if x)
    g = lambda n: next((x for x in (num(w.get((n, y), {}).get('value')) for y in ('2027', '2026')) if x is not None), None)
    s = dict(n=B[k]['state'], llc=tidy(fee), rep=None if rep is None else tidy(rep), per=2 if m and 'two' in m[2] else 1, url=c['filing_office_url'], office=c['filing_office'],
             y1=tidy(num(c['year_1_usd'])), news=1 if c['newspaper_notice'] == 'yes' else 0, wage=tidy(wage), sui=g('sui_new_employer_rate'), base=tidy(g('sui_wage_base')), futa=num(w.get(('futa_credit_reduction', '2026'), {}).get('value')) or 0, comp=num(w['workers_comp_index_rate', '2024']['value']))
    src = l['official_sources'].split(';')[0].strip(); s['reg'] = None; s['by'] = l['licensed_by']; s['regUrl'] = src
    if k in REG:
        mn, op, per, f, gl = REG[k]
        if mn: assert f'${mn:,}' in l['job_value_threshold'], (k, mn, l['job_value_threshold'])
        if f and k not in ('AL','CA','CT','DE','MA','NM','UT','VA'): assert f'${f}' in l['fees'], (k, f, l['fees'])
        s['reg'] = dict(min=mn, op=op, per=per, fee=f, gl=gl, kind='registration' if l['licensed_by'] == 'registration' or k == 'MA' else 'license')
    out[k] = s
assert len(out) == 51
with open('states.js', 'w', encoding='utf-8') as f:
    f.write('// Made by tools/states.py from open datasets. Don\'t edit by hand; the sources and hand-read rules are in that file.\nexport const STATES = {\n' + ',\n'.join(f'  {k}: {json.dumps(v, ensure_ascii=False)}' for k, v in out.items()) + '\n};\n')
print(len(out), 'states written')
