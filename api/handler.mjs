import {quickCallChanges,normalize} from '../public/quick-call.js';
import {complexKey,canonicalComplex} from '../public/complexes.js';
import {get, put, head, BlobNotFoundError} from '@vercel/blob';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomUUID,createHash,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {settlement,fixedFee} from '../public/fees.js';
const hashPassword=promisify(scrypt);
const digest=s=>createHash('sha256').update(s).digest('hex');
const fail=status=>{throw Object.assign(new Error(),{status})};
const partners=['Nurassyl','Bakhtiyar'];
const production=true;
const types=['contact','property','deal','call','viewing','task','note','receipt','plan','complex'];
const fields=['title','date','time','owner','notes','status','phone','language','role','permission','complex','year','evidence','source','price','fee','amount','contact','property','deal','board','next','due','complexKey','outcome'];

async function route(req,res,db,url,data){
 const json=(status,body)=>({status,body});
  const token=digest((req.headers.cookie||'').match(/(?:^|; )estateos_v2_sid=([a-f0-9]{64})(?:;|$)/)?.[1]||'');
  const session=db.prepare('SELECT name FROM sessions WHERE token=? AND expires>?').get(token,Date.now());
  if(req.method==='POST'&&url.pathname==='/api/login'){
   if(typeof data.name!=='string'||!db.prepare('SELECT 1 FROM users WHERE name=?').get(data.name)||typeof data.password!=='string'||data.password.length>1024)fail(401);
   let a=db.prepare('SELECT * FROM attempts WHERE name=?').get(data.name);
   if(!a||a.start<Date.now()-300000)db.prepare('INSERT OR REPLACE INTO attempts VALUES(?,?,0)').run(data.name,Date.now());
   else if(a.count>=10)fail(429);
   db.prepare('UPDATE attempts SET count=count+1 WHERE name=?').run(data.name);
   const user=db.prepare('SELECT * FROM users WHERE name=?').get(data.name);
   if(!user||!timingSafeEqual(user.hash,await hashPassword(data.password,user.salt,64)))fail(401);
   if(!db.prepare('SELECT 1 FROM users WHERE name=? AND salt=?').get(user.name,user.salt))fail(401);
   db.prepare('DELETE FROM attempts WHERE name=?').run(data.name);
   db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
   const estateos_v2_sid=randomBytes(32).toString('hex');
   db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(sid),user.name,Date.now()+604800000);
   res.setHeader('Set-Cookie','estateos_v2_sid='+sid+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800'+(production?'; Secure':''));
   return json(200,{name:user.name});
  }
  if(!session)fail(401);
  if(req.method==='POST'&&['/api/password','/api/accounts'].includes(url.pathname)){
   const create=url.pathname==='/api/accounts';
   if(create&&!partners.includes(session.name))fail(403);
   if(typeof data.password!=='string'||data.password.length<8||data.password.length>256)fail(400);
   const name=create?data.name?.trim():session.name;
   if(typeof name!=='string'||!/^\p{L}[\p{L}\p{N} ._-]{1,39}$/u.test(name))fail(400);
   const user=db.prepare('SELECT * FROM users WHERE name=?').get(session.name);
   if(typeof data.current!=='string'||data.current.length>1024||!timingSafeEqual(user.hash,await hashPassword(data.current,user.salt,64)))fail(401);
   const salt=randomBytes(16).toString('hex'), hash=await hashPassword(data.password,salt,64);
   if(!db.prepare('SELECT 1 FROM sessions WHERE token=? AND expires>?').get(token,Date.now()))fail(401);
   if(create){
    if(db.prepare('SELECT 1 FROM users WHERE lower(name)=lower(?)').get(name))fail(409);
    db.prepare('INSERT INTO users VALUES(?,?,?)').run(name,salt,hash);
   }else{
    if(!db.prepare('UPDATE users SET salt=?,hash=? WHERE name=? AND salt=?').run(salt,hash,name,user.salt).changes)fail(409);
    db.prepare('DELETE FROM sessions WHERE name=? AND token<>?').run(name,token);
   }
   return json(200,{});
  }
  if(req.method==='POST'&&url.pathname==='/api/logout'){
   db.prepare('DELETE FROM sessions WHERE token=?').run(token);
   res.setHeader('Set-Cookie','estateos_v2_sid=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0');return json(200,{});
  }
  if(req.method==='GET'&&url.pathname==='/api/workspace'){
   return json(200,{actor:session.name,members:db.prepare('SELECT name FROM users ORDER BY rowid').all().map(row=>row.name),manageAccounts:partners.includes(session.name),records:db.prepare('SELECT body FROM records').all().map(x=>JSON.parse(x.body)),history:db.prepare('SELECT actor,stamp,body FROM history ORDER BY seq DESC LIMIT 300').all().map(x=>({...x,body:JSON.parse(x.body)}))});
  }
  if(req.method==='POST'&&url.pathname==='/api/delete'){
   if(typeof data.id!=='string'||!Number.isInteger(data.rev))fail(400);
   db.exec('BEGIN IMMEDIATE');
   try{
    const row=db.prepare('SELECT * FROM records WHERE id=?').get(data.id);
    if(!row||row.rev!==data.rev)fail(409);
    const linked=db.prepare(`SELECT 1 FROM records WHERE json_extract(body,'$.contact')=? OR json_extract(body,'$.property')=? OR json_extract(body,'$.deal')=? LIMIT 1`).get(data.id,data.id,data.id);
    if(linked)fail(422);
    const entry={...JSON.parse(row.body),rev:row.rev+1,deleted:true};
    db.prepare('INSERT INTO history(id,actor,stamp,body) VALUES(?,?,?,?)').run(row.id,session.name,new Date().toISOString(),JSON.stringify(entry));
    db.prepare('DELETE FROM records WHERE id=?').run(row.id);
    db.exec('COMMIT');
   }catch(e){db.exec('ROLLBACK');throw e}
   return json(200,{});
  }
  if(req.method==='POST'&&url.pathname==='/api/quick-call'){
   db.exec('BEGIN IMMEDIATE');
   try{
    const records=db.prepare('SELECT body FROM records').all().map(x=>JSON.parse(x.body));
    const owners=db.prepare('SELECT name FROM users').all().map(x=>x.name);
    const changes=quickCallChanges(records,{...data,complex:canonicalComplex(data.complex)},owners,randomUUID);
    for(const record of changes){
     const body=JSON.stringify(record);
     db.prepare('INSERT OR REPLACE INTO records VALUES(?,?,?)').run(record.id,record.rev,body);
     db.prepare('INSERT INTO history(id,actor,stamp,body) VALUES(?,?,?,?)').run(record.id,session.name,new Date().toISOString(),body);
    }
    db.exec('COMMIT');return json(200,{saved:changes.length});
   }catch(e){db.exec('ROLLBACK');throw e}
  }
  if(req.method==='POST'&&url.pathname==='/api/record'){
   const {record:r,rev}=data;
   if(!r||!types.includes(r.type)||typeof r.owner!=='string'||!db.prepare('SELECT 1 FROM users WHERE name=?').get(r.owner)||!r.title?.trim()||!/^\d{4}-\d\d-\d\d$/.test(r.date))fail(400);
   if(fields.some(k=>r[k]!=null&&(typeof r[k]!=='string'||r[k].length>6000)))fail(400);
   if(data.createId!==undefined&&(typeof data.createId!=='string'||!/^[-a-f0-9]{36}$/.test(data.createId)))fail(400);
   if(data.paidDate!==undefined&&(r.type!=='deal'||!/^\d{4}-\d{2}-\d{2}$/.test(data.paidDate)||!fixedFee(r)||!Number.isSafeInteger(Math.round(fixedFee(r)*100))))fail(400);
   if(r.type==='complex'&&db.prepare("SELECT body FROM records WHERE json_extract(body,'$.type')='complex'").all().some(x=>{const old=JSON.parse(x.body);return old.id!==r.id&&complexKey(canonicalComplex(old.title))===complexKey(canonicalComplex(r.title))}))fail(409);
   const id=r.id||data.createId||randomUUID(), prev=db.prepare('SELECT * FROM records WHERE id=?').get(id);
   if((prev?.rev||0)!==rev||(!prev&&r.id))fail(409);
   if(prev&&JSON.parse(prev.body).type!==r.type)fail(400);
   for(const k of ['contact','property','deal'])if(r[k]&&JSON.parse(db.prepare('SELECT body FROM records WHERE id=?').get(r[k])?.body||'{}').type!==k)fail(400);
   const clean={id,type:r.type,rev:rev+1,...Object.fromEntries(fields.filter(k=>r[k]!=null).map(k=>[k,r[k]]))};
   if(r.type==='plan'){
    if(!['open','active','done'].includes(r.status)||!Array.isArray(r.steps)||r.steps.length>60||r.steps.some(step=>!step||typeof step.text!=='string'||!step.text.trim()||step.text.length>300||typeof step.done!=='boolean'))fail(400);
    clean.steps=r.steps.map(({text,done})=>({text,done}));
   }
   const body=JSON.stringify(clean);
   db.exec('BEGIN');try{
    db.prepare('INSERT OR REPLACE INTO records VALUES(?,?,?)').run(id,clean.rev,body);
    db.prepare('INSERT INTO history(id,actor,stamp,body) VALUES(?,?,?,?)').run(id,session.name,new Date().toISOString(),body);
    if(data.paidDate){
     const receipts=db.prepare("SELECT body FROM records WHERE json_extract(body,'$.deal')=?").all(id).map(row=>JSON.parse(row.body));
     const payment=settlement(clean,receipts,data.paidDate);
     if(payment){
      const entry=JSON.stringify(payment);
      db.prepare('INSERT INTO records VALUES(?,?,?)').run(payment.id,1,entry);
      db.prepare('INSERT INTO history(id,actor,stamp,body) VALUES(?,?,?,?)').run(payment.id,session.name,new Date().toISOString(),entry);
     }
    }
    db.exec('COMMIT');
   }catch(e){db.exec('ROLLBACK');throw e}
   return json(200,clean);
  }
  fail(404);
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method==='POST'&&(req.headers['content-type']!=='application/json'||(req.headers.origin&&req.headers.origin!=='https://'+req.headers.host)))return res.status(403).end();
 const path=new URL(req.url,'https://localhost');
 const url={pathname:'/api/'+(req.query.route||path.pathname.split('/').pop())};
 const dir=await mkdtemp(join(tmpdir(),'practice-'));
 const file=join(dir,'db.sqlite');let db;
 try{
  let version;
  if(req.method==='POST'){
   try{version=(await head('estateos-v2.sqlite')).etag}
   catch(err){if(!(err instanceof BlobNotFoundError))throw err}
  }
  const existing=await get('estateos-v2.sqlite',{access:'private',useCache:false});
  if(req.method==='POST'&&existing&&!version)return res.status(409).json({error:409});
  if(existing){await writeFile(file,Buffer.from(await new Response(existing.stream).arrayBuffer()))}
  db=new DatabaseSync(file);
  if(!existing){
   db.exec(`
CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY, salt TEXT, hash BLOB);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, name TEXT, expires INTEGER);
CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, rev INTEGER, body TEXT);
CREATE TABLE IF NOT EXISTS history(seq INTEGER PRIMARY KEY, id TEXT, actor TEXT, stamp TEXT, body TEXT);
CREATE TABLE IF NOT EXISTS attempts(name TEXT PRIMARY KEY, start INTEGER, count INTEGER);`);
   let existingAccounts=[];
   // This is a read-only bootstrap of partner login hashes in the same private Blob store.
   // Never copy V1 sessions, records, history, or login attempts; never write the V1 blob.
   const v1=await get('practice.sqlite',{access:'private',useCache:false});
   if(v1){
    const sourceFile=join(dir,'v1-readonly.sqlite');
    await writeFile(sourceFile,Buffer.from(await new Response(v1.stream).arrayBuffer()));
    const sourceDb=new DatabaseSync(sourceFile,{readOnly:true});
    try{existingAccounts=sourceDb.prepare('SELECT name,salt,hash FROM users').all().filter(u=>partners.includes(u.name));}finally{sourceDb.close()}
   }
   for(const name of partners){
    const prior=existingAccounts.find(u=>u.name===name);
    if(prior){db.prepare('INSERT INTO users VALUES(?,?,?)').run(name,prior.salt,prior.hash);continue;}
    const password=process.env['PRACTICE_'+name.toUpperCase()+'_PASSWORD'];
    if(!password||password.length<8)throw Error('Configure initial practice account passwords');
    const salt=randomBytes(16).toString('hex');
    db.prepare('INSERT INTO users VALUES(?,?,?)').run(name,salt,await hashPassword(password,salt,64));
   }
  }
  const before=db.prepare('SELECT total_changes() AS n').get().n;
  let result;
  try{result=await route(req,res,db,url,req.body||{})}catch(e){if(!e.status)throw e;result={status:e.status,body:{error:e.status}}}
  const changed=before!==db.prepare('SELECT total_changes() AS n').get().n;
  db.close();db=null;
  if(changed)await put('estateos-v2.sqlite',await readFile(file),{access:'private',addRandomSuffix:false,allowOverwrite:!!existing,...(existing?{ifMatch:version}:{})});
  res.status(result.status).json(result.body);
 }catch(e){res.removeHeader('Set-Cookie');const status=(e.name==='BlobPreconditionFailedError'||/precondition failed/i.test(e.message))?409:503;console.error('Practice storage:',e.name,String(e.message).replace(/(?:https?:\/\/|vercel_blob_)[^ ]+/g,'[redacted]').slice(0,300));res.status(status).json({error:status})}
 finally{db?.close();await rm(dir,{recursive:true,force:true})}
}
