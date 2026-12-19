/* Shared page templates for the static website, the offline reader and author previews. */
const Studio = (() => {
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const json = value => JSON.stringify(value).replace(/</g,"\\u003c");
  const ordered = list => [...list].sort((a,b) => a.order-b.order || a.id.localeCompare(b.id));
  const status = game => game.status === "dev" ? "制作中" : "已发布";
  const pixelIcons=new Set(['spark','folder','pen','photo','user','chat','music','stack','sliders','cup','sun','moon']);
  const icon=name=>pixelIcons.has(name)?'<span class="pixel-icon pixel-'+name+'" aria-hidden="true"></span>':'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
  const themeControl = '<div class="theme-controls" role="group" aria-label="页面外观">'+
    '<button type="button" data-appearance="light" aria-label="晴空 · 浅色主题" title="晴空 · 浅色主题">'+icon('sun')+'</button>'+
    '<button type="button" data-appearance="dark" aria-label="月夜 · 深色主题" title="月夜 · 深色主题">'+icon('moon')+'</button></div>';
  const paragraphs = lines => (lines || []).map(p => '<p>'+esc(p)+'</p>').join("");
  const sectionPath = section => 'library/'+section.game+'/'+section.id;
  const articlePath = article => (article.type === 'journal' ? 'journal/' : 'read/')+article.id;
  const slug = /^[a-z0-9][a-z0-9-]{0,79}$/;
  function webLink(value) {
    try { const u = new URL(value); return /^https?:$/.test(u.protocol) ? u.href : ""; } catch { return ""; }
  }
  function safeMedia(name) {
    return typeof name === "string" && (/^[a-zA-Z0-9_-]+\.(?:png|jpe?g|webp|gif|svg|mp3)$/i.test(name) || /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(name));
  }
  const albumPath=album=>'album/'+album.id;
  const timelineStages=[['released','已发布'],['dev','制作中'],['planned','规划中']];
  function timelineOf(data){
    if(data.timeline!==undefined)return data.timeline;
    // A first visit with an older catalog starts from its public works, without guessing dates.
    return ordered(data.games.filter(g=>g.visibility==='published')).map(g=>({id:g.id,title:g.name,stage:g.status,date:'',note:'',game:g.id,status:'published',order:g.order}));
  }
  const announcementsOf=data=>data.announcements??[];
  const announcementPath=a=>'announcements/'+a.id;
  function formatTimelineDate(value){
    return value.trim().replace(/^(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?$/u,'$1年$2月$3日');
  }
  function albumsOf(data){
    if(data.albums!==undefined)return data.albums;
    // Older catalogs had a virtual gallery built from published covers and journals.
    const games=ordered(data.games.filter(g=>g.visibility==='published')),ids=new Set(games.map(g=>g.id));
    const notes=ordered(data.articles.filter(a=>a.status==='published'&&a.type==='journal'&&(!a.game||ids.has(a.game))));
    const photos=[],seen=new Set();
    function add(item,title,source){
      if(!item.photo||/\.mp3$/i.test(item.photo)||seen.has(item.photo))return;
      seen.add(item.photo);
      photos.push({id:'photo-'+(photos.length+1),title,file:item.photo,note:item.alt||'',source});
    }
    games.forEach(g=>add(g,g.name,'games/'+g.id));notes.forEach(a=>add(a,a.title,articlePath(a)));
    return photos.length?[{id:'works',name:'作品与手记',description:'',status:'published',order:0,photos}]:[];
  }
  const extras={contactLead:'剧本、解谜设计或游戏合作，可以来玩家 QQ 群找我。',contactHelp:'合作请在入群申请里备注项目名。',supportLead:'谢谢你来玩我的游戏。',musicTitle:'晚风明天见',musicFile:'evening.mp3',avatar:'workbench.jpg',wechat:'wechat.png',alipay:'alipay.png'};
  const musicMedia=s=>typeof s==='string'&&(/^[a-zA-Z0-9_-]+\.mp3$/i.test(s)||/^data:audio\/mpeg;base64,[A-Za-z0-9+/=]+$/.test(s));
  function musicTracks(settings){
    if(Array.isArray(settings.playlist))return settings.playlist;
    return [{id:'theme',title:settings.musicTitle||extras.musicTitle,file:settings.musicFile||extras.musicFile}];
  }
  function pageCopy(settings,page){
    const row=(id,text)=>({id,text});
    if(page==='about')return settings.about.map((text,i)=>row('about-'+i,text));
    const keys=page==='contact'?['contactLead','contactHelp']:page==='support'?['supportLead']:[];
    return [...keys.map(k=>row(k,settings[k]??extras[k])).filter(x=>x.text),
      ...(settings.pageParagraphs?.[page]||[]).map((text,i)=>row('extra-'+i,text))];
  }
  function validate(data) {
    if(!data || data.schemaVersion!==1 || !data.settings || !Array.isArray(data.games) || !Array.isArray(data.sections) || !Array.isArray(data.articles)) throw Error("请选择工作台导出的第 1 版内容文件。");
    if(typeof data.settings.author!=="string" || !/^\d{5,15}$/.test(data.settings.qq) || !Array.isArray(data.settings.about)) throw Error("请检查作者名、群号和个人介绍。");
    const pageNotes=data.settings.pageParagraphs;
    if(pageNotes!==undefined&&(!pageNotes||typeof pageNotes!=='object'||Array.isArray(pageNotes)||Object.entries(pageNotes).some(([page,rows])=>!['contact','support'].includes(page)||!Array.isArray(rows)||rows.some(s=>typeof s!=='string'))))throw Error('页面段落格式有误。');
    for(const key of ['spaceTitle','signature','contactLead','contactHelp','supportLead','musicTitle']){
      if(data.settings[key]!=null && typeof data.settings[key]!=='string')throw Error('请检查空间名和个性签名的文字格式。');
    }
    for(const key of ['avatar','wechat','alipay'])if(data.settings[key]&&(!safeMedia(data.settings[key])||/\.mp3$/i.test(data.settings[key])))throw Error('请检查图片格式。');
    if(data.settings.musicFile&&!musicMedia(data.settings.musicFile))throw Error('请选择 MP3 音乐。');
    if(data.settings.commentsEndpoint){let url;try{url=new URL(data.settings.commentsEndpoint);}catch{}if(!url||url.username||url.password||url.hash||!(url.protocol==='https:'||(url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname))))throw Error('评论服务需要使用有效的 HTTPS 地址。');}
    const unique=(items,key)=>{const seen=new Set();for(const item of items){const k=key(item);if(!slug.test(item.id)||seen.has(k))throw Error("发现重复或无效的内容标识："+k);seen.add(k);}};
    if(data.settings.playlist!==undefined){
      const tracks=data.settings.playlist;
      if(!Array.isArray(tracks)||tracks.some(t=>!t||typeof t.title!=='string'||!t.title.trim()||!musicMedia(t.file)))throw Error('请检查曲名和 MP3 文件。');
      unique(tracks,t=>t.id);
    }
    unique(data.games,g=>g.id);unique(data.sections,sectionPath);unique(data.articles,a=>a.id);
    if(data.timeline!==undefined){
      if(!Array.isArray(data.timeline)||data.timeline.some(t=>!t||typeof t.title!=='string'||!t.title.trim()||typeof t.date!=='string'||typeof t.note!=='string'||!timelineStages.some(([id])=>id===t.stage)||!['draft','published'].includes(t.status)||!Number.isFinite(t.order)||typeof t.game!=='string'||(t.game&&!data.games.some(g=>g.id===t.game))))throw Error('请检查创作时间轴的作品名称、阶段、时间和关联作品。');
      unique(data.timeline,t=>t.id);
    }
    if(data.announcements!==undefined){
      if(!Array.isArray(data.announcements)||data.announcements.some(a=>!a||typeof a.title!=='string'||!a.title.trim()||typeof a.date!=='string'||typeof a.body!=='string'||!a.body.trim()||typeof a.pinned!=='boolean'||!Number.isFinite(a.order)||!['draft','published'].includes(a.status)||!Array.isArray(a.links)||a.links.some(l=>!Array.isArray(l)||l.length!==2||typeof l[0]!=='string'||!l[0].trim()||!webLink(l[1]))))throw Error('请检查公告的标题、内容、时间和链接。');
      unique(data.announcements,a=>a.id);
    }
    if(data.albums!==undefined){
      if(!Array.isArray(data.albums))throw Error('相簿目录格式有误。');
      unique(data.albums,a=>a.id);
      for(const album of data.albums){
        if(typeof album.name!=='string'||!album.name.trim()||typeof album.description!=='string'||!['draft','published'].includes(album.status)||!Array.isArray(album.photos))throw Error('请检查相簿名称、状态和照片列表。');
        unique(album.photos,p=>p.id);
        for(const p of album.photos){
          if(!safeMedia(p.file)||/\.mp3$/i.test(p.file)||typeof p.title!=='string'||!p.title.trim()||typeof p.note!=='string'||(p.source&&!/^(?:games|journal)\/[a-z0-9-]+$/.test(p.source)))throw Error('请检查照片、照片名称和注释。');
        }
      }
    }
    for(const g of data.games){
      if(!g.name?.trim() || !['released','dev'].includes(g.status) || !['draft','published'].includes(g.visibility)) throw Error("请检查作品名称与状态。");
      if((g.links||[]).some(l=>!Array.isArray(l)||!l[0]||!webLink(l[1])))throw Error("游玩链接须有名称和完整的 http(s) 网址。");
      if(!Array.isArray(g.tags) || (g.photo&&!safeMedia(g.photo)) || (g.overlay&&!safeMedia(g.overlay)))throw Error("作品图片或标签格式有误。");
    }
    const gameExists=id=>data.games.some(g=>g.id===id);
    for(const s of data.sections)if(!gameExists(s.game)||!s.name?.trim()||!['draft','published'].includes(s.status)||!['general','guides'].includes(s.group))throw Error("请检查栏目名称、归属和分类。");
    for(const s of data.sections){
      if(s.readingList!==undefined&&(!s.readingList||typeof s.readingList.series!=='string'||!Array.isArray(s.readingList.topics)||s.readingList.topics.some(t=>typeof t!=='string')))throw Error('请检查栏目中的阅读目录。');
    }
    for(const a of data.articles){
      if(a.verse!==undefined&&typeof a.verse!=='string')throw Error('引用的诗稿需要是文字。');
      if(a.references!==undefined&&(!Array.isArray(a.references)||a.references.some(r=>!Array.isArray(r)||r.length!==2||typeof r[0]!=='string'||!r[0].trim()||typeof r[1]!=='string'||!webLink(r[1]))))throw Error('请检查参考资料的名称和网址。');
      if(!a.title?.trim() || !['published','draft'].includes(a.status) || !['game','journal'].includes(a.type) || !Array.isArray(a.paragraphs) || (a.steps && (!Array.isArray(a.steps)||a.steps.length!==3)) || (a.photo&&!safeMedia(a.photo)))throw Error("请检查文章标题、正文、图片和提示层级。");
      if(a.type==='game' && !data.sections.some(s=>s.game===a.game && s.id===a.section))throw Error("这篇文章需要归入有效栏目："+a.title);
      if(a.type==='journal' && a.game && !gameExists(a.game))throw Error("手记关联的作品不存在。");
    }
    return data;
  }
  function spaceSettings(catalog){
    const settings={...catalog.settings};
    if((catalog.presentationRevision||0)<3){
      if(settings.spaceTitle===settings.author+' 的空间')delete settings.spaceTitle;
      if(settings.signature==='旧电脑、校园论坛，还有藏在软盘里的故事。')delete settings.signature;
    }
    return settings;
  }
  // Content edition 9 adds the second work without replacing the author's existing
  // browser-saved albums, playlist, announcements, articles or custom work IDs.
  function mergeSecondGame(catalog,seed){
    if((catalog.contentRevision||0)>=9)return catalog;
    const copy=x=>JSON.parse(JSON.stringify(x));
    const isSecond=name=>typeof name==='string'&&(name.includes('未寄出的明天')||/^千年虫\s*[2二Ⅱ](?:\s|[:：_-]|$)/u.test(name));
    const bundled=seed.games.find(g=>g.id==='q2')||seed.games.find(g=>isSecond(g.name));
    if(!bundled)return catalog;
    catalog.albums=albumsOf(catalog);catalog.timeline=timelineOf(catalog);
    let game=catalog.games.find(g=>g.id===bundled.id)||catalog.games.find(g=>isSecond(g.name));
    if(!game){game=copy(bundled);game.order=Math.max(-1,...catalog.games.map(g=>g.order))+1;catalog.games.push(game);}
    else{game.photo=bundled.photo;game.alt=bundled.alt;game.status='released';game.visibility='published';if(!game.links?.length)game.links=copy(bundled.links);}
    const sectionSeed=seed.sections.find(s=>s.game===bundled.id&&(s.id==='people'||s.name==='人物小传'));
    if(sectionSeed){
      let section=catalog.sections.find(s=>s.game===game.id&&(s.id===sectionSeed.id||s.name==='人物小传'));
      if(!section){section={...copy(sectionSeed),game:game.id};catalog.sections.push(section);}
      else{section.name='人物小传';section.spoiler=true;section.status='published';}
      for(const article of seed.articles.filter(a=>a.game===bundled.id&&a.section===sectionSeed.id)){
        const existing=catalog.articles.find(a=>a.id===article.id)||catalog.articles.find(a=>a.game===game.id&&a.section===section.id&&a.title===article.title);
        if(!existing)catalog.articles.push({...copy(article),game:game.id,section:section.id});
      }
    }
    const timelineSeed=(seed.timeline||[]).find(t=>t.game===bundled.id);
    if(timelineSeed){
      const existing=catalog.timeline.find(t=>t.game===game.id||isSecond(t.title)||t.id===timelineSeed.id);
      if(!existing)catalog.timeline.push({...copy(timelineSeed),game:game.id,order:Math.max(-1,...catalog.timeline.map(t=>t.order))+1});
      else{existing.game=game.id;if(!existing.date)existing.date=timelineSeed.date;}
    }
    const albumSeed=(seed.albums||[]).find(a=>a.id==='q2-memories'||isSecond(a.name));
    if(albumSeed){
      let album=catalog.albums.find(a=>a.id===albumSeed.id)||catalog.albums.find(a=>isSecond(a.name));
      if(!album){album={...copy(albumSeed),photos:[],order:Math.max(-1,...catalog.albums.map(a=>a.order))+1};catalog.albums.push(album);}
      album.status='published';
      const titleKey=t=>t.replace(/^\d+[_\s.-]*/,'').trim();
      for(const photo of albumSeed.photos){
        const existing=album.photos.find(p=>p.id===photo.id||p.file===photo.file||titleKey(p.title)===titleKey(photo.title));
        if(!existing)album.photos.push({...copy(photo),source:'games/'+game.id});
        else{existing.file=photo.file;existing.source='games/'+game.id;}
      }
    }
    catalog.contentRevision=9;
    return catalog;
  }
  function mergeSecondSong(catalog,seed){
    if((catalog.contentRevision||0)>=10)return catalog;
    const isSecond=name=>typeof name==='string'&&(name.includes('未寄出的明天')||/^千年虫\s*[2二Ⅱ](?:\s|[:：_-]|$)/u.test(name));
    const bundled=seed.games.find(g=>g.id==='q2')||seed.games.find(g=>isSecond(g.name));
    const article=seed.articles.find(a=>a.id==='q2-song-wait');
    if(!bundled||!article)return catalog;
    const game=catalog.games.find(g=>g.id===bundled.id)||catalog.games.find(g=>isSecond(g.name));
    if(!game)return catalog;
    const sectionSeed=seed.sections.find(s=>s.game===bundled.id&&s.id===article.section);
    if(!sectionSeed)return catalog;
    const copy=x=>JSON.parse(JSON.stringify(x));
    let section=catalog.sections.find(s=>s.game===game.id&&(s.id===sectionSeed.id||s.name===sectionSeed.name));
    if(!section){section={...copy(sectionSeed),game:game.id,order:Math.max(-1,...catalog.sections.filter(s=>s.game===game.id).map(s=>s.order))+1};catalog.sections.push(section);}
    else section.status='published';
    if(!catalog.articles.some(a=>a.id===article.id||(a.game===game.id&&a.section===section.id&&a.title===article.title)))catalog.articles.push({...copy(article),game:game.id,section:section.id});
    catalog.contentRevision=10;
    return catalog;
  }
  function mergeSecondJournal(catalog,seed){
    if((catalog.contentRevision||0)>=11)return catalog;
    const isSecond=name=>typeof name==='string'&&(name.includes('未寄出的明天')||/^千年虫\s*[2二Ⅱ](?:\s|[:：_-]|$)/u.test(name));
    const bundled=seed.games.find(g=>g.id==='q2')||seed.games.find(g=>isSecond(g.name));
    const article=seed.articles.find(a=>a.id==='q2-creation-friendship');
    if(!bundled||!article)return catalog;
    const game=catalog.games.find(g=>g.id===bundled.id)||catalog.games.find(g=>isSecond(g.name));
    if(!game)return catalog;
    if(!catalog.articles.some(a=>a.id===article.id||(a.type==='journal'&&a.game===game.id&&a.title===article.title))){
      catalog.articles.push({...JSON.parse(JSON.stringify(article)),game:game.id,order:Math.max(-1,...catalog.articles.filter(a=>a.type==='journal').map(a=>a.order))+1});
    }
    catalog.contentRevision=11;
    return catalog;
  }
  // Edition 12 adds the third work to older author-workbench snapshots.
  function mergeThirdGame(catalog,seed){
    if((catalog.contentRevision||0)>=12)return catalog;
    const bundled=seed.games.find(g=>g.id==='q3');
    if(!bundled)return catalog;
    const copy=x=>JSON.parse(JSON.stringify(x));
    const isThird=name=>typeof name==='string'&&(name.includes('春山不语')||/^千年虫\s*[3三Ⅲ](?:\s|[:：_-]|$)/u.test(name));
    catalog.timeline=timelineOf(catalog);
    let game=catalog.games.find(g=>g.id===bundled.id)||catalog.games.find(g=>isThird(g.name));
    if(!game){game={...copy(bundled),order:Math.max(-1,...catalog.games.map(g=>g.order))+1};catalog.games.push(game);}
    else{game.name=bundled.name;game.photo=bundled.photo;game.alt=bundled.alt;game.status=bundled.status;game.visibility=bundled.visibility;}
    const timelineSeed=(seed.timeline||[]).find(t=>t.game===bundled.id);
    if(timelineSeed){
      const existing=catalog.timeline.find(t=>t.game===game.id||t.id===timelineSeed.id||isThird(t.title));
      if(!existing)catalog.timeline.push({...copy(timelineSeed),game:game.id,order:Math.max(-1,...catalog.timeline.map(t=>t.order))+1});
      else{existing.title=bundled.name;existing.game=game.id;existing.stage=bundled.status;existing.status='published';}
    }
    catalog.contentRevision=12;
    return catalog;
  }
  function mergeZodiacRelease(catalog,seed){
    if((catalog.contentRevision||0)>=13)return catalog;
    const bundled=seed.games.find(g=>g.id==='huangdaogong');
    if(!bundled)return catalog;
    catalog.timeline=timelineOf(catalog);
    let game=catalog.games.find(g=>g.id===bundled.id||g.name.trim()===bundled.name);
    if(!game){
      game={...bundled,order:Math.max(-1,...catalog.games.map(g=>g.order))+1};
      catalog.games.push(game);
    }else{
      game.status=bundled.status;
      game.visibility=bundled.visibility;
      if(!game.photo){game.photo=bundled.photo;game.alt=bundled.alt;}
    }
    const links=[...(game.links||[])];
    for(const link of bundled.links||[]){
      if(!links.some(([,url])=>url===link[1]))links.unshift([...link]);
    }
    game.links=links;
    const entry=(seed.timeline||[]).find(t=>t.game===bundled.id);
    if(entry){
      const previous=catalog.timeline.find(t=>t.game===game.id||t.id===entry.id);
      if(previous){previous.game=game.id;previous.stage=entry.stage;previous.status=entry.status;}
      else catalog.timeline.push({...entry,game:game.id,order:Math.max(-1,...catalog.timeline.map(t=>t.order))+1});
    }
    const titles=new Set(['春山有回音','岸还记得浪','等你到零点','零度以下']);
    const tracks=[...musicTracks(catalog.settings)];
    for(const track of musicTracks(seed.settings)){
      if(titles.has(track.title)&&!tracks.some(t=>t.id===track.id||t.title.trim()===track.title))tracks.push({...track});
    }
    catalog.settings.playlist=tracks;
    catalog.contentRevision=13;
    return catalog;
  }
  // Bring the library into saved workbenches without replacing a custom cover,
  // a renamed section, or an article the author has already edited.
  function mergeZodiacLibrary(catalog,seed,previousCover){
    if((catalog.contentRevision||0)>=14)return catalog;
    const bundled=seed.games.find(g=>g.id==='huangdaogong');
    if(!bundled)return catalog;
    const game=catalog.games.find(g=>g.id===bundled.id)||catalog.games.find(g=>g.name.trim()===bundled.name);
    if(!game)return catalog;
    if(!game.photo||game.photo==='content_huangdaogong_photo.png'||game.photo===previousCover){
      game.photo=bundled.photo;
      if(!game.alt)game.alt=bundled.alt;
    }
    if(game.intro==='暴雪封城的夜里，一封信和一副听诊器把你引进了「黄道宫」。十二个人以星座为名入席，每个人都收到了一件来历不明的礼物。')game.intro=bundled.intro;
    if(game.detail==='在聊天室、论坛和手机里交叉查证。随着十二盏灯陆续熄灭，你得弄清是谁发出了邀请。')game.detail=bundled.detail;
    const copy=item=>JSON.parse(JSON.stringify(item));
    const ids=new Map();
    for(const section of seed.sections.filter(s=>s.game===bundled.id&&s.introducedIn===14)){
      const existing=catalog.sections.find(s=>s.game===game.id&&(s.id===section.id||s.name===section.name));
      if(!existing)catalog.sections.push({...copy(section),game:game.id});
      ids.set(section.id,existing?.id||section.id);
    }
    for(const item of seed.articles.filter(a=>a.game===bundled.id&&a.introducedIn===14)){
      const section=item.type==='journal'?'':ids.get(item.section);
      if(section===undefined)continue;
      if(!catalog.articles.some(a=>a.id===item.id||(a.game===game.id&&a.type===item.type&&a.section===section&&a.title===item.title))){
        catalog.articles.push({...copy(item),game:game.id,section});
      }
    }
    catalog.contentRevision=14;
    return catalog;
  }
  function fingerprint(value){
    const text=JSON.stringify(value);let h=14695981039346656037n;
    for(let i=0;i<text.length;i++)h=BigInt.asUintN(64,(h^BigInt(text.charCodeAt(i)))*1099511628211n);
    return h.toString(16);
  }
  // Refresh only the fields left untouched since the first Zodiac articles.
  function mergeZodiacProse(catalog,seed,original){
    if((catalog.contentRevision||0)>=15||!(seed.contentRevision>=15))return catalog;
    const work=seed.games.find(g=>g.id==='huangdaogong');
    if(!work)return catalog;
    const game=catalog.games.find(g=>g.id===work.id)||catalog.games.find(g=>g.name.trim()===work.name);
    const revised=new Map(seed.articles.filter(a=>a.game===work.id).map(a=>[a.id,a]));
    for(const a of catalog.articles){
      const before=original[a.id],after=revised.get(a.id);
      if(!game||a.game!==game.id||!before||!after||a.type!==after.type)continue;
      for(const field of ['title','summary','paragraphs']){
        if(a[field]===undefined||after[field]===undefined||fingerprint(a[field])!==before[field])continue;
        if(field==='paragraphs'&&after.spoiler&&a.spoiler===undefined&&before.addWarning)a.spoiler=true;
        a[field]=field==='paragraphs'?[...after[field]]:after[field];
      }
    }
    catalog.contentRevision=15;
    return catalog;
  }
  function published(source) {
    const games=ordered(source.games.filter(g=>g.visibility==='published'));
    const ids=new Set(games.map(g=>g.id));
    const sections=ordered(source.sections.filter(s=>s.status==='published' && ids.has(s.game)));
    const live=new Set(sections.map(sectionPath));
    const articles=ordered(source.articles.filter(a=>a.status==='published' && (a.type==='journal' ? !a.game||ids.has(a.game) : live.has('library/'+a.game+'/'+a.section))).map(a=>({...a,related:(a.related||[]).filter(id=>ids.has(id))})));
    const sources=new Set([...games.map(g=>'games/'+g.id),...articles.map(articlePath)]);
    const albums=ordered(albumsOf(source).filter(a=>a.status==='published')).map(a=>({...a,photos:a.photos.filter(p=>!p.source||sources.has(p.source))}));
    const timeline=ordered(timelineOf(source).filter(t=>t.status==='published')).map(t=>({...t,date:formatTimelineDate(t.date),game:ids.has(t.game)?t.game:''}));
    const announcements=ordered(announcementsOf(source).filter(a=>a.status==='published')).sort((a,b)=>Number(b.pinned)-Number(a.pinned));
    return {schemaVersion:1,contentRevision:source.contentRevision||0,presentationRevision:Math.max(3,source.presentationRevision||0),settings:spaceSettings(source),games,sections,articles,albums,timeline,announcements};
  }
  const nav=[['index','主页'],['announcements','公告栏'],['games','游戏档案'],['journal','创作手记'],['album','相册'],['timeline','创作时间轴'],['about','个人档'],['contact','合作联系']];
  const defaultSignature='';
  const poemSectionId='section-6a2ef49c-94e2-4333-a9fd-ec31216f13e5';
  function routes(d){
    return [...nav.map(n=>n[0]),'support',...d.games.map(g=>'games/'+g.id),...d.sections.map(sectionPath),...d.articles.map(articlePath),...d.albums.map(albumPath),...announcementsOf(d).map(announcementPath)];
  }
  function page(route,d,kit,portable=false) {
    const depth=route.split('/').length-1, root='../'.repeat(depth);
    const href=(key,params={})=>{const q=new URLSearchParams(Object.entries(params).filter(([,v])=>v)).toString();return (portable?'#/'+key:root+key+'.html')+(q?'?'+q:'');};
    const image=name=>safeMedia(name)?(name.startsWith('data:')?name:portable?(kit.media[name]||''):root+'assets/'+name+(kit.assetVersion?'?v='+encodeURIComponent(kit.assetVersion):'')):'';
    const likes=()=>'<div class="article-reaction" data-article-likes><button class="btn ghost article-like-button" type="button" data-like-button aria-pressed="false" disabled><span class="like-icon" data-like-icon aria-hidden="true">♡</span><span data-like-label>点赞</span><span class="like-count" data-like-count aria-live="polite">—</span></button><small class="like-status" data-like-status role="status"></small></div>';
    const comments=(thread,title='玩家评论')=>'<section class="comments-panel" data-comments="'+esc(thread)+'" aria-labelledby="comments-heading"><div class="comments-header"><h2 id="comments-heading">'+esc(title)+'</h2><span class="comments-count" data-comment-count> </span></div><form class="comments-form" data-comment-form><label>姓名或昵称<input name="name" type="text" maxlength="30" autocomplete="nickname" placeholder="可以不填"></label><label>评论<textarea name="body" maxlength="1000" rows="4" required placeholder="想说些什么？"></textarea></label><div class="comments-actions"><div class="comments-status" data-comment-status role="status" aria-live="polite">正在连接评论区…</div><button class="btn primary" type="submit">发表评论</button></div></form><div class="comments-list" data-comment-list></div><nav class="comments-pager" data-comment-pager aria-label="评论分页" hidden><button class="btn ghost" type="button" data-comment-prev aria-label="上一页评论">上一页</button><span data-comment-page aria-live="polite"></span><button class="btn ghost" type="button" data-comment-next aria-label="下一页评论">下一页</button></nav><button class="btn ghost comments-retry" type="button" data-comment-retry hidden>重新加载评论</button></section>';
    const link=(key,label,cls='',params={})=>'<a class="'+cls+'" href="'+esc(href(key,params))+'">'+esc(label)+'</a>';
    const byGame=id=>d.games.find(g=>g.id===id);
    const sectionOf=a=>d.sections.find(s=>s.game===a.game&&s.id===a.section);
    const journals=d.articles.filter(a=>a.type==='journal');
    const spaceName=d.settings.spaceTitle?.trim()||d.settings.author+' 的游戏空间';
    const signature=d.settings.signature?.trim()??defaultSignature;
    const displaySettings={...extras,...d.settings};
    const copyRows=pageCopy(d.settings,route);
    const copyTag=(item,cls='')=>'<p class="'+cls+'" data-paragraph="'+esc(item.id)+'">'+esc(item.text)+'</p>';
    const extraCopy=copyRows.filter(p=>p.id.startsWith('extra-')).map(p=>copyTag(p)).join('');
    const copyById=(id,cls='')=>{const item=copyRows.find(x=>x.id===id);return item?copyTag(item,cls):'';};
    const photoCount=d.albums.reduce((n,a)=>n+a.photos.length,0);
    const relatedNotes=g=>journals.filter(a=>a.game===g.id || a.related?.includes(g.id));
    const brand='<a class="brand" href="'+href('index')+'" aria-label="SHARK STUDIO 首页"><svg class="brand-fin"><use href="#fin"/></svg><span>SHARK<span class="brand-slash">/</span>STUDIO</span></a>';
    let active=route.split('/')[0],title='',body='';
    const returnLink=(key,label)=>'<a class="inline-link" data-return href="'+esc(href(key))+'">'+esc(label)+'</a>';
    function crumb(items){return '<nav class="crumb" aria-label="当前位置">'+link('index','首页')+items.map(([k,l])=>'<span>/</span>'+(k?link(k,l):'<b>'+esc(l)+'</b>')).join('')+'</nav>';}
    function heading(label,lead='',symbol=''){
      const title=symbol?'<h1 class="page-title module-title">'+icon(symbol)+esc(label)+'</h1>':'<h1 class="page-title">'+esc(label)+'</h1>';
      return title+(lead?'<p class="lead">'+esc(lead)+'</p>':'');
    }
    function sectionHead(label,k,urlLabel){return '<div class="section-row"><h2>'+esc(label)+'</h2>'+link(k,urlLabel,'section-link')+'</div>';}
    function playLinks(g){return (g.links||[]).map(([label,url],i)=>'<a class="btn '+(i?'ghost':'primary')+'" target="_blank" rel="noopener noreferrer" href="'+esc(webLink(url))+'">'+icon('play')+esc(label)+'</a>').join('');}
    function cover(g){
      const name=[g.cover||g.name,g.volume].filter(Boolean).join(' ');
      return '<a class="art-button" data-id="'+esc(g.id)+'" href="'+href('games/'+g.id)+'" aria-label="'+esc(g.name)+'">'+(g.photo?'<img class="game-art" loading="lazy" src="'+esc(image(g.photo))+'" alt="'+esc(g.alt)+'">':'')+(g.overlay?'<img class="atlas" loading="lazy" src="'+esc(image(g.overlay))+'" alt="">':'')+'<span class="game-status '+(g.status==='dev'?'dev':'')+'"><i></i>'+status(g)+'</span><span class="art-code">'+esc(g.code)+'</span><span class="cover-name">'+esc(name)+'</span></a>';
    }
    function gameCard(g){
      return '<article class="game-card">'+cover(g)+'<div class="card-content"><div class="card-label"><h3>'+link('games/'+g.id,g.name)+'</h3></div><p>'+esc(g.intro)+'</p><div class="card-bottom">'+(g.links?.length?'<a class="text-btn entry" href="'+esc(webLink(g.links[0][1]))+'" target="_blank" rel="noopener noreferrer">'+icon('play')+'开始游玩</a>':'<span class="tags">'+esc(g.tags.join(' / '))+'</span>')+link('games/'+g.id,'作品资料库','text-btn')+'</div></div></article>';
    }
    const articleLabel=a=>a.type==='journal'?(a.category||'创作手记'):(sectionOf(a)?.name||'作品资料');
    function chapterLabel(a){
      const name=sectionOf(a)?.name,chapter=a.chapter||'';
      if(chapter===name)return '';
      return name&&chapter.startsWith(name+' · ')?chapter.slice(name.length+3):chapter;
    }
    function row(a){
      const thumb=a.type==='journal' && (a.photo||byGame(a.game)?.photo);
      const art=thumb?'<img class="note-thumb" src="'+esc(image(thumb))+'" alt="" loading="lazy">':'';
      const label=a.type==='journal'?[byGame(a.game)?.name,articleLabel(a)].filter(Boolean).join('　/　'):chapterLabel(a);
      return '<a class="entry-row'+(thumb?' illustrated':'')+'" href="'+href(articlePath(a))+'">'+art+'<div>'+(label?'<small>'+esc(label)+'</small>':'')+'<strong>'+esc(a.title)+'</strong>'+(a.summary?'<p>'+esc(a.summary)+'</p>':'')+'</div></a>';
    }
    const empty=(msg)=>'<p class="empty">'+esc(msg)+'</p>';
    function listing(items,filters,card,meta,grid=false,pageSize=6){
      if(!items.length)return empty('这个栏目还没有公开条目。');
      const choices=filters.map(([id,label,field])=>{const opts=new Map();for(const item of items){const pair=field(item);if(pair?.[0])opts.set(pair[0],pair[1]);}
        return '<label>'+esc(label)+'<select data-filter="'+id+'"><option value="">全部'+esc(label)+'</option>'+[...opts].map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('')+'</select></label>';}).join('');
      return '<section class="listing" data-list data-page-size="'+pageSize+'"><div class="tools"><label class="search-label">关键词<input type="search" placeholder="输入标题或关键词" aria-label="输入标题或关键词"></label>'+choices+'</div><div class="list-status" role="status">共 '+items.length+' 项</div><div class="'+(grid?'game-grid archive-grid':'rows')+'">'+items.map(item=>'<div class="list-item" data-search="'+esc(meta(item).join(' ').toLowerCase())+'" '+filters.map(([id,,field])=>'data-'+id+'="'+esc(field(item)?.[0])+'"').join(' ')+'>'+card(item)+'</div>').join('')+'</div><div class="no-results" hidden>没有找到匹配的内容。<button type="button" data-clear>清除筛选</button></div><nav class="pager" aria-label="结果分页"></nav></section>';
    }
    const ameta=a=>[a.title,a.summary,byGame(a.game)?.name,articleLabel(a),a.chapter];
    function sectionArticles(s){
      return d.articles.filter(a=>a.type==='game'&&a.game===s.game&&(a.section===s.id||(s.readingList&&a.readingSeries===s.readingList.series)));
    }
    function readingIndex(s,items){
      const groups=s.readingList.topics.map(topic=>({topic,items:items.filter(a=>a.readingSeries===s.readingList.series&&a.readingTopic===topic)})).filter(group=>group.items.length);
      const indexed=new Set(groups.flatMap(group=>group.items.map(a=>a.id)));
      const others=items.filter(a=>!indexed.has(a.id));
      const title=s.name==='作者解读'?'':'<h2>作者解读</h2>';
      const sections=groups.map(group=>'<section class="reading-group"><h3>'+esc(group.topic)+'<small>'+group.items.length+' 篇</small></h3><ul>'+group.items.map(a=>
        '<li><a class="entry-row index-entry" href="'+esc(href(articlePath(a)))+'"><div><strong>'+esc(a.title)+'</strong><small>'+esc(a.chapter)+'</small></div></a></li>').join('')+'</ul></section>').join('');
      return (sections?'<div class="reading-index">'+title+sections+'</div>':'')+(others.length||!sections?listing(others,[],row,ameta):'');
    }
    function contents(g){
      const shelves=d.sections.filter(s=>s.game===g.id).map(s=>({section:s,items:sectionArticles(s)}));
      const ready=shelves.filter(s=>s.items.length),planned=shelves.filter(s=>!s.items.length);
      const icons={collect:'stack',puzzles:'pieces',eggs:'spark',people:'user',names:'pen',music:'music',[poemSectionId]:'pen',story:'book',development:'folder'};
      const count=new Set(ready.flatMap(s=>s.items.map(a=>a.id))).size;
      const head='<div class="section-row index-head"><h2>作品资料库</h2><span>'+shelves.length+' 个栏目 · '+count+' 篇资料</span></div>';
      const cards=ready.map(({section,items})=>'<article class="shelf-card"><div class="shelf-top">'+icon(icons[section.id]||'folder')+'<span>'+items.length+' 篇</span></div><h3>'+link(sectionPath(section),section.name)+'</h3><div class="shelf-preview">'+items.slice(0,2).map(a=>link(articlePath(a),a.title)).join('')+'</div>'+link(sectionPath(section),'进入栏目','shelf-link')+'</article>').join('');
      const waiting=planned.length?'<div class="planned"><span>待补充</span>'+planned.map(({section})=>link(sectionPath(section),section.name)).join('')+'</div>':'';
      return '<section class="library-sheet">'+head+(cards?'<div class="shelf-grid">'+cards+'</div>':'')+waiting+(!shelves.length?empty('作品资料正在整理中。'):'')+'</section>';
    }
    function gameMast(g){
      const full=g.name.split('：'),series=full.length>1?full.shift():'',title=full.length?full.join('：'):g.name;
      const line='<div class="game-meta"><span class="release-label">'+status(g)+'</span>'+g.tags.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>';
      const photo=g.photo?'<figure class="game-print"><div><img src="'+esc(image(g.photo))+'" alt="'+esc(g.alt)+'">'+(g.overlay?'<img class="print-overlay" src="'+esc(image(g.overlay))+'" alt="">':'')+'</div>'+(g.alt?'<figcaption>'+esc(g.alt)+'</figcaption>':'')+'</figure>':'';
      const intro='<div class="game-intro-copy">'+line+'<h1 class="work-title">'+(series?'<span>'+esc(series)+'</span>':'')+esc(title)+'</h1>'+(g.intro?'<p class="work-lead">'+esc(g.intro)+'</p>':'')+(g.detail?'<p class="work-detail">'+esc(g.detail)+'</p>':'')+(g.links?.length?'<div class="action-row">'+playLinks(g)+'</div>':'')+'</div>';
      return '<section class="game-intro'+(photo?'':' text-only')+'">'+intro+photo+'</section>';
    }
    function panel(name,symbol,label,contents,more='',cls=''){
      const id='module-'+name;
      const toggle='<button type="button" class="module-toggle" hidden aria-controls="'+id+'" aria-expanded="true" data-module-toggle="'+esc(label)+'" aria-label="收起'+esc(label)+'"><span aria-hidden="true"></span></button>';
      return '<section class="space-panel '+cls+'"><div class="space-bar"><h2>'+icon(symbol)+esc(label)+'</h2><div class="module-actions">'+more+toggle+'</div></div><div id="'+id+'">'+contents+'</div></section>';
    }
    const more=(key,label)=>link(key,label+' »','module-more');
    function albumCard(a){
      const cover=a.photos[0];
      const print=cover?'<img loading="lazy" src="'+esc(image(cover.file))+'" alt="">':'<span class="empty-album">'+icon('photo')+'</span>';
      return '<a class="album-cover-card" href="'+href(albumPath(a))+'"><span class="photo-frame">'+print+'</span><span class="album-card-label"><strong>'+esc(a.name)+'</strong><small>'+a.photos.length+' 张</small></span></a>';
    }
    function albumPrint(p,i){
      const url=esc(image(p.file));
      return '<figure class="album-print"><a class="photo-frame" data-photo="'+i+'" href="'+url+'" aria-label="查看照片：'+esc(p.title)+'"><img loading="lazy" src="'+url+'" alt="'+esc(p.title)+'"></a><figcaption><strong data-photo-title>'+esc(p.title)+'</strong></figcaption></figure>';
    }
    function profile(){
      const counts=[['games','作品',d.games.length],['journal','日志',journals.length],['album','照片',photoCount]];
      return panel('profile','user','个人档案','<div class="profile-card"><a class="profile-avatar" href="'+href('about')+'" aria-label="查看作者个人档"><img src="'+image(displaySettings.avatar)+'" alt="作者头像"></a><strong>'+link('about',d.settings.author)+'</strong><span>独立游戏创作者</span><div class="space-stats">'+counts.map(([k,l,v])=>'<a href="'+href(k)+'"><b>'+v+'</b>'+l+'</a>').join('')+'</div><div class="profile-links">'+link('about','查看个人档')+link('contact','联系主人')+'</div></div>','','profile-panel');
    }
    function stereo(){
      return '<div class="stereo" data-music-box><div class="lcd"><div class="song-line"><span aria-hidden="true">♫</span> <b data-song-title></b></div><div class="lcd-status"><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="track-time">0:00</span></div></div>'+
        '<label class="song-picker">选曲<select data-song-select aria-label="选择音乐"></select></label><div class="music-controls"><button type="button" data-sound aria-label="播放音乐" aria-pressed="false">'+icon('play')+'<span>播放</span></button><input data-seek aria-label="歌曲播放进度" type="range" min="0" max="100" value="0" step="0.1" disabled></div></div>';
    }
    function musicBox(){return panel('music','music','音乐盒',stereo(),'','music-panel');}
    const announcementList=announcementsOf(d);
    const announcementPin=a=>a.pinned?'<span class="announcement-pin">置顶</span>':'';
    const announcementDate=a=>'<span class="announcement-date">'+esc(a.date.trim()||'日期待补充')+'</span>';
    function announcementCard(a){return '<article class="announcement-card" data-announcement-id="'+esc(a.id)+'"><div class="announcement-heading"><h3 class="announcement-title"><a href="'+esc(href(announcementPath(a)))+'">'+announcementPin(a)+esc(a.title)+'</a></h3>'+announcementDate(a)+'</div></article>';}
    function announcementLinks(a){return a.links.length?'<div class="announcement-links">'+a.links.map(([label,url])=>'<a class="inline-link" href="'+esc(webLink(url))+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' »</a>').join('')+'</div>':'';}
    if(route==='index'){
      title=spaceName;
      const picks=d.games.filter(g=>g.status==='released').slice(0,2);
      const selected=picks.length?picks:d.games.slice(0,2);
      const works=panel('featured','folder','精选作品','<div class="panel-pad game-grid">'+(selected.length?selected.map(gameCard).join(''):empty('还没有公开的作品。'))+'</div>',more('games','全部作品'),'featured-works');
      const notes=panel('journal','pen','创作手记','<div class="space-notes">'+(journals.length?journals.slice(0,3).map(row).join(''):empty('还没有公开的手记。'))+'</div>',more('journal','全部日志'));
      const album=panel('album','photo','我的相册','<div class="album-strip">'+d.albums.slice(0,3).map(albumCard).join('')+'</div>',more('album','进入相册'));
      const inProgress=d.games.filter(g=>g.status==='dev');
      const development=inProgress.length?panel('development','stack','正在制作','<ul class="work-folders">'+inProgress.map(g=>'<li><a href="'+href('games/'+g.id)+'">'+icon('folder')+esc(g.name)+'</a></li>').join('')+'</ul>',more('games','全部'),'dev-panel'):'';
      const notices=panel('announcements','chat','公告栏','<div class="announcement-list announcement-compact">'+(announcementList.length?announcementList.slice(0,2).map(announcementCard).join(''):empty('暂无公告。'))+'</div>',more('announcements','全部公告'),'announcements-panel');
      const popular=panel('popular','spark','热门页面','<div class="popular-pages" data-popular-pages><ol data-popular-list hidden></ol><p data-popular-status>正在加载排行…</p></div>','','popular-panel');
      body='<div class="space-layout"><aside class="space-side" aria-label="空间主人和作品动态">'+profile()+musicBox()+development+notices+popular+'</aside><div class="space-feed">'+works+notes+(d.albums.length?album:'')+comments('index','玩家留言板')+'</div></div>';
    }else if(route==='announcements'){
      title='公告栏';body=heading(title,'作品上线、游戏更新和其他通知都会在这里发布。','chat')+(announcementList.length?listing(announcementList,[],announcementCard,a=>[a.title],false,10):empty('暂无公告。'));
    }else if(active==='announcements'){
      const a=announcementList.find(n=>announcementPath(n)===route);title=a.title;
      body=crumb([['announcements','公告栏'],[null,title]])+'<article class="reader announcement-detail">'+heading(title)+'<div class="byline">'+announcementPin(a)+esc(d.settings.author)+'　/　'+announcementDate(a)+'</div><div class="prose announcement-body"><p>'+esc(a.body)+'</p></div>'+announcementLinks(a)+likes()+'<div class="article-end">'+returnLink('announcements','返回公告栏')+'</div>'+comments(route)+'</article>';
    }else if(route==='album'){
      title='我的相册';
      body=heading(title,d.albums.length+' 本相簿 · '+photoCount+' 张照片','photo')+(d.albums.length?'<div class="album-grid">'+d.albums.map(albumCard).join('')+'</div>':empty('还没有公开的相簿。'));
    }else if(active==='album'){
      const album=d.albums.find(a=>albumPath(a)===route);title=album.name;
      const lightbox='<dialog class="photo-dialog" aria-labelledby="photo-caption"><header class="space-bar"><span>相片查看器</span><button type="button" data-photo-close>关闭 ×</button></header><img class="photo-large" alt=""><div class="photo-controls"><button type="button" data-photo-prev>‹ 上一张</button><span data-photo-count></span><button type="button" data-photo-next>下一张 ›</button></div><h2 id="photo-caption"></h2></dialog>';
      body=crumb([['album','我的相册'],[null,title]])+heading(title,album.description,'photo')+'<p class="album-count">'+album.photos.length+' 张照片</p>'+(album.photos.length?'<div class="album-grid album-photos">'+album.photos.map(albumPrint).join('')+'</div>'+lightbox:empty('这本相簿还没有照片。'))+'<div class="article-end">'+returnLink('album','返回相册')+'</div>';
    }else if(route==='games'){
      title='游戏档案';body=heading(title,'','folder')+listing(d.games,[['status','状态',g=>[g.status,status(g)]]],gameCard,g=>[g.name,g.tags.join(' '),g.intro],true);
    }else if(route==='journal'){
      title='创作手记';body=heading(title,'','pen')+listing(journals,[['category','分类',a=>[a.category,a.category]]],row,ameta);
    }else if(route==='timeline'){
      title='创作时间轴';
      const entries=timelineOf(d),dateLabels={released:'发布日期待补充',dev:'时间待定',planned:'预计时间待定'};
      const stages=timelineStages.map(([stage,label])=>{
        const items=entries.filter(t=>t.stage===stage);
        const content=items.length?'<ol class="timeline-list">'+items.map(t=>'<li class="timeline-entry" data-timeline-id="'+esc(t.id)+'"><div class="timeline-date">'+esc(formatTimelineDate(t.date)||dateLabels[stage])+'</div><article class="timeline-card"><h3>'+esc(t.title)+'</h3>'+(t.note?'<p>'+esc(t.note)+'</p>':'')+(t.game&&byGame(t.game)?link('games/'+t.game,'查看作品档案 »','inline-link'):'')+'</article></li>').join('')+'</ol>':'<p class="timeline-empty">暂无公开作品</p>';
        return '<section class="timeline-stage timeline-'+stage+'" aria-labelledby="timeline-'+stage+'"><div class="timeline-stage-heading"><h2 id="timeline-'+stage+'"><span class="timeline-dot" aria-hidden="true"></span>'+label+'</h2><span>'+items.length+' 部作品</span></div>'+content+'</section>';
      }).join('');
      body=heading(title,'这里记录已经发布的作品、正在制作的项目，以及未来的创作计划。制作与规划时间可能随进度调整。','stack')+'<div class="creation-timeline">'+stages+'</div>';
    }else if(active==='games'){
      const g=byGame(route.split('/')[1]);title=g.name;
      body=crumb([['games','游戏档案'],[null,g.name]])+gameMast(g)+contents(g)+(g.behind?'<section class="subsection prose development-note"><h2>开发手记</h2><p>'+esc(g.behind)+'</p></section>':'')+(relatedNotes(g).length?'<section class="subsection">'+sectionHead('相关手记','journal','全部手记')+'<div class="related-grid">'+relatedNotes(g).map(row).join('')+'</div></section>':'')+comments(route)+'<div class="article-end">'+returnLink('games','返回游戏档案')+'</div>';
    }else if(active==='library'){
      const [,gid,sid]=route.split('/'),g=byGame(gid),s=d.sections.find(x=>x.game===gid&&x.id===sid);title=s.name+' · '+g.name;active='games';
      body=crumb([['games','游戏档案'],['games/'+gid,g.name],[null,s.name]])+heading(s.name,s.spoiler?'本栏目涉及完整剧情及结局，建议通关后阅读。':'','folder')+(s.readingList?readingIndex(s,sectionArticles(s)):listing(sectionArticles(s),[],row,ameta))+returnLink('games/'+gid,'返回作品资料库');
    }else if(active==='read'||(active==='journal' && route!=='journal')){
      const a=d.articles.find(x=>articlePath(x)===route),g=byGame(a.game),s=sectionOf(a);title=a.title;active=a.type==='journal'?'journal':'games';
      const parent=a.type==='journal'?'journal':sectionPath(s);
      const chain=a.type==='journal'?[['journal','创作手记']]:[['games','游戏档案'],['games/'+g.id,g.name],[parent,s.name]];
      const evidence=a.type==='game'&&a.photo;
      const figure=evidence?'<figure class="game-evidence"><img src="'+esc(image(a.photo))+'" alt="'+esc(a.alt)+'">'+(a.alt?'<figcaption>'+esc(a.alt)+'</figcaption>':'')+'</figure>':'';
      const prose=evidence?paragraphs(a.paragraphs.slice(0,1))+figure+paragraphs(a.paragraphs.slice(1)):paragraphs(a.paragraphs);
      const references=a.references?.length?'<aside class="article-sources" aria-label="参考资料"><h2>参考资料</h2><ul>'+a.references.map(([label,url])=>'<li><a href="'+esc(webLink(url))+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a></li>').join('')+'</ul></aside>':'';
      body=crumb(chain)+'<article class="reader">'+heading(title)+'<div class="byline">'+esc([d.settings.author,a.type==='journal'?a.category:chapterLabel(a),a.spoiler?'含剧透':''].filter(Boolean).join('　/　'))+'</div>'+(a.photo&&!evidence?'<img class="reader-art" src="'+esc(image(a.photo))+'" alt="'+esc(a.alt)+'">':'')+(a.verse?'<figure class="poem-sheet"><figcaption>林晚的原诗</figcaption><blockquote>'+esc(a.verse)+'</blockquote></figure>':'')+'<div class="prose">'+prose+'</div>'+(a.steps?'<div class="guide">'+a.steps.map((step,i)=>'<details><summary>'+['轻提示','推理过程','揭晓答案 · 含剧透'][i]+'</summary><p>'+esc(step)+'</p></details>').join('')+'</div>':'')+references+likes()+'<div class="article-end">'+returnLink(parent,'返回'+(a.type==='journal'?'手记目录':s.name))+(g?link('games/'+g.id,'查看作品资料库','inline-link'):'')+'</div>'+comments(route)+'</article>';
    }else if(route==='about'){
      title='关于我';body='<div class="about layout"><div class="about-art"><div class="art-photo"></div></div><div class="about-copy">'+heading('你好，我是 '+d.settings.author)+copyRows.map(p=>copyTag(p)).join('')+'<div class="action-row">'+link('journal','读创作手记','btn ghost')+link('contact','联系作者','btn ghost')+'</div></div></div>';
    }else if(route==='contact'){
      title='合作联系';body='<div class="reader">'+heading(title,'','chat')+copyById('contactLead','lead')+'<div class="info-box"><h2>《千年虫》玩家 QQ 群</h2><div class="qq-number">'+esc(d.settings.qq)+'</div><button class="btn primary" data-copy="'+esc(d.settings.qq)+'">'+icon('copy')+'复制群号</button>'+copyById('contactHelp')+'<p id="copy-result" role="status"></p></div>'+extraCopy+'</div>';
    }else if(route==='support'){
      title='投喂作者';body='<div class="reader">'+heading(title,'','cup')+copyById('supportLead','lead')+'<div class="pay-select" role="group" aria-label="支付平台"><button class="btn" data-wallet="wechat" aria-pressed="true">微信</button><button class="btn" data-wallet="alipay" aria-pressed="false">支付宝</button></div>'+['wechat','alipay'].map((w,i)=>'<figure class="wallet" data-code="'+w+'" '+(i?'hidden':'')+'><img src="'+esc(image(displaySettings[w]))+'" alt="'+(i?'支付宝':'微信')+'投喂码"></figure>').join('')+extraCopy+'</div>';
    }else{throw Error('不存在的页面 '+route);}
    const iconNames={index:'spark',announcements:'chat',games:'folder',journal:'pen',album:'photo',timeline:'stack',about:'user',contact:'chat'};
    const mini=route==='index'?'':'<details class="music-menu"><summary>'+icon('music')+' 音乐盒</summary>'+stereo()+'</details>';
    const inboxButton='<button type="button" class="inbox-trigger" data-inbox-toggle aria-label="站内消息" aria-haspopup="dialog">'+icon('chat')+'<span>消息</span><b data-inbox-badge hidden></b></button>';
    const inbox='<dialog class="studio-inbox" data-inbox-dialog aria-labelledby="studio-inbox-title"><div class="inbox-heading"><h2 id="studio-inbox-title">站内消息</h2><button type="button" class="inbox-close" data-inbox-close aria-label="关闭站内消息">×</button></div><div class="inbox-tools"><span data-inbox-count>未读消息</span><button class="comment-action" type="button" data-inbox-refresh>刷新</button><button class="comment-action" type="button" data-inbox-read-all disabled>全部已读</button></div><p class="inbox-status" data-inbox-status role="status">正在加载消息…</p><div class="inbox-list" data-inbox-list></div><button type="button" class="btn ghost inbox-more" data-inbox-more hidden>加载更多</button></dialog>';
    const top='<div class="space-toolbar"><div class="wrap space-tools"><a class="space-brand" href="'+href('index')+'">'+icon('spark')+' 个人空间</a><span class="toolbar-studio">SHARK STUDIO</span><div class="space-utilities">'+mini+themeControl+inboxButton+'<a class="feed-head" href="'+href('support')+'"'+(active==='support'?' aria-current="page"':'')+'>'+icon('cup')+'<span>投喂作者</span></a></div></div></div>';
    const banner=kit.hero.replace(/{{(tag|name|signature)}}/g,(_,key)=>({tag:route==='index'?'h1':'p',name:esc(spaceName),signature:esc(signature)})[key]);
    const tabs='<nav id="main-nav" class="space-nav" aria-label="空间导航">'+nav.map(([id,label])=>'<a href="'+href(id)+'"'+(id===active?' aria-current="page"':'')+'>'+icon(iconNames[id])+label+'</a>').join('')+'</nav>';
    const header='<header>'+top+'<div class="wrap space-mast">'+banner+tabs+'</div></header>';
    const foot='<footer><div class="wrap foot-row">'+brand+'<span>© 2026 '+esc(d.settings.author)+'</span>'+link('contact','合作联系')+'</div></footer>';
    return {title,html:'<a class="skip" href="#main">跳到正文</a>'+header+'<main id="main" tabindex="-1" data-route="'+esc(route)+'" class="wrap '+(route==='index'?'space-home':'space-inner inner-main')+'">'+body+'</main>'+foot+inbox};
  }
  return {validate,published,routes,page,poemSectionId,articlePath,sectionPath,safeMedia,esc,json,webLink,themeControl,defaultSignature,spaceSettings,icon,albumsOf,albumPath,extras,pageCopy,musicTracks,timelineOf,timelineStages,formatTimelineDate,announcementsOf,announcementPath,mergeSecondGame,mergeSecondSong,mergeSecondJournal,mergeThirdGame,mergeZodiacRelease,mergeZodiacLibrary,mergeZodiacProse,fingerprint};
})();

// One audio element belongs to the window, so rendering a page never unloads it.
const StudioMusic=(()=>{
  const audio=new Audio();
  audio.preload='none';audio.volume=.45;
  let songs=[],selected='',source='',playing=false,attempt=0,failed=false,panels=[];
  const current=()=>songs.find(song=>song.id===selected);
  const time=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
  function paint(){
    const song=current(),label=playing?'暂停':'播放';
    for(const panel of panels){
      panel.select.value=selected;panel.select.disabled=!songs.length;
      panel.title.textContent=song?.title||'暂无曲目';panel.toggle.disabled=!song;
      panel.toggle.setAttribute('aria-pressed',String(playing));
      panel.toggle.setAttribute('aria-label',label+(song?'《'+song.title+'》':''));
      panel.toggle.lastElementChild.textContent=failed?'重试':label;
      panel.toggle.querySelector('use').setAttribute('href',playing?'#pause':'#play');
      panel.box.classList.toggle('playing',playing);
      const duration=audio.duration,valid=!!source&&Number.isFinite(duration)&&duration>0;
      panel.seek.disabled=!valid;panel.seek.value=valid?100*audio.currentTime/duration:0;
      panel.clock.textContent=failed?'无法播放':time(audio.currentTime||0)+(valid?' / '+time(duration):'');
    }
  }
  async function play(){
    if(!current())return;
    const ticket=++attempt;playing=true;failed=false;paint();
    try{await audio.play();}catch{if(ticket===attempt){playing=false;failed=true;paint();}}
  }
  function pause(){attempt++;playing=false;failed=false;audio.pause();paint();}
  function select(id,continuePlaying){
    const song=songs.find(s=>s.id===id);if(!song)return;
    const changed=source!==song.src||selected!==song.id;
    if(changed){
      attempt++;selected=song.id;source=song.src;playing=false;failed=false;
      audio.src=source;
    }
    if(continuePlaying)play();else paint();
  }
  audio.addEventListener('ended',()=>{
    if(!playing||!songs.length)return;
    const i=songs.findIndex(s=>s.id===selected);
    if(songs.length===1)audio.currentTime=0;
    select(songs[(i+1)%songs.length].id,true);
  });
  audio.addEventListener('error',()=>{if(audio.error&&source){attempt++;failed=true;playing=false;paint();}});
  for(const event of ['durationchange','loadedmetadata','timeupdate'])audio.addEventListener(event,paint);
  function connect(tracks,media){
    const resume=playing;
    songs=tracks.map(t=>({...t,src:t.file.startsWith('data:')?t.file:media[t.file]})).filter(t=>t.src);
    panels=Array.from(document.querySelectorAll('[data-music-box]'),box=>{
      const panel={box,select:box.querySelector('[data-song-select]'),toggle:box.querySelector('[data-sound]'),title:box.querySelector('[data-song-title]'),seek:box.querySelector('[data-seek]'),clock:box.querySelector('.track-time')};
      panel.select.replaceChildren(...songs.map(s=>{const o=document.createElement('option');o.value=s.id;o.textContent=s.title;return o;}));
      panel.select.onchange=()=>select(panel.select.value,playing);
      panel.toggle.onclick=()=>playing?pause():play();
      panel.seek.oninput=()=>{if(!panel.seek.disabled)audio.currentTime=audio.duration*Number(panel.seek.value)/100;};
      return panel;
    });
    const song=current()||songs[0];
    if(!song){if(source){pause();audio.removeAttribute('src');source='';selected='';audio.load();}paint();return;}
    if(source!==song.src||selected!==song.id)select(song.id,resume);else paint();
  }
  return {connect};
})();

"use strict";
const StudioComments=(()=>{
  const ownerStorage='shark-studio.comments.owner.v1';
  const nameStorage='shark-studio.comments.name.v1';
  const keyPattern=/^[a-f0-9]{64}$/;
  const PAGE_SIZE=10;
  let stopPopular=()=>{},stopInbox=()=>{},stopNameSync=()=>{};
  function savedName(){try{return localStorage.getItem(nameStorage)||'';}catch{return '';}}
  function rememberName(value){try{localStorage.setItem(nameStorage,value);}catch{}}

  // Keep the existing cursor API compatible with older deployed cloud functions.
  // Fetch batches on demand; display only ten comments at a time.
  function createPager(fetchBatch){
    let rows=[],ids=new Set(),cursor=null,total=0,started=false,finished=false;
    function reset(){rows=[];ids=new Set();cursor=null;total=0;started=false;finished=false;}
    async function get(requested=1,refresh=false){
      if(refresh)reset();
      requested=Math.max(1,Math.floor(Number(requested)||1));
      while(!finished&&(!started||rows.length<Math.min(requested*PAGE_SIZE,total))){
        const oldCursor=cursor,result=await fetchBatch(cursor);
        if(!result||!Array.isArray(result.comments)||!Number.isSafeInteger(Number(result.total))||Number(result.total)<0)throw Error('评论数据格式不正确，请稍后重试。');
        for(const comment of result.comments){const id=String(comment.id);if(!ids.has(id)){ids.add(id);rows.push(comment);}}
        total=Number(result.total);cursor=result.next||null;started=true;
        if(!cursor)finished=true;
        else if(cursor===oldCursor)throw Error('评论分页暂时不可用，请重新加载。');
      }
      // If other visitors changed the list while paging, don't show an empty last page.
      if(finished)total=Math.min(total,rows.length);
      const pages=Math.max(1,Math.ceil(total/PAGE_SIZE)),page=Math.min(requested,pages),start=(page-1)*PAGE_SIZE;
      return {comments:rows.slice(start,start+PAGE_SIZE),page,pages,total};
    }
    return {get};
  }

  function ownerKey(){
    try{
      let key=localStorage.getItem(ownerStorage);
      if(!keyPattern.test(key||'')){
        key=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
        localStorage.setItem(ownerStorage,key);
      }
      return localStorage.getItem(ownerStorage)===key?key:null;
    }catch{return null;}
  }

  function endpointFor(settings,webBase){
    try{
      const local=webBase&&['localhost','127.0.0.1','[::1]'].includes(new URL(webBase).hostname);
      const url=local?new URL('api/comments',webBase):settings.commentsEndpoint?new URL(settings.commentsEndpoint):webBase?new URL('api/comments',webBase):null;
      if(!url||url.username||url.password||url.hash)return null;
      if(url.protocol==='https:'||(url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)))return url;
    }catch{}
    return null;
  }

  function formatDate(value){
    const d=new Date(value);
    if(!Number.isFinite(d.getTime()))return '';
    const pad=n=>String(n).padStart(2,'0');
    return d.getFullYear()+'年'+(d.getMonth()+1)+'月'+d.getDate()+'日 '+pad(d.getHours())+':'+pad(d.getMinutes());
  }

  function makeApi(endpoint,owner,thread){
    if(!endpoint)return null;
    return async(method,extra={},payload=null)=>{
      const url=new URL(endpoint.href);url.searchParams.set('thread',thread);
      for(const [key,value] of Object.entries(extra))if(value!==null&&value!==undefined)url.searchParams.set(key,String(value));
      const headers={Accept:'application/json'};
      if(owner)headers['X-Studio-Owner']=owner;
      if(payload!==null)headers['Content-Type']='application/json';
      let response;
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),25000);
      try{
        response=await fetch(url,{method,headers,body:payload===null?undefined:JSON.stringify(payload),cache:'no-store',credentials:'omit',signal:controller.signal});
      }catch{
        throw Error(method==='GET'?'评论服务连接超时或网络不可用，请稍后重试。':'未能确认操作结果，请先刷新评论区查看。');
      }finally{clearTimeout(timer);}
      let data;
      try{data=await response.json();}catch{throw Error('服务暂时不可用，请稍后重试。');}
      if(!response.ok)throw Error(typeof data.error==='string'?data.error:'操作未成功，请稍后重试。');
      return data;
    };
  }

  function mountInbox(catalog,webBase,endpoint,owner){
    stopInbox();stopInbox=()=>{};
    const toggle=document.querySelector('[data-inbox-toggle]'),dialog=document.querySelector('[data-inbox-dialog]');if(!toggle||!dialog)return;
    const badge=toggle.querySelector('[data-inbox-badge]'),count=dialog.querySelector('[data-inbox-count]'),list=dialog.querySelector('[data-inbox-list]'),status=dialog.querySelector('[data-inbox-status]');
    const close=dialog.querySelector('[data-inbox-close]'),all=dialog.querySelector('[data-inbox-read-all]'),refresh=dialog.querySelector('[data-inbox-refresh]'),more=dialog.querySelector('[data-inbox-more]');
    const api=owner?makeApi(endpoint,owner,'index'):null;
    const titles=new Map([['index','玩家留言板'],...(catalog?.games||[]).map(g=>['games/'+g.id,g.name]),...(catalog?.articles||[]).map(a=>[Studio.articlePath(a),a.title]),...(catalog?.announcements||[]).map(a=>[Studio.announcementPath(a),a.title])]);
    let unread=0,cursor=null,busy=false,checking=false,marking=false,disposed=false;
    const active=()=>!disposed&&dialog.isConnected;
    const request=(method,extra={})=>api(method,{action:'inbox',...extra});
    function paintUnread(value){
      if(!active()||!Number.isSafeInteger(value)||value<0)return;
      unread=value;badge.hidden=unread===0;badge.textContent=unread>99?'99+':String(unread);count.textContent=unread?unread+' 条未读消息':'暂无未读消息';
      toggle.setAttribute('aria-label',unread?'站内消息，'+unread+'条未读':'站内消息');all.disabled=!api||!unread||busy||marking;
    }
    async function check(){
      if(!active()||!api||checking||document.hidden)return;
      checking=true;
      try{const previous=unread,result=await request('GET',{count:'1'});paintUnread(result.unread);if(dialog.open&&unread>previous&&!busy)await load(true);}
      catch{}finally{checking=false;}
    }
    async function mark(id){
      const result=await request('POST',{id});paintUnread(result.unread);
    }
    function renderNotice(n){
      if(!titles.has(n.thread)||!['reply','like'].includes(n.kind)||!n.parent)return null;
      const item=document.createElement('article');item.className='inbox-item';item.classList.toggle('is-unread',!n.read);
      const markIcon=document.createElement('span');markIcon.className='inbox-kind';markIcon.textContent=n.kind==='like'?'♥':'↩';markIcon.setAttribute('aria-hidden','true');
      const content=document.createElement('div');content.className='inbox-content';
      const link=document.createElement('a');link.className='inbox-message';const target=n.targetType==='reply'?'回复':'评论';
      const title=document.createElement('strong');title.textContent=n.kind==='like'?'有玩家赞了你的'+target:(n.actor||'匿名玩家')+' 回复了你的'+target;
      const source=document.createElement('small');source.textContent=titles.get(n.thread);source.className='inbox-source';
      const preview=document.createElement('p');preview.textContent=n.preview||'';
      const stamp=document.createElement('time');stamp.dateTime=n.createdAt;stamp.textContent=formatDate(n.createdAt);
      const params=new URLSearchParams({comment:String(n.parent)});if(n.reply)params.set('reply',String(n.reply));
      if(webBase){const url=new URL(n.thread+'.html',webBase);url.search=params.toString();link.href=url.href;}else link.href='#/'+n.thread+'?'+params.toString();
      link.append(title,source,preview);content.append(link,stamp);
      const read=document.createElement('button');read.type='button';read.className='comment-action inbox-mark';read.textContent='标为已读';read.hidden=Boolean(n.read);
      function paintRead(){n.read=true;item.classList.remove('is-unread');read.hidden=true;}
      read.onclick=async()=>{read.disabled=true;try{await mark(n.id);paintRead();}catch(e){if(active())status.textContent=e.message;}finally{read.disabled=false;}};
      let navigating=false;
      link.onclick=async e=>{
        if(navigating||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
        e.preventDefault();if(link.dataset.opening)return;link.dataset.opening='1';
        if(!n.read)try{await mark(n.id);paintRead();}catch{}
        if(!active())return;dialog.close();navigating=true;link.click();
      };
      item.append(markIcon,content,read);return item;
    }
    async function load(reset=true){
      if(!api||busy||!active())return;
      busy=true;refresh.disabled=true;more.disabled=true;all.disabled=true;status.textContent='正在加载消息…';
      try{
        const result=await request('GET',{before:reset?null:cursor});if(!active())return;
        if(!Array.isArray(result.items))throw Error('消息暂时不可用。');
        const items=result.items.map(renderNotice).filter(Boolean);
        if(reset)list.replaceChildren(...items);else list.append(...items);
        cursor=result.next||null;more.hidden=!cursor;paintUnread(result.unread);status.textContent=list.children.length?'':'还没有消息，收到回复或点赞后会显示在这里。';
      }catch(e){if(active())status.textContent=e.message;}
      finally{busy=false;refresh.disabled=false;more.disabled=false;paintUnread(unread);}
    }
    toggle.onclick=()=>{
      if(dialog.open)return;dialog.showModal();
      if(!api){status.textContent=endpoint?'当前浏览器无法保存消息身份，请允许本地存储。':'联网后可查看站内消息。';refresh.disabled=true;return;}
      load(true);
    };
    close.onclick=()=>dialog.close();refresh.onclick=()=>load(true);more.onclick=()=>load(false);
    all.onclick=async()=>{
      if(!api||marking||busy)return;marking=true;all.disabled=true;
      try{const result=await request('POST',{all:'1'});paintUnread(result.unread);await load(true);}
      catch(e){if(active())status.textContent=e.message;}finally{marking=false;paintUnread(unread);}
    };
    if(api){
      const interval=setInterval(check,45000),onVisible=()=>{if(!document.hidden)check();};
      window.addEventListener('focus',check);document.addEventListener('visibilitychange',onVisible);
      stopInbox=()=>{disposed=true;clearInterval(interval);window.removeEventListener('focus',check);document.removeEventListener('visibilitychange',onVisible);};check();
    }
  }

  function mountLikes(panel,api,owner){
    if(!panel)return;
    const button=panel.querySelector('[data-like-button]'),icon=panel.querySelector('[data-like-icon]'),label=panel.querySelector('[data-like-label]'),count=panel.querySelector('[data-like-count]'),status=panel.querySelector('[data-like-status]');
    if(!api){status.textContent='联网后可查看点赞数。';return;}
    let ready=false,busy=false,liked=false;
    async function update(method='GET'){
      if(busy)return;
      busy=true;button.disabled=true;status.textContent='';
      try{
        const result=await api(method,{action:'likes'});
        if(!Number.isSafeInteger(result.count)||result.count<0||typeof result.liked!=='boolean')throw Error('点赞服务尚未就绪。');
        if(method!=='GET'){
          try{localStorage.setItem('shark-studio.popular.changed',String(Date.now()));}catch{}
          window.dispatchEvent(new Event('studio-popular-change'));
        }
        if(!panel.isConnected)return;
        ready=true;liked=result.liked;
        button.setAttribute('aria-pressed',String(liked));
        button.setAttribute('aria-label',liked?'取消点赞，'+result.count+'次点赞':'点赞，'+result.count+'次点赞');
        icon.textContent=liked?'♥':'♡';label.textContent=liked?'已点赞':'点赞';count.textContent=String(result.count);
        if(!owner)status.textContent='当前浏览器无法保存点赞身份。';
      }catch(error){
        if(panel.isConnected)status.textContent='点赞暂时不可用，点击重试。';
        ready=false;
      }finally{busy=false;button.disabled=ready&&!owner;}
    }
    button.onclick=()=>update(ready?(liked?'DELETE':'POST'):'GET');
    update();
  }

  function mountPopular(catalog,webBase,api){
    const panel=document.querySelector('[data-popular-pages]');if(!panel)return;
    const list=panel.querySelector('[data-popular-list]'),status=panel.querySelector('[data-popular-status]');
    if(!api){status.textContent='联网后可查看热门排行。';return;}
    const titles=new Map([...(catalog?.articles||[]).map(a=>[Studio.articlePath(a),a.title]),...(catalog?.announcements||[]).map(a=>[Studio.announcementPath(a),a.title])]);
    let sequence=0,timer;
    const refresh=()=>{
      if(!panel.isConnected||document.hidden)return;
      const current=++sequence;
      api('GET',{action:'popular'}).then(result=>{
        if(current!==sequence||!panel.isConnected)return;
        if(!Array.isArray(result.pages))throw Error('排行暂不可用');
        const pages=result.pages.map(p=>({...p,count:typeof p.count==='string'&&/^[0-9]+$/.test(p.count)?Number(p.count):p.count})).filter(p=>titles.has(p.thread)&&Number.isSafeInteger(p.count)&&p.count>0).slice(0,10);
        list.replaceChildren(...pages.map((p,i)=>{
          const li=document.createElement('li'),rank=document.createElement('span'),link=document.createElement('a'),count=document.createElement('span');
          rank.className='popular-rank';rank.textContent=String(i+1);link.textContent=titles.get(p.thread);link.title=link.textContent;
          link.href=webBase?new URL(p.thread+'.html',webBase).href:'#/'+p.thread;
          count.className='popular-count';count.textContent='♥ '+p.count;count.setAttribute('aria-label',p.count+'次点赞');li.append(rank,link,count);return li;
        }));
        list.hidden=!pages.length;status.hidden=Boolean(pages.length);status.textContent='还没有文章收到点赞。';
      }).catch(()=>{if(current===sequence&&panel.isConnected)status.textContent='热门排行暂时不可用。';});
    };
    const schedule=()=>{clearTimeout(timer);timer=setTimeout(refresh,100);};
    const restored=e=>{if(e.persisted)schedule();};
    const changed=e=>{if(e.key==='shark-studio.popular.changed')schedule();};
    const events=[[window,'pageshow',restored],[window,'storage',changed],[window,'studio-popular-change',schedule],[document,'visibilitychange',schedule]];
    for(const [target,type,fn] of events)target.addEventListener(type,fn);
    stopPopular=()=>{sequence++;clearTimeout(timer);for(const [target,type,fn] of events)target.removeEventListener(type,fn);};
    refresh();
  }

  function mount(settings,webBase,catalog,query=new URLSearchParams()){
    const endpoint=endpointFor(settings,webBase),owner=ownerKey();
    stopPopular();stopPopular=()=>{};
    mountInbox(catalog,webBase,endpoint,owner);stopNameSync();stopNameSync=()=>{};
    const panel=document.querySelector('[data-comments]');
    if(!panel)return;
    const thread=panel.dataset.comments;
    const form=panel.querySelector('[data-comment-form]'),name=form.elements.name,body=form.elements.body,submit=form.querySelector('[type=submit]');
    const list=panel.querySelector('[data-comment-list]'),status=panel.querySelector('[data-comment-status]'),count=panel.querySelector('[data-comment-count]');
    const pagination=panel.querySelector('[data-comment-pager]'),prev=panel.querySelector('[data-comment-prev]'),next=panel.querySelector('[data-comment-next]'),pageLabel=panel.querySelector('[data-comment-page]'),retry=panel.querySelector('[data-comment-retry]');
    let busy=false,loading=false,ready=false,page=1,pages=1,total=0,retryPage=1;
    const say=(message,error=false)=>{status.textContent=message;status.classList.toggle('is-error',error);};
    const disableForm=disabled=>{name.disabled=disabled;body.disabled=disabled;submit.disabled=disabled;};
    const paintControls=()=>{
      pagination.hidden=pages<=1;
      pageLabel.textContent='第'+page+' / '+pages+'页';
      prev.disabled=busy||loading||page<=1;
      next.disabled=busy||loading||page>=pages;
      retry.disabled=busy||loading;
      submit.disabled=!owner||!ready||busy||loading;
      for(const button of list.querySelectorAll('.comment-delete'))button.disabled=busy||loading;
    };
    disableForm(true);
    name.value=savedName();
    const updateNicknameInputs=(previous,next)=>{for(const field of [name,...panel.querySelectorAll('[data-reply-nickname]')])if(field.value===previous)field.value=next;};
    const commitNickname=value=>{const previous=savedName();rememberName(value);updateNicknameInputs(previous,value);};
    const onNameStorage=event=>{if(event.key===nameStorage)updateNicknameInputs(event.oldValue||'',event.newValue||'');};
    window.addEventListener('storage',onNameStorage);stopNameSync=()=>window.removeEventListener('storage',onNameStorage);
    const likes=document.querySelector('[data-article-likes]');
    if(!endpoint){mountLikes(likes,null,owner);mountPopular(catalog,webBase,null);say('评论需要联网，访问已上线的网站后即可查看和发表评论。');return;}

    const api=makeApi(endpoint,owner,thread);
    mountLikes(likes,api,owner);
    mountPopular(catalog,webBase,api);
    const pager=createPager(before=>api('GET',{before}));
    const discussions=new Map();

    async function metadata(comments,parent){
      if(!comments.length)return new Map();
      try{
        const data=await api('GET',{action:'comment-meta',ids:comments.map(c=>c.id).join(','),parent});
        return new Map(data.items.map(x=>[String(x.id),x]));
      }catch{return new Map();}
    }
    function actionButton(label){const button=document.createElement('button');button.type='button';button.className='comment-action';button.textContent=label;return button;}
    function renderComment(comment,meta,discussion=null){
      const item=document.createElement('article');item.className='comment-item';item.dataset.commentId=String(comment.id);
      const header=document.createElement('div');header.className='comment-meta';
      const author=document.createElement('strong');author.textContent=comment.name;
      const date=document.createElement('time');date.dateTime=comment.createdAt;date.textContent=formatDate(comment.createdAt);
      header.append(author,date);
      if(comment.mine&&owner){
        const personal=document.createElement('span');personal.className='comment-own';personal.textContent=discussion?'我的回复':'我的评论';header.append(personal);
        const remove=document.createElement('button');remove.type='button';remove.className='comment-delete';remove.textContent='删除';remove.setAttribute('aria-label','删除自己的评论');
        remove.onclick=async()=>{
          if(busy||loading||!confirm(discussion?'确定删除这条回复吗？':'确定删除这条评论吗？已有回复将被保留。'))return;
          busy=true;paintControls();
          try{await api('DELETE',{id:comment.id,...(discussion?{action:'replies',parent:discussion.parent}:{})});if(panel.isConnected){if(discussion)await discussion.refresh();else if(await load(page,true))say(total?'评论已删除。':'还没有评论，欢迎留下你的想法。');}}
          catch(error){if(panel.isConnected)say(error.message,true);}
          finally{busy=false;paintControls();}
        };
        header.append(remove);
      }
      const text=document.createElement('p');text.className='comment-body';text.textContent=comment.deleted?'该评论已删除':comment.body;
      const actions=document.createElement('div');actions.className='comment-interactions';
      const hint=document.createElement('small');hint.className='comment-action-status';
      if(!comment.deleted){
        const like=actionButton('♡ 点赞'),scope={action:'comment-likes',id:comment.id,parent:discussion?.parent};
        let current=meta,working=false;
        const paint=()=>{
          like.textContent=(current?.liked?'♥':'♡')+' '+(current?.liked?'已赞':'点赞')+(current?' '+current.count:'');
          like.setAttribute('aria-pressed',String(Boolean(current?.liked)));like.disabled=working||(!owner&&Boolean(current));
        };
        like.onclick=async()=>{
          if(working)return;working=true;paint();hint.textContent='';
          try{current=await api(current?(current.liked?'DELETE':'POST'):'GET',scope);}
          catch(error){hint.textContent=error.message;}finally{working=false;paint();}
        };
        actions.append(like);paint();
      }
      item.append(header,text,actions);
      if(discussion){
        if(!comment.deleted&&!discussion.deleted&&owner){const reply=actionButton('回复');reply.onclick=()=>discussion.compose(comment);actions.append(reply);}
        actions.append(hint);return item;
      }
      // Each top-level comment owns a paged discussion. Replies stay in this
      // discussion even when the original author removes the original text.
      const box=document.createElement('div');box.className='comment-discussion';box.hidden=true;
      const replyList=document.createElement('div');replyList.className='comment-replies';
      const replyStatus=document.createElement('p');replyStatus.className='comment-action-status';replyStatus.setAttribute('aria-live','polite');
      const replyPager=document.createElement('div');replyPager.className='reply-pager';replyPager.hidden=true;
      const back=actionButton('上一页'),forward=actionButton('下一页'),label=document.createElement('span');replyPager.append(back,label,forward);
      const editor=document.createElement('form');editor.className='comment-reply-form';editor.hidden=true;
      const replyName=document.createElement('input');replyName.maxLength=30;replyName.placeholder='姓名或昵称（选填）';replyName.dataset.replyNickname='';replyName.setAttribute('aria-label','回复者姓名或昵称');
      const replyBody=document.createElement('textarea');replyBody.maxLength=1000;replyBody.required=true;replyBody.placeholder='写下你的回复…';replyBody.setAttribute('aria-label','回复内容');
      const controls=document.createElement('div');controls.className='reply-form-actions';const cancel=actionButton('取消'),send=document.createElement('button');send.type='submit';send.className='btn';send.textContent='发表回复';controls.append(cancel,send);editor.append(replyName,replyBody,controls);
      const args={action:'replies',parent:comment.id};
      const threadPager=createPager(before=>api('GET',{...args,before}));
      let replyPage=1,replyPages=1,replyTotal=meta?.replies,replyLoading=false,replySending=false,replyTo=null;
      const toggle=actionButton('查看回复');toggle.setAttribute('aria-expanded','false');
      const paintReply=()=>{toggle.textContent=(box.hidden?(replyTotal===undefined?'查看回复':replyTotal+' 条回复'):'收起回复'+(replyTotal===undefined?'':'（'+replyTotal+'）'));toggle.setAttribute('aria-expanded',String(!box.hidden));back.disabled=replyLoading||replyPage<=1;forward.disabled=replyLoading||replyPage>=replyPages;send.disabled=replySending||replyLoading;};
      async function loadReplies(target=1,refresh=false){
        if(replyLoading)return;
        replyLoading=true;replyStatus.textContent='正在加载回复…';paintReply();
        try{
          const result=await threadPager.get(target,refresh),details=await metadata(result.comments,comment.id);
          if(!item.isConnected)return;
          replyPage=result.page;replyPages=result.pages;replyTotal=result.total;
          replyList.replaceChildren(...result.comments.map(c=>renderComment(c,details.get(String(c.id)),context)));
          replyPager.hidden=replyPages<=1;label.textContent=replyPage+' / '+replyPages+'页';replyStatus.textContent=replyTotal?'':'还没有回复。';
        }catch(error){replyStatus.textContent=error.message;}
        finally{replyLoading=false;paintReply();}
      }
      const context={parent:comment.id,deleted:comment.deleted,refresh:()=>loadReplies(replyPage,true),async openAt(target,ident){box.hidden=false;paintReply();await loadReplies(target,true);return [...replyList.children].find(el=>el.dataset.commentId===String(ident));},compose(target=null){
        const wasHidden=box.hidden;box.hidden=false;editor.hidden=false;replyName.value=savedName();replyTo=target?.id??null;
        replyBody.placeholder=target?'回复 '+target.name+'…':'写下你的回复…';if(target)replyBody.value='@'+target.name+' ';paintReply();if(wasHidden)loadReplies(1,true);replyBody.focus();
      }};
      discussions.set(String(comment.id),{item,context});
      toggle.onclick=()=>{box.hidden=!box.hidden;paintReply();if(!box.hidden)loadReplies(1,true);};
      back.onclick=()=>loadReplies(replyPage-1);forward.onclick=()=>loadReplies(replyPage+1);
      cancel.onclick=()=>{editor.hidden=true;replyBody.value='';replyTo=null;};
      editor.onsubmit=async event=>{
        event.preventDefault();if(replySending||replyLoading||!owner||!replyBody.value.trim())return;
        replySending=true;paintReply();replyStatus.textContent='正在发表回复…';
        try{
          const displayName=replyName.value.trim();await api('POST',args,{name:displayName,body:replyBody.value.trim(),...(replyTo!==null?{replyTo}:{})});
          commitNickname(displayName);replyBody.value='';replyTo=null;editor.hidden=true;await loadReplies(1,true);
        }catch(error){replyStatus.textContent=error.message;}
        finally{replySending=false;paintReply();}
      };
      if(!comment.deleted&&owner){const reply=actionButton('回复');reply.onclick=()=>context.compose();actions.append(reply);}
      actions.append(toggle,hint);box.append(editor,replyList,replyPager,replyStatus);item.append(box);paintReply();return item;
    }

    async function load(target=1,refresh=false,scroll=false){
      if(loading)return false;
      loading=true;retryPage=target;retry.hidden=true;say('正在加载评论…');paintControls();
      try{
        const result=await pager.get(target,refresh);
        const details=await metadata(result.comments);
        if(!panel.isConnected)return false;
        discussions.clear();list.replaceChildren(...result.comments.map(c=>renderComment(c,details.get(String(c.id)))));
        page=result.page;pages=result.pages;total=result.total;ready=true;count.textContent=total+' 条评论';
        if(!owner){say('当前浏览器无法保存删除权限；你可以查看评论，允许本地存储后即可发表评论。');disableForm(true);}
        else{say(total?'':'还没有评论，欢迎留下你的想法。');disableForm(false);}
        if(scroll&&list.firstElementChild)list.scrollIntoView({block:'start',behavior:'instant'});
        return true;
      }catch(error){
        if(panel.isConnected){say(error.message,true);retry.hidden=false;if(!ready)disableForm(true);}
        return false;
      }finally{loading=false;paintControls();}
    }

    prev.onclick=()=>{if(!busy&&!loading&&page>1)load(page-1,false,true);};
    next.onclick=()=>{if(!busy&&!loading&&page<pages)load(page+1,false,true);};
    retry.onclick=()=>{if(!busy&&!loading)load(retryPage,true);};
    form.onsubmit=async event=>{
      event.preventDefault();if(busy||loading||!owner)return;
      const message=body.value.trim(),displayName=name.value.trim();
      if(!message){say('请先填写评论内容。',true);body.focus();return;}
      if(message.length>1000||displayName.length>30){say('姓名或评论内容超出了长度限制。',true);return;}
      busy=true;paintControls();say('正在发表评论…');
      try{
        await api('POST',{}, {name:displayName,body:message});
        commitNickname(displayName);
        body.value='';
        if(panel.isConnected&&await load(1,true))say('评论已发表。');
      }catch(error){if(panel.isConnected)say(error.message,true);}
      finally{busy=false;paintControls();}
    };
    async function initialLoad(){
      const commentId=query.get('comment'),replyId=query.get('reply');
      if(!commentId){await load(1,true);return;}
      try{
        const location=await api('GET',{action:'locate',id:commentId,reply:replyId});
        if(!await load(location.page,true))return;
        const entry=discussions.get(String(commentId));if(!entry)throw Error('这条评论暂时无法定位。');
        let target=entry.item;
        if(replyId&&location.replyPage){target=await entry.context.openAt(location.replyPage,replyId)||entry.item;}
        else if(replyId)say('这条回复已不存在，已定位到原评论。');
        if(target.isConnected){target.classList.add('comment-highlight');target.scrollIntoView({block:'center',behavior:'smooth'});}
      }catch(error){if(panel.isConnected){await load(1,true);say(error.message,true);panel.scrollIntoView({block:'start',behavior:'smooth'});}}
    }
    initialLoad();
  }
  return {mount,createPager};
})();

"use strict";
function initPlayer(portable) {
  StudioAppearance.refreshControls();
  document.querySelectorAll('[data-module-toggle]').forEach(button=>{
    const id=button.getAttribute('aria-controls'),panel=document.getElementById(id);
    const key='shark-studio.space.'+id;
    function setOpen(open){
      panel.hidden=!open;
      button.setAttribute('aria-expanded',String(open));
      button.title=(open?'收起':'展开')+button.dataset.moduleToggle;
      button.setAttribute('aria-label',button.title);
    }
    let open=true;
    try{open=sessionStorage.getItem(key)!=='closed';}catch{}
    setOpen(open);button.hidden=false;
    button.onclick=()=>{
      setOpen(panel.hidden);
      try{sessionStorage.setItem(key,panel.hidden?'closed':'open');}catch{}
    };
  });
  document.querySelector('.skip').onclick=e=>{e.preventDefault();document.querySelector('main').focus();};
  const list=document.querySelector('[data-list]');
  if(list){
    const query=portable?(location.hash.split('?')[1]||''):location.search;
    const params=new URLSearchParams(query),input=list.querySelector('input'),selects=[...list.querySelectorAll('select')];
    const items=[...list.querySelectorAll('.list-item')],pager=list.querySelector('.pager');
    const pageSize=Math.max(1,parseInt(list.dataset.pageSize,10)||6);
    input.value=params.get('q')||'';
    selects.forEach(s=>{s.value=params.get(s.dataset.filter)||'';if(s.selectedIndex<0)s.selectedIndex=0;});
    let page=Math.max(1,parseInt(params.get('p'),10)||1);
    function draw(sync) {
      const normalize=s=>s.replace(/\s+/g,'').toLowerCase();
      const term=normalize(input.value),results=items.filter(n=>normalize(n.dataset.search).includes(term)&&selects.every(s=>!s.value||n.dataset[s.dataset.filter]===s.value));
      const pages=Math.max(1,Math.ceil(results.length/pageSize));page=Math.min(page,pages);
      const visible=new Set(results.slice((page-1)*pageSize,page*pageSize));items.forEach(n=>{n.hidden=!visible.has(n);});
      list.querySelector('.no-results').hidden=!!results.length;
      list.querySelector('.list-status').textContent='共 '+results.length+' 项'+(pages>1?'　·　第 '+page+' / '+pages+' 页':'');
      pager.replaceChildren();
      if(pages>1){
        for(const [label,target] of [['上一页',page-1],['下一页',page+1]]){
          const b=document.createElement('button');b.className='btn ghost';b.textContent=label;b.disabled=target<1||target>pages;
          b.onclick=()=>{page=target;draw(true);list.querySelector('.list-status').scrollIntoView({block:'center'});pager.querySelector('button:not([disabled])')?.focus({preventScroll:true});};pager.append(b);
        }
      }
      if(sync){
        const p=new URLSearchParams();if(input.value.trim())p.set('q',input.value.trim());selects.forEach(s=>{if(s.value)p.set(s.dataset.filter,s.value);});if(page>1)p.set('p',page);
        const appearance=new URLSearchParams(location.search).get('appearance');
        if(!portable && (appearance==='light'||appearance==='dark'))p.set('appearance',appearance);
        const base=portable?location.href.split('#')[0]+(location.hash.split('?')[0]||'#/index'):location.href.split(/[?#]/)[0];
        try{history.replaceState(history.state,'',base+(p.size?'?'+p:''));}catch{}
      }
    }
    const reset=()=>{page=1;draw(true);};input.oninput=reset;selects.forEach(s=>{s.onchange=reset;});
    list.querySelector('[data-clear]').onclick=()=>{input.value='';selects.forEach(s=>s.selectedIndex=0);reset();input.focus();};
    draw(false);
  }
  document.querySelectorAll('[data-wallet]').forEach(b=>{b.onclick=()=>{
    document.querySelectorAll('[data-wallet]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    document.querySelectorAll('[data-code]').forEach(x=>x.hidden=x.dataset.code!==b.dataset.wallet);
  };});
  const copy=document.querySelector('[data-copy]');
  if(copy)copy.onclick=async()=>{
    const result=document.querySelector('#copy-result');
    try{await navigator.clipboard.writeText(copy.dataset.copy);result.textContent='群号已复制。';}
    catch{const range=document.createRange();range.selectNodeContents(document.querySelector('.qq-number'));getSelection().removeAllRanges();getSelection().addRange(range);result.textContent='群号已选中，可复制或长按保存。';}
  };
  const dialog=document.querySelector('.photo-dialog');
  if(dialog && typeof dialog.showModal==='function'){
    const photos=[...document.querySelectorAll('[data-photo]')],large=dialog.querySelector('.photo-large');
    const prev=dialog.querySelector('[data-photo-prev]'),next=dialog.querySelector('[data-photo-next]');
    let current=0,opener=null;
    function show(i){
      current=i;
      dialog.dataset.selectedPhoto=String(i);
      const frame=photos[i],figure=frame.parentNode;
      large.src=frame.href;large.alt=frame.querySelector('img').alt;
      dialog.querySelector('#photo-caption').textContent=figure.querySelector('[data-photo-title]').textContent;
      dialog.querySelector('[data-photo-count]').textContent=(i+1)+' / '+photos.length;
      prev.disabled=i===0;next.disabled=i===photos.length-1;
      if(!dialog.open){opener=frame;dialog.showModal();}
    }
    photos.forEach((frame,i)=>{frame.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();show(i);};});
    prev.onclick=()=>show(current-1);next.onclick=()=>show(current+1);
    dialog.querySelector('[data-photo-close]').onclick=()=>dialog.close();
    dialog.onkeydown=e=>{if(e.key==='ArrowRight'&&!next.disabled){e.preventDefault();next.click();}if(e.key==='ArrowLeft'&&!prev.disabled){e.preventDefault();prev.click();}};
    dialog.onclose=()=>opener?.focus({preventScroll:true});
    const params=new URLSearchParams(portable?(location.hash.split('?')[1]||''):location.search);
    const photo=Number(params.get('photo'));
    if(Number.isInteger(photo)&&photo>=1&&photo<=photos.length)show(photo-1);
  }
}

// The private workbench and exported reader render the same routes and catalog.
function startStudioReader(catalog,kit,first='index',afterRender,webBase=null){
  let paths=new Set(Studio.routes(catalog));
  function render(){
    const fragment=webBase?location.pathname.slice(webBase.pathname.length).replace(/\.html$/,''):location.hash.slice(1);
    const query=new URLSearchParams(webBase?location.search:fragment.split('?')[1]||'');
    let route=fragment.replace(/^\//,'').split('?')[0]||first;
    const aliases={home:'index',archive:'games','contact-qq':'contact'};
    route=aliases[route]||route;
    if(route==='guides'){const game='games/'+query.get('game');route=paths.has(game)?game:'games';}
    if(route.startsWith('note/'))route='journal/'+route.slice(5);
    if(route.startsWith('game/')){const [,id,mode]=route.split('/');route=mode==='eggs'?'library/'+id+'/eggs':mode==='guides'?'library/'+id+'/puzzles':'games/'+id;}
    if(route.startsWith('support/'))route='support';
    if(route==='album'&&paths.has('album/works')&&Number(query.get('photo'))>0)route='album/works';
    if(route==='library/q1/poems'&&!paths.has(route)&&paths.has('library/q1/'+Studio.poemSectionId))route='library/q1/'+Studio.poemSectionId;
    if(!paths.has(route)){const group=route.split('/')[0];route=paths.has(group)?group:'index';}
    const page=Studio.page(route,catalog,kit,!webBase);
    document.title=page.title+' · SHARK STUDIO';
    document.getElementById('site').innerHTML=page.html;
    initPlayer(!webBase);
    StudioMusic.connect(Studio.musicTracks(catalog.settings),kit.media);
    StudioComments.mount(catalog.settings,webBase,catalog,query);
    if(afterRender)afterRender(route,catalog);
  }
  const repaint=startPlayerNavigation(render,webBase);
  return next=>{
    const current=document.querySelector('main').dataset.route;
    const [area,id]=current.split('/');
    const previousArticle=area==='read'?catalog.articles.find(a=>a.id===id):null;
    catalog=next;paths=new Set(Studio.routes(next));
    if(!paths.has(current)){
      const parents=previousArticle?['library/'+previousArticle.game+'/'+previousArticle.section,'games/'+previousArticle.game,'games']:
        area==='library'?['games/'+id,'games']:[area];
      const parent=parents.find(p=>paths.has(p))||'index';
      const url=new URL(location.href);url.hash='/'+parent;
      try{history.replaceState(history.state,'',url.href);}catch{}
    }
    repaint();
  };
}

// Keep normal public URLs on the web and support double-clicked HTML without fetch.
function startPublishedSite(catalog,hero,assets,version=''){
  const base=new URL('./',document.currentScript.src);
  document.querySelectorAll('head link[href]').forEach(link=>{link.href=link.href;});
  const first=document.querySelector('main').dataset.route;
  const media=Object.fromEntries(assets.map(name=>{const url=new URL('assets/'+name,base);if(version)url.searchParams.set('v',version);return [name,url.href];}));
  const local=location.protocol==='file:';
  if(local&&!location.hash.startsWith('#/')){
    const params=new URLSearchParams(location.search);params.delete('appearance');
    const target=new URL(location.href);target.hash='/'+first+(params.size?'?'+params:'');
    history.replaceState(history.state,'',target.href);
  }
  startStudioReader(catalog,{hero,media,assetVersion:version},first,null,local?null:base);
}

/* Each visit owns its position, even when the same list appears twice in history. */
function startPlayerNavigation(render,webBase=null) {
  const portable=typeof render==='function';
  if(portable && 'scrollRestoration' in history)history.scrollRestoration='manual';
  const positions=new Map();
  const newVisit=trail=>({id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),trail});
  const routePattern=/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/;
  let visit=history.state?.studioVisit,base,revision=0,departure=null;
  const pageRoute=()=>document.querySelector('main').dataset.route;
  const links=()=>Array.from(document.querySelectorAll('main a[href]'));
  const hints=()=>Array.from(document.querySelectorAll('.guide details'));
  function writeVisit(url=location.href) {
    try{history.replaceState({...history.state,studioVisit:visit},'',url);}catch{}
  }
  function snapshot(link) {
    const view={x:window.scrollX,y:window.scrollY,open:hints().map(d=>d.open)};
    const gallery=document.querySelector('.photo-dialog');
    if(gallery)view.photo=gallery.open?Number(gallery.dataset.selectedPhoto):-1;
    if(link){
      const i=links().indexOf(link);
      if(i>=0 && link.getClientRects().length){view.index=i;view.top=link.getBoundingClientRect().top;}
    }
    return view;
  }
  function remember(link) {
    const view=snapshot(link);
    if(view.index===undefined && departure && departure.y===view.y){
      view.index=departure.index;view.top=departure.top;
    }
    departure=view;
    visit.view=view;
    positions.set(visit.id,view);
    writeVisit();
  }
  function restore(view) {
    const ticket=++revision;
    if(!view){if(portable)window.scrollTo({left:0,top:0,behavior:'instant'});return;}
    if(view.open)hints().forEach((detail,i)=>{detail.open=!!view.open[i];});
    const gallery=document.querySelector('.photo-dialog');
    if(gallery && Number.isInteger(view.photo)){
      if(view.photo<0 && gallery.open)gallery.close();
      if(view.photo>=0 && (!gallery.open || Number(gallery.dataset.selectedPhoto)!==view.photo)){
        document.querySelectorAll('[data-photo]')[view.photo]?.click();
      }
    }
    const anchor=Number.isInteger(view.index)?links()[view.index]:null;
    function align() {
      if(ticket!==revision)return;
      const top=anchor?.getClientRects().length?window.scrollY+anchor.getBoundingClientRect().top-view.top:view.y;
      window.scrollTo({left:view.x,top,behavior:'instant'});
    }
    align();
    if(anchor && !document.querySelector('dialog[open]'))anchor.focus({preventScroll:true});
    requestAnimationFrame(align);
    // Images in the single-file reader may acquire their dimensions after rendering.
    const pending=Array.from(document.images).filter(img=>!img.complete && img.loading!=='lazy' && img.decode);
    if(pending.length)Promise.allSettled(pending.map(img=>img.decode())).then(align);
  }
  for(const event of ['wheel','touchstart','pointerdown','keydown']){
    window.addEventListener(event,()=>{revision++;},{passive:true,capture:true});
  }
  function routeOf(url) {
    if(portable&&!webBase){
      if(url.href.split('#')[0]!==location.href.split('#')[0] || !url.hash.startsWith('#/'))return '';
      const route=url.hash.slice(2).split('?')[0];
      return routePattern.test(route)?route:'';
    }
    if(webBase)base=webBase;
    if(url.protocol!==base.protocol || url.host!==base.host || !url.pathname.startsWith(base.pathname))return '';
    const file=url.pathname.slice(base.pathname.length);
    if(!file)return 'index';
    if(!file.endsWith('.html')||url.hash)return '';
    const route=file.slice(0,-5);
    return routePattern.test(route)?route:'';
  }
  function updateReturnLinks() {
    const previous=visit.trail[0];
    if(!previous)return;
    document.querySelectorAll('[data-return]').forEach(link=>{
      if(routeOf(new URL(link.href))===previous)return;
      link.href=portable&&!webBase?'#/'+previous:new URL(previous+'.html',base).href;
      link.textContent='返回上一页';
    });
  }
  function renderVisit() {
    render();
    updateReturnLinks();
    const view=positions.get(visit.id)||visit.view;
    if(!view && location.hash && !document.querySelector('dialog[open]'))document.querySelector('main').focus({preventScroll:true});
    restore(view);
  }
  const handoff='shark-studio.pending-visit';
  if(portable){
    if(!visit){visit=newVisit([]);writeVisit();}
    renderVisit();
    function traverse(){
      const next=history.state?.studioVisit;
      if(next && next.id===visit.id)return;
      // popstate already points to the destination. Keep the outgoing DOM's
      // position in memory without writing into the destination's history entry.
      const outgoing=snapshot(null);
      positions.set(visit.id,departure?.y===outgoing.y?departure:outgoing);
      departure=null;visit=next||newVisit([]);
      if(!next)writeVisit();
      renderVisit();
    }
    window.addEventListener('popstate',traverse);
    window.addEventListener('hashchange',traverse);
  }else{
    const depth=pageRoute().split('/').length-1;
    base=new URL('../'.repeat(depth)+'./',location.href);
    if(!visit){
      let trail=[],url=new URL(location.href);
      if(url.hash.startsWith('#space-back=')){
        trail=url.hash.slice(12).split(',').filter(s=>routePattern.test(s)).slice(0,24);
        url.hash='';
      }else{
        try{
          const item=JSON.parse(sessionStorage.getItem(handoff));
          sessionStorage.removeItem(handoff);
          if(item?.to===url.href && Date.now()-item.time<60000)trail=item.trail;
        }catch{}
      }
      visit=newVisit(trail);writeVisit(url.href);
    }
    updateReturnLinks();
    window.addEventListener('pageshow',()=>{
      departure=null;
      const saved=history.state?.studioVisit;
      if(saved)visit=saved;
      if(visit.view)restore(visit.view);
    });
  }
  window.addEventListener('pagehide',()=>remember(null));
  document.addEventListener('click',event=>{
    if(event.defaultPrevented || event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
    const link=event.target.closest('a[href]');
    if(!link || (link.target && link.target!=='_self') || link.hasAttribute('download'))return;
    const url=new URL(link.href);
    if(!routeOf(url))return;
    remember(link);
    const backLink=link.matches('[data-return]') || link.closest('.crumb,#main-nav,.article-end,.foot-row') || link.matches('.space-brand');
    const ancestor=backLink?visit.trail.indexOf(routeOf(url)):-1;
    if(ancestor>=0 && ancestor+1<history.length){
      event.preventDefault();history.go(-ancestor-1);return;
    }
    const trail=[pageRoute(),...visit.trail].slice(0,24);
    if(portable){
      if(url.href===location.href){event.preventDefault();return;}
      const next=newVisit(trail);
      try{history.pushState({studioVisit:next},'',url.href);}catch{return;}
      event.preventDefault();departure=null;visit=next;renderVisit();
    }else if(!url.hash){
      // Local HTML files can have separate storage origins. Pass only route names
      // across those pages, then remove the marker as soon as the next page opens.
      if(location.protocol!=='file:'){
        try{sessionStorage.setItem(handoff,JSON.stringify({to:url.href,trail,time:Date.now()}));return;}catch{}
      }
      event.preventDefault();url.hash='space-back='+trail.join(',');location.assign(url.href);
    }
  });
  return ()=>{remember(null);renderVisit();};
}

startPublishedSite(publicSpace.catalog,publicSpace.hero,publicSpace.assets,publicSpace.version);