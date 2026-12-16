(function (root) {
  'use strict';

  const essay = 'keio-i-electrical-2021-i4';
  const prompts = [
    ['高频回路', 'circuit.highfreq'],
    ['傅里叶级数', 'math.fourier'],
    ['载流子极性', 'device.semiconductor']
  ];
  const choices = ['12', '13', '23'];
  const fields = {
    new: [
      ['电气回路', '三年都是交流条件接开关暂态。2022 用高低频极限判别滤波类型，2023 看串联 LC 在谐振点对输出的影响，2024 则要把电流分母按负载电阻整理，令其系数为零。后半题从两年 RC 换成 RL，连续量由电容电压换成电感电流。2022 的桥路尤其要分清充电时的电源内阻和断开后的两条放电路径。'],
      ['信息工学', '2022 擦除和 2024 单向翻转都要从输出反推输入。只有擦除符号或收到 1 时仍有歧义，算条件熵时还要乘该输出的概率。检错连续出现两年，2023 是模二多项式除法，余数为零只能说明未检出；2024 则要求算出漏检概率。'],
      ['物性工学', '2022 和 2024 都求 pn 结势垒。前者从耗尽层宽度转到电容倒平方图的截距，后者从两侧载流子浓度转到内建电位，电势和电子能量的符号相反。2023 从本征浓度切到一维薛定谔方程，平面波的波数取决于能量与势能之差。量子也出现在 2022 的反偏隧穿解释中。'],
      ['数学', '线代连续三年出现。2022 由矩阵幂、逆矩阵考运算，2023 用七条判断区分有解、唯一解和可逆，2024 的重根还要核对独立特征向量数。另一组是变换，2022 直接求拉普拉斯变换，2024 要带入初值再反演，漏掉导数变换的初值项会改变解。2023 换成傅里叶变换，需区分有限宽脉冲与余弦的频谱。']
    ],
    old: [
      ['电气回路', '交流部分先写电感分压比，再按相位超前条件求正角频率。只取模会丢掉电抗符号。开关断开时电感电流连续，但放电电阻要从断开后的两条支路重新求。'],
      ['信息工学', '血型概率先决定哈夫曼树和平均码长，再换算每秒有效信息量。后半题的符号占时不同，按末尾符号倒推剩余秒数，容量取序列数增长根的二进对数，不能直接用每个符号的熵代替。'],
      ['物性工学', '从产生与复合的速率方程读出少子寿命，再联系迁移率与扩散系数。第二组从色散关系推有效质量，一阶导决定群速度，二阶导才决定加速度对外力的响应。'],
      ['小论文 · 三选二', '每篇 350–500 个日文字符。下列设问按当前选择展示，题图与练习进度仍以整道 I4 为单位。']
    ]
  };

  // 为每道综合题的每个考点定位一个代表小问，说明沿用原评分依据。
  const examples = {
    '2021-i1': { 'circuit.ac': '1(2)', 'circuit.dc': '2(1)', 'circuit.transient': '2(2)' },
    '2021-i2': { 'signal.info': '2(2)' },
    '2021-i3': { 'device.semiconductor': '1(4)', 'device.solid': '2(2)', 'math.ode': '1(3)' },
    '2021-i4': Object.fromEntries(prompts.map((p, i) => [p[1], '(' + (i + 1) + ')'])),
    '2022-i1': { 'circuit.ac': '1(1)', 'signal.systems': '1(2)', 'circuit.dc': '2(1)', 'circuit.transient': '2(2)' },
    '2022-i2': { 'signal.info': '(4)', 'math.prob': '(3)' },
    '2022-i3': { 'device.junction': '(5)', 'electronic.diode': '(2)', 'physics.quantum': '(4)' },
    '2022-i4': { 'math.laplace': '1(3)', 'math.linalg': '2' },
    '2023-i1': { 'circuit.ac': '1(1)', 'signal.systems': '1(2)', 'circuit.dc': '2(1)', 'circuit.transient': '2(2)' },
    '2023-i2': { 'signal.info': '(4)' },
    '2023-i3': { 'device.semiconductor': '1(3)', 'physics.quantum': '2(2)' },
    '2023-i4': { 'math.fourier': '2(3)', 'math.linalg': '1(5)', 'signal.systems': '2(2)' },
    '2024-i1': { 'circuit.ac': '1(3)', 'circuit.dc': '2(1)', 'circuit.transient': '2(2)' },
    '2024-i2': { 'signal.info': '(5)', 'math.prob': '(2)' },
    '2024-i3': { 'device.junction': '(5)', 'device.semiconductor': '(4)' },
    '2024-i4': { 'math.laplace': '2(2)', 'math.linalg': '1(3)', 'math.ode': '2(3)' }
  };

  function example(row, topic, ratings) {
    const label = examples[row.q.replace('keio-i-electrical-', '')]?.[topic];
    const part = ratings[row.p].questions[row.q].parts.find(p => p[0] === label);
    return part && { row, label, score: part[1], reason: part[2] };
  }

  // 在副本上按选题筛小问与知识点，沿用站内大题等权算法。
  function sample(index, ratings, key, choice) {
    const questions = index.questions.filter(r => r.p.startsWith('keio-i-electrical-') &&
      (key === 'old' ? index.papers[r.p].year === 2021 : index.papers[r.p].year >= 2022));
    if (key !== 'old' || !choices.includes(choice)) return { questions, ratings };
    const row = questions.find(r => r.q === essay);
    const paper = ratings[row.p];
    const question = paper.questions[essay];
    const parts = question.parts.filter(([label]) => choice.includes(label[1]));
    const score = parts.reduce((sum, part) => sum + part[1], 0) / parts.length;
    const selected = { ...paper, selection: 'I4 按所选两篇计分，四道大题等权。', questions: {
      ...paper.questions, [essay]: { ...question, parts, score }
    } };
    const picked = Array.from(choice, n => prompts[n - 1]);
    questions[questions.indexOf(row)] = { ...row, k: picked.map(p => p[1]), t: '小论文选答 · ' + picked.map(p => p[0]).join('、') };
    return { questions, ratings: { ...ratings, [row.p]: selected } };
  }

  root.KeioReport = { choices, prompts, fields, sample, example };
  if (typeof module !== 'undefined') module.exports = root.KeioReport;
})(globalThis);
