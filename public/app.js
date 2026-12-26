import {normalize,normalizePhone,listingKey,quickCallChanges,applyQuickChanges} from './quick-call.js';
import {seedComplexes,complexKey,canonicalComplex,complexAliases,complexMatches} from './complexes.js';
import {fixedFee,balance,settlement} from './fees.js';
const $=s=>document.querySelector(s), app=$('#app'), dialog=$('#dialog');
const pref=k=>localStorage.getItem('estateos-v2.'+k);
const setPref=(k,v)=>localStorage.setItem('estateos-v2.'+k,v);
let lang=pref('lang')||'ru', mode=pref('mode')||(['127.0.0.1','localhost'].includes(location.hostname)?'device':'cloud'), theme=pref('theme')||'dark';
const tr=(ru,en)=>lang==='ru'?ru:en;
const terms={
 dashboard:'Обзор|Overview',calendar:'Календарь|Calendar',plans:'Планы|Plans',contacts:'Контакты|Contacts',portfolio:'Портфель объектов|Property portfolio',deals:'Сделки|Deals',notes:'Блокнот|Notebook',history:'Журнал изменений|Change history',settings:'Настройки|Settings',
 contact:'Контакт|Contact',property:'Объект|Property',deal:'Сделка|Deal',call:'Звонок|Call',viewing:'Показ|Viewing',task:'Задача|Task',note:'Заметка|Note',receipt:'Полученная комиссия|Fee collected',
 time:'Время|Time',title:'Название / имя|Title / name',date:'Дата|Date',owner:'Ответственный|Assigned partner',status:'Статус|Status',phone:'Телефон|Phone',language:'Язык общения|Preferred language',role:'Роль|Role',permission:'Согласие собственника|Owner permission',complex:'ЖК / адрес / квартира|Complex / address / unit',year:'Год постройки|Construction year',evidence:'Подтверждение года|Year evidence',source:'Источник / объявление|Source / listing',price:'Цена, ₸|Price, ₸',fee:'Комиссия и условия оплаты|Fee and payment terms',amount:'Сумма, ₸|Amount, ₸',board:'Ссылка на доску Miro / Excalidraw|Miro / Excalidraw board link',next:'Следующий шаг|Next action',due:'Срок следующего шага|Next action due',details:'Заметки / результат|Notes / outcome',type:'Тип записи|Record type',
 open:'Запланировано|Planned',done:'Завершено|Completed',lead:'Первый контакт|First contact',qualified:'Квалификация|Qualified',offer:'Предложение|Offer',closed:'Закрыта|Closed',lost:'Потеряна|Lost',hold:'На проверке|On hold',active:'В работе|Active',sold:'Продано|Sold',none:'Не получено|Pending',intro:'Только знакомство с покупателем|Buyer introduction only',publish:'Публикация разрешена|Authorized to publish',seller:'Продавец|Seller',buyer:'Покупатель|Buyer',landlord:'Арендодатель|Landlord',tenant:'Арендатор|Tenant',
 device:'Это устройство|This device',cloud:'Облако|Cloud',save:'Сохранить|Save',add:'Добавить запись|Add record',all:'Вся команда|Whole team',login:'Войти|Sign in',logout:'Выйти|Sign out'};
Object.assign(terms,{records:'Записи|Records',remove:'Удалить|Delete',deleted:'Удалено|Deleted',plan:'План|Plan',steps:'Этапы|Steps',goal:'Цель|Goal',deadline:'Срок|Deadline',newPlan:'Создать план|New plan',password:'Изменить пароль|Change password',accounts:'Добавить сотрудника|Add account'});
Object.assign(terms,{complexes:'Жилые комплексы|Residential complexes',quickcall:'Быстрый звонок|Quick call'});
const t=k=>terms[k]?.split('|')[lang==='ru'?0:1]||k;
const founders=['Nurassyl','Bakhtiyar'];
let names=[...founders];
const name=n=>lang==='ru' && founders.includes(n)?(n==='Nurassyl'?'Нурасыл':'Бахтияр'):n;
const icons={edit:'m4 16-1 5 5-1L20 8l-4-4z M13 7l4 4',remove:'M3 6h18 M8 6V3h8v3 M5 6l1 15h12l1-15 M10 10v7m4-7v7',records:'M3 4h18v16H3z M3 9h18m-13 4h9m-9 3h6',dashboard:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',calendar:'M3 6h18v15H3z M7 3v6m10-6v6M3 11h18',plans:'m3 7 2 2 4-5m2 3h10M3 16l2 2 4-5m2 3h10',contacts:'M15 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M3 21a8 8 0 0 1 16 0',portfolio:'M3 21h18 M5 21V8l9-5v18m0-12 5 2v10M8 12h2m-2 4h2',deals:'M3 8h18v12H3z M8 8V5h8v3m-13 5h18',notes:'M5 3h14v18H5z M8 3v18m3-13h5m-5 4h5',history:'M3 10a9 9 0 1 1 1 8 M3 4v6h6m3-4v7l4 2',settings:'M3 7h7m4 0h7M3 17h11m4 0h3 M10 4h4v6h-4z M14 14h4v6h-4z',call:'M4 3h4l2 5-2 2a15 15 0 0 0 6 6l2-2 5 2v4c-9 4-21-9-17-17z',viewing:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',receipt:'M4 6h16v14H4z M4 9h16m-6 6h4'};
icons.complexes=icons.portfolio;
const icon=k=>'<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today=()=>iso(new Date()), parse=d=>new Date(d+'T12:00:00'), fmt=(d,opt)=>parse(d).toLocaleDateString(lang==='ru'?'ru-RU':'en-GB',opt);
let page='dashboard', day=today(), month=day.slice(0,7), partner='', search='', machine=pref('actor')||names[0],state={records:[],history:[]},authenticated=false, menu=false, unavailable=false;
const local=()=>JSON.parse(pref('workspace')||'{"records":[],"history":[]}');
const actor=()=>mode==='device'?machine:state.actor;
let recordFilter='';
const paths=['dashboard','records','calendar','plans','contacts','portfolio','complexes','deals','notes','history','settings'], types=['call','viewing','task','contact','property','deal','note','receipt'];
const scheduled=r=>['call','viewing','task'].includes(r.type);
const rows=()=>state.records.filter(r=>!partner||r.owner===partner);
const events=()=>rows().flatMap(r=>[...(scheduled(r)||r.type==='plan'?[r]:[]),...(r.next&&r.due?[{...r,type:'task',date:r.due,title:r.next,status:'open'}]:[])]);
const calendarEvents=()=>[...events(),...rows().filter(r=>r.type==='deal'&&r.status==='closed')];
const btn=(action,label,value='',cls='')=>'<button type="button" class="'+cls+'" data-action="'+action+'" data-value="'+esc(value)+'">'+label+'</button>';
const options=(a,v,fn=t)=>a.map(k=>'<option value="'+esc(k)+'" '+(k===v?'selected':'')+'>'+esc(fn(k))+'</option>').join('');
const select=(id,a,v,fn)=>'<select aria-label="'+esc(id)+'" id="'+id+'">'+options(a,v,fn)+'</select>';
function toast(msg){$('#toast').textContent=msg;setTimeout(()=>{if($('#toast').textContent===msg)$('#toast').textContent=''},4000)}
async function api(path,data){const r=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{});if(!r.ok)throw Object.assign(Error(),{status:r.status});return r.json()}
async function refresh(){
 const target=mode;
 if(target==='device'){state=local();names=[...founders];unavailable=false}
 else try{const fresh=await api('workspace');if(mode!==target)return;state=fresh;names=fresh.members||founders;authenticated=true;unavailable=false}catch(e){if(mode!==target)return;authenticated=false;state={records:[],history:[]};unavailable=e.status!==401}
 render();
}
function recordLine(r){return '<div class="line"><div class="between">'+btn('edit',esc(r.title),r.id)+'<small>'+esc(name(r.owner))+'</small></div><small>'+esc([t(r.type),r.date,r.time,r.status?t(r.status):'',r.phone].filter(Boolean).join(' · '))+'</small></div>'}
function calendar(){const start=parse(month+'-01'), offset=(start.getDay()+6)%7,count=new Date(start.getFullYear(),start.getMonth()+1,0).getDate(), es=calendarEvents();let cells='';
 for(let i=0;i<Math.ceil((offset+count)/7)*7;i++){const date=new Date(start);date.setDate(i-offset+1);const d=iso(date),items=es.filter(r=>r.date===d);
 const dots=['call','viewing','task','plan','deal'].filter(k=>items.some(r=>r.type===k)).map(k=>'<i class="dot '+k+'"></i>').join('');
 cells+=btn('day','<b>'+date.getDate()+'</b><span class="dots">'+dots+(items.length?' '+items.length:'')+'</span>',d,'day '+(d.slice(0,7)!==month?'out ':'')+(d===day?'sel ':'')+(d===today()?'current ':'')+(items.length?'has':''))}
 return '<section class="panel calendar"><div class="between"><h2>'+t('calendar')+'</h2><div class="row">'+btn('month','‹','-1','tiny')+'<b>'+fmt(month+'-01',{month:'long',year:'numeric'})+'</b>'+btn('month','›','1','tiny')+'</div></div><div class="week">'+Array.from({length:7},(_,i)=>'<span>'+fmt('2025-01-'+String(6+i).padStart(2,'0'),{weekday:'short'})+'</span>').join('')+'</div><div class="grid">'+cells+'</div><div class="legend">'+['call','viewing','task','plan','deal'].map(k=>'<span><i class="dot '+k+'"></i>'+(k==='deal'?tr('Закрытая сделка','Closed deal'):t(k))+'</span>').join('')+'</div></section>'}
const blank=s=>'<div class="empty">'+s+'</div>';
function dash(){
 const es=events(), selected=calendarEvents().filter(r=>r.date===day),m=rows().filter(r=>r.date.startsWith(month)),planned=es.filter(r=>r.date.startsWith(month)),done=planned.filter(r=>r.status==='done').length;
 const overdue=es.filter(r=>r.date<today()&&r.status!=='done').sort((a,b)=>a.date.localeCompare(b.date));
 const pct=planned.length?Math.round(done/planned.length*100):0;
 return (page==='dashboard'?'<div class="cards">'+[['call',tr('Звонки','Calls'),m.filter(r=>r.type==='call'&&r.status==='done').length],['viewing',tr('Показы','Viewings'),m.filter(r=>r.type==='viewing'&&r.status==='done').length],['deals',tr('Закрытые сделки','Closed deals'),m.filter(r=>r.type==='deal'&&r.status==='closed').length],['receipt',tr('Комиссии','Fees collected'),m.filter(r=>r.type==='receipt').reduce((s,r)=>s+Number(r.amount||0),0).toLocaleString('ru-RU',{maximumFractionDigits:2}).replace(/[\u00a0\u202f]/g,' ')+' ₸']].map(([k,label,v])=>'<div class="metric"><div class="between"><span>'+label+'</span>'+icon(k)+'</div><strong>'+v+'</strong><small>'+(k==='receipt'?tr('Сумма комиссий по сделкам','Fixed deal fees')+' · '+m.filter(r=>r.type==='deal').reduce((total,r)=>total+fixedFee(r),0).toLocaleString('ru-RU').replace(/\u00a0/g,' ')+' ₸':fmt(month+'-01',{month:'long',year:'numeric'}))+'</small></div>').join('')+'</div>':'')+'<div class="lower">'+calendar()+'<div class="stack"><section class="panel"><small>'+tr('Повестка дня','Daily agenda')+'</small><h2>'+fmt(day,{day:'numeric',month:'long'})+'</h2>'+(selected.map(recordLine).join('')||blank(tr('На этот день ничего не запланировано.','Nothing scheduled for this day.')))+btn('add','＋ '+t('task'),'task','tiny')+'</section><section class="panel"><div class="between"><div><h2>'+tr('План месяца','Monthly plan')+'</h2><small>'+done+' / '+planned.length+' · '+t('done')+'</small></div><div class="ring" style="background:conic-gradient(var(--accent) '+pct+'%,var(--edge) 0)"><b>'+pct+'%</b></div></div></section></div></div><section class="panel list"><h2>'+tr('Просроченные обещания','Overdue promises')+'</h2>'+(overdue.map(recordLine).join('')||blank(tr('Просроченных обещаний нет.','No overdue promises.')))+'</section>';
}
const defaultType={contacts:'contact',deals:'deal',portfolio:'property',notes:'note',plans:'task'};
function rowAction(action,label,id){
 return '<button type="button" class="row-action" aria-label="'+esc(label)+'" title="'+esc(label)+'" data-action="'+action+'" data-value="'+esc(id)+'">'+icon(action)+'</button>';
}
function managedRow(r){
 const edit=rowAction('edit',tr('Изменить','Modify'),r.id);
 const remove=rowAction('remove',t('remove'),r.id);
 return '<div class="record-row">'+recordLine(r)+edit+remove+'</div>';
}
function listing(){let rs=rows().filter(r=>page==='records'?(!recordFilter||r.type===recordFilter):page==='deals'?['deal','receipt'].includes(r.type):r.type===defaultType[page]).filter(r=>JSON.stringify(r).toLowerCase().includes(search.toLowerCase())||(/^[+\d ()-]{3,}$/.test(search)&&r.phone?.replace(/\D/g,'').includes(search.replace(/\D/g,'')))).sort((a,b)=>b.date.localeCompare(a.date));
 return '<section class="panel"><div class="tools">'+(page==='records'?select('record-filter',['',...types,'plan'],recordFilter,k=>k?t(k):tr('Все типы','All types')):'')+'<input id="search"  aria-label="'+tr('Поиск','Search')+'" placeholder="'+tr('Поиск по имени, телефону, ЖК…','Search by name, phone, complex…')+'" value="'+esc(search)+'"></div>'+(rs.map(managedRow).join('')||blank(tr('Записей не найдено.','No matching records.')))+'</section>'}
function settings(){return '<section class="panel stack"><label>'+tr('Язык интерфейса','Interface language')+' '+select('language',['ru','en'],lang,k=>k==='ru'?'Русский':'English')+'</label><label>'+tr('Оформление','Appearance')+' '+select('theme',['dark','light'],theme,k=>k==='dark'?tr('Тёмное','Dark'):tr('Светлое','Light'))+'</label>'+(mode==='device'?'<label>'+tr('Автор на устройстве','Device author')+' '+select('actor',names,machine,name)+'</label>':authenticated?'<div class="tools">'+btn('password',t('password'))+(state.manageAccounts?btn('accounts',t('accounts')):'')+btn('logout',t('logout'))+'</div>':btn('login',t('login')))+'</section>'}
function plans(){
 const goals=rows().filter(r=>r.type==='plan').sort((a,b)=>a.date.localeCompare(b.date));
 const upcoming=events().filter(r=>r.status!=='done').sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
 const lanes=['open','active','done'].map(status=>{
  const cards=goals.filter(r=>r.status===status);
  return '<section class="lane"><div class="between"><h2>'+t(status)+'</h2><span class="pill">'+cards.length+'</span></div>'+cards.map(r=>{
   const completed=r.steps.filter(step=>step.done).length;
   return '<article class="goal"><small>'+esc(name(r.owner))+' · '+fmt(r.date,{day:'numeric',month:'short'})+'</small><h3>'+btn('edit',esc(r.title),r.id)+'</h3>'+(r.steps.length?'<progress value="'+completed+'" max="'+r.steps.length+'"></progress><small>'+t('steps')+'　'+completed+' / '+r.steps.length+'</small>':'')+'</article>';
  }).join('')+(cards.length?'':blank(tr('Пока нет планов','No plans yet')))+'</section>';
 }).join('');
 return '<div class="board">'+lanes+'</div><section class="panel list"><h2>'+tr('Предстоящие дела','Upcoming commitments')+'</h2>'+(upcoming.map(recordLine).join('')||blank(tr('Нет назначенных дел.','No scheduled commitments.')))+'</section>';
}
function confirmDelete(record){
 if(!record)return;
 modal('<form><h2>'+t('remove')+'?</h2><p>'+esc(record.title)+'</p><p>'+tr('Запись исчезнет из рабочего пространства. Действие сохранится в журнале.','This removes the record from the workspace and logs the deletion in change history.')+'</p><p role="alert" class="error"></p><div class="row">'+btn('close',tr('Отмена','Cancel'))+'<button class="danger">'+t('remove')+'</button></div></form>');
 const form=dialog.querySelector('form');
 form.onsubmit=async e=>{
  e.preventDefault();const submit=form.querySelector('.danger');submit.disabled=true;
  try{
   if(mode==='cloud')await api('delete',{id:record.id,rev:record.rev});
   else{
    const remove=()=>{
     const data=local(),current=data.records.find(r=>r.id===record.id);
     if(!current||current.rev!==record.rev)throw Object.assign(Error(),{status:409});
     if(data.records.some(r=>[r.contact,r.property,r.deal].includes(record.id)))throw Object.assign(Error(),{status:422});
     data.records=data.records.filter(r=>r.id!==record.id);
     data.history.unshift({actor:machine,stamp:new Date().toISOString(),body:{...current,deleted:true,rev:current.rev+1}});
     setPref('workspace',JSON.stringify(data));
    };
    if(navigator.locks)await navigator.locks.request('estateos-v2-save',remove);else remove();
   }
   dialog.close();await refresh();toast(t('deleted'));
  }catch(err){form.querySelector('.error').textContent=err.status===422?tr('Сначала удалите связь с этой записью в других записях.','Unlink this record from dependent records first.'):errorMsg(err);submit.disabled=false}
 };
}
function planEditor(r){
 const workspace=mode;
 const stepRow=step=>'<div class="step"><input aria-label="'+t('done')+'" type="checkbox" '+(step.done?'checked':'')+'><input aria-label="'+t('steps')+'" maxlength="300" placeholder="'+tr('Что нужно сделать?','What needs to happen?')+'" value="'+esc(step.text)+'"><button type="button" class="remove-step" aria-label="'+tr('Удалить этап','Remove step')+'">×</button></div>';
 modal('<form><div class="between"><h2>'+t(r.id?'plan':'newPlan')+'</h2>'+btn('close','×')+'</div><label>'+t('goal')+'<input name="title" required maxlength="300" value="'+esc(r.title)+'"></label><div class="plan-fields"><label>'+t('deadline')+'<input type="date" required name="date" value="'+esc(r.date)+'"></label>'+field('owner',r)+'</div><label>'+t('status')+'<select name="status">'+options(['open','active','done'],r.status)+'</select></label><h3>'+t('steps')+'</h3><div id="steps">'+r.steps.map(stepRow).join('')+'</div><button type="button" id="step-add">＋ '+tr('Добавить этап','Add step')+'</button><p class="error" role="alert"></p><button class="primary">'+t('save')+'</button></form>');
 const form=dialog.querySelector('form'),steps=$('#steps');
 $('#step-add').onclick=()=>{if(steps.children.length>=60)return;steps.insertAdjacentHTML('beforeend',stepRow({text:''}));steps.lastElementChild.children[1].focus()};
 steps.onclick=e=>{if(e.target.classList.contains('remove-step'))e.target.parentNode.remove()};
 form.onsubmit=async e=>{
  e.preventDefault();
  const rec={...r,...Object.fromEntries(new FormData(form)),steps:Array.from(steps.children,row=>({text:row.children[1].value.trim(),done:row.children[0].checked})).filter(step=>step.text)};
  const save=form.querySelector('.primary');save.disabled=true;
  try{await saveRecord(rec,r.rev||0,workspace);dialog.close();await refresh()}catch(err){form.querySelector('.error').textContent=errorMsg(err);save.disabled=false}
 };
}
function accountForm(action){
 const create=action==='accounts';
 modal('<form><div class="between"><h2>'+t(action)+'</h2>'+btn('close','×')+'</div>'+(create?'<label>'+tr('Имя для входа','Login name')+'<input required name="name" minlength="2" maxlength="40" autocomplete="off"></label>':'')+'<label>'+tr('Ваш текущий пароль','Your current password')+'<input required type="password" name="current" autocomplete="current-password"></label><label>'+tr('Новый пароль (от 8 символов)','New password (8+ characters)')+'<input required name="password" type="password" minlength="8" maxlength="256" autocomplete="new-password"></label><label>'+tr('Повторите новый пароль','Confirm new password')+'<input required name="confirm" type="password" autocomplete="new-password"></label><p class="error" role="alert"></p><button class="primary">'+t('save')+'</button></form>');
 const form=dialog.querySelector('form');
 form.onsubmit=async e=>{e.preventDefault();const {confirm,...data}=Object.fromEntries(new FormData(form)),error=form.querySelector('.error');
 if(confirm!==data.password){error.textContent=tr('Пароли не совпадают.','Passwords do not match.');return}
 const save=form.querySelector('.primary');save.disabled=true;
 try{await api(action,data);dialog.close();await refresh();toast(create?tr('Аккаунт создан','Account created'):tr('Пароль изменён','Password changed'))}
 catch(err){error.textContent=create&&err.status===409?tr('Это имя уже занято.','That login name is already in use.'):errorMsg(err);save.disabled=false}
 };
}
const phoneLayout=matchMedia('(max-width:740px)');
let sidebarHidden=pref('sidebarHidden')==='true';
function sidebarToggle(){
 const expanded=phoneLayout.matches?menu:!sidebarHidden;
 const label=expanded?tr('Скрыть боковую панель','Hide sidebar'):tr('Показать боковую панель','Show sidebar');
 return '<button type="button" class="sidebar-toggle" data-action="menu" aria-controls="sidebar" aria-expanded="'+expanded+'" aria-label="'+label+'" aria-keyshortcuts="Control+Shift+S" title="'+label+' (Ctrl+Shift+S)"><svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/></svg></button>';
}
function toggleSidebar(){
 if(phoneLayout.matches)menu=!menu;
 else{sidebarHidden=!sidebarHidden;setPref('sidebarHidden',sidebarHidden)}
 render();
 app.querySelector('.sidebar-toggle').focus();
}
phoneLayout.addEventListener('change',()=>{menu=false;render()});
document.addEventListener('keydown',e=>{
 if(dialog.open)return;
 if(e.ctrlKey&&e.shiftKey&&!e.altKey&&e.code==='KeyS'){e.preventDefault();if(!e.repeat)toggleSidebar()}
 else if(e.key==='Escape'&&phoneLayout.matches&&menu)toggleSidebar();
});
// Unified call form; no separate contact/property forms.
function directoryNames(){
 const values=[...seedComplexes,...state.records.filter(r=>r.type==='complex').map(r=>r.title),...state.records.filter(r=>r.type==='property').map(r=>r.complex)].filter(Boolean);
 const unique=new Map();for(const value of values){const canonical=canonicalComplex(value),key=complexKey(canonical);if(key&&!unique.has(key))unique.set(key,canonical)}
 return [...unique.values()].sort((a,b)=>a.localeCompare(b,'ru'));
}
function complexInput(value='',required=false){
 return '<input type="text" name="complex" id="complex-input" maxlength="160" list="complex-list" autocomplete="off" placeholder="'+tr('Начните вводить: Nexpo…','Start typing: Nexpo…')+'" '+(required?'required ':'')+'value="'+esc(value)+'"><datalist id="complex-list">'+directoryNames().map(n=>'<option value="'+esc(n)+'" label="'+esc(complexAliases(n).join(' / '))+'"></option>').join('')+'</datalist>';
}
function directory(){
 const list=directoryNames().filter(n=>complexMatches(n,search));
 return '<section class="panel"><div class="between"><h2>'+tr('Каталог ЖК Астаны','Astana residential complexes')+' · '+directoryNames().length+'</h2>'+btn('complex-add',tr('＋ Добавить ЖК','＋ Add complex'),'','primary')+'</div><p>'+tr('Начальный каталог. Добавляйте отсутствующие ЖК; список пополняется по мере работы.','Starter directory. Add missing complexes as you work.')+'</p><input id="search" aria-label="'+tr('Поиск ЖК','Search complexes')+'" placeholder="'+tr('Поиск по названию…','Search by name…')+'" value="'+esc(search)+'"><div class="complex-grid">'+list.map(n=>'<div class="line">'+esc(n)+'</div>').join('')+'</div></section>';
}
function addComplex(){
 const originalMode=mode;
 modal('<form><h2>'+tr('Добавить ЖК','Add complex')+'</h2><label>'+tr('Название ЖК','Complex name')+'<input name="title" required maxlength="160"></label><p class="error" role="alert"></p><button class="primary">'+t('save')+'</button></form>');
 const form=dialog.querySelector('form');form.onsubmit=async e=>{
  e.preventDefault();const title=new FormData(form).get('title').trim(),error=form.querySelector('.error');
  if(!title||directoryNames().some(n=>complexKey(n)===complexKey(canonicalComplex(title)))){error.textContent=tr('Название уже есть в каталоге.','Name is already in the directory.');return}
  const save=form.querySelector('.primary');save.disabled=true;
  try{await saveRecord({type:'complex',title,owner:actor(),date:today()},0,originalMode);dialog.close();await refresh();toast(tr('ЖК добавлен','Complex added'))}catch(err){error.textContent=errorMsg(err);save.disabled=false}
 };
}
function quickCall(){
 const originalMode=mode, callId=crypto.randomUUID(), now=new Date();
 modal('<form class="quick-call"><div class="between"><h2>'+tr('Быстрый звонок','Quick call')+'</h2>'+btn('close','×')+'</div><p>'+tr('Откройте объявление, позвоните и запишите результат. При согласии контакт, объект и звонок сохраняются вместе.','Open the listing, call and record the result. If accepted, contact, property and call save together.')+'</p><label>'+tr('Ссылка на объявление Krisha','Krisha listing link')+'<input name="source" type="url" required maxlength="600" placeholder="https://krisha.kz/a/show/…"></label><a id="listing-open" target="_blank" rel="noopener noreferrer" hidden>'+tr('Открыть объявление ↗','Open listing ↗')+'</a>'+field('phone',{})+'<a id="phone-call" hidden>'+tr('Позвонить','Call phone')+'</a><label>'+tr('ЖК (выберите или введите название)','Complex (select or enter a name)')+complexInput('',true)+'</label><label>'+tr('Имя собственника (необязательно)','Owner name (optional)')+'<input name="ownerName" maxlength="160"></label><label>'+tr('Название объекта / квартира (необязательно)','Property / unit title (optional)')+'<input name="propertyTitle" maxlength="300"></label>'+field('owner',{owner:partner||actor()})+field('notes',{})+'<div class="plan-fields">'+field('next',{})+field('due',{})+'</div><p class="error" role="alert"></p><div class="row"><button type="button" id="skip-call">'+tr('Нет / пропустить','No / skip')+'</button><button class="primary">'+tr('Да — сохранить','Yes — save all')+'</button></div></form>');
 const form=dialog.querySelector('form'),source=form.elements.source,phone=form.elements.phone,complex=form.elements.complex,err=form.querySelector('.error'),save=form.querySelector('.primary');
 const links=()=>{const key=listingKey(source.value),tel=normalizePhone(phone.value),a=$('#listing-open'),b=$('#phone-call');a.hidden=!key;a.href=key?'https://krisha.kz/a/show/'+key.split(':')[1]:'#';b.hidden=!tel;b.href=tel?'tel:+'+tel:'#'};
 form.addEventListener('input',links);
 // No/skip intentionally stores nothing and immediately opens the next empty call.
 $('#skip-call').onclick=()=>{dialog.close();quickCall();toast(tr('Не сохранено','Not saved'))};
 form.onsubmit=async e=>{
  e.preventDefault();const d=Object.fromEntries(new FormData(form));
  const known=directoryNames().find(n=>complexKey(n)===complexKey(canonicalComplex(d.complex)));
  d.complex=known||d.complex.trim();d.callId=callId;d.date=iso(now);d.time=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
  save.disabled=true;$('#skip-call').disabled=true;
  try{
   if(mode!==originalMode)throw Error();
   if(mode==='cloud')await api('quick-call',d);
   else{const commit=()=>{const data=local(),changes=quickCallChanges(data.records,d,names,()=>crypto.randomUUID());setPref('workspace',JSON.stringify(applyQuickChanges(data,changes,machine)))};if(navigator.locks)await navigator.locks.request('estateos-v2-save',commit);else commit()}
   dialog.close();await refresh();toast(tr('Контакт, объект и звонок сохранены','Contact, property and call saved'));quickCall();
  }catch(e){err.textContent=e.status===409?tr('Проверьте дубликаты или связь объявления с контактом.','Check duplicate records or the listing’s linked contact.'):e.status===400?tr('Проверьте номер, ссылку Krisha, ЖК и следующий шаг.','Check phone, Krisha link, complex and follow-up.'):errorMsg(e);save.disabled=false;$('#skip-call').disabled=false}
 };
 source.focus();
}

function render(){
 document.body.className=theme;document.documentElement.lang=lang;
 const locked=mode==='cloud'&&!authenticated;
 app.innerHTML='<div class="shell '+(menu?'open ':'')+(sidebarHidden?'collapsed':'')+'"><aside id="sidebar"><div class="brand"><img src="/icon.svg" alt="">EstateOS V2</div>'+paths.map((k,i)=>(i===3||i===7?'<div class="navgap"></div>':'')+btn('nav',icon(k)+' '+t(k),k,'nav '+(page===k?'active':''))).join('')+'</aside><div><div class="top"><div class="row">'+sidebarToggle()+'<small>EstateOS　/　</small><b>'+t(page)+'</b></div><div class="row">'+select('mode',['device','cloud'],mode,t)+'<span class="avatar">'+esc(actor()?.[0]||'·')+'</span></div></div><main><header><div><div class="eyebrow">'+tr('Астана · Недвижимость','Astana · Real estate')+'</div><h1>'+t(page)+'</h1></div><div class="row">'+(!locked&&!['history','settings'].includes(page)?select('partner',['',...names],partner,n=>n?name(n):t('all'))+btn('quickcall',icon('call')+' '+t('quickcall'),'','primary')+(page!=='complexes'?btn('add','＋ '+t(page==='plans'?'newPlan':'add'),page==='plans'?'plan':defaultType[page]||'call'):''):'')+'</div></header>'+
 (page==='settings'?settings():locked?'<section class="panel"><h2>'+tr('Общее пространство партнёров','Shared partner workspace')+'</h2><p>'+ (unavailable?tr('Сервер недоступен.','Server unavailable.'):tr('Войдите в свой аккаунт.','Sign in with your partner account.'))+'</p>'+btn('login',t('login'),'','primary')+'</section>':page==='dashboard'||page==='calendar'?dash():page==='plans'?plans():page==='complexes'?directory():page==='history'?'<section class="panel">'+(state.history.map(h=>'<details class="line"><summary>'+(h.body.deleted?t('deleted')+' · ':'')+esc(h.body.title)+' · '+esc(name(h.actor))+' · '+new Date(h.stamp).toLocaleString(lang)+'</summary><p>'+Object.entries(h.body).filter(([k])=>!['id'].includes(k)).map(([k,v])=>esc(t(k==='notes'?'details':k))+' — '+esc(formatValue(k,v))).join('\n')+'</p></details>').join('')||blank(tr('Изменения появятся после первой записи.','Your first saved record will appear here.')))+'</section>':listing())+'</main></div></div>';
}
const schemas={contact:['role','phone','language','source'],property:['contact','complex','year','evidence','source','price','permission','status'],deal:['contact','property','status','fee'],call:['contact','property','deal','status'],viewing:['contact','property','deal','status'],task:['contact','property','deal','status'],note:['contact','property','board'],receipt:['deal','amount']};
function formatValue(k,v){if(moneyFields.includes(k)||k==='fee')return displayMoney(k,v);if(k==='steps'&&Array.isArray(v))return v.map(step=>(step.done?'✓ ':'○ ')+step.text).join(', ');if(['property','contact','deal'].includes(k))return state.records.find(r=>r.id===v)?.title||v;if(k==='owner')return name(v);return ['type','status','permission','role'].includes(k)?t(v):v}
function nationalDigits(value){
 const digits=value.replace(/\D/g,'');
 return /^\+7/.test(value.trim()) || /^[78]\d{10}$/.test(digits)?digits.slice(1,11):digits.slice(0,10);
}
const grouped=digits=>[digits.slice(0,3),digits.slice(3,6),digits.slice(6,10)].filter(Boolean).join(' ');
dialog.addEventListener('input',e=>{
 const input=e.target;if(input.name!=='phone')return;
 const raw=input.value, caret=input.selectionStart, digits=nationalDigits(raw);
 const remaining=raw.slice(caret).replace(/\D/g,'').length;
 input.value=grouped(digits);
 let index=input.value.length,count=0;
 while(index>0&&count<remaining){if(/\d/.test(input.value[--index]))count++}
 input.setSelectionRange(index,index);
});
const moneyFields=['price','amount'];
const ungroupMoney=value=>String(value).replace(/[ \u00a0\u202f]/g,'');
function groupMoney(value){
 const raw=ungroupMoney(value);
 return raw.replace(/^\d+/,digits=>digits.replace(/\B(?=(\d{3})+(?!\d))/g,' '));
}
function groupTerms(value){
 // Leave dates, fractions and identifiers in the payment agreement readable.
 return String(value).replace(/(?<![\p{L}\d])(?:\d[\d \u00a0\u202f]*\d|\d)(?:[.,]\d+)?(?:[-/.]\d+){0,2}(?![\p{L}\d])/gu,token=>{
  if(/[-/]|[.,].*[.,]/.test(token))return token;
  return groupMoney(token);
 });
}
function displayMoney(key,value){
 return key==='fee'?groupTerms(value):groupMoney(value);
}
dialog.addEventListener('input',event=>{
 const input=event.target;
 if(event.isComposing||(!moneyFields.includes(input.name)&&input.name!=='fee'))return;
 const raw=input.value, formatted=displayMoney(input.name,raw);
 if(raw===formatted)return;
 const caret=input.selectionStart;
 const count=ungroupMoney(raw.slice(0,caret)).length;
 let position=0,seen=0;
 while(position<formatted.length && seen<count){
  if(ungroupMoney(formatted[position]))seen++;
  position++;
 }
 input.value=formatted;
 if(caret===raw.length)position=formatted.length;
 input.setSelectionRange(position,position);
});
function field(k,r){
 const v=r[k]||'',label=t(k==='notes'?'details':k);
 if(moneyFields.includes(k))return '<label>'+label+'<input type="text" inputmode="decimal" maxlength="80" name="'+k+'" pattern="[0-9 ]+([.,][0-9]{1,2})?" '+(k==='amount'?'required ':'')+'value="'+esc(groupMoney(v))+'"></label>';
 if(k==='fee')return '<label>'+label+'<input type="text" name="fee" maxlength="6000" value="'+esc(groupTerms(v))+'"></label>';
 if(k==='complex')return '<label>'+label+complexInput(v)+'</label>';
 if(k==='phone')return '<label>'+label+'<span class="phonebox"><span>+7</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel-national" pattern="[0-9]{3} [0-9]{3} [0-9]{4}" value="'+esc(grouped(nationalDigits(v)))+'"></span></label>';
 let opts={owner:names,role:['seller','buyer','tenant','landlord'],permission:['none','intro','publish'],language:['RU','KZ','EN'],status:r.type==='property'?['hold','active','sold']:r.type==='deal'?['lead','qualified','viewing','offer','closed','lost']:['open','done']}[k];
 const linked=['contact','property','deal'].includes(k);
 if(linked)opts=['',...state.records.filter(x=>x.type===k).map(x=>x.id)];
 const numeric=k==='year';
 const widget=opts?'<select name="'+k+'">'+options(opts,v||((k==='owner')?actor():''),x=>linked?(state.records.find(o=>o.id===x)?.title||'—'):k==='owner'?name(x):t(x))+'</select>':k==='notes'?'<textarea name="notes" maxlength="6000">'+esc(v)+'</textarea>':'<input name="'+k+'" '+(['date','title','amount'].includes(k)?'required ':'')+'type="'+(['date','due'].includes(k)?'date':k==='time'?'time':numeric?'number':k==='board'?'url':k==='phone'?'tel':'text')+'" '+(numeric?'min="0" step="'+(k==='year'?'1':'0.01')+'"':'maxlength="6000"')+' value="'+esc(v)+'">';
 return '<label>'+label+widget+'</label>';
}
function modal(html){dialog.innerHTML=html;if(!dialog.open)dialog.showModal()}
function errorMsg(e){return e.status===409?tr('Запись изменена партнёром. Скопируйте свои правки и откройте запись заново.','Partner changed this record. Copy your edits and reopen it.'):e.status===401?tr('Проверьте аккаунт и пароль.','Check your account and password.'):e.status===429?tr('Повторите вход через пять минут.','Try signing in again in five minutes.'):tr('Не удалось сохранить. Проверьте соединение и данные.','Could not save. Check your connection and fields.')}
async function saveRecord(rec,rev,originalMode,paidDate,createId){
 if(mode!==originalMode)throw Error();if(mode==='cloud')await api('record',{record:rec,rev,paidDate,createId});else{
 const persist=()=>{const data=local(),old=data.records.find(x=>x.id===rec.id);if((old?.rev||0)!==rev)throw Object.assign(Error(),{status:409});if(['contact','property','deal'].some(k=>rec[k]&&!data.records.some(r=>r.type===k&&r.id===rec[k])))throw Object.assign(Error(),{status:409});const body={...rec,id:rec.id||createId||crypto.randomUUID(),rev:rev+1};if(!rec.id&&data.records.some(x=>x.id===body.id))throw Object.assign(Error(),{status:409});const payment=paidDate&&settlement(body,data.records,paidDate);const changes=payment?[body,payment]:[body];data.records=[...data.records.filter(x=>x.id!==body.id),...changes];for(const item of changes)data.history.unshift({actor:machine,stamp:new Date().toISOString(),body:item});setPref('workspace',JSON.stringify(data))};
 if(navigator.locks)await navigator.locks.request('estateos-v2-save',persist);else persist()}

}
function editor(r){
 const originalMode=mode;
 const board=/^https?:\/\//i.test(r.board||'')?'<a target="_blank" rel="noopener noreferrer" href="'+esc(r.board)+'">'+tr('Открыть доску','Open board')+'</a>':'';
 modal('<form><div class="between"><h2>'+t(r.type)+'</h2>'+btn('close','×')+'</div>'+(!r.id?'<label>'+t('type')+select('kind',types,r.type,t)+'</label>':'')+['title','date',...(scheduled(r)?['time']:[]),'owner',...schemas[r.type],'notes',...(['call','viewing','contact','property','deal'].includes(r.type)?['next','due']:[])].map(k=>field(k,r)).join('')+board+'<p role="alert" class="error"></p><button class="primary">'+t('save')+'</button></form>');
 const createId=r.id?undefined:crypto.randomUUID();
 if(r.type==='deal'){
  const fee=dialog.querySelector('[name=fee]');
  fee.closest('label').insertAdjacentHTML('afterend','<label style="display:flex;align-items:center;gap:8px"><input style="width:auto" type="checkbox" id="paid-fee">'+tr('Комиссия получена','Fee collected')+'</label>');
  const check=$('#paid-fee');
  const dateLabel=document.createElement('label');
  dateLabel.textContent=tr('Дата получения оплаты','Payment received on');
  const paidOn=document.createElement('input');
  paidOn.type='date';paidOn.id='paid-on';paidOn.value=today();paidOn.max=today();paidOn.required=true;
  dateLabel.append(paidOn);check.closest('label').after(dateLabel);
  const showDate=()=>{paidOn.disabled=!check.checked||check.disabled;dateLabel.style.display=paidOn.disabled?'none':''};
  check.addEventListener('change',showDate);
  const sync=()=>{
   const deal={...r,fee:fee.value},amount=fixedFee(deal);
   const fullyPaid=amount>0&&balance(deal,state.records)===0;
   check.disabled=!amount||fullyPaid;
   check.checked=fullyPaid;showDate();
  };
  sync();fee.addEventListener('input',sync);
 }
 if(r.id&&r.type==='deal'){
  const remaining=Math.max(0,Math.round((fixedFee(r)-state.records.filter(x=>x.type==='receipt'&&x.deal===r.id).reduce((sum,x)=>sum+Number(x.amount||0),0))*100)/100);
  dialog.querySelector('form').insertAdjacentHTML('beforeend',' '+btn('collect',tr('Записать оплату','Record payment'),r.id));
  dialog.querySelector('[data-action=collect]').onclick=e=>{
   e.stopPropagation();
   editor({type:'receipt',date:today(),title:r.title,owner:r.owner,deal:r.id,amount:remaining?String(remaining):''});
  };
 }
 const form=dialog.querySelector('form');if($('#kind'))$('#kind').onchange=e=>editor({...Object.fromEntries(new FormData(form)),type:e.target.value});
 form.onsubmit=async e=>{e.preventDefault();const rec={...r,...Object.fromEntries(new FormData(form)),type:r.type,...(r.id?{id:r.id}:{})};
 for(const key of moneyFields)if(rec[key])rec[key]=ungroupMoney(rec[key]).replace(',','.');
 if(rec.type==='property'&&rec.complex){rec.complex=directoryNames().find(n=>complexKey(n)===complexKey(canonicalComplex(rec.complex)))||rec.complex.trim();rec.complexKey=normalize(rec.complex)}
  if(rec.type==='contact'){
  const initial=grouped(nationalDigits(r.phone||''));
  rec.phone=r.phone && rec.phone===initial && !/^(?:\+?7|8)?\d{10}$/.test(r.phone.replace(/[ ()-]/g,''))?r.phone:rec.phone?'+7 '+rec.phone:'';
 }
 if(Boolean(rec.next)!==Boolean(rec.due)){form.querySelector('.error').textContent=tr('Укажите шаг и срок вместе.','Enter both next action and due date.');return}
 const save=form.querySelector('.primary');save.disabled=true;
 try{await saveRecord(rec,r.rev||0,originalMode,$('#paid-fee')?.checked&&!$('#paid-fee').disabled?$('#paid-on').value:undefined,createId);
 dialog.close();await refresh();toast(tr('Сохранено','Saved'))}catch(err){form.querySelector('.error').textContent=errorMsg(err);save.disabled=false}};
}
function login(){modal('<form><div class="between"><h2>'+t('login')+'</h2>'+btn('close','×')+'</div><label>'+tr('Аккаунт','Account')+'<input required name="name" autocomplete="username" list="known-users"><datalist id="known-users">'+options(founders,'',x=>x)+'</datalist></label><label>'+tr('Пароль','Password')+'<input required name="password" type="password" autocomplete="current-password"></label><p role="alert" class="error"></p><button class="primary">'+t('login')+'</button></form>');dialog.querySelector('form').onsubmit=async e=>{e.preventDefault();try{await api('login',Object.fromEntries(new FormData(e.target)));dialog.close();await refresh()}catch(err){dialog.querySelector('.error').textContent=errorMsg(err)}}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b)return;e.preventDefault();const v=b.dataset.value;switch(b.dataset.action){
 case 'quickcall':return quickCall();case 'complex-add':return addComplex();case 'menu':return toggleSidebar();case 'nav':page=v;menu=false;search='';break;case 'month':{let d=parse(month+'-01');d.setMonth(d.getMonth()+Number(v));day=iso(d);month=day.slice(0,7);break}case 'day':day=v;month=v.slice(0,7);break;case 'remove':return confirmDelete(state.records.find(r=>r.id===v));case 'edit':{const r=state.records.find(r=>r.id===v);return r.type==='plan'?planEditor(r):editor(r)}case 'add':{const r={type:v,date:page==='plans'?today():day,owner:partner||actor()};return v==='plan'?planEditor({...r,status:'open',steps:[]}):editor(r)}case 'password':case 'accounts':return accountForm(b.dataset.action);case 'close':return dialog.close();case 'login':return login();case 'logout':try{await api('logout',{});return refresh()}catch(err){return toast(errorMsg(err))}}
 render()});
app.onchange=async e=>{const v=e.target.value;switch(e.target.id){case 'mode':mode=v;partner='';setPref('mode',v);state={records:[],history:[]};authenticated=false;render();return refresh();case 'actor':machine=v;setPref('actor',v);break;case 'theme':theme=v;setPref('theme',v);break;case 'language':lang=v;setPref('lang',v);break;case 'record-filter':recordFilter=v;break;case 'partner':partner=v;break;default:return}render()};
app.oninput=e=>{if(e.target.id==='search'){search=e.target.value;render();$('#search').focus()}};
window.addEventListener('storage',e=>{if(mode==='device'&&e.key==='estateos-v2.workspace')refresh()});
setInterval(()=>{if(mode==='cloud'&&authenticated&&!dialog.open&&!document.hidden&&document.activeElement?.id!=='search')refresh()},10000);
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
refresh();
