// Shared atomic call workflow, used by device and cloud workspaces.
export const normalize = value => String(value??'').normalize('NFKC').trim().toLocaleLowerCase().replace(/ё/g,'е').replace(/^жк\s+/u,'').replace(/[^\p{L}\p{N}]+/gu,'');
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
export function normalizePhone(value){
 const d=String(value??'').replace(/\D/g,'');
 return d.length===10?'7'+d: /^[78]\d{10}$/.test(d)?'7'+d.slice(1):'';
}
export function listingKey(value){
 try{const u=new URL(value);if(!['https:','http:'].includes(u.protocol)||!['krisha.kz','www.krisha.kz'].includes(u.hostname))return '';const m=u.pathname.match(/^\/a\/show\/(\d+)\/?$/);return m?'krisha:'+m[1]:''}catch{return ''}
}
const text=(v,max=6000)=>{if(v===undefined||v===null)return '';if(typeof v!=='string'||v.length>max)fail('Invalid input');return v.trim()};
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T00:00:00Z'));
export function quickCallChanges(records,input,validOwners,idFactory,stamp=new Date()){
 const owner=text(input.owner,40), callId=text(input.callId,36);
 if(!validOwners.includes(owner)||!/^[-a-f0-9]{36}$/.test(callId))fail('Invalid owner or call ID');
 const phone=normalizePhone(input.phone), complex= text(input.complex,160), source=text(input.source,600), key=listingKey(source);
 const next=text(input.next,300), due=text(input.due,10), notes=text(input.notes), ownerName=text(input.ownerName,160), title=text(input.propertyTitle,300);
 const day=text(input.date,10), time=text(input.time,5);
 if(!phone||!key||!complex||!date(day)||!/^\d{2}:\d{2}$/.test(time)||Boolean(next)!==Boolean(due)||(due&&!date(due)))fail('Check phone, listing, complex, and follow-up');
 const prior=records.find(r=>r.id===callId);
 if(prior){if(prior.type==='call'&&prior.source===source&&normalizePhone(prior.phone)===phone&&prior.owner===owner)return [];fail('Call ID conflict',409)}
 const matches=records.filter(r=>r.type==='contact'&&normalizePhone(r.phone)===phone);
 if(matches.length>1)fail('Duplicate contact: resolve manually',409);
 let contact=matches[0];
 const listingMatches=records.filter(r=>r.type==='property'&&listingKey(r.source)===key);
 if(listingMatches.length>1)fail('Duplicate property: resolve manually',409);
 let property=listingMatches[0];
 if(property?.contact&&property.contact!==contact?.id)fail('Listing belongs to another contact: check manually',409);
 const changes=[];
 if(!contact){contact={id:idFactory(),type:'contact',rev:1,title:ownerName||'+'+phone,owner,date:day,role:'seller',phone:'+'+phone,source,notes:''};changes.push(contact)}
 if(!property){property={id:idFactory(),type:'property',rev:1,title:title||complex+' · '+key.split(':')[1],owner,date:day,contact:contact.id,complex,complexKey:normalize(complex),source:'https://krisha.kz/a/show/'+key.split(':')[1],permission:'none',status:'active',notes:''};changes.push(property)}
 else if(!property.contact){property={...property,contact:contact.id,rev:property.rev+1};changes.push(property)}
 // Retain existing record fields and owner assignments; the call stores its own outcome.
 const call={id:callId,type:'call',rev:1,title:complex+' · '+(ownerName||contact.title),date:day,time,owner,contact:contact.id,property:property.id,complex,complexKey:normalize(complex),phone:'+'+phone,source,status:'done',outcome:'accepted',notes,next,due};
 changes.push(call);
 return changes;
}
export function applyQuickChanges(data,changes,actor,stamp=new Date().toISOString()){
 return {...data,records:[...data.records.filter(r=>!changes.some(c=>c.id===r.id)),...changes],history:[...changes.slice().reverse().map(body=>({actor,stamp,body})),...data.history]};
}
