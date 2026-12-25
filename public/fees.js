export function fixedFee(r){
 const value=(r.fee||'').replace(/[\s₸]/g,'').replace(',','.');
 return /^\d+(?:\.\d{1,2})?$/.test(value)?Number(value):0;
}
export function balance(deal,records){
 const paid=records.filter(r=>r.type==='receipt'&&r.deal===deal.id).reduce((sum,r)=>sum+Math.round(Number(r.amount)*100),0);
 return Math.max(0,Math.round(fixedFee(deal)*100)-paid)/100;
}
export function settlement(deal,records,date){
 if(!fixedFee(deal)||!Number.isSafeInteger(Math.round(fixedFee(deal)*100)))throw new Error('Invalid fee');
 const amount=balance(deal,records);
 return amount?{id:crypto.randomUUID(),rev:1,type:'receipt',title:deal.title,date,owner:deal.owner,deal:deal.id,amount:String(amount)}:null;
}
