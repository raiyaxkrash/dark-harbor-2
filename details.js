'use strict';
const exhibits=['ticket','mask','negative','print','slides','trail','box','patch','master'];
const captions=['Купе после прибытия','Фрагмент броши','На пирсе','Газетный отпечаток','На чердаке прачечной','Следы на льду','Трамвайный сбор','Шов на обороте','Бобина с вышки'];
function photo(k){
 if(k!==exhibits[current])return '';
 return '<button class="snapshot" type="button" aria-expanded="false" title="Увеличить или свернуть снимок" data-do="photo"><span style="--dx:'+current%3*50+'%;--dy:'+Math.floor(current/3)*50+'%"></span><small>'+icon('search',15)+captions[current]+'</small></button>'
}
function puzzleBoard(){
 if(current===0||current===1||current>=9){
 return '<div class="tumblers">'+Array.from({length:4},(_,j)=>(current===1&&j===2?'<b>:</b>':'')+'<div>'+btn('roll:'+j+':1',icon('plus',17),'','aria-label="Увеличить цифру '+(j+1)+'"')+'<output class="digit">0</output>'+btn('roll:'+j+':9',icon('minus',17),'','aria-label="Уменьшить цифру '+(j+1)+'"')+'</div>').join('')+'</div>'
 }
 if(current===5)return '<div class="coord">'+Array.from({length:49},(_,n)=>{const x=n%7,y=Math.floor(n/7);return !x||!y?'<span>'+(x||y||'↗')+'</span>':btn('square:0'+x+'0'+y,x===4&&y===3?'◆':'·','gridcell','aria-label="Столбец '+x+', строка '+y+'"')}).join('')+'</div><p class="muted gridnote">◆ Станция замеров. На карте север вверху.</p>';
 if(current===2)return '<div class="letters">'+[...'ДКМЛРОИА'].map(z=>btn('letter:'+z,z,'secondary')).join('')+btn('erase',icon('back',17),'secondary','aria-label="Стереть букву"')+'</div>';
 const [label,opts]=({
 3:['Лицо|Фон',['06','11','14','29']],
 4:['Ящики|Все предметы',['07','08','48','56']],
 6:['Первый вагон|Второй вагон',['07','17','24','42']],
 7:['Номер М-|Ширина, см',['46','54','72','88']],
 8:['Первая катушка|Вторая катушка',['08','18','31','38']]
 })[current];
 return '<div class="options">'+label.split('|').map((l,n)=>'<section><small>'+l+'</small>'+opts.map(opt=>btn('option:'+n+':'+opt,opt,'choice')).join('')+'</section>').join('')+'</div>'
}
function changePuzzle(action,b,d){
 const field=dlg.querySelector('#puzzle input');if(!field)return;
 const parts=field.value.padEnd(4,'0').split('');
 if(action==='roll'){parts[b]=(Number(parts[b])+Number(d))%10;field.value=parts.join('')}
 if(action==='square'||action==='option'){
 const selector=action==='square'?'.gridcell':'.options section:nth-child('+(Number(b)+1)+') button';
 dlg.querySelectorAll(selector).forEach(el=>el.classList.toggle('picked',el.dataset.do===(action==='square'?'square:'+b:'option:'+b+':'+d)));
 if(action==='option'){const items=[...dlg.querySelectorAll('.options section')].map(el=>el.querySelector('.picked')?.textContent||'');field.value=items.join('')}
 else field.value=b
 }
 if(action==='letter'&&field.value.length<4)field.value+=b;
 if(action==='erase')field.value=field.value.slice(0,-1);
 if(action!=='input')dlg.querySelector('#puzzle-error').textContent='';
 dlg.querySelectorAll('.digit').forEach((el,j)=>el.textContent=field.value.replace(/\D/g,'')[j]||'0')
}
function timeline(){
 const events=[];
 s.read.forEach(k=>{const {d}=findDoc(k);for(let line of d[3].split('\n')){
  for(const sentence of line.split(/(?<=[.!?])\s+(?=[А-ЯЁ0-9])/)){
    const m=sentence.match(/(\d\d:\d\d(?::\d\d)?)/);if(!m)continue;
    const desc=sentence.startsWith(m[1])?sentence.slice(m[1].length).trim().replace(/^— /,''):sentence;
    events.push({k,time:m[1],line:desc,title:d[1]})
  }
 }});
 events.sort((a,b)=>a.time.localeCompare(b.time));
 return '<p class="muted">Время указано как в документах. Проверяйте дату, часовой пояс и поправки часов.</p>'+events.map(t=>btn('view:'+t.k,'<b>'+t.time+'</b><span>'+esc(t.line)+'<small>'+t.title+'</small></span>','entry event')).join('')+(!events.length?'<p>Когда вы найдёте документы с поминутными записями, здесь появятся события.</p>':'')
}
function ledgerSummary(){
 const all=cases.map((v,i)=>[v,loadCase(i)]);
 return '<div class="progressgrid">'+all.map(([v,st],i)=>btn('open:'+i,'<span class="mini">'+cover(i)+'</span><span><b>'+number(i)+'　'+v.title+'</b><small>'+v.level+' · '+(st.solved?'Раскрыто':st.started?'В работе':'Новое дело')+' · '+st.read.length+'/'+v.places.flatMap(p=>p[4]).length+' улик · след '+st.trail+'/3</small></span>'+icon(st.solved?'check':'arrow',18),'entry')).join('')+'</div>'
}




