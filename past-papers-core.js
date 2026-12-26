(function(root){
  'use strict';
  const domains=['u-tokyo.ac.jp','kyoto-u.ac.jp','isct.ac.jp','titech.ac.jp','waseda.jp','tus.ac.jp','osaka-u.ac.jp','tohoku.ac.jp','kyushu-u.ac.jp','hokudai.ac.jp','keio.ac.jp','sophia.ac.jp','kobe-u.ac.jp','nagoya-u.ac.jp','uec.ac.jp','tsukuba.ac.jp','hit-u.ac.jp','ynu.ac.jp','meiji.ac.jp','aoyama.ac.jp','rikkyo.ac.jp','chuo-u.ac.jp','hosei.ac.jp','chiba-u.jp','chiba-u.ac.jp'];
  const pagesHosts=new Set(['zhang-hl-1.github.io']);
  const pagesPath=/^\/japan-study-journal-papers-[12]\/(?:tohoku|tus|science-tokyo|kyushu|hokkaido|keio|uec|sophia|osaka|utokyo|nagoya|kobe|waseda|nitech)\/[a-f0-9]{64}\.pdf$/;
  const normalize=v=>String(v||'').normalize('NFKC').toLocaleLowerCase().replace(/\s+/g,' ').trim();
  const yearOf=p=>p.paperYear===undefined?p.examYear:p.paperYear;
  function fileURL(file){
    if(!file||typeof file.url!=='string'||!file.url.trim())return null;
    const raw=file.url.trim();
    if(/[\u0000-\u001f\\]/.test(raw))return null;
    try{
      const url=new URL(raw,'https://study-journal.invalid/');
      if(url.username||url.password)return null;
      if(raw.startsWith('https://')){
        const university=domains.some(d=>url.hostname===d||url.hostname.endsWith('.'+d));
        const pages=pagesHosts.has(url.hostname);
        if(url.protocol!=='https:'||!(university||pages))return null;
        if(pages&&!pagesPath.test(url.pathname))return null;
      }else{
        const decoded=decodeURIComponent(raw.split(/[?#]/)[0]);
        if(!decoded.startsWith('assets/past-papers/')||decoded.split('/').some(p=>p==='.'||p==='..'||!p)||/[\\\u0000-\u001f]/.test(decoded)||!decoded.toLowerCase().endsWith('.pdf')||url.origin!=='https://study-journal.invalid')return null;
        if(/%(?:2e|2f|5c|25)/i.test(raw))return null;
      }
      if(Number.isInteger(file.startPage)&&file.startPage>0&&file.startPage<=10000)url.hash='page='+file.startPage;
      return raw.startsWith('https://')?url.href:url.pathname.slice(1)+url.search+url.hash;
    }catch{return null;}
  }
  function hostedPDF(value){
    if(typeof value!=='string'||!value.startsWith('https://'))return false;
    try{const url=new URL(value);return pagesHosts.has(url.hostname)&&pagesPath.test(url.pathname);}catch{return false;}
  }
  function preparePDFFrame(frame,viewerEnabled){
    // Without a PDF viewer, loading the iframe becomes a download named from the URL.
    // Hosted papers are stored as sha256.pdf, so that name races the originalName save.
    if(viewerEnabled===undefined&&typeof navigator!=='undefined')viewerEnabled=navigator.pdfViewerEnabled;
    if(frame&&viewerEnabled===false)frame.setAttribute('sandbox','');
    return frame;
  }
  function attachDownload(anchor,name){
    const raw=anchor&&typeof anchor.href==='string'?anchor.href:'';
    if(!hostedPDF(raw))return;
    const filename=name||anchor.download||'past-paper.pdf';
    anchor.addEventListener('click',event=>{
      event.preventDefault();
      fetch(raw.split('#')[0]).then(response=>{if(!response.ok)throw new Error(String(response.status));return response.blob();}).then(blob=>{
        const objectURL=URL.createObjectURL(blob),saver=document.createElement('a');
        saver.href=objectURL;saver.download=filename;document.body.append(saver);saver.click();saver.remove();
        setTimeout(()=>URL.revokeObjectURL(objectURL),1500);
      }).catch(()=>window.open(raw.split('#')[0],'_blank','noopener'));
    });
  }
  function validPaper(p,universities){
    return !!(p&&typeof p.id==='string'&&p.id.trim()&&universities.some(u=>u.id===p.universityId)&&['title','graduateSchool','selectionName'].every(k=>typeof p[k]==='string'&&p[k].trim())&&Number.isInteger(yearOf(p))&&yearOf(p)>=1900&&yearOf(p)<=2200&&Array.isArray(p.files)&&p.files.length&&p.files.every(f=>f&&typeof f.label==='string'&&f.label.trim()&&['question','answer','other'].includes(f.kind)&&fileURL(f))&&(p.subjects===undefined||Array.isArray(p.subjects)&&p.subjects.every(s=>typeof s==='string'))&&(p.examDates===undefined||Array.isArray(p.examDates)&&p.examDates.every(d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d))));
  }
  function schools(universities,query){const terms=normalize(query).split(' ').filter(Boolean);return universities.filter(u=>{const text=normalize([u.name,...(u.aliases||[])].join(' '));return terms.every(t=>text.includes(t));});}
  function matchesDepartment(p,department){return !department||department==='all'||p.department===department||(Array.isArray(p.filterDepartments)&&p.filterDepartments.includes(department));}
  function filter(papers,universities,state){
    const terms=normalize(state.query).split(' ').filter(Boolean);
    return papers.filter(p=>{
      if(state.school!=='all'&&p.universityId!==state.school||state.graduate!=='all'&&p.graduateSchool!==state.graduate||!matchesDepartment(p,state.department)||state.year!=='all'&&String(yearOf(p))!==state.year)return false;
      const school=universities.find(u=>u.id===p.universityId);
      const text=normalize([school?.name,...(school?.aliases||[]),p.title,p.graduateSchool,p.department,p.selectionName,yearOf(p),p.originalYear,...(p.examDates||[]),...(p.subjects||[])].join(' '));return terms.every(t=>text.includes(t));
    }).sort((a,b)=>yearOf(b)-yearOf(a)||a.title.localeCompare(b.title,'ja'));
  }
  const api={normalize,fileURL,hostedPDF,preparePDFFrame,attachDownload,validPaper,schools,filter,yearOf,matchesDepartment};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PastPapersCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);

