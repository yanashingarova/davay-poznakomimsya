(() => {
  'use strict';
  const data=window.QUESTION_DATA,$=id=>document.getElementById(id),modes=['self','together'],KEY='yana-questions-v1';
  const lookup=Object.fromEntries(modes.map(m=>[m,new Map(data[m].groups.flatMap(g=>g.questions.map((q,i)=>[q.id,{...q,group:g.title,groupId:g.id,number:i+1}])))]));
  const defaults=()=>({opened:[],saved:[],skipped:[]});
  let state=Object.fromEntries(modes.map(m=>[m,defaults()])),storageAvailable=true;
  try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved)for(const m of modes){for(const k of ['opened','saved','skipped'])if(Array.isArray(saved[m]?.[k]))state[m][k]=[...new Set(saved[m][k].filter(id=>lookup[m].has(id)))];}}catch(e){storageAvailable=false;}
  function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){storageAvailable=false;}}
  let mode=null,group=null,current=null,returnFocus=null;
  const questionDialog=$('question-dialog'),favoritesDialog=$('favorites-dialog');
  const sections={
    self:[{ids:[1,2,3,4,5,6,7,8,9,10,11,12]}],
    together:[
      {label:'Для дружеских встреч и праздников',ids:[1,2,3,4,5]},
      {label:'Для более личной беседы',ids:[6,7,8,9]},
      {label:'Для пары',ids:[10],temper:'couple'},
      {label:'Чувствительные темы · по взаимному желанию',ids:[11,12],temper:'deep'}
    ]
  };
  function groupOf(m,id){return data[m].groups.find(g=>g.id===String(id));}
  function openedCount(g){return g.questions.filter(q=>state[mode].opened.includes(q.id)).length;}
  function el(tag,cls,content){const e=document.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;return e;}
  function renderDecks(){
    const root=$('decks');root.replaceChildren();
    for(const section of sections[mode]){
      const block=el('section','deck-group');
      if(section.label)block.append(el('h3','group-title',section.label));
      const grid=el('div','deck-grid');
      for(const id of section.ids){
        const g=groupOf(mode,id),n=openedCount(g),total=g.questions.length;
        const a=el('a','deck-tile');a.href='#'+mode+'/'+g.id;a.dataset.temper=section.temper||'normal';a.dataset.complete=String(n===total);
        a.setAttribute('aria-label','Колода '+g.id+': '+g.title+'. Открыто '+n+' из '+total+'.');
        a.append(el('span','deck-index',String(id).padStart(2,'0')),el('h3','',g.title),el('span','deck-meta','Открыто '+n+' из '+total),el('span','deck-action',n===total?'Вернуться к запискам':'Открыть колоду'));
        grid.append(a);
      }
      block.append(grid);root.append(block);
    }
    $('game-progress').textContent='Всего открыто '+state[mode].opened.length+' из 365 вопросов.'+(!storageAvailable?' История доступна до закрытия страницы.':'');
    $('favorites-btn').textContent='Сохранённые записки'+(state[mode].saved.length?' ('+state[mode].saved.length+')':'');
  }
  function updateNotes(){
    if(!group)return;
    const n=openedCount(group);$('deck-count').textContent='Открыто '+n+' из '+group.questions.length;$('progress-fill').style.width=(n/group.questions.length*100)+'%';$('random-btn').disabled=n===group.questions.length;
    for(const b of $('notes').querySelectorAll('button')){
      const id=Number(b.dataset.id),q=lookup[mode].get(id),isOpen=state[mode].opened.includes(id);
      b.classList.toggle('is-open',isOpen);b.querySelector('.note-state').textContent=isOpen?'Открыта':'Закрыта';b.setAttribute('aria-label','Записка '+q.number+', '+(isOpen?'открыта. Прочитать снова.':'закрыта. Открыть.'));
    }
  }
  function renderNotes(){
    $('deck-title').textContent=group.title;$('deck-context').textContent='Колода '+group.id+' · '+(mode==='self'?'Знакомство с собой':'Знакомство друг с другом');
    $('back-to-decks').href='#'+mode;$('deck-bottom-back').href='#'+mode;
    $('deck-warning').hidden=mode!=='together'||!['11','12'].includes(group.id);
    const notes=$('notes');notes.replaceChildren();
    group.questions.forEach((q,i)=>{
      const b=el('button','note');b.type='button';b.dataset.id=String(q.id);
      const envelope=el('span','envelope');envelope.setAttribute('aria-hidden','true');
      envelope.append(el('span','envelope-letter'),el('span','envelope-front'),el('span','envelope-flap'),el('span','note-number',String(i+1)));
      b.append(envelope,el('span','note-state'));
      b.addEventListener('click',()=>openQuestion(q.id,b));notes.append(b);
    });updateNotes();
  }
  function route(){
    const [m,id]=location.hash.slice(1).split('/'),next=modes.includes(m)?m:null,nextGroup=next&&id?groupOf(next,id):null;
    const changed=next!==mode||nextGroup?.id!==group?.id;mode=next;group=nextGroup||null;
    if(questionDialog.open)questionDialog.close();if(favoritesDialog.open)favoritesDialog.close();
    $('home').hidden=!!mode;$('game').hidden=!mode||!!group;$('deck').hidden=!group;
    document.querySelectorAll('.masthead nav a').forEach(a=>{if(a.hash==='#'+mode)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    if(!mode){document.title='Давай познакомимся поближе — Яна Шингарова';if(m==='games')requestAnimationFrame(()=>$('games').scrollIntoView());else if(changed)window.scrollTo(0,0);return;}
    document.title=(group?group.title:data[mode].title)+' — Яна Шингарова';
    if(group)renderNotes();
    else{
      $('game-title').textContent=data[mode].title;$('game-subtitle').textContent=data[mode].subtitle;
      $('game-intro').replaceChildren(...data[mode].intro.map(t=>el('p','',t)));
      if(changed)document.querySelector('.instructions').open=false;
      renderDecks();
    }
    if(changed)window.scrollTo(0,0);
  }
  function updateSave(){const saved=state[mode].saved.includes(current);$('save-btn').textContent=saved?'♥ Сохранено':'♡ Сохранить';$('save-btn').setAttribute('aria-pressed',String(saved));}
  function openQuestion(id,trigger){
    const q=lookup[mode].get(id);if(!q)return;
    returnFocus=trigger||document.activeElement;current=id;
    if(!state[mode].opened.includes(id))state[mode].opened.push(id);
    persist();if(group)updateNotes();else renderDecks();
    $('question-category').textContent=q.group;$('question-number').textContent='№ '+q.number;$('question-text').textContent=q.text;
    $('status').textContent=!storageAvailable?'История доступна до закрытия страницы.':'';updateSave();
    questionDialog.showModal();
  }
  function closeQuestion(){questionDialog.close();}
  $('close-question').addEventListener('click',closeQuestion);$('back-to-notes').addEventListener('click',closeQuestion);
  questionDialog.addEventListener('close',()=>{current=null;if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});returnFocus=null;});
  questionDialog.addEventListener('click',e=>{if(e.target===questionDialog){const r=questionDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeQuestion();}});
  $('random-btn').addEventListener('click',()=>{if(!group)return;const remaining=group.questions.filter(q=>!state[mode].opened.includes(q.id));if(remaining.length)openQuestion(remaining[Math.floor(Math.random()*remaining.length)].id,$('random-btn'));});
  $('save-btn').addEventListener('click',()=>{if(current===null)return;const saved=state[mode].saved.includes(current);state[mode].saved=saved?state[mode].saved.filter(x=>x!==current):[...state[mode].saved,current];persist();updateSave();$('status').textContent=saved?'Убрано из сохранённых.':'Записка сохранена.';if(!group)renderDecks();});
  $('copy-btn').addEventListener('click',async()=>{if(current===null)return;try{await navigator.clipboard.writeText(lookup[mode].get(current).text);$('status').textContent='Вопрос скопирован.';}catch(e){const range=document.createRange();range.selectNodeContents($('question-text'));window.getSelection().removeAllRanges();window.getSelection().addRange(range);$('status').textContent='Вопрос выделен — его можно скопировать.';}});
  $('favorites-btn').addEventListener('click',()=>{
    const list=$('favorites-list');list.replaceChildren();if(!state[mode].saved.length)list.append(el('p','','Здесь будут записки, которые ты захотела сохранить.'));
    else for(const id of [...state[mode].saved].reverse()){const q=lookup[mode].get(id),b=el('button','history-item');b.type='button';b.append(el('small','',q.group+' · № '+q.number),document.createTextNode(q.text));b.addEventListener('click',()=>{favoritesDialog.close();openQuestion(id,$('favorites-btn'));});list.append(b);}
    favoritesDialog.showModal();
  });
  $('close-favorites').addEventListener('click',()=>favoritesDialog.close());
  $('reset-btn').addEventListener('click',()=>{if(confirm('Сбросить историю этой игры? Открытые и сохранённые записки будут удалены.')){state[mode]=defaults();persist();renderDecks();}});
  window.addEventListener('hashchange',route);route();
})();
