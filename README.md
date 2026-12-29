# Commerce Operations Lab

A portfolio of three independently navigable, reproducible business operations case studies for a fictional travel-accessories retailer. Built as a job-application learning project with AI-assisted development. The datasets, fee rates, policies, counterparties and scenarios are synthetic; they are NOT Gaamie data or commercial results.

**Demo:** https://kartikvwr.github.io/commerce-operations-lab/

| Case study | Scope | Evidence |
|---|---|---|
| [SKU finance & inventory](https://kartikvwr.github.io/commerce-operations-lab/#finance) | Unit economics, marketplace settlements, demand/ABC planning, cash forecast, P&L and pricing guardrails, customer cohorts and B2B CRM | 1,800 orders; 12 SKUs; 3 sales channels; 90-day simulated ledger |
| [Logistics & fulfilment](https://kartikvwr.github.io/commerce-operations-lab/#logistics) | Carrier/region filtering, SLA performance, late dispatch and RTO exception reporting | 720 simulated shipments; 3 couriers; 4 regions |
| [Customer operations](https://kartikvwr.github.io/commerce-operations-lab/#support) | Order tracking, returns policy evaluation, escalation, approval gates and refund audit | 5 scripted cases; guarded state transitions; no money or SMS sent |

## Run / reproduce

No dependencies, CDN, API key, database server or build step required for the front end.
- Open `index.html`, or run `python3 -m http.server 8000` and open localhost:8000.
- `node test.js`: 12 unit/invariant test groups.
- `python3 audit.py`: use SQLite to independently aggregate order and shipment data; compare SQL totals and exceptions against the browser's JavaScript results.
- Use CSV export on the finance and logistics screens to analyze the sample data in a spreadsheet.
- Use **Download Excel model** on the finance screen to obtain the verified three-sheet workbook (Summary, Pricing, Ledger). It includes INDEX/MATCH exact lookups, SUMIFS/COUNTIFS rollups, conditional exception flags, editable SKU/channel/discount inputs, and all 1,800 orders. The base64 asset is the XLSX byte-for-byte, decoded by the browser; to recover locally, run: `python3 -c "import base64;open(\'Commerce_Operations_Excel_Model.xlsx\',\'wb\').write(base64.b64decode(open(\'workbook.base64\').read()))"`. The workbook is a formula-based summary, not a native PivotTable.

The seeded pseudorandom generator makes the demo reproducible. `model.js` contains pure calculations; `app.js` renders results and handles controls. `audit.py` contains independent SQL GROUP BY, CASE, NULLIF and aggregation checks. The input records are regenerated in memory; no data is sent to an external service.

## Baseline results (simulation only)

- 1,800 orders, 1,588 delivered; 12 SKUs and 607 distinct purchasing customers.
- Net revenue INR 1,716,331.30, CM3 INR 428,729.56 (24.98%).
- 39 deliberately seeded settlement discrepancies; 97.83% exact order-level match rate, not a claimed improvement.
- Two SKU reorder flags at the default service factor.
- Logistics: 720 records, 50.52% of delivered shipments on time; 6.53% RTO. The sample is intentionally imperfect so there are exceptions to investigate.
- 30 hypothetical corporate-gifting leads; weighted pipeline reflects assigned stage probabilities, not a live sales pipeline.

## Business definitions and assumptions

- Net revenue = discounted selling price for delivered units. Returns/RTO have zero recognized revenue; stock is assumed recoverable, but outbound/return shipping, packaging and acquisition cost persist.
- CM1 = net revenue less landed product cost. CM2 = CM1 less channel fee, shipping and packaging. CM3 = CM2 less advertising. These definitions are explicit model conventions; businesses may use different ones.
- Contribution margin % = CM3 / net revenue. Break-even ROAS = revenue / CM2 (before ad spend). Not an actual campaign attribution calculation.
- Settlement expected = net revenue less modeled fee and shipping. Actual payouts introduce deterministic anomalies. Match tolerance = INR 0.01; compare order IDs and flag missing/mismatched payouts in a real system. Negative settlements may represent charges.
- Demand forecast = trailing 30-day mean delivered units per day × 30. Safety stock = ceil(z × population SD of daily units × sqrt(lead time)); reorder point = ceil(mean × lead time + safety stock). ABC by cumulative net revenue, using 80/95% boundaries. Shared stock is hypothetical and constant by SKU. No supplier pipeline or seasonality model.
- Monthly management P&L = CM3 less assumed fixed overhead INR 100,000 per 30-day period; does not include depreciation, tax or interest. Pricing calculator gives break-even price from fixed per-order costs and proportional channel/ad rates.
- Cash forecast: recent 28-day average weekly settlement and variable outflow, user-editable sales volume, fixed INR 25,000 weekly outflow, INR 200,000 opening cash. Assumes cash collection/payment in same week; not a balance sheet or accounting system.
- RFM-style cohort: recency of last delivered order, frequency of delivered orders and net purchase value; simple rules, no learned segmentation.
- On-time delivery = on-time delivered shipments / delivered shipments. RTO = RTO shipments / all shipments. Pickup >24h is late-dispatch proxy. Carrier comparisons are descriptive on synthetic data.
- Customer operations demo: seven-day fictional return policy; delivered and eligible cases need manual approval before any simulated refund; repeated refunds are rejected; audit events remain in browser memory. Not production authorization, security or durable persistence.

## Relationship to prior portfolio work
Earlier [Logistics ETA & Route Predictor](https://github.com/kartikvwr/Logistics-ETA-Route-Predictor) documents an XGBoost model on historical delivery data (43,594 cleaned records; held-out MAE 17.11 min, RMSE 22.08 min, R² 0.8146). This demo is a distinct synthetic operations dashboard, not a deployment of the model.
Earlier [Autonomous E-Commerce Resolution Agent](https://github.com/kartikvwr/Autonomous-E-Commerce-Resolution-Agent) documents a LangGraph / FastAPI / SQLite / RAG prototype with mock support tools. This deterministic demo isolates policy and approval logic without live AI or payment APIs.

## Limitations / production roadmap
To use real marketplace data, first validate authorized Seller Central/Seller Hub exports, fee schedules, tax treatment and settlement periods with the finance team. Add genuine order/settlement IDs, missing and duplicate row handling, reconciliation controls, cash settlement lags, supplier lead-time variation, authentication, role-based approval and persisted audit trails. GST, TDS/TCS, books, statutory filings and actual sales calls are not represented as completed work. The simplified finance dashboard measures contribution, not audited net income.
