"""Independent SQL audit of generated browser dataset; standard library only."""
import json, sqlite3, subprocess, pathlib
ROOT=pathlib.Path(__file__).resolve().parent
data=json.loads(subprocess.check_output(['node','-e',"const m=require('./model');console.log(JSON.stringify({orders:m.orders,shipments:m.shipments,finance:m.finance(),fulfilment:m.fulfilment()}))"],cwd=ROOT))
db=sqlite3.connect(':memory:')
db.executescript("""
CREATE TABLE orders(id TEXT PRIMARY KEY, sku TEXT, channel TEXT, status TEXT, rev REAL, cogs REAL, fee REAL, shipping REAL, pack REAL, ads REAL, expected REAL, actual REAL);
CREATE TABLE shipments(id TEXT PRIMARY KEY, region TEXT, courier TEXT, status TEXT, actual REAL, sla REAL, pickup REAL, cod INTEGER);
""")
cols='id sku channel status rev cogs fee shipping pack ads expected actual'.split()
db.executemany('INSERT INTO orders VALUES ('+','.join('?'*len(cols))+')',([r[c] for c in cols] for r in data['orders']))
cols='id region courier status actual sla pickup cod'.split()
db.executemany('INSERT INTO shipments VALUES ('+','.join('?'*len(cols))+')',([r[c] for c in cols] for r in data['shipments']))
queries={
'channel_summary': """SELECT channel, COUNT(*) AS orders, ROUND(SUM(rev),2) AS net_revenue,
ROUND(SUM(rev-cogs-fee-shipping-pack-ads),2) AS cm3,
ROUND(SUM(rev-cogs-fee-shipping-pack-ads)*100/NULLIF(SUM(rev),0),2) AS cm3_pct
FROM orders GROUP BY channel ORDER BY net_revenue DESC""",
'settlement_exception': """SELECT id, channel, expected, actual, ROUND(actual-expected,2) AS variance
FROM orders WHERE ABS(actual-expected)>0.01 ORDER BY ABS(actual-expected) DESC, id""",
'item_summary': """SELECT sku, COUNT(*) AS orders, ROUND(SUM(rev),2) AS net_revenue,
ROUND(SUM(rev-cogs-fee-shipping-pack-ads),2) AS cm3
FROM orders GROUP BY sku ORDER BY net_revenue DESC""",
'carrier_summary': """SELECT courier, COUNT(*) AS shipments,
ROUND(100.0*SUM(CASE WHEN status='Delivered' AND actual<=sla THEN 1 ELSE 0 END)/
NULLIF(SUM(CASE WHEN status='Delivered' THEN 1 ELSE 0 END),0),2) AS on_time_pct,
ROUND(100.0*SUM(CASE WHEN status='RTO' THEN 1 ELSE 0 END)/COUNT(*),2) AS rto_pct
FROM shipments GROUP BY courier ORDER BY on_time_pct DESC"""
}
for name,q in queries.items():
    result=db.execute(q).fetchall()
    print(name,len(result),'rows')
    print(*result[:12],sep='\n')
    if name=='channel_summary':
        assert sum(x[1] for x in result)==1800
        assert abs(sum(x[2] for x in result)-data['finance']['revenue'])<.02
        assert abs(sum(x[3] for x in result)-data['finance']['cm3'])<.02
    if name=='settlement_exception': assert len(result)==len(data['finance']['exceptions'])
    if name=='carrier_summary': assert sum(x[1] for x in result)==720
print('Independent SQLite checks passed.')
