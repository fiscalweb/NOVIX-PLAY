(() => {
  const $ = id => document.getElementById(id);
  const audio = $('audio');
  let tracks = [];
  let currentIndex = -1;
  let currentView = 'home';
  let activePlaylist = null;
  let shuffle = false, repeat = false, toastTimer;
  const playlists = [];
  const liked = new Set();
  const fmt = s => { if (!Number.isFinite(s)) return '0:00'; return `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`; };
  function toast(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2500);}
  function showView(view){
    currentView=view;
    document.querySelectorAll('.view').forEach(el=>el.classList.add('hidden'));
    const target=$(view+'-view'); if(target) target.classList.remove('hidden');
    document.querySelectorAll('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
    if(view==='library') renderList('library-tracks',tracks);
    if(view==='favorites') renderList('favorite-tracks',tracks.filter(t=>liked.has(t.id)));
    if(view==='home') renderList('recent-tracks',tracks.slice(-5).reverse());
  }
  function renderList(id, list){
    const root=$(id); if(!root)return;
    if(!list.length){root.innerHTML='<div class="empty-state">Ainda não há músicas aqui.<br>Use <b>Adicionar músicas</b> para escolher arquivos de áudio do seu dispositivo.</div>';return;}
    root.innerHTML=list.map((t,i)=>`<div class="track-row"><span class="track-number">${String(i+1).padStart(2,'0')}</span><div class="track-cover">♫</div><div class="track-info"><strong>${escapeHtml(t.title)}</strong><span>${escapeHtml(t.artist)}</span></div><button class="track-play" data-play="${t.id}" title="Reproduzir">▶</button><button class="track-heart ${liked.has(t.id)?'liked':''}" data-like="${t.id}" title="Favoritar">${liked.has(t.id)?'♥':'♡'}</button></div>`).join('');
  }
  function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function updateLists(){
    renderList('recent-tracks',tracks.slice(-5).reverse());
    renderList('library-tracks',tracks);
    renderList('favorite-tracks',tracks.filter(t=>liked.has(t.id)));
    $('library-count').textContent=`${tracks.length} ${tracks.length===1?'música':'músicas'}`;
    renderPlaylists();
  }
  function renderPlaylists(){
    $('playlist-list').innerHTML=playlists.length?playlists.map(p=>`<button class="playlist-item" data-open-playlist="${p.id}">♫ ${escapeHtml(p.name)}</button>`).join(''):'<p class="muted small">Suas playlists aparecerão aqui.</p>';
  }
  function playTrack(id){
    const idx=tracks.findIndex(t=>t.id===id); if(idx<0)return;
    currentIndex=idx; const t=tracks[idx];
    if(audio.src)URL.revokeObjectURL(audio.src);
    audio.src=URL.createObjectURL(t.file); audio.load();
    audio.play().then(()=>{$('play-button').textContent='Ⅱ';}).catch(()=>toast('Toque em reproduzir para iniciar a música.'));
    $('current-title').textContent=t.title;$('current-artist').textContent=t.artist;
    $('current-favorite').textContent=liked.has(t.id)?'♥':'♡';
    $('current-favorite').classList.toggle('liked',liked.has(t.id));
    $('current-cover').textContent='♫';
    document.title=`${t.title} • Novix Play`;
    updateProgress();
  }
  function togglePlay(){if(currentIndex<0){if(tracks.length)playTrack(tracks[0].id);else toast('Adicione músicas primeiro.');return;}if(audio.paused){audio.play().then(()=>$('play-button').textContent='Ⅱ').catch(()=>{});}else{audio.pause();$('play-button').textContent='▶';}}
  function next(){if(!tracks.length)return;let n=shuffle?Math.floor(Math.random()*tracks.length):(currentIndex+1)%tracks.length;playTrack(tracks[n].id);}
  function previous(){if(audio.currentTime>3){audio.currentTime=0;return;}if(!tracks.length)return;let n=(currentIndex-1+tracks.length)%tracks.length;playTrack(tracks[n].id);}
  function updateProgress(){if(!Number.isFinite(audio.duration))return;$('progress').value=audio.duration?audio.currentTime/audio.duration*100:0;$('current-time').textContent=fmt(audio.currentTime);$('duration').textContent=fmt(audio.duration);}
  function addFiles(fileList){
    const files=[...fileList].filter(f=>f.type.startsWith('audio/'));
    if(!files.length){toast('Selecione arquivos de áudio compatíveis.');return;}
    files.forEach(file=>{const name=file.name.replace(/\.[^.]+$/,'');tracks.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random()),title:name,artist:'Arquivo do dispositivo',file});});
    updateLists();toast(`${files.length} ${files.length===1?'música adicionada':'músicas adicionadas'} à biblioteca.`);
  }
  function toggleLike(id){if(liked.has(id))liked.delete(id);else liked.add(id);updateLists();if(currentIndex>=0&&tracks[currentIndex].id===id){$('current-favorite').textContent=liked.has(id)?'♥':'♡';$('current-favorite').classList.toggle('liked',liked.has(id));}}
  function search(q){const result=tracks.filter(t=>(t.title+' '+t.artist).toLowerCase().includes(q.toLowerCase()));renderList('search-results',result);}
  function openPlaylist(id){const p=playlists.find(x=>x.id===id);if(!p)return;activePlaylist=p;const items=tracks.filter(t=>p.trackIds.includes(t.id));$('playlist-title').textContent=p.name;$('playlist-description').textContent='Uma seleção feita por você.';$('playlist-count').textContent=`${items.length} músicas`;renderList('playlist-tracks',items);document.querySelectorAll('.view').forEach(v=>v.classList.add('hidden'));$('playlist-view').classList.remove('hidden');document.querySelectorAll('.nav-link').forEach(b=>b.classList.remove('active'));}
  $('upload-trigger').onclick=$('hero-upload').onclick=$('library-upload').onclick=()=>$('file-input').click();
  $('file-input').addEventListener('change',e=>{addFiles(e.target.files);e.target.value='';});
  $('new-playlist').onclick=()=>{const name=prompt('Qual será o nome da playlist?');if(!name?.trim())return;playlists.push({id:String(Date.now()),name:name.trim(),trackIds:[]});renderPlaylists();toast('Playlist criada.');};
  $('add-to-playlist').onclick=()=>{if(!activePlaylist)return;const names=tracks.map((t,i)=>`${i+1}. ${t.title}`).join('\n');if(!tracks.length){toast('Adicione músicas à biblioteca primeiro.');return;}const choice=prompt('Digite os números das músicas que deseja adicionar, separados por vírgula:\n'+names);if(!choice)return;choice.split(',').map(x=>parseInt(x.trim(),10)-1).filter(i=>tracks[i]).forEach(i=>{if(!activePlaylist.trackIds.includes(tracks[i].id))activePlaylist.trackIds.push(tracks[i].id);});openPlaylist(activePlaylist.id);toast('Playlist atualizada.');};
  document.addEventListener('click',e=>{
    const play=e.target.closest('[data-play]');if(play)playTrack(play.dataset.play);
    const like=e.target.closest('[data-like]');if(like)toggleLike(like.dataset.like);
    const nav=e.target.closest('[data-view]');if(nav)showView(nav.dataset.view);
    const open=e.target.closest('[data-open-playlist]');if(open)openPlaylist(open.dataset.openPlaylist);
    const genre=e.target.closest('[data-genre]');if(genre){$('search-input-large').value=genre.dataset.genre;showView('search');search(genre.dataset.genre);toast('Filtrando músicas da sua biblioteca.');}
    const goto=e.target.closest('[data-goto]');if(goto)showView(goto.dataset.goto);
  });
  $('search-input').addEventListener('input',e=>{showView('search');$('search-input-large').value=e.target.value;search(e.target.value);});
  $('search-input-large').addEventListener('input',e=>search(e.target.value));
  $('play-button').onclick=togglePlay;$('next-button').onclick=next;$('previous-button').onclick=previous;
  $('shuffle-button').onclick=()=>{shuffle=!shuffle;$('shuffle-button').classList.toggle('active',shuffle);};
  $('repeat-button').onclick=()=>{repeat=!repeat;$('repeat-button').classList.toggle('active',repeat);audio.loop=repeat;};
  $('current-favorite').onclick=()=>{if(currentIndex>=0)toggleLike(tracks[currentIndex].id);};
  $('volume').oninput=e=>audio.volume=Number(e.target.value);
  $('progress').oninput=e=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*Number(e.target.value)/100;};
  audio.addEventListener('timeupdate',updateProgress);audio.addEventListener('loadedmetadata',updateProgress);
  audio.addEventListener('play',()=>$('play-button').textContent='Ⅱ');audio.addEventListener('pause',()=>$('play-button').textContent='▶');
  audio.addEventListener('ended',()=>{if(!repeat)next();});
  $('back').onclick=()=>showView('home');$('forward').onclick=()=>showView('library');
  audio.volume=.8;updateLists();renderList('search-results',[]);
})();