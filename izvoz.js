// PDF izvještaj o napretku. Učitava se tek na stranici Napredak; crta ga jsPDF, bez interneta i bez slanja podataka.
// auronPdf({ime,opseg,danas,ss,plans},h) → Blob; ss = treninzi od najstarijeg, h = pomoćne funkcije iz index.html
window.auronPdf=function(d,h){
 const A=window.AURON_PDF,doc=new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true});
 const {num,fmt,fin,fD,fDY,exVol,sVol,bestSet,nice}=h;
 doc.addFileToVFS('br.ttf',A.br);doc.addFont('br.ttf','Barlow','normal');
 doc.addFileToVFS('bs.ttf',A.bs);doc.addFont('bs.ttf','Barlow','bold');
 doc.addFileToVFS('ss.ttf',A.ss);doc.addFont('ss.ttf','Saira','bold');
 const INK='#1a1a1a',MUTE='#5f6163',LINE='#d9dadb',GOLD='#a89d45',UP='#2e7d32',DOWN='#b23c22';
 const L=16,R=194,W=R-L,BOT=278;
 const COL={A:'#8f8430',B:'#2f74bd',C:'#c75a28',D:'#7a4fa3',E:'#008b74',G:'#8f8430',N:'#2f74bd'},col=k=>COL[k]||'#6b6d70';
 const cl=s=>String(s??'').normalize('NFC').replace(/[^\u0020-\u007e\u00a0-\u017f\u2013\u2014\u2018-\u201e\u2022\u2026\u2212\u2248]/g,'').replace(/\s+/g,' ').trim();
 const F=(f,st,sz,c)=>{doc.setFont(f,st);doc.setFontSize(sz);doc.setTextColor(c||INK)};
 const T=(s,x,y,o)=>doc.text(String(s),x,y,o);
 const RT={align:'right'},CT={align:'center'};
 const line=(x1,y1,x2,y2,c,w)=>{doc.setDrawColor(c);doc.setLineWidth(w);doc.line(x1,y1,x2,y2)};
 const fit=(s,w)=>{if(doc.getTextWidth(s)<=w)return s;while(s.length>1&&doc.getTextWidth(s+'…')>w)s=s.slice(0,-1);return s.trim()+'…'};
 const pct=(a,b)=>a>0?Math.round((b-a)/a*100):null;
 const sgn=p=>(p>0?'+':p<0?'−':'')+Math.abs(p)+' %';
 const pc=p=>p>0?UP:p<0?DOWN:MUTE;
 let y=0;
 const paper=first=>{
  const w=158,wh=w*A.omjer;doc.addImage(A.voda,'JPEG',(210-w)/2,(first?166:155)-wh/2,w,wh,'voda');
  const H=first?36:18,lw=first?56:30;
  doc.setFillColor('#111111');doc.rect(0,0,210,H,'F');doc.setFillColor(GOLD);doc.rect(0,H,210,.8,'F');
  doc.addImage(A.logo,'PNG',L,(H-lw*A.omjer)/2,lw,lw*A.omjer,'logo');
  if(first){F('Saira','bold',17,'#e6e7e8');T('Izvještaj o napretku',R,17.5,RT);F('Barlow','normal',9.5,'#bcb362');T('Izrađeno '+fDY(d.danas),R,24,RT)}
  else{F('Barlow','bold',9.5,'#e6e7e8');T(fit(cl(d.ime),90),R,10.2,RT)}
  y=first?52:31;
 };
 const room=n=>{if(y+n<=BOT)return false;doc.addPage();paper(false);return true};
 const sect=(t,sub)=>{F('Saira','bold',14.5);T(t,L,y);if(sub){F('Barlow','normal',9,MUTE);T(sub,L,y+5);y+=5}y+=6};

 const ss=d.ss,lab=k=>cl((d.plans[k]||{}).l||k);
 // ---- podaci po vježbama ----
 const by=new Map();
 for(const s of ss)for(const e of s.ex||[]){if(!(e.s||[]).some(x=>num(x.r)))continue;if(!by.has(e.n))by.set(e.n,[]);by.get(e.n).push({s,e})}
 const rows=[...by].map(([n,es])=>{
  const pom=/pomoći|asist/i.test(n),u=/\(s[,)]/.test(n)?' s':' pon.';
  const top=e=>e.s.filter(x=>num(x.r)).reduce((a,x)=>!a||num(x.k)>num(a.k)||(num(x.k)===num(a.k)&&num(x.r)>num(a.r))?x:a,null);
  // mjera: 1RM kad ga ima, inače volumen, a bez kilaže najviše ponavljanja (ili sekundi) u seriji
  let m='1rm',ps=es.map(o=>{const b=bestSet(o.e);return b&&{o,v:b.v,x:b.x}}).filter(Boolean);
  if(pom||ps.length<es.length){const vs=es.filter(o=>exVol(o.e));
   if(pom){m='pom';ps=es.map(o=>({o,v:num(top(o.e).k),x:top(o.e)}))}
   else if(vs.length>ps.length){m='vol';ps=vs.map(o=>({o,v:exVol(o.e),x:top(o.e)}))}
   else if(!ps.length){m='pon';ps=es.map(o=>({o,v:Math.max(...o.e.s.map(x=>num(x.r))),x:top(o.e)}))}}
  const f=ps[0],l=ps[ps.length-1],mx=Math.max(...ps.map(p=>p.v));
  const st=p=>num(p.x.k)?fin(num(p.x.k))+' kg × '+num(p.x.r)+(u===' s'?' s':''):num(p.x.r)+u;
  return {n:cl(n),m,ps,f:st(f),fd:fD(f.o.s.date),l:ps.length>1?st(l):'–',ld:ps.length>1?fD(l.o.s.date):'',
   rec:m==='1rm'?fin(Math.round(mx*10)/10)+' kg':'–',p:ps.length>1&&m!=='pom'?pct(f.v,l.v):null};
 });

 // ---- 1. stranica: ime i sažetak ----
 paper(true);
 F('Saira','bold',27);T(fit(cl(d.ime),W),L,y);
 F('Barlow','normal',11,MUTE);const a0=ss[0].date,a1=ss[ss.length-1].date;
 T((d.opseg?cl(d.opseg)+' · ':'')+(a0===a1?fDY(a0):fDY(a0)+' – '+fDY(a1)),L,y+7);
 y+=15;
 const tot=ss.reduce((a,s)=>a+sVol(s),0),ser=ss.reduce((a,s)=>a+(s.ex||[]).reduce((q,e)=>q+(e.s||[]).filter(x=>num(x.r)).length,0),0),cmpb=rows.filter(r=>r.p!==null);
 const kp=[[String(ss.length),'Broj treninga'],[fmt(Math.round(tot))+' kg','Ukupni volumen'],[fmt(ser),'Broj serija'],
  cmpb.length?[cmpb.filter(r=>r.p>0).length+' od '+cmpb.length,'Vježbe u porastu']:[String(rows.length),'Različite vježbe']];
 line(L,y,R,y,LINE,.25);line(L,y+20,R,y+20,LINE,.25);
 kp.forEach(([v,t],i)=>{const x=L+i*W/4;if(i)line(x,y+4,x,y+16,LINE,.25);const px=x+(i?5:0);F('Saira','bold',18);T(v,px,y+10);F('Barlow','normal',9,MUTE);T(t,px,y+15.5)});
 y+=32;

 // ---- volumen po treninzima ----
 sect('Volumen po treninzima','Ukupno podignuto u treningu (kg × ponavljanja). Usporedba prvog i zadnjeg istog treninga u razdoblju.');
 const days=[...new Set(ss.map(s=>s.d))].sort(),cw=W/3;
 y+=1;
 days.forEach((k,i)=>{const r=ss.filter(s=>s.d===k),a=sVol(r[0]),b=sVol(r[r.length-1]),p=r.length>1?pct(a,b):null,x=L+(i%3)*cw;
  if(i&&i%3===0)y+=14;
  doc.setFillColor(col(k));doc.circle(x+1.4,y+1.1,1.4,'F');F('Barlow','bold',10);T(fit(lab(k),cw-8),x+5,y+2.3);
  if(p===null){F('Barlow','normal',9,MUTE);T(fmt(a)+' kg'+(r.length>1?'':' · odrađen jednom'),x+5,y+7.2)}
  else{F('Saira','bold',11,pc(p));const s=sgn(p);T(s,x+5,y+7.4);const w=doc.getTextWidth(s);F('Barlow','normal',9,MUTE);T('od '+fmt(a)+' do '+fmt(b)+' kg',x+7+w,y+7.3)}
 });
 y+=14;
 {const H=56,gl=L+13,gr=R-6,mx=Math.max(...ss.map(sVol),1),st=nice(mx/4),top=Math.ceil(mx/st)*st,n=ss.length;
  const X=i=>n===1?(gl+gr)/2:gl+3+i/(n-1)*(gr-gl-6),Y=v=>y+(1-v/top)*H;
  for(let v=0;v<=top+1e-9;v+=st){line(gl,Y(v),gr,Y(v),v?'#e4e5e6':'#a7a9ac',v?.2:.3);F('Barlow','normal',8,MUTE);T(fmt(v),gl-2.5,Y(v)+1,RT)}
  const ev=Math.ceil(n/10);ss.forEach((s,i)=>{if((n-1-i)%ev===0){F('Barlow','normal',8,MUTE);T(fD(s.date),X(i),y+H+5,CT)}});
  const ends=[];
  for(const k of days){const ps=ss.map((s,i)=>({x:X(i),y:Y(sVol(s)),k:s.d})).filter(p=>p.k===k);
   ps.forEach((p,i)=>{if(i)line(ps[i-1].x,ps[i-1].y,p.x,p.y,col(k),.55)});
   const rr=n>40?.6:1.15;doc.setFillColor(col(k));doc.setDrawColor('#ffffff');doc.setLineWidth(.4);ps.forEach(p=>doc.circle(p.x,p.y,rr,n>40?'F':'FD'));
   ends.push({k,...ps[ps.length-1]})}
  F('Saira','bold',10);for(const e of ends)T(cl(e.k),e.x+2.2,e.y-1.6);
  y+=H+18;}

 // ---- tablica vježbi ----
 const C={sp:76,f:110,l:138,r:170,p:R};
 const thead=()=>{F('Barlow','bold',8.5,MUTE);T('Vježba',L,y);T('Kretanje',C.sp,y);T('Prvi put',C.f,y);T('Zadnji put',C.l,y);T('Rekord 1RM',C.r+8,y,RT);T('Promjena',C.p,y,RT);line(L,y+2,R,y+2,GOLD,.5);y+=2};
 const RH=10.5;
 if(room(20+RH*3))y+=2;
 sect('Napredak po vježbama','Najbolja serija prvog i zadnjeg treninga u razdoblju.');y+=1;thead();
 const mark={vol:' *',pon:' **',pom:' ***'};
 for(const r of rows){
  if(room(RH)){y+=2;thead()}
  F('Barlow','bold',9.5);const nm=r.n+(mark[r.m]||''),ls=doc.splitTextToSize(nm,56);
  if(ls.length>1){F('Barlow','bold',8.8);T(ls[0],L,y+4.4);T(fit(ls.slice(1).join(' '),56),L,y+8.2)}else T(nm,L,y+6.3);
  const v=r.ps.map(p=>p.v),mn=Math.min(...v),mx=Math.max(...v),X=i=>C.sp+i/(v.length-1)*26,Y=q=>mx===mn?y+5.25:y+8-(q-mn)/(mx-mn)*5.5;
  if(v.length>1){for(let i=1;i<v.length;i++)line(X(i-1),Y(v[i-1]),X(i),Y(v[i]),GOLD,.5);doc.setFillColor(GOLD);doc.circle(X(v.length-1),Y(v[v.length-1]),.9,'F')}
  else{F('Barlow','normal',8.5,MUTE);T('jedan unos',C.sp,y+6.3)}
  F('Barlow','normal',9.5);T(r.f,C.f,y+4.8);T(r.l,C.l,y+(r.ld?4.8:6.3));
  F('Barlow','normal',7.8,MUTE);T(r.fd,C.f,y+8.4);if(r.ld)T(r.ld,C.l,y+8.4);
  F('Barlow','normal',9.5);T(r.rec,C.r+8,y+6.3,RT);
  if(r.p===null){F('Barlow','normal',9.5,MUTE);T('–',C.p,y+6.3,RT)}else{F('Saira','bold',11,pc(r.p));T(sgn(r.p),C.p,y+6.4,RT)}
  y+=RH;line(L,y,R,y,'#e4e5e6',.2);
 }
 const has=m=>rows.some(r=>r.m===m);
 const nt=['1RM je procjena najveće kilaže za jedno ponavljanje, izračunata iz odrađenih serija do 12 ponavljanja (Epleyjeva formula). Promjena je razlika procijenjenog 1RM-a između prvog i zadnjeg treninga.',
  has('vol')&&'* Promjena prema volumenu vježbe, jer nema 1RM-a za svaki trening.',has('pon')&&'** Bez upisane kilaže; promjena prema najboljoj seriji (najviše ponavljanja ili sekundi).',has('pom')&&'*** Vježba uz pomoć: kilaža je pomoć sprave, pa se promjena ne ocjenjuje.'].filter(Boolean);
 F('Barlow','normal',8.3,MUTE);const nl=nt.flatMap(s=>doc.splitTextToSize(s,W));
 room(nl.length*3.9+5);F('Barlow','normal',8.3,MUTE);y+=5;for(const s of nl){T(s,L,y);y+=3.9}
 y+=11;

 // ---- odrađeni treninzi ----
 const D={t:58,s:130,v:R},hh=()=>{F('Barlow','bold',8.5,MUTE);T('Datum',L,y);T('Trening',D.t,y);T('Serije',D.s,y,RT);T('Volumen',D.v,y,RT);line(L,y+2,R,y+2,GOLD,.5);y+=2};
 if(room(16+7*Math.min(3,ss.length)))y+=2;
 sect('Odrađeni treninzi');hh();
 for(const s of ss.slice().reverse()){
  if(room(7)){y+=2;hh()}
  F('Barlow','normal',9.5);T(fDY(s.date),L,y+4.8);T(fit(lab(s.d),55),D.t,y+4.8);
  T(String((s.ex||[]).reduce((q,e)=>q+(e.s||[]).filter(x=>num(x.r)).length,0)),D.s,y+4.8,RT);
  F('Barlow','bold',9.5);T(sVol(s)?fmt(sVol(s))+' kg':'–',D.v,y+4.8,RT);
  y+=7;line(L,y,R,y,'#e4e5e6',.2);
 }

 const N=doc.getNumberOfPages();
 for(let i=1;i<=N;i++){doc.setPage(i);line(L,285,R,285,LINE,.25);F('Barlow','normal',8.3,MUTE);T('AURON · Power and recover',L,290);T('Stranica '+i+' od '+N,R,290,RT)}
 doc.setProperties({title:'Izvještaj o napretku – '+cl(d.ime),author:'AURON',creator:'Auron Trening'});doc.setLanguage('hr');
 return doc.output('blob');
};
