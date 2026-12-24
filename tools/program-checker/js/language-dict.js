/* 各言語 英語コード・日本語意味辞典（Ver.20261218-38）
   言語を切り替えると、ヘルプの前の「辞典」も自動でその言語に切り替わる。 */
(function(){
'use strict';
var META=window.GENGO_DICT_META||{};
var DICTS=window.GENGO_DICTS||{};
function esc(s){return String(s==null?'':s).replace(/[&<>\"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function mode(){var m=window.__gengoMode||'python';return DICTS[m]?m:null;}
function rows(){var m=mode();return m?DICTS[m]:[];}
function meta(){var m=mode();return m?META[m]:{label:'',codeLabel:'コード'};}
function colors(kind,cat){return window.gengoDictGenreColors(mode()||'python',kind,cat);}
var style=document.createElement('style');
style.textContent=
'#langDictModal{display:none;position:fixed;inset:0;z-index:120;background:rgba(23,32,51,.55);align-items:center;justify-content:center;padding:16px}'+
'#langDictModal.show{display:flex}'+
'.lang-dict-card{background:var(--surface,#fff);color:var(--text,#172235);width:min(1180px,100%);max-height:92vh;overflow:auto;border-radius:16px;padding:20px;box-shadow:0 18px 50px rgba(0,0,0,.3)}'+
'.lang-dict-head{display:flex;align-items:flex-start;gap:12px}.lang-dict-head h2{margin:0;font-size:22px}.lang-dict-head p{margin:4px 0 0;color:var(--text-sub,#64748b)}'+
'.lang-dict-close{margin-left:auto;min-height:36px;padding:6px 14px;border-radius:8px;border:1.5px solid var(--border-strong,#cbd5e1);background:var(--btn-bg,#fff);color:var(--text,#172235);font-weight:800;cursor:pointer}'+
'.lang-dict-tools{display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px;margin:16px 0 10px}.lang-dict-tools label{display:block;font-size:12px;font-weight:800;color:var(--text-sub,#64748b);margin-bottom:4px}'+
'.lang-dict-tools input,.lang-dict-tools select{width:100%;box-sizing:border-box;min-height:38px;padding:8px 10px;border:1.5px solid var(--border-strong,#cbd5e1);border-radius:9px;background:var(--surface,#fff);color:var(--text,#172235);font:inherit}'+
'.lang-dict-count{font-weight:800;margin:8px 0}.lang-dict-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px}'+
'.lang-dict-tab{border:1.5px solid var(--border-strong,#cbd5e1);background:var(--btn-bg,#fff);color:var(--text,#172235);border-radius:999px;padding:6px 10px;font-weight:700;cursor:pointer}'+
'.lang-dict-wrap{overflow:auto;border:1px solid var(--border,#dce4ee);border-radius:12px}.lang-dict-table{border-collapse:collapse;width:100%;min-width:820px}'+
'.lang-dict-table th{position:sticky;top:0;background:#eaf1f8;color:#24415f;text-align:left}.lang-dict-table th,.lang-dict-table td{padding:9px 11px;border-bottom:1px solid var(--border,#dce4ee);vertical-align:top}'+
'.lang-dict-table td{color:#1d2a3d}.lang-dict-table code{background:#fff;color:#173d65;padding:2px 6px;border-radius:5px;font-weight:700}.lang-dict-meaning{font-weight:900;color:#14532d;white-space:nowrap}'+
'.lang-dict-insert{min-height:32px;padding:5px 10px;border-radius:8px;border:1.5px solid var(--border-strong,#cbd5e1);background:var(--btn-bg,#fff);color:var(--text,#172235);font-weight:800;cursor:pointer;white-space:nowrap}'+
'.lang-dict-note{color:var(--text-sub,#64748b);font-size:13px;line-height:1.6}@media(max-width:760px){.lang-dict-tools{grid-template-columns:1fr}.lang-dict-card{padding:14px}}';
document.head.appendChild(style);
var modal=document.createElement('div');
modal.id='langDictModal';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');
modal.innerHTML='<div class="lang-dict-card"><div class="lang-dict-head"><div><h2 id="langDictTitle"></h2><p id="langDictLead"></p></div><button type="button" class="lang-dict-close" id="langDictClose">閉じる</button></div>'+
'<div class="lang-dict-tools"><div><label for="langDictSearch">キーワード検索</label><input id="langDictSearch" type="search"></div>'+
'<div><label for="langDictCategory">分類</label><select id="langDictCategory"><option value="">すべての分類</option></select></div>'+
'<div><label for="langDictKind">種類</label><select id="langDictKind"><option value="">すべて</option></select></div></div>'+
'<div class="lang-dict-count" id="langDictCount"></div><div class="lang-dict-tabs" id="langDictTabs"></div>'+
'<div class="lang-dict-wrap"><table class="lang-dict-table"><thead><tr><th>項目名</th><th>種類</th><th>分類</th><th id="langDictCodeHead">コード</th><th>読み方</th><th>日本語の意味</th><th>簡単な説明</th><th></th></tr></thead><tbody id="langDictRows"></tbody></table><div id="langDictEmpty" style="display:none;padding:28px;text-align:center">該当する項目がありません。検索語や分類を変更してください。</div></div>'+
'<p class="lang-dict-note">※ 言語を切り替えると、この辞典も自動でその言語の内容に切り替わります。「入れる」を押すと、初期コードをエディタのカーソル位置へ入れます。入れたコードは書き換えられます。</p></div>';
document.body.appendChild(modal);
var search=modal.querySelector('#langDictSearch'),category=modal.querySelector('#langDictCategory'),kind=modal.querySelector('#langDictKind'),rowsEl=modal.querySelector('#langDictRows'),countEl=modal.querySelector('#langDictCount'),emptyEl=modal.querySelector('#langDictEmpty'),tabsEl=modal.querySelector('#langDictTabs');
function uniqueAt(data,index){var out=[];data.forEach(function(r){if(out.indexOf(r[index])<0)out.push(r[index]);});return out;}
function fillSelect(el,values,allLabel){
 el.innerHTML='';var o=document.createElement('option');o.value='';o.textContent=allLabel;el.appendChild(o);
 values.forEach(function(c){var op=document.createElement('option');op.value=c;op.textContent=c;el.appendChild(op);});
}
function rebuildFilters(){
 var data=rows(),cats=uniqueAt(data,1),kinds=uniqueAt(data,0);
 fillSelect(category,cats,'すべての分類');fillSelect(kind,kinds,'すべて');
 tabsEl.innerHTML='';
 ['すべて'].concat(cats).forEach(function(c){
  var b=document.createElement('button');b.type='button';b.className='lang-dict-tab';b.textContent=c;b.dataset.cat=c==='すべて'?'':c;
  b.addEventListener('click',function(){category.value=b.dataset.cat;render();});tabsEl.appendChild(b);
 });
 modal.querySelector('#langDictTitle').textContent=meta().label+'英語コード・日本語意味辞典';
 modal.querySelector('#langDictLead').textContent='英語コード・読み方・短い日本語の意味を調べる学習用リファレンス（全'+data.length+'件）';
 modal.querySelector('#langDictCodeHead').textContent=meta().codeLabel;
 search.placeholder='例：'+(data[0]?data[0][2]+'、'+data[0][4]+'、'+data[0][3]:'');
 modal.setAttribute('aria-label',meta().label+'英語コード・日本語意味辞典');
}
function render(){
 var data=rows(),q=search.value.trim().toLowerCase(),c=category.value,k=kind.value;
 var filtered=data.map(function(r,index){return {r:r,index:index};}).filter(function(x){var r=x.r;return (!q||r.slice(0,6).join(' ').toLowerCase().indexOf(q)>=0)&&(!c||r[1]===c)&&(!k||r[0]===k);});
 rowsEl.innerHTML=filtered.map(function(x){
  var r=x.r,gc=colors(r[0],r[1]);
  return '<tr style="background:'+gc[1]+';box-shadow:inset 7px 0 0 '+gc[0]+'"><td><strong>'+esc(r[4]+' '+r[2])+'</strong></td><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td><td><code>'+esc(r[2])+'</code></td><td>'+esc(r[3])+'</td><td class="lang-dict-meaning">'+esc(r[4])+'</td><td>'+esc(r[5])+'</td><td><button type="button" class="lang-dict-insert" data-insert-index="'+x.index+'" style="background:'+gc[0]+';border-color:'+gc[0]+';color:#fff">入れる</button></td></tr>';
 }).join('');
 countEl.textContent=filtered.length+'件表示 / 全'+data.length+'件';
 emptyEl.style.display=filtered.length?'none':'block';
 Array.prototype.forEach.call(tabsEl.children,function(b){
  var rep=null;data.forEach(function(r){if(!rep&&r[1]===b.dataset.cat)rep=r;});
  var gc=rep?colors(rep[0],rep[1]):['#245b91','#eaf1f8'];
  b.setAttribute('aria-pressed',String(b.dataset.cat===c));
  b.style.background=b.dataset.cat===c?gc[0]:gc[1];b.style.borderColor=gc[0];b.style.color=b.dataset.cat===c?'#fff':'#1d2a3d';b.style.fontWeight='900';
 });
}
search.addEventListener('input',render);category.addEventListener('change',render);kind.addEventListener('change',render);
function openDict(cat,kindValue){
 if(!mode())return;
 rebuildFilters();
 if(cat!==undefined)category.value=cat||'';
 if(kindValue!==undefined)kind.value=kindValue||'';
 render();modal.classList.add('show');setTimeout(function(){search.focus();},30);
}
function closeDict(){modal.classList.remove('show');}
modal.querySelector('#langDictClose').addEventListener('click',closeDict);
modal.addEventListener('click',function(e){if(e.target===modal)closeDict();});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&modal.classList.contains('show'))closeDict();});
rowsEl.addEventListener('click',function(e){
 var b=e.target.closest('[data-insert-index]');if(!b)return;
 var r=rows()[Number(b.dataset.insertIndex)];if(!r)return;
 var text=window.gengoDictSnippet(mode(),r);
 var ed=document.getElementById('editor');closeDict();
 if(ed){ed.focus();document.execCommand('insertText',false,text);ed.dispatchEvent(new Event('input',{bubbles:true}));}
});
window.gengoOpenLanguageDict=openDict;
window.gengoOpenPythonDict=openDict;
var menusWrap=document.querySelector('.mb-menus');
if(!menusWrap)return;
var helpWrap=null;
Array.prototype.forEach.call(menusWrap.children,function(w){
 var b=w.querySelector&&w.querySelector('.mb-btn');
 if(b&&b.textContent.trim()==='ヘルプ')helpWrap=w;
});
var wrap=document.createElement('div');wrap.className='mb-menu';wrap.id='langDictMenu';
var btn=document.createElement('button');btn.type='button';btn.className='mb-btn';btn.textContent='辞典';
btn.setAttribute('aria-haspopup','true');btn.setAttribute('aria-expanded','false');
var drop=document.createElement('div');drop.className='mb-drop';drop.setAttribute('role','menu');drop.setAttribute('aria-label','辞典');
function addItem(label,fn,style){
 var b=document.createElement('button');b.type='button';b.className='mb-item';b.textContent=label;if(style)b.style.cssText+=style;
 b.addEventListener('click',function(e){e.stopPropagation();wrap.classList.remove('open');btn.setAttribute('aria-expanded','false');fn();});
 drop.appendChild(b);
}
function rebuildMenu(){
 drop.innerHTML='';
 var data=rows();if(!data.length)return;
 addItem('📖 '+meta().label+'辞典を開く（全'+data.length+'件）',function(){openDict('','');});
 var genres=[];data.forEach(function(r){var g=r[0]+'｜'+r[1];if(genres.indexOf(g)<0)genres.push(g);});
 genres.forEach(function(g){
  var parts=g.split('｜'),gc=colors(parts[0],parts[1]);
  addItem(g,function(){openDict(parts[1],parts[0]);},'background:'+gc[1]+';border-left:8px solid '+gc[0]+';color:#1d2a3d;font-weight:800');
 });
}
wrap.appendChild(btn);wrap.appendChild(drop);
if(helpWrap)menusWrap.insertBefore(wrap,helpWrap);else menusWrap.appendChild(wrap);
btn.addEventListener('click',function(e){
 e.stopPropagation();
 var was=wrap.classList.contains('open');
 Array.prototype.forEach.call(menusWrap.querySelectorAll('.mb-menu.open'),function(w){w.classList.remove('open');});
 if(!was){rebuildMenu();wrap.classList.add('open');btn.setAttribute('aria-expanded','true');drop.style.marginLeft='';var r=drop.getBoundingClientRect();var over=r.right-(window.innerWidth-6);if(over>0)drop.style.marginLeft=(-over)+'px';}
 else btn.setAttribute('aria-expanded','false');
});
btn.addEventListener('mouseenter',function(){
 if(menusWrap.querySelector('.mb-menu.open')&&!wrap.classList.contains('open'))btn.click();
});
document.addEventListener('click',function(e){if(!e.target.closest('#langDictMenu')){wrap.classList.remove('open');btn.setAttribute('aria-expanded','false');}});
var lastMode=null;
function sync(){
 var m=mode();
 wrap.style.display=m?'':'none';
 if(m!==lastMode){
  lastMode=m;search.value='';rebuildFilters();rebuildMenu();render();
  if(modal.classList.contains('show'))openDict('','');
 }
 if(!m){wrap.classList.remove('open');closeDict();}
}
document.addEventListener('click',function(e){
 if(e.target.closest&&e.target.closest('[id^="modeBtn"]'))setTimeout(sync,30);
});
if(window.MutationObserver){
 Array.prototype.forEach.call(document.querySelectorAll('[id^="modeBtn"]'),function(b){
  new MutationObserver(function(){setTimeout(sync,0);}).observe(b,{attributes:true,attributeFilter:['class']});
 });
}
sync();
})();
