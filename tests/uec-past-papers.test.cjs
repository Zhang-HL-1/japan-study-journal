const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const data=require('../past-papers-data.js'),manifest=require('../assets/past-papers/uec-import-manifest.json'),core=require('../past-papers-core.js'),catalog=require('../campus-map-data.js');
const papers=data.papers.filter(p=>p.universityId==='uec'),root=path.join(__dirname,'..');
const dates={2019:'2019-08-16',2020:'2020-08-18',2021:'2021-08-17',2022:'2022-08-17',2023:'2023-08-17',2024:'2024-08-16',2025:'2025-08-19'};
const fundamental2019='8ba5a203d68a033c11cf1b589ceddd5cb73b6fa7a4e7fe8f0ba9cff17af1a7c7';
test('UEC keeps 40 original question PDFs in 22 major-session groups and leaves other schools unchanged',()=>{
 assert.equal(papers.length,22);assert.equal(manifest.files.length,40);assert.equal(manifest.sourceFiles,40);assert.equal(manifest.uniquePDFs,40);assert.equal(manifest.duplicateByteCopies,0);assert.equal(manifest.questionPDFs,40);assert.equal(manifest.answerPDFs,0);assert.equal(manifest.excluded.length,0);assert.equal(manifest.totalPages,460);assert.equal(manifest.yearBasis,'exam');
 assert.equal(new Set(papers.flatMap(p=>p.files.map(f=>f.url))).size,40);
 for(const f of manifest.files){require('./hosted-pdf.cjs').assertRecord(assert,f);assert.equal(f.kind,'question');if(f.sha256===fundamental2019){assert.equal(f.startPage,2);assert.equal(f.blankPage,undefined);assert.equal(f.pages,23);assert.equal(f.originalName,'2020-试卷.pdf');}else{assert.equal(f.blankPage,2);assert.equal(f.startPage,3);}}
 for(const p of papers){assert.ok(core.validPaper(p,catalog.universities));assert.equal(p.graduateSchool,'情報理工学研究科');assert.equal(p.selectionName,'博士前期課程一般入試');assert.equal(p.yearBasis,'exam');assert.equal(p.yearEvidence,'cover');assert.equal(p.dateEvidence,'cover');assert.equal(p.paperYear,p.examYear);assert.equal(p.admissionYears,undefined);assert.deepEqual(p.examDates,[dates[p.paperYear]]);const day=p.paperYear===2025?19:p.paperYear===2020?18:(p.paperYear===2019||p.paperYear===2024)?16:17;assert.equal(p.originalYear,`${p.paperYear}年8月${day}日実施`);for(const f of p.files){assert.equal(f.kind,'question');assert.equal(f.startPage,p.id==='uec-fundamental-2019'?2:3);assert.ok(f.startPage<=f.pages);}}
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(data.papers.filter(p=>p.sourceBatch!=='csee-ee'&&p.universityId!=='nitech'&&p.sourceBatch!=='hokkaido-joele-archive-20261114'&&p.sourceBatch!=='waseda-eps-archive-20261204'&&p.sourceBatch!=='kobe-ee-backfill-20261101'&&p.sourceBatch!=='sophia-ee-archive-20261101'&&p.sourceBatch!=='science-tokyo-drive-20261018'&&p.universityId!=='osaka'&&p.universityId!=='uec'&&p.universityId!=='nagoya'&&p.universityId!=='kyushu'&&p.universityId!=='tohoku'&&p.universityId!=='keio'&&!p.id.startsWith('tus-bf-')&&p.universityId!=='utokyo'))).digest('hex'),'7a1b567dbfe3e08e466cf5930fbec36aa223d6d8ab5a3a59ad93131dcf341c88');
 const notes={...data.schoolNotes};delete notes.nitech;delete notes.utokyo;delete notes.osaka;delete notes.uec;delete notes.nagoya;delete notes.kyushu;delete notes.tohoku;delete notes.keio;delete notes.kobe;delete notes.sophia;delete notes.waseda;assert.equal(crypto.createHash('sha256').update(JSON.stringify(notes)).digest('hex'),'0ea55269c05e7e38a841a5cf015ee27d8b32578d5c2a8efb23258c104e61d06d');
 assert.match(data.schoolNotes.uec.text,/22组／40个问题PDF/);
});
test('UEC assigns departments from covers, including the swapped 24.8 folders',()=>{
 assert.deepEqual([...new Set(papers.map(p=>p.department))],['情報学専攻','情報・ネットワーク工学専攻','機械知能システム学専攻','基盤理工学専攻']);
 const info=papers.filter(p=>p.department==='情報学専攻'),net=papers.filter(p=>p.department==='情報・ネットワーク工学専攻'),mech=papers.filter(p=>p.department==='機械知能システム学専攻'),fund=papers.filter(p=>p.department==='基盤理工学専攻');
 assert.equal(info.length,5);assert.equal(net.length,5);assert.equal(mech.length,5);assert.equal(fund.length,7);
 for(const p of info){assert.deepEqual(p.files.map(f=>f.label),['必須問題','選択問題']);assert.ok(p.subjects.includes('計算機工学'));assert.ok(p.subjects.includes('離散数学'));}
 for(const p of net){assert.deepEqual(p.files.map(f=>f.label),['必須問題','選択問題']);assert.ok(p.subjects.includes('離散数学とオートマトン'));assert.ok(p.subjects.includes('数値計算'));}
 for(const p of fund){assert.deepEqual(p.files.map(f=>f.label),['専門科目']);assert.equal(p.files.length,1);assert.ok(p.subjects.includes('量子力学／統計力学'));assert.ok(p.subjects.includes('分子生物学／生物化学'));assert.match(p.sourceNote,/没有必修分册/);}
 const added=fund.find(p=>p.paperYear===2019);assert.equal(added.files[0].sha256,fundamental2019);assert.equal(added.files[0].startPage,2);assert.deepEqual(added.files[0].sourcePaths,['电气通讯大学/19.8/2020-试卷.pdf','基盘理工-电子工学/2020-试卷.pdf']);assert.match(added.sourceNote,/第2页即科目1/);assert.match(added.sourceNote,/不把文件名2020当成实施年/);
 for(const p of mech.filter(p=>p.paperYear<=2021))assert.deepEqual(p.files.map(f=>f.label),['必須問題','選択問題']);
 for(const p of mech.filter(p=>p.paperYear>=2022))assert.deepEqual(p.files.map(f=>f.label),['必須問題（数学）','必須問題（物理学）','選択問題']);
 const swappedJ=info.find(p=>p.paperYear===2024),swappedI=net.find(p=>p.paperYear===2024);
 assert.ok(swappedJ.files.every(f=>f.sourcePaths[0].includes('/24.8/情报网络工学/')));assert.match(swappedJ.sourceNote,/按封面归入情報学専攻/);
 assert.ok(swappedI.files.every(f=>f.sourcePaths[0].includes('/24.8/情报学/')));assert.match(swappedI.sourceNote,/按封面归入情報・ネットワーク工学専攻/);
 assert.equal(manifest.folderSwap2024.swapped.length,4);
 const phys=mech.find(p=>p.paperYear===2024).files.find(f=>f.label==='必須問題（物理学）');assert.equal(phys.pages,6);assert.equal(phys.originalName,'kako_6_m_mandatory_buturi202408.pdf');assert.match(mech.find(p=>p.paperYear===2024).sourceNote,/第6页为誤／正/);
 assert.match(mech.find(p=>p.paperYear===2022).sourceNote,/赤字は出題ミスを修正/);
 assert.equal(core.filter(papers,catalog.universities,{school:'uec',graduate:'情報理工学研究科',department:'基盤理工学専攻',year:'2020',query:'2020-08-18'}).length,1);
 assert.equal(core.filter(papers,catalog.universities,{school:'uec',graduate:'all',department:'all',year:'all',query:'电通大 情報学'}).length,5);
});

