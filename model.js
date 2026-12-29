/* Reproducible fictional business dataset and pure calculation engine. All amounts INR, excluding GST unless stated. */
(function(root){
'use strict';
const channels=['D2C','Amazon','Flipkart'];
const round=x=>Math.round((x+Number.EPSILON)*100)/100;
const sum=(xs,fn=x=>x)=>xs.reduce((a,x)=>a+fn(x),0);
const avg=xs=>xs.length?sum(xs)/xs.length:0;
const sd=xs=>Math.sqrt(avg(xs.map(x=>(x-avg(xs))**2)));
const rate=(n,d)=>d?n/d:0;
function rng(seed=421){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const products=[
['TR-01','Packing Cubes',699,245,30,6,112],['TR-02','Cabin Backpack',2499,1040,50,9,36],
['TR-03','Toiletry Kit',899,330,35,7,15],['TR-04','Neck Pillow',599,205,25,5,180],
['TR-05','Passport Wallet',499,140,20,6,75],['TR-06','Travel Organizer',1199,440,35,8,12],
['TR-07','Luggage Tag',299,67,15,5,145],['TR-08','Shoe Pouch',399,115,18,7,50],
['TR-09','Weekender Bag',1999,810,45,10,40],['TR-10','Cable Organizer',799,260,30,6,54],
['TR-11','Travel Bottle Kit',549,185,20,8,84],['TR-12','Foldaway Tote',999,350,30,7,62]
].map(([sku,name,price,cost,freight,lead,stock])=>({sku,name,price,cost,freight,lead,stock}));
const assumptions={D2C:{fee:.025,ship:78,ads:.12,delay:2},Amazon:{fee:.17,ship:84,ads:.09,delay:7},Flipkart:{fee:.145,ship:82,ads:.08,delay:10}};
function makeOrders(){const rand=rng(),orders=[];for(let i=0;i<1800;i++){
const p=products[Math.floor(rand()*products.length)],ch=channels[Math.floor(rand()*3)],a=assumptions[ch],day=Math.floor(rand()*90),quantity=rand()<.16?2:1,discount=rand()<.42?.1:0;
const status=rand()<.065?'Returned':rand()<.045?'RTO':'Delivered',sales=round(p.price*quantity*(1-discount)),rev=status==='Delivered'?sales:0;
const cogs=status==='Delivered'?round((p.cost+p.freight)*quantity):0; // returned inventory assumed resellable
const fee=round(rev*a.fee),shipping=a.ship+(status==='Delivered'?0:55),ads=round(sales*a.ads),pack=15*quantity;
const cm1=round(rev-cogs),cm2=round(cm1-fee-shipping-pack),cm3=round(cm2-ads);
const expected=round(rev-fee-shipping),variance=i%79===0?25:i%107===0?-15:0;
orders.push({id:'O-'+String(10001+i),sku:p.sku,customer:'C-'+(1+Math.floor(rand()*650)),channel:ch,day,quantity,status,sales,rev,cogs,fee,shipping,pack,ads,cm1,cm2,cm3,expected,actual:round(expected+variance),defect:i%123===0});
}return orders}
const orders=makeOrders();
function finance(rows=orders){const revenue=sum(rows,r=>r.rev),cogs=sum(rows,r=>r.cogs),fees=sum(rows,r=>r.fee),shipping=sum(rows,r=>r.shipping),packing=sum(rows,r=>r.pack),ads=sum(rows,r=>r.ads),cm3=sum(rows,r=>r.cm3),delivered=rows.filter(r=>r.status==='Delivered').length;
const exceptions=rows.filter(r=>Math.abs(r.actual-r.expected)>.01);
return {orders:rows.length,revenue:round(revenue),cogs:round(cogs),fees:round(fees),shipping:round(shipping),packing:round(packing),ads:round(ads),cm1:round(revenue-cogs),cm2:round(revenue-cogs-fees-shipping-packing),cm3:round(cm3),margin:rate(cm3,revenue),aov:rate(revenue,delivered),roasBreakEven: revenue-cogs-fees-shipping-packing>0?revenue/(revenue-cogs-fees-shipping-packing):null,delivered,returnRate:rate(rows.filter(r=>r.status==='Returned').length,rows.length),rtoRate:rate(rows.filter(r=>r.status==='RTO').length,rows.length),defectRate:rate(rows.filter(r=>r.defect).length,rows.length),exceptions,accuracy:1-rate(exceptions.length,rows.length),expected:round(sum(rows,r=>r.expected)),actual:round(sum(rows,r=>r.actual)),variance:round(sum(rows,r=>r.actual-r.expected))}}
function inventory(rows=orders,service=1.65){let items=products.map(p=>{const daily=Array(90).fill(0);rows.filter(r=>r.sku===p.sku&&r.status==='Delivered').forEach(r=>daily[r.day]+=r.quantity);const demand=avg(daily.slice(-30)),safety=Math.ceil(service*sd(daily.slice(-30))*Math.sqrt(p.lead)),rop=Math.ceil(demand*p.lead+safety),forecast=Math.ceil(demand*30),reorder=Math.max(0,Math.ceil(demand*(p.lead+30)+safety-p.stock));return {...p,demand,safety,rop,forecast,reorder,cover:demand?p.stock/demand:null,revenue:sum(rows.filter(r=>r.sku===p.sku),r=>r.rev)}}).sort((a,b)=>b.revenue-a.revenue);
let cumulative=0,total=sum(items,p=>p.revenue);return items.map(p=>{const share=rate(cumulative,total);cumulative+=p.revenue;return {...p,abc:share<.8?'A':share<.95?'B':'C',action:p.stock<=p.rop?'Reorder now':'Monitor'}})}
function customerSegments(rows=orders){const groups={};for(const r of rows.filter(x=>x.status==='Delivered')){const c=groups[r.customer]??={id:r.customer,last:-1,freq:0,value:0};c.last=Math.max(c.last,r.day);c.freq++;c.value+=r.rev}return Object.values(groups).map(c=>({...c,recency:90-c.last,segment:c.freq>=3&&90-c.last<=30?'Loyal':90-c.last>45?'At risk':'Developing'}))}
function cashForecast(rows=orders,opening=200000,fixed=25000,volume=1){const recent=rows.filter(r=>r.day>=62),weekly=finance(recent);let cash=opening;return Array.from({length:13},(_,i)=>{const inflow=round(weekly.expected/4*volume),outflow=round((weekly.cogs+weekly.ads+weekly.packing)/4*volume+fixed),start=cash;cash=round(start+inflow-outflow);return {week:i+1,start,inflow,outflow,end:cash}})}
// Monthly management P&L, not statutory statements: fixed overhead is assumed INR 100k per 30-day period.
function monthlyPL(rows=orders,fixed=100000){return [0,1,2].map((m)=>{const f=finance(rows.filter(r=>Math.floor(r.day/30)===m));return {month:m+1,revenue:f.revenue,cogs:f.cogs,cm1:f.cm1,fees:f.fees,shipping:f.shipping,packing:f.packing,cm2:f.cm2,ads:f.ads,cm3:f.cm3,fixed,operating:round(f.cm3-fixed)}})}
function pricing(sku,channel,discount=0){const p=products.find(x=>x.sku===sku),a=assumptions[channel];if(!p||!a||discount<0||discount>1)throw Error('Invalid pricing input');const revenue=round(p.price*(1-discount)),cogs=p.cost+p.freight,fee=round(revenue*a.fee),ads=round(revenue*a.ads),cm3=round(revenue-cogs-fee-a.ship-15-ads),floor=(cogs+a.ship+15)/(1-a.fee-a.ads);return {sku,channel,revenue,cogs,fee,shipping:a.ship,pack:15,ads,cm3,margin:rate(cm3,revenue),floor,maxDiscount:Math.max(0,1-floor/p.price)}}
const leads=Array.from({length:30},(_,i)=>{const stage=['Prospect','Qualified','Proposal','Negotiation','Won','Lost'][i%6];const probability={Prospect:.1,Qualified:.3,Proposal:.55,Negotiation:.8,Won:1,Lost:0}[stage];return {id:'B2B-'+(i+1),account:['Corporate','Hotel','Club','Event agency','Retail partner'][i%5]+' '+(i+1),stage,value:15000+(i*13750)%110000,probability,age:3+(i*7)%40}});
function logistics(){const rand=rng(913);return Array.from({length:720},(_,i)=>{const region=['North','South','West','East'][i%4],courier=['Carrier A','Carrier B','Carrier C'][Math.floor(rand()*3)],distance=Math.round(25+rand()*1600),sla=distance<350?2:distance<850?3:5,pickup=Math.round(rand()*30),estimate=distance/600+pickup/24+0.4,actual=round(estimate+rand()*1.9+({ 'Carrier A':0,'Carrier B':.35,'Carrier C':.8}[courier])),cod=rand()<.48,status=rand()<(cod?.12:.035)?'RTO':'Delivered',reason=status==='RTO'?(cod?'COD refusal / address':'Failed delivery'):'',late=status==='Delivered'&&actual>sla;return {id:'S-'+(1001+i),region,courier,distance,sla,pickup,estimate:round(estimate),actual,cod,status,reason,late,lateDispatch:pickup>24}})}
const shipments=logistics();
function fulfilment(rows=shipments){const delivered=rows.filter(r=>r.status==='Delivered'),onTime=delivered.filter(r=>!r.late),rto=rows.filter(r=>r.status==='RTO'),cod=rows.filter(r=>r.cod);return {n:rows.length,delivered:delivered.length,onTime:rate(onTime.length,delivered.length),rto:rate(rto.length,rows.length),lateDispatch:rate(rows.filter(r=>r.lateDispatch).length,rows.length),codRto:rate(cod.filter(r=>r.status==='RTO').length,cod.length),avgTransit:avg(delivered.map(r=>r.actual)),late:delivered.filter(r=>r.late),rtoRows:rto}}
const baseCases=[{id:'O-4101',customer:'Sample customer A',status:'Delivered',days:4,amount:1199,payment:'Prepaid',reason:'Damaged item',state:'Open'},{id:'O-4102',customer:'Sample customer B',status:'In transit',days:0,amount:799,payment:'COD',reason:'Tracking',state:'Open'},{id:'O-4103',customer:'Sample customer C',status:'Delivered',days:15,amount:2499,payment:'Prepaid',reason:'Changed mind',state:'Open'},{id:'O-4104',customer:'Sample customer D',status:'Delivered',days:2,amount:699,payment:'COD',reason:'Wrong item',state:'Open'},{id:'O-4105',customer:'Sample customer E',status:'Dispatched',days:0,amount:999,payment:'Prepaid',reason:'Cancellation',state:'Open'}];
function newCases(){return baseCases.map(x=>({...x,events:[],refund:0}))}
function transition(c,action){const x={...c,events:[...c.events]};let message;
if(action==='track'){message='Tracking status: '+x.status}
else if(action==='return'){if(x.state!=='Open')throw Error('Return request already handled');if(x.status!=='Delivered'||x.days>7){x.state='Escalated';message='Outside simulated return policy; manual review required'}else{x.state='Pending approval';message='Return requested; human approval required'}}
else if(action==='approve'){if(x.state!=='Pending approval')throw Error('Only pending returns may be approved');x.state='Approved';message='Approved for simulated refund after item check'}
else if(action==='refund'){if(x.state!=='Approved'||x.refund>0)throw Error('Refund requires approval and cannot be repeated');x.refund=x.amount;x.state='Resolved';message='SIMULATED refund recorded; no money moved'}
else if(action==='resolve'){if(x.state!=='Open'&&x.state!=='Escalated')throw Error('Finish or review the existing return workflow first');x.state='Resolved';message='Case closed by operator'}
else throw Error('Unknown action');
x.events.push({action,message,sequence:x.events.length+1});return x}
function serviceSummary(cases){return {open:cases.filter(x=>x.state!=='Resolved').length,resolved:cases.filter(x=>x.state==='Resolved').length,refunds:sum(cases,x=>x.refund),approvals:cases.filter(x=>x.state==='Pending approval').length}}
const api={products,channels,orders,finance,inventory,customerSegments,cashForecast,monthlyPL,pricing,leads,shipments,fulfilment,newCases,transition,serviceSummary,round,sum,avg,rate};
if(typeof module!=='undefined')module.exports=api;else root.OPS=api;
})(typeof window!=='undefined'?window:this);
