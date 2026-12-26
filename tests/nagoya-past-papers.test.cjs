const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const data=require('../past-papers-data.js'),manifest=require('../assets/past-papers/nagoya-import-manifest.json'),core=require('../past-papers-core.js'),catalog=require('../campus-map-data.js');
const papers=data.papers.filter(p=>p.universityId==='nagoya'),root=path.join(__dirname,'..');
const find=id=>papers.find(p=>p.id===id);
const sameFiles=(ids)=>{const groups=ids.map(find);const urls=groups.map(p=>p.files.map(f=>f.url).join('|'));assert.equal(new Set(urls).size,1);return groups[0];};
test('Nagoya keeps original PDFs and backfilled groups',()=>{
 assert.equal(papers.length,182);assert.equal(manifest.files.length,184);assert.equal(manifest.inventoryPDFs,201);assert.equal(manifest.sourceFiles,201);assert.equal(manifest.uniquePDFs,184);assert.equal(manifest.duplicateByteCopies,17);assert.equal(manifest.groups,182);assert.equal(manifest.catalogPDFs,190);assert.equal(manifest.questionPDFs,177);assert.equal(manifest.answerPDFs,6);assert.equal(manifest.otherPDFs,1);assert.equal(manifest.undatedPDFs,2);assert.equal(manifest.totalPages,1692);assert.equal(manifest.yearBasis,'mixed');
 assert.equal(manifest.files.reduce((n,f)=>n+f.pages,0),1692);assert.equal(new Set(papers.flatMap(p=>p.files.map(f=>f.url))).size,182);assert.equal(new Set(papers.map(p=>p.department)).size,25);
 assert.deepEqual(manifest.excluded,[]);assert.equal(manifest.backfill.addedGroups,101);assert.equal(manifest.backfill.addedUniquePDFs,123);assert.equal(manifest.backfill.addedPages,805);
 for(const f of manifest.files){require('./hosted-pdf.cjs').assertRecord(assert,f);assert.ok(f.startPage<=f.pages);assert.ok(f.sourcePaths.every(p=>p.startsWith('名古屋大学/')));}
 for(const p of papers){assert.ok(core.validPaper(p,catalog.universities));assert.equal(p.yearEvidence,/^nagoya-ee-20(0[4-9]|1[01])$/.test(p.id)?'source-directory':'cover');assert.ok(!p.files.some(f=>f.answerProvenance));for(const f of p.files){assert.ok(f.startPage<=f.pages);assert.match(core.fileURL(f),new RegExp('#page='+f.startPage+'$'));}if(p.examDates)assert.equal(p.dateEvidence,'cover');}
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(data.papers.filter(p=>p.sourceBatch!=='csee-ee'&&p.universityId!=='nitech'&&p.sourceBatch!=='hokkaido-joele-archive-20261114'&&p.sourceBatch!=='waseda-eps-archive-20261204'&&p.sourceBatch!=='kobe-ee-backfill-20261101'&&p.sourceBatch!=='sophia-ee-archive-20261101'&&p.sourceBatch!=='science-tokyo-drive-20261018'&&p.universityId!=='osaka'&&p.universityId!=='uec'&&p.universityId!=='nagoya'&&p.universityId!=='kyushu'&&p.universityId!=='tohoku'&&p.universityId!=='keio'&&!p.id.startsWith('tus-bf-')&&p.universityId!=='utokyo'))).digest('hex'),'7a1b567dbfe3e08e466cf5930fbec36aa223d6d8ab5a3a59ad93131dcf341c88');
 const notes={...data.schoolNotes};delete notes.nitech;delete notes.utokyo;delete notes.osaka;delete notes.uec;delete notes.nagoya;delete notes.kyushu;delete notes.tohoku;delete notes.keio;delete notes.kobe;delete notes.sophia;delete notes.waseda;assert.equal(crypto.createHash('sha256').update(JSON.stringify(notes)).digest('hex'),'0ea55269c05e7e38a841a5cf015ee27d8b32578d5c2a8efb23258c104e61d06d');
 assert.match(data.schoolNotes.nagoya.text,/182组／190个有年度PDF/);
 const supplements=data.schoolNotes.nagoya.supplements;assert.deepEqual(supplements.map(s=>s.originalName),['energy-kiso.pdf','energy-senmon.pdf']);
 for(const s of supplements){assert.equal(s.kind,'question');assert.ok(core.fileURL(s));assert.ok(!papers.some(p=>p.files.some(f=>f.url===s.url)));assert.ok(s.sourcePaths[0].includes('エネルギー理工学専攻・総合エネルギー工学専攻/'));}
});
test('Nagoya shares in-scope booklets and takes years from covers',()=>{
 const mech=sameFiles(['nagoya-mechsys-2025','nagoya-micronano-2025','nagoya-aero-2025']);
 assert.equal(mech.yearBasis,'exam');assert.equal(mech.paperYear,2025);assert.equal(mech.admissionYears,undefined);assert.deepEqual(mech.examDates,['2025-08-19','2025-08-20']);assert.equal(mech.files[1].kind,'answer');
 const packed=find('nagoya-mechsys-2024');assert.equal(packed.files.length,4);assert.equal(packed.files.find(f=>f.kind==='other').originalName,'2024b_teisei.pdf');assert.equal(packed.files.find(f=>f.originalName==='12.pdf').startPage,3);assert.ok(packed.files.find(f=>f.originalName==='12.pdf').sourcePaths[0].includes('/工学/机械系统/'));
 const foreign=find('nagoya-mechsys-foreign-2025');assert.deepEqual(foreign.examDates,['2025-11-19']);assert.equal(foreign.paperYear,2025);assert.equal(foreign.yearBasis,'exam');assert.match(foreign.sourceNote,/前期課程/);assert.match(foreign.sourceNote,/Doctoral Programs/);assert.match(foreign.selectionName,/博士課程（前期課程）/);
 const r8=sameFiles(['nagoya-appphys-2025','nagoya-matsci-2025']);assert.equal(r8.paperYear,2025);assert.notEqual(r8.paperYear,2026);assert.equal(r8.admissionYears,undefined);assert.equal(r8.yearBasis,'exam');assert.deepEqual(r8.examDates,['2025-08-19','2025-08-20']);assert.equal(r8.files[0].startPage,3);assert.equal(r8.files[1].kind,'answer');assert.match(r8.sourceNote,/未印専攻名/);
 const ee26=sameFiles(['nagoya-ee-2026','nagoya-el-2026','nagoya-ict-2026']);assert.equal(ee26.completeness,'partial');assert.ok(ee26.files.some(f=>f.kind==='answer'&&f.originalName.startsWith('正解・解答例')));assert.match(ee26.sourceNote,/逐题与本册専門一致/);assert.equal(ee26.paperYear,2026);assert.equal(ee26.examYear,2025);assert.deepEqual(ee26.examDates,['2025-08-20']);assert.deepEqual(ee26.admissionYears,[2026]);
 const ee25=sameFiles(['nagoya-ee-2025','nagoya-el-2025','nagoya-ict-2025']);assert.ok(!ee25.files.some(f=>f.kind==='answer'));assert.deepEqual(ee25.examDates,['2024-08-20','2024-08-21']);assert.equal(ee25.paperYear,2025);assert.match(ee25.sourceNote,/未附解答/);
 const info=find('nagoya-complex-2025');assert.equal(info.yearBasis,'academic');assert.deepEqual(info.admissionYears,[2025]);assert.deepEqual(info.examDates,['2024-08-07']);assert.equal(info.graduateSchool,'情報学研究科');
 const mi=find('nagoya-mi-2020');assert.equal(mi.paperYear,2020);assert.equal(mi.examYear,2020);assert.deepEqual(mi.examDates,['2020-02-13']);
 const partial=find('nagoya-mi-2022');assert.equal(partial.completeness,'partial');assert.equal(partial.files[0].startPage,1);assert.match(partial.sourceNote,/第2科目/);
 const intel=find('nagoya-intel-2022');assert.equal(intel.completeness,'partial');assert.deepEqual(intel.subjects,['解析・線形代数']);assert.match(intel.title,/解析・線形代数/);assert.deepEqual(intel.examDates,['2021-08-05']);
 const energy=sameFiles(['nagoya-enerim-2025','nagoya-enesogo-2025']);assert.equal(energy.completeness,'partial');assert.deepEqual(energy.examDates,['2025-08-20']);assert.equal(energy.yearBasis,'exam');assert.equal(energy.admissionYears,undefined);assert.ok(energy.files[0].sourcePaths[0].includes('/工学/网络/'));assert.equal(energy.files[1].kind,'answer');
 const energy2024=find('nagoya-enerim-2024');assert.deepEqual(energy2024.examDates,['2024-08-20','2024-08-21']);assert.ok(!energy2024.files.some(f=>f.kind==='answer'));assert.ok(energy2024.files[0].sourcePaths[0].includes('/工学/网络/'));assert.equal(energy2024.department,'エネルギー理工学専攻');
 const materials=sameFiles(['nagoya-mdesign-2025','nagoya-mprocess-2025']);assert.equal(materials.paperYear,2025);assert.equal(materials.examYear,2024);assert.equal(materials.examDates,undefined);assert.deepEqual(materials.admissionYears,[2025]);assert.match(materials.sourceNote,/化学システム/);assert.equal(materials.department,'材料デザイン工学専攻');
 const materialsForeign=find('nagoya-mdesign-foreign-2025');assert.equal(materialsForeign.examYear,undefined);assert.equal(materialsForeign.examDates,undefined);assert.ok(materialsForeign.files[0].sourcePaths.some(p=>p.includes('/工学/物质科学/')));assert.match(materialsForeign.sourceNote,/物質科学専攻/);
 assert.equal(core.filter(papers,catalog.universities,{school:'nagoya',graduate:'all',department:'all',year:'all',query:'2020-02-13'}).length,1);
 assert.deepEqual(core.filter(papers,catalog.universities,{school:'nagoya',graduate:'all',department:'エネルギー理工学専攻',year:'2025',query:''}).map(p=>p.id),['nagoya-enerim-2025']);
 assert.deepEqual(papers.filter(p=>p.paperYear===2025&&/エネルギー/.test(p.department)).map(p=>p.id),['nagoya-enerim-2025','nagoya-enesogo-2025']);
 assert.ok(!papers.some(p=>p.department.includes('ネットワーク')));
 assert.equal(papers.filter(p=>p.department==='化学システム工学専攻').length,2);
});
test('Nagoya backfill adds the previously excluded majors without a second chemistry PDF',()=>{
 assert.equal(papers.filter(p=>p.department==='多元数理科学専攻').length,51);
 const y2026=find('nagoya-tagen-2026');assert.equal(y2026.paperYear,2026);assert.equal(y2026.yearBasis,'academic');assert.deepEqual(y2026.admissionYears,[2026]);assert.deepEqual(y2026.examDates,['2025-08-02','2025-08-03']);assert.equal(y2026.examYear,2025);assert.equal(y2026.files[0].startPage,2);
 const feb=find('nagoya-tagen-2012-feb');assert.equal(feb.paperYear,2012);assert.deepEqual(feb.examDates,['2012-02-07']);assert.doesNotMatch(feb.selectionName,/2次|二次|第2次/);
 const second=find('nagoya-tagen-2008-2');assert.match(second.selectionName,/第2次募集/);assert.equal(second.files[0].startPage,2);
 assert.equal(find('nagoya-tagen-2001').files[0].startPage,1);assert.deepEqual(find('nagoya-tagen-2007-2').examDates,['2007-02-20']);assert.match(find('nagoya-tagen-2001-2').selectionName,/２次募集/);assert.match(find('nagoya-tagen-2006').sourceNote,/AppleSingle/);
 const phys=find('nagoya-physci-2025');assert.equal(phys.paperYear,2025);assert.equal(phys.yearBasis,'exam');assert.equal(phys.admissionYears,undefined);assert.deepEqual(phys.examDates,['2025-08-20']);assert.equal(phys.files[0].startPage,3);assert.equal(phys.files[1].kind,'answer');assert.match(phys.sourceNote,/２０２６年度/);
 assert.deepEqual(find('nagoya-physci-2021').examDates,['2021-09-24']);assert.equal(find('nagoya-physci-2017'),undefined);assert.deepEqual(find('nagoya-spphys-2017').examDates,['2017-08-23']);
 const old=sameFiles(['nagoya-spphys-2013','nagoya-spgeo-2013','nagoya-matphys-2013']);assert.deepEqual(old.examDates,['2013-08-28']);assert.equal(old.files[0].startPage,2);
 assert.equal(papers.filter(p=>p.id.startsWith('nagoya-spphys-')).length,13);assert.equal(papers.filter(p=>p.id.startsWith('nagoya-physci-')).length,5);
 const civil=sameFiles(['nagoya-civil-2026','nagoya-urbanenv-2026']);assert.equal(civil.paperYear,2026);assert.equal(civil.yearBasis,'academic');assert.equal(civil.examDates,undefined);assert.equal(civil.examYear,undefined);assert.equal(civil.files[0].startPage,2);assert.equal(civil.files[1].kind,'answer');
 assert.equal(find('nagoya-civil-2025').paperYear,2025);assert.equal(find('nagoya-civil-2025').files[0].startPage,3);assert.equal(find('nagoya-civil-2025').examDates,undefined);
 const chem=sameFiles(['nagoya-mdesign-2025','nagoya-mprocess-2025','nagoya-chemsys-2025']);assert.equal(find('nagoya-chemsys-2025').department,'化学システム工学専攻');assert.ok(find('nagoya-chemsys-2025').files[0].sourcePaths.some(p=>p.endsWith('/工学/化学系统/08.pdf')));
 assert.equal(manifest.files.filter(f=>f.sha256===chem.files[0].sha256).length,1);assert.ok(manifest.files.find(f=>f.sha256===chem.files[0].sha256).sourcePaths.some(p=>p.endsWith('/工学/化学系统/08.pdf')));
 const foreign=sameFiles(['nagoya-mdesign-foreign-2025','nagoya-mprocess-foreign-2025','nagoya-chemsys-foreign-2025']);assert.ok(find('nagoya-chemsys-foreign-2025').files[0].sourcePaths.some(p=>p.endsWith('/工学/化学系统/08f.pdf')));assert.equal(manifest.files.filter(f=>f.sha256===foreign.files[0].sha256).length,1);
 assert.deepEqual(core.filter(papers,catalog.universities,{school:'nagoya',graduate:'多元数理科学研究科',department:'多元数理科学専攻',year:'2026',query:''}).map(p=>p.id).sort(),['nagoya-tagen-2026','nagoya-tagen-2026-feb']);
 assert.equal(core.filter(papers,catalog.universities,{school:'nagoya',graduate:'all',department:'all',year:'all',query:'物理科学'}).length,5);
 assert.deepEqual(core.filter(papers,catalog.universities,{school:'nagoya',graduate:'all',department:'土木工学専攻',year:'all',query:''}).map(p=>p.id).sort(),['nagoya-civil-2025','nagoya-civil-2026']);
 assert.deepEqual(core.filter(papers,catalog.universities,{school:'nagoya',graduate:'all',department:'化学システム工学専攻',year:'all',query:''}).map(p=>p.id).sort(),['nagoya-chemsys-2025','nagoya-chemsys-foreign-2025']);
});
test('Nagoya electrical archive adds 2004–2018 without inventing cover facts',()=>{
 const added=papers.filter(p=>p.sourceBatch==='nagoya-ee-archive-20261222');assert.equal(added.length,17);
 assert.equal(manifest.eeArchive.addedGroups,17);assert.equal(manifest.eeArchive.addedUniquePDFs,15);assert.equal(manifest.eeArchive.addedPages,214);
 assert.deepEqual(manifest.eeArchive.notImported.map(f=>f.originalName),['2024.pdf']);
 assert.equal(new Set(added.map(p=>p.files[0].url)).size,15);assert.ok(added.every(p=>p.files.length===1&&p.files[0].kind==='question'&&p.yearBasis==='academic'));
 for(let y=2004;y<=2011;y++){const p=find('nagoya-ee-'+y);assert.equal(p.department,'電気工学専攻');for(const k of ['examDates','examYear','dateEvidence'])assert.equal(p[k],undefined);assert.match(p.sourceNote,/原件无封面/);}
 for(let y=2012;y<=2017;y++){const p=find('nagoya-ee-'+y);assert.equal(p.department,'電子情報システム専攻');assert.equal(p.examDates.length,2);assert.equal(p.examYear,y-1);for(const d of ['電気工学専攻','電子工学専攻','情報・通信工学専攻'])assert.ok(core.matchesDepartment(p,d));}
 const last=sameFiles(['nagoya-ee-2018','nagoya-el-2018','nagoya-ict-2018']);assert.deepEqual(last.examDates,['2017-08-22','2017-08-23']);
 const years=core.filter(papers,catalog.universities,{school:'nagoya',graduate:'all',department:'電気工学専攻',year:'all',query:''}).map(p=>p.id).sort();
 assert.deepEqual(years,[...Array.from({length:15},(_,i)=>'nagoya-ee-'+(2004+i)),...[2019,2020,2022,2023,2025].map(y=>'nagoya-ee-'+y),'nagoya-ee-2026','nagoya-ee-foreign-2025'].sort());
});
test('Nagoya 2019, 2020, 2022 and 2023 booklets are shared by three majors with cover dates',()=>{
 const added=papers.filter(p=>p.sourceBatch==='nagoya-ee-archive-20261222b'),info=manifest.eeArchiveSupplement;
 assert.equal(added.length,12);assert.equal(info.addedGroups,12);assert.equal(info.addedUniquePDFs,4);assert.equal(info.addedPages,59);
 for(const [y,pages,...dates] of [[2019,14,'2018-08-21','2018-08-22'],[2020,15,'2019-08-27','2019-08-28'],[2022,14,'2021-08-24','2021-08-25'],[2023,16,'2022-08-23','2022-08-24']]){
  const p=sameFiles(['ee','el','ict'].map(k=>`nagoya-${k}-${y}`));
  assert.deepEqual(p.examDates,dates);assert.equal(p.examYear,y-1);assert.deepEqual(p.admissionYears,[y]);assert.equal(p.files.length,1);assert.equal(p.files[0].pages,pages);assert.match(p.sourceNote,/問題2・3・5最多选两问/);
 }
 assert.match(find('nagoya-ee-2020').sourceNote,/専門第6题（印刷页码7）放在専門封面之前/);assert.equal(find('nagoya-ee-2021'),undefined);
});
