async function api(path, options){
  if(!/^https?:$/.test(location.protocol)) throw Error('Open Stipulens through Flask at http://127.0.0.1:5001, not as an HTML file.');
  let response;
  try { response=await fetch(path,options); }
  catch(e){ throw Error('Cannot reach Flask at '+location.origin+'. Check that the server is running, then retry.'); }
  let data;
  try { data=await response.json(); }
  catch(e){ throw Error('Server returned HTTP '+response.status+' instead of JSON. Check the Flask terminal and confirm you opened the Flask URL.'); }
  if(!response.ok) throw Error(data.error || 'HTTP '+response.status);
  return data;
}
const $=id=>document.getElementById(id),doc=$('document'),out=$('output');
const welcome=out.innerHTML; let history=[],busy=false,uploading=false,toastTimer, chats=[], current=null, records=[], attachmentName="", pendingAttachment=false;
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3500)}
function sync(){renderSuggestions();const expand=$('expandWorkspace');if(expand){const hasConversation=history.length>0||records.length>0;expand.hidden=!hasConversation;}const locked=busy||uploading;doc.readOnly=locked;for(const id of ['sample','file','reset','newChat','home','ask','saveDoc','clearDoc'])$(id).disabled=locked;$('analyze').disabled=locked||!doc.value.trim();$('export').disabled=$('report').disabled=locked||!history.length;$('count').textContent=`${doc.value.length.toLocaleString()} characters`;$('attachment').hidden=!doc.value.trim()&&!uploading;$('attachmentLabel').textContent=uploading?'Uploading document…':(attachmentName||'Pasted agreement')+' · '+(pendingAttachment?'Ready to send':'Available for follow-up')+' · '+doc.value.length.toLocaleString()+' characters';$('removeAttachment').disabled=locked;$('attach').disabled=locked;document.querySelectorAll('.history-item').forEach(b=>b.disabled=locked)}
function inline(n,t){
  const pattern=/(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|<br\s*\/?\s*>|`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_)/gi;
  for(const part of t.split(pattern)){
    const link=part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if(link){const a=el('a',link[1]);a.href=link[2];a.target='_blank';a.rel='noopener noreferrer';n.append(a)}
    else if(/^<br\s*\/?\s*>$/i.test(part))n.append(document.createElement('br'));
    else if(part.startsWith('`')&&part.endsWith('`')&&part.length>1)n.append(el('code',part.slice(1,-1)));
    else if(/^(\*\*|__).*\1$/.test(part)){const strong=el('strong');inline(strong,part.slice(2,-2));n.append(strong)}
    else if(/^(\*|_).*\1$/.test(part)&&part.length>1)n.append(el('em',part.slice(1,-1)));
    else n.append(document.createTextNode(part));
  }
}
function markdown(text){
  const box=el('div','','markdown');let code=null,table=null,list=null;
  const lines=text.split(/\r?\n/);
  const isRow=l=>l.trim().startsWith('|')&&l.trim().endsWith('|');
  const separator=l=>/^\s*\|[\s:|\-]+\|\s*$/.test(l);
  for(let i=0;i<lines.length;i++){
    const line=lines[i];
    if(line.startsWith('```')){if(code)code=null;else{code=el('pre');box.append(code)}table=null;list=null;continue}
    if(code){code.textContent+=line+'\n';continue}
    if(isRow(line)){
      list=null;if(separator(line))continue;
      const header=!table&&i+1<lines.length&&separator(lines[i+1]);
      if(!table){const wrap=el('div','','table-scroll');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Scrollable comparison table');table=el('table');wrap.append(table);box.append(wrap)}
      const tr=el('tr');for(const cell of line.trim().slice(1,-1).split(/(?<!\\)\|/)){const td=el(header?'th':'td');if(header)td.scope='col';inline(td,cell.trim().replace(/\\\|/g,'|') || 'Not specified');tr.append(td)}
      if(header){const head=el('thead');head.append(tr);table.append(head)}else{let body=table.tBodies[0];if(!body){body=el('tbody');table.append(body)}body.append(tr)}continue;
    }
    table=null;if(!line.trim()){list=null;continue}
    const item=line.match(/^\s*([-*+]|\d+\.)\s+(.*)/);
    if(item){const tag=/\d/.test(item[1])?'ol':'ul';if(!list||list.tagName.toLowerCase()!==tag){list=el(tag);box.append(list)}const li=el('li');inline(li,item[2]);list.append(li);continue}
    list=null;const h=line.match(/^#{1,6}\s+(.*)/);const n=el(h?'h4':'p');inline(n,h?h[1]:line);box.append(n);
  }return box;
}
function message(role,text,sources=[],status='',filename='',reportMeta=null){if(out.classList.contains('empty')){out.className='conversation';out.replaceChildren()}const card=el('article','','message '+role);card.append(el('small',role==='user'?'YOU':'STIPULENS'),markdown(text));if(filename)card.insertBefore(el('div','▤ '+filename,'sent-attachment'),card.children[1]);if(status)card.append(el('small',status,'search-status'));if(sources.length){const list=el('div','','sources');sources.forEach((s,i)=>{const a=el('a',`[${i+1}] ${s.title} — ${s.status || "Search result · not independently verified"}`);if(/^https?:\/\//i.test(s.url)){a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';list.append(a)}});card.append(list)}if(reportMeta)addReportAction(card,reportMeta);out.append(card);return card}

const HISTORY_KEY='stipulens-history-v1';
function persist(){try{localStorage.setItem(HISTORY_KEY,JSON.stringify({chats,active:current?.id??null}));}catch(e){toast('History could not be saved on this device. Export important chats.');}}
function save(){if(!history.length)return;if(!current){current={id:Date.now(),title:history[0].content.slice(0,65)};chats.unshift(current)}Object.assign(current,{history:structuredClone(history),records:structuredClone(records),doc:doc.value,attachmentName,pendingAttachment,mode:$('mode').value,intelligence:$('intelligence').value});persist();renderHistory()}
function restore(c){current=c;history=structuredClone(c.history);records=structuredClone(c.records);doc.value=c.doc||'';attachmentName=c.attachmentName||'';pendingAttachment=!!c.pendingAttachment;$('mode').value=c.mode||'general';$('intelligence').value=c.intelligence||'balanced';$('question').value='';out.replaceChildren();out.className='conversation';for(const r of records)message(...r);sync();out.scrollTop=out.scrollHeight}
function renderHistory(){const list=$('historyList');list.replaceChildren();const q=$('historySearch').value.toLowerCase();const filtered=chats.filter(c=>c.title.toLowerCase().includes(q));if(!filtered.length)list.append(el('p',q?'No matching conversations.':'No conversations yet. Your first chat will appear here.'));for(const c of filtered){const row=el('div');row.style.cssText='display:flex;align-items:center;gap:4px';const b=el('button',c.title,'history-item');b.style.flex='1';b.append(el('small',c.history.length/2+' exchange(s)'));b.onclick=()=>{if(busy||uploading)return;save();restore(c);persist()};const del=el('button','✕','history-item');del.style.cssText='width:auto;flex:none;padding:8px';del.setAttribute('aria-label','Delete '+c.title);del.onclick=()=>{if(busy||uploading)return;if(!confirm('Delete this conversation from this browser?'))return;chats=chats.filter(x=>x!==c);if(current===c){current=null;history=[];records=[];reset()}persist();renderHistory()};row.append(b,del);list.append(row)}}
function reset(){if(busy||uploading)return;save();shell.classList.remove('workspace-expanded');$('expandWorkspace').setAttribute('aria-pressed','false');$('expandWorkspace').textContent='⤢ Expand workspace';current=null;history=[];records=[];doc.value='';attachmentName='';pendingAttachment=false;$('question').value='';$('mode').value='general';out.className='empty';out.innerHTML=welcome;persist();renderHistory();sync()}
function loadHistory(){try{const stored=JSON.parse(localStorage.getItem(HISTORY_KEY)||'null');if(!stored||!Array.isArray(stored.chats))return;chats=stored.chats.filter(c=>c&&typeof c.title==='string'&&Array.isArray(c.history)&&Array.isArray(c.records));const active=chats.find(c=>c.id===stored.active);if(active)restore(active)}catch(e){toast('Saved history could not be restored.')}}
$('reset').onclick=$('newChat').onclick=$('home').onclick=reset;$('historySearch').oninput=renderHistory;
const shell=document.querySelector('.shell');if(innerWidth<=760)shell.classList.add('hide-left','hide-right');$('toggleLeft').onclick=()=>shell.classList.toggle('hide-left');$('toggleRight').onclick=()=>shell.classList.toggle('hide-right');$('expandWorkspace').onclick=()=>{if($('expandWorkspace').hidden)return;const expanded=shell.classList.toggle('workspace-expanded');if(innerWidth>760&&innerWidth<=1100){shell.classList.toggle('hide-left',expanded);shell.classList.toggle('hide-right',expanded)}$('expandWorkspace').setAttribute('aria-pressed',String(expanded));$('expandWorkspace').textContent=expanded?'⤡ Restore layout':'⤢ Expand workspace';$('expandWorkspace').title=expanded?'Restore original layout':'Expand answer workspace';};
try{document.body.classList.toggle('dark',localStorage.getItem('stipulens-theme')==='dark')}catch{};$('theme').onclick=()=>{const dark=document.body.classList.toggle('dark');try{localStorage.setItem('stipulens-theme',dark?'dark':'light')}catch{}};
function openDoc(){if(!busy&&!uploading)$('docDialog').showModal()};$('attach').onclick=()=>{if(!busy&&!uploading)$('file').click()};$('openDoc').onclick=openDoc;let savedRegion='';try{savedRegion=localStorage.getItem('stipulens-region')||''}catch{};$('region').value=savedRegion;$('settings').onclick=()=>$('settingsDialog').showModal();$('settingsDialog').addEventListener('close',()=>{$('region').value=savedRegion});$('settingsForm').onsubmit=e=>{e.preventDefault();savedRegion=$('region').value.trim();let kept=true;try{localStorage.setItem('stipulens-region',savedRegion)}catch{kept=false}$('settingsDialog').close();toast(kept?'Settings saved':'Settings saved for this visit only')};document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
document.addEventListener('click',e=>{if(e.target.closest('#quickDoc'))openDoc();const b=e.target.closest('[data-action]');if(!b||busy||uploading)return;const m=b.dataset.action;$('mode').value=m;renderSuggestions();if(m==='verify'){$('live').checked=true;$('question').value='Check the credibility of this source: '}else if(m==='legal'){$('live').checked=true;$('question').value='Help me find appropriate legal assistance for: '}else if(m==='charges'){$('question').value='Identify charges, renewal fees and missing pricing information.';if(!doc.value.trim())openDoc()}else $('question').value='';$('question').focus()});
function documentChanged(){attachmentName='';pendingAttachment=!!doc.value.trim();sync();}
doc.oninput=documentChanged;
doc.addEventListener('paste',e=>{const text=e.clipboardData?.getData('text/plain');if(!text)return;e.preventDefault();const start=doc.selectionStart,end=doc.selectionEnd;doc.setRangeText(text,start,end,'end');documentChanged();$('docStatus').textContent='Pasted '+text.length.toLocaleString()+' characters. Total stored: '+doc.value.length.toLocaleString()+'. Scroll to view the entire document.';});
$('copyDoc').onclick=async()=>{try{await navigator.clipboard.writeText(doc.value);$('docStatus').textContent='Copied all '+doc.value.length.toLocaleString()+' characters.'}catch{doc.focus();doc.select();$('docStatus').textContent='Press Ctrl+C to copy the selected full document.'}};
$('question').addEventListener('paste',e=>{const text=e.clipboardData?.getData('text/plain');if(!text||text.length<=4000||busy||uploading)return;e.preventDefault();if(doc.value.trim()&&!confirm('Replace the current attached document with this pasted text?'))return;doc.value=text;documentChanged();openDoc();$('docStatus').textContent='Long paste attached in full: '+doc.value.length.toLocaleString()+' characters. Add your question separately.';});$('removeAttachment').onclick=()=>{doc.value='';attachmentName='';pendingAttachment=false;sync();save()};$('saveDoc').onclick=()=>{$('docDialog').close();sync();save()};$('clearDoc').onclick=$('removeAttachment').onclick;$('sample').onclick=()=>{doc.value='Fictional subscription: A seven-day free trial converts to ₹499 per month unless cancelled 24 hours before expiry. Fees are non-refundable. Usage data may be shared with advertisers.';attachmentName='Example agreement';pendingAttachment=true;sync();toast('Fictional example loaded')};
async function upload(f){if(!f||busy||uploading)return;uploading=true;$('uploadError').textContent='';sync();try{const data=new FormData();data.append('file',f);const r=await api('/api/upload',{method:'POST',body:data});doc.value=r.text;attachmentName=f.name;pendingAttachment=true;if($('docDialog').open)$('docDialog').close();$('uploadError').textContent='';toast('Imported '+f.name);$('question').focus()}catch(e){$('uploadError').textContent='Upload failed: '+e.message;toast(e.message)}finally{uploading=false;$('file').value='';sync()}}
$('file').onchange=e=>upload(e.target.files[0]);const zone=$('dropzone');for(const event of ['dragenter','dragover','dragleave','drop'])zone.addEventListener(event,e=>{e.preventDefault();zone.classList.toggle('drag',event==='dragenter'||event==='dragover')});zone.addEventListener('drop',e=>upload(e.dataTransfer.files[0]));
async function run(q,review=false){if(busy||uploading)return;if(!q.trim()){if(!doc.value.trim()||!pendingAttachment)return;q='Summarize the attached document and highlight important findings.'}const filename=pendingAttachment&&doc.value.trim()?(attachmentName||'Pasted agreement'):'';busy=true;$('uploadError').textContent='';sync();const user=message('user',q,[],'',filename);const loading=el('div','◉ Stipulens is examining your question… Full reviews and rate-limit recovery may take longer.','message loading');out.append(loading);out.scrollTop=out.scrollHeight;try{const r=await api('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,document:doc.value,mode:review?'overview':$('mode').value,history,intelligence:$('intelligence').value,live:$('live').checked,region:$('region').value})});loading.remove();const answerCard=message('assistant',r.answer,r.sources,r.web_status);const reportMeta={title:attachmentName||q,mode:review?'overview':$('mode').value,answer:r.answer,chars:doc.value.length};addReportAction(answerCard,reportMeta);history.push({role:'user',content:q},{role:'assistant',content:r.answer});records.push(['user',q,[],'',filename],['assistant',r.answer,r.sources,r.web_status,'',reportMeta]);$('question').value='';pendingAttachment=false;save();}catch(e){loading.remove();user.remove();$('uploadError').textContent='Request failed: '+e.message;toast('Request failed: '+e.message);if(!history.length){out.className='empty';out.innerHTML=welcome}}finally{busy=false;sync();out.scrollTop=out.scrollHeight}}
$('analyze').onclick=()=>{$('docDialog').close();$('mode').value='overview';run('Review the supplied agreement. Explain key terms, concerns, evidence, missing information and next steps.',true)};$('follow').onsubmit=e=>{e.preventDefault();run($('question').value.trim())};$('question').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('follow').requestSubmit()}};
function download(content,type,name){const url=URL.createObjectURL(new Blob([content],{type}));const a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}$('export').onclick=()=>download(out.innerText,'text/plain','Stipulens-conversation.txt');$('report').onclick=()=>{const w=window.open('','_blank');if(!w){toast('Allow popups to open the report');return}w.opener=null;w.document.title='Stipulens report';const style=w.document.createElement('link');style.rel='stylesheet';style.href=location.origin+'/static/css/style.css';w.document.head.append(style);const body=w.document.body;body.style.padding='24px';body.append(w.document.createElement('h1'));body.firstChild.textContent='Stipulens — Conversation report';body.append(w.document.importNode(out,true));body.querySelector('#output').style.overflow='visible'};const suggestedQuestions = {"general": ["What can you help me with?", "Explain this in simple language.", "What should I know before accepting these terms?"], "overview": ["Analyse the entire agreement.", "Identify potentially unfair clauses.", "What are my rights and obligations?", "What information is missing?"], "charges": ["Are there any hidden charges?", "Will my subscription renew automatically?", "Are there any additional fees?", "What happens if I miss a payment?"], "privacy": ["What personal data is collected?", "Is my data shared with third parties?", "Can I request deletion of my data?", "How is my personal information protected?"], "rental": ["Is my security deposit refundable?", "Can my landlord increase the rent?", "What happens if I leave early?", "Who is responsible for repairs?"], "cancellation": ["How can I cancel my subscription?", "Are there any cancellation fees?", "Am I eligible for a refund?", "Is there a minimum commitment period?"], "verify": ["Is this website trustworthy?", "Can you verify these claims using official sources?", "Are these terms still up to date?", "Which authority regulates this service?"], "legal": ["What are my legal rights in this situation?", "Where can I file a complaint?", "Which authority should I contact?", "Where can I find legal assistance?"]};
let suggestionsCollapsed=false;
function renderSuggestions(){
 const mode=$('mode').value, list=$('suggestionList');
 list.replaceChildren();
 for(const q of suggestedQuestions[mode]||suggestedQuestions.general){
  const b=el('button',q+' ↗','suggestion-chip');b.type='button';b.disabled=busy||uploading;
  b.onclick=()=>{if(busy||uploading)return;const input=$('question');if(input.value.trim()&&input.value!==q&&!confirm('Replace your current draft with this suggested question?'))return;input.value=q;input.focus();};list.append(b);
 }
 list.hidden=suggestionsCollapsed;
 $('toggleSuggestions').textContent=suggestionsCollapsed?'Show':'Hide';
 $('toggleSuggestions').setAttribute('aria-expanded',String(!suggestionsCollapsed));
}
$('mode').addEventListener('change',()=>{suggestionsCollapsed=false;renderSuggestions();});
$('toggleSuggestions').onclick=()=>{suggestionsCollapsed=!suggestionsCollapsed;renderSuggestions();};
loadHistory();renderHistory();sync();

function addReportAction(card,meta){
 const button=el('button','Save report','report-action');button.type='button';
 button.onclick=async()=>{button.disabled=true;try{await api('/api/dashboard/reports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(meta)});button.textContent='Saved';toast('Report saved to dashboard');}catch(e){button.disabled=false;toast('Report save failed: '+e.message)}};
 card.append(button);
}
