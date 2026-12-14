// 来源对应 exam-scope-data.js 的 record。IGP 截止日期另见 docs/exam-scope-data.md 的东京科学大学段落。
(function (root) {
  'use strict';
  const schools = {
    "utokyo": {
      "name": "东京大学",
      "program": "工学系研究科 · 电气系工学",
      "color": "#3257b4",
      "sources": [
        {
          "record": "utokyo-eng-ee",
          "label": "一般入试 · 专攻指南",
          "url": "https://www.t.u-tokyo.ac.jp/hubfs/admission/2026/0403/ee_guide_j.pdf#page=4"
        }
      ]
    },
    "science-tokyo": {
      "name": "东京科学大学",
      "program": "工学院 · 电气电子系",
      "color": "#007c85",
      "sources": [
        {
          "record": "science-ee-b",
          "label": "一般入试 · A/B 日程",
          "url": "https://admissions.isct.ac.jp/plugins/cms/component_download_file.php?type=1&pageId=3176&contentsId=&contentsDataId=&prevId=&key=8abbc5a7699f4e7ac9984fc481dab614.pdf&fileName=2027_4_2026_9_master#page=12"
        },
        {
          "record": "science-ee-igpc-m",
          "label": "IGP(C) · 春季修士",
          "url": "https://admissions.isct.ac.jp/plugins/cms/component_download_file.php?type=1&pageId=5837&contentsId=&contentsDataId=&prevId=&key=8c14c37a165da34e08cbe525e60a22ba.pdf&fileName=Application%20Guide_IGP%28C%29_2027%20spring#page=13"
        },
        {
          "record": "science-ee-igpa-md",
          "label": "IGP(A) · 秋季硕博一贯制",
          "url": "https://admissions.isct.ac.jp/plugins/cms/component_download_file.php?type=1&pageId=6209&contentsId=&contentsDataId=&prevId=&key=dc9a7fe9209122106ae26a29bf81b85e.pdf&fileName=Application%20Guide_IGP%28A%29_2027%20fall#page=13"
        }
      ]
    },
    "waseda": {
      "name": "早稻田大学",
      "program": "基干理工学研究科 · 电子物理系统学",
      "color": "#991b46",
      "sources": [
        {
          "record": "waseda-electronic-physical",
          "label": "一般入试 · 日语项目",
          "url": "https://www.waseda.jp/fsci/assets/uploads/2025/12/826800a47141627813e63bbc65b8189b.pdf#page=7"
        }
      ]
    },
    "tus": {
      "name": "东京理科大学",
      "program": "工学研究科 · 电气工学",
      "color": "#7140bc",
      "sources": [
        {
          "record": "tus-eng-electrical",
          "label": "一般入试",
          "url": "https://www.tus.ac.jp/today/archive/2026/00_2027_shushi_ippan_20260803.pdf#page=9"
        },
        {
          "record": "tus-eng-electrical-foreign",
          "label": "外国留学生 · 第二次选考",
          "url": "https://www.tus.ac.jp/admissions/uploads/2026/2027_foreign_student_grad.pdf#page=18"
        }
      ]
    },
    "osaka": {
      "name": "大阪大学",
      "program": "工学研究科 · 电气电子信息通信工学 · 电气工学课程",
      "color": "#437a2c",
      "sources": [
        {
          "record": "osaka-eng-electrical-general",
          "label": "一般选拔 · 留学在留资格者不可报",
          "url": "https://www.eng.osaka-u.ac.jp/wp-content/uploads/pdf/entrance/g_admissions/R9MC_ippan_guideline.pdf#page=27"
        },
        {
          "record": "osaka-eng-electrical-foreign-summer",
          "label": "外国留学生 · 夏季",
          "url": "https://www.eng.osaka-u.ac.jp/wp-content/uploads/2026/09/1.202704_ryuMC_Jpn_revised.pdf#page=13"
        },
        {
          "record": "osaka-eng-electrical-foreign-winter",
          "label": "外国留学生 · 冬季",
          "url": "https://www.eng.osaka-u.ac.jp/wp-content/uploads/pdf/entrance/f_admissions/202704winter_timetable_mc.pdf#page=3"
        }
      ]
    },
    "kyushu": {
      "name": "九州大学",
      "program": "系统信息科学府 · 电气电子工学",
      "color": "#b84b1e",
      "sources": [
        {
          "record": "kyushu-isee-information-devices-general-written",
          "label": "一般试验 · 4 月入学",
          "url": "https://www.isee.kyushu-u.ac.jp/wp/wp-content/uploads/2027mc_general_guidelines_20260420.pdf#page=9"
        },
        {
          "record": "kyushu-isee-information-devices-global-written",
          "label": "全球课程 · 10 月入学",
          "url": "https://www.isee.kyushu-u.ac.jp/wp/wp-content/uploads/2027oct_mc_global_guidelines_20260420.pdf#page=10"
        }
      ]
    },
    "tohoku": {
      "name": "东北大学",
      "program": "工学研究科 · 电气能源系统／通信工学／电子工学",
      "color": "#6c5d16",
      "sources": [
        {
          "record": "tohoku-eng-electrical-energy-general",
          "label": "一般选拔 · 电气信息系",
          "url": "https://www.eng.tohoku.ac.jp/media/files/pdf/admission/grad/1_m1_r0904.pdf#page=15"
        }
      ]
    },
    "kobe": {
      "name": "神户大学",
      "program": "工学研究科 · 电气电子工学",
      "color": "#906019",
      "sources": [
        {
          "record": "kobe-ee-physics-general",
          "label": "一般入试",
          "url": "https://www.eng.kobe-u.ac.jp/wp-content/uploads/2026/05/master_eng_ippan_2027.pdf#page=14"
        },
        {
          "record": "kobe-ee-physics-international",
          "label": "外国留学生特别入试",
          "url": "https://www.eng.kobe-u.ac.jp/wp-content/uploads/2026/04/master_eng_foreign_j_2027.pdf#page=13"
        }
      ]
    },
    "hokkaido": {
      "name": "北海道大学",
      "program": "信息科学院 · 信息科学专攻 · 信息电子课程",
      "color": "#18724e",
      "sources": [
        {
          "record": "hokkaido-ist-electronics-general",
          "label": "一般入试",
          "url": "https://www.ist.hokudai.ac.jp/examinfo/files/R09_Apr_master_Adm_Jp.pdf#page=7"
        },
        {
          "record": "hokkaido-ist-electronics-foreign",
          "label": "外国留学生特别入试 · 需接收教员推荐",
          "url": "https://www.ist.hokudai.ac.jp/examinfo/files/R09_Apr_master_exam_f_Adm_Jp.pdf#page=4"
        }
      ]
    },
    "uec": {
      "name": "电气通信大学",
      "program": "信息理工学研究科 · 基盘理工学",
      "color": "#2368a0",
      "sources": [
        {
          "record": "uec-engineering-science-1-april-general",
          "label": "一般入试 · 含外国留学生",
          "url": "https://www.uec.ac.jp/education/graduate/admission/pdf/ie-p-gene-itn_2027.pdf#page=17"
        }
      ]
    },
    "keio": {
      "name": "庆应义塾大学",
      "program": "综合设计工学专攻 · 电气信息工学",
      "color": "#6047a0",
      "sources": [
        {
          "record": "keio-st-electrical-june",
          "label": "6 月入试",
          "url": "https://www.keio.ac.jp/files/eabf02ff6d7086df662f583a7517435fc1fa8511d4b8709b5b64da204ac26a09#page=12"
        },
        {
          "record": "keio-st-electrical-august",
          "label": "8 月入试",
          "url": "https://www.keio.ac.jp/files/eabf02ff6d7086df662f583a7517435fc1fa8511d4b8709b5b64da204ac26a09#page=19"
        },
        {
          "record": "keio-st-electrical-early",
          "label": "跳级入试 · 资格认定",
          "url": "https://www.keio.ac.jp/files/eabf02ff6d7086df662f583a7517435fc1fa8511d4b8709b5b64da204ac26a09#page=21"
        },
        {
          "record": "keio-st-electrical-early",
          "label": "跳级入试 · 口试",
          "url": "https://www.keio.ac.jp/files/eabf02ff6d7086df662f583a7517435fc1fa8511d4b8709b5b64da204ac26a09#page=23"
        }
      ]
    },
    "sophia": {
      "name": "上智大学",
      "program": "理工学专攻 · 电气电子工学／信息学领域",
      "color": "#c03558",
      "sources": [
        {
          "record": "sophia-st-electrical-september-general",
          "label": "一般入试 · 出愿日程",
          "url": "https://adm.sophia.ac.jp/assets/uploads/sites/2/2026/04/0_kyotsu_2027.pdf#page=6"
        },
        {
          "record": "sophia-st-electrical-september-general",
          "label": "一般入试 · 考试与事前联系",
          "url": "https://adm.sophia.ac.jp/assets/uploads/sites/2/2026/04/9_rikougakukenkyuuka_2027.pdf#page=1"
        }
      ]
    }
  };

  // 日期仅精确到月时保留 YYYY-MM，不补造日号。同月的月份提示排在具体日期前。
  const events = [
    ['2026-06', 'kyushu', 1, '全球课程考试月', '2027 年 10 月入学。要项摘录列出 6 月和 8 月两个实施月，具体选拔和日期请查原表。普通募集与全球课程不能兼报。'],
    ['2026-06-14', 'keio', 0, '6 月口试', '仅限书面审查后被指定参加口试者，原则上使用日语。'],
    ['2026-06-26', 'sophia', 0, '9 月场出愿开始', '接受日本国内和国外出愿。原则上须在开放前通过领域事务室联系志望导师。'],
    ['2026-07', 'waseda', 0, '一般入试月', '2026 年 9 月及 2027 年 4 月入学共用。摘录只确认考试月份，笔试、面试日见要项。'],
    ['2026-07-02', 'science-tokyo', 0, 'A/B 日程通知', '日本时间中午 12 点左右在出愿网站个人页通知。日程由学校决定，考生不能自行选择。'],
    ['2026-07-08', 'sophia', 0, '9 月场网申截止', '网上出愿从 6 月 26 日开始。书面材料另有邮寄期限。'],
    ['2026-07-09', 'sophia', 0, '9 月场材料截止', '以当日邮戳为准。国外寄送请另核对募集要项中的寄送规定。'],
    ['2026-08', 'kyushu', 1, '全球课程考试月', '2027 年 10 月入学。8 月是列明的另一个考试月，不能将此日期套用到普通募集。'],
    ['2026-08', 'kobe', 0, '夏季入试月', '电气电子工学的一般入试及外国留学生特别入试。摘录只确认轮次月份，笔试和口试日期请按各自要项核对。'],
    ['2026-08-18', 'uec', 0, '专业笔试', '基盘理工学专业卷为 180 分钟，11 科选 4 科，至少一科来自第Ⅰ群。'],
    ['2026-08-24', 'hokkaido', 0, '笔试与口试', '8 月 24–25 日为考试期。摘录未分列笔试和口试日期，请按要项和个人通知确认。', '2026-08-25'],
    ['2026-08-26', 'keio', 1, '8 月笔试', '日本时间 10:00–12:00。未参加笔试者不能参加该轮口试。'],
    ['2026-08-28', 'keio', 1, '8 月口试', '原则上使用日语。出愿前须与志望导师商谈受验分野、研究计划和基础学力。'],
    ['2026-09-09', 'sophia', 1, '9 月场笔试', '理工基础七选一，在出愿时确定科目。'],
    ['2026-09-10', 'sophia', 1, '9 月场口试', '对应 2027 年 4 月入学的一般入试。'],
    ['2026-10-04', 'science-tokyo', 1, 'IGP(C) 同意书截止', '春季英语项目。志望导师同意书与正式申请是两个不同的截止节点。'],
    ['2026-10-11', 'science-tokyo', 1, 'IGP(C) 申请截止', '适用于 2027 年 4 月入学的英语项目，面试由系或导师通知。'],
    ['2026-11-15', 'science-tokyo', 2, 'IGP(A) 同意书截止', '2027 年秋入学，从修士阶段开始的硕博一贯制。'],
    ['2026-11-22', 'science-tokyo', 2, 'IGP(A) 申请截止', '2027 年秋入学的硕博一贯制，面试由系或导师通知。'],
    ['2026-11-25', 'keio', 2, '跳级资格申请开始', '仅限符合条件的大学三年级在读者。报考前须先通过资格认定。'],
    ['2026-11-27', 'keio', 2, '跳级资格申请截止', '11 月 25–27 日为资格认定申请期，正式出愿另行办理。'],
    ['2026-11-27', 'sophia', 0, '2 月场出愿开始', '仅限日本国内出愿，短期滞在者除外。原则上须在开放前通过领域事务室联系导师。'],
    ['2026-12-09', 'sophia', 0, '2 月场网申截止', '11 月 27 日起接受网上出愿，仅限日本国内出愿。'],
    ['2026-12-10', 'sophia', 0, '2 月场材料截止', '以当日邮戳为准，仅限日本国内出愿。'],
    ['2027-02-16', 'sophia', 1, '2 月场笔试', '对应 2027 年 4 月入学。理工基础七选一，在出愿时确定科目。'],
    ['2027-02-17', 'sophia', 1, '2 月场口试', '本轮仅限日本国内出愿，短期滞在者除外。'],
    ['2027-02-19', 'keio', 3, '跳级入试口试', '大学三年级跳级入试，原则上使用日语。若需事前课题或展示，学校会个别通知。']
  ].map(([date, school, source, title, note, end]) => ({ date, school, source, title, note, end }));

  const data = { schools, events };
  if (typeof module !== 'undefined') module.exports = data;
  else root.AdmissionTimeline = data;
})(globalThis);
