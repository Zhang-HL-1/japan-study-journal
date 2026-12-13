(function (root) {
  'use strict';

  // 以原卷科目和逐题 ID 为准，力学的量子部分仍属于力学。
  const patterns = [
    ['physics', '约束运动 · 广义坐标与动能',
      '2026-mechanics-1-q1 2025-mechanics1-q1 2024-mechanics-1-q1 2023-mechanics-q1 2023-mechanics-q2 2022-mechanics-q1 2021-mechanics-q1 2019-mechanics-q1 2018-mechanics-q1 2017-mechanics-q1 2016-mechanics-q1 2015-mechanics-q1 2014-mechanics1-q1',
      '把约束代入位置矢量，再求速度。动能中若有随坐标变化的系数，求动量的时间导数时也要对它求导。线性化前先找平衡点，恢复力符号决定是小振动还是指数增长。'],
    ['physics', '正则方程 · 泊松括号与守恒',
      '2026-mechanics-1-q2 2025-mechanics1-q2 2024-mechanics-1-q2 2019-mechanics-q2 2017-mechanics-q2 2016-mechanics-q2',
      '先把速度换成正则动量，再对独立的坐标和动量求偏导。循环坐标能直接给出守恒量。角动量问题还要检查势能的对称性，带磁场时尤其要分清机械动量和正则动量。'],
    ['physics', '移动支点摆 · 受迫振动',
      '2021-mechanics-q2 2014-mechanics1-q2',
      '把支点位移写进质点的绝对速度，保留交叉项。消去动量后应出现支点加速度。驱动频率等于固有频率时需另求共振解。'],
    ['physics', '薛定谔方程 · 分离变量与级数',
      '2026-mechanics-2-q1 2025-mechanics2-q1 2025-mechanics2-q2 2015-mechanics-q2',
      '分离变量要求哈密顿算符不显含时间。自由粒子可直接用平面波，谐振子还要检查无穷远行为，再用级数终止条件筛选能量。'],
    ['physics', '对易子与不确定性',
      '2026-mechanics-2-q2 2024-mechanics-2-q1 2023-mechanics-q3 2017-mechanics-q4 2015-mechanics-q3',
      '波包题要从二阶矩减去均值平方。证明题可从算符作用后的范数非负出发，将交叉项写成对易子，再用二次式判别式得到下界。'],
    ['physics', '势阶与势垒 · 散射',
      '2026-mechanics-2-q3 2024-mechanics-2-q2 2023-mechanics-q5 2018-mechanics-q2 2016-mechanics-q5 2014-mechanics2-q2',
      '先画出各区域允许的行波和衰减波，再写界面条件。穿过矩形势垒要匹配两个界面。单势阶两端波数不同时，透射率要用概率流之比。'],
    ['physics', '束缚态 · 能级与边界',
      '2025-mechanics2-q3 2022-mechanics-q3 2021-mechanics-q4 2019-mechanics-q3 2017-mechanics-q3 2016-mechanics-q4 2015-mechanics-q4',
      '无限深势阱用两端波函数为零筛选能级。有限势接面通常要求波函数及其导数连续，δ 势则要跨过奇点积分来求导数跳跃。'],
    ['physics', '叠加态 · 测量与时间演化',
      '2023-mechanics-q4 2022-mechanics-q2 2021-mechanics-q3 2019-mechanics-q4 2018-mechanics-q3 2017-mechanics-q5 2016-mechanics-q3 2014-mechanics2-q1',
      '若在被测算符的本征基中展开，系数模平方就是概率。换成位置分布或非对角算符时，相对时间相位会进入交叉项，不能只对概率加权。'],
    ['em', '点电荷与远场展开',
      '2026-em-1-q1 2024-em-q1 2021-em-q1 2019-em-q1 2017-em-q1 2016-em-q1 2014-em1-q2',
      '先算总电荷。总电荷不为零时远场保留单极项，等量异号时才从偶极项开始。求近处平衡则按几何方向分解每个力，不能套远场近似。'],
    ['em', '高斯定律 · 同轴与球对称',
      '2025-em-q1 2023-em-q1 2022-em-q1 2022-em-q2 2019-em-q2 2018-em-q1 2015-em-q1',
      '同轴题从圆柱高斯面得到径向场，积分求电位差，再按题目要求求表面电荷或储能。球内场要按半径重新计算包围电荷，不能把全部电荷放在球心。'],
    ['em', '向量分析 · 散度与旋度',
      '2026-em-1-q2 2025-em-q2 2024-em-q2 2021-em-q2 2018-em-q2 2017-em-q2 2016-em-q2 2015-em-q2 2014-em1-q1',
      '先检查场在原点或轴线上是否有定义。对径向幂次和分子同时求导。若改用柱坐标，径向分量为常数也可能产生非零散度。'],
    ['em', '电流元 · 线圈与轴向磁场',
      '2025-em-q3 2024-em-q3 2022-em-q3 2019-em-q3 2017-em-q3 2015-em-q3',
      '从电流元叉积确定方向，再用对称性消去横向分量。叠加双线圈时要检查中点附近的曲率，连续螺线管则沿轴向积分。'],
    ['em', '感应与磁力 · 磁通和运动',
      '2026-em-2-q1 2023-em-q2 2021-em-q3 2018-em-q3 2016-em-q3 2014-em2-q1',
      '转动线圈可从磁通变化直接求总电荷，旋转圆盘要沿半径积分动生电场。求导线间作用力时，即使合力为零也要单独判断力矩。'],
    ['em', '麦克斯韦方程 · 环量与波动',
      '2026-em-2-q2 2025-em-q4 2024-em-q4 2023-em-q3 2022-em-q4 2021-em-q4 2019-em-q4 2018-em-q4 2017-em-q4 2016-em-q4 2015-em-q4 2014-em2-q2',
      '先确认介质电导率、自由电荷及传播方向。由积分式转微分式要说明曲面的任意性。推导波动方程时，导电项和纵向分量能否消去取决于题设。'],
    ['circuit', '二端口参数与暂态响应',
      '2026-circuits-q2 2025-circuits-q2 2024-circuits-q2 2023-circuits-q2 2022-circuits-q2 2021-circuits-q2 2019-circuits-q2 2018-circuits-q2',
      '前半段按端口电流流入网络的约定读出 Z 或 Y 参数，接负载后重新核对输出端符号。后半段重新画直流稳态等效图，再按初始条件求阶跃响应。矩形脉冲可拆为两个反号的延迟阶跃。'],
    ['circuit', '交流负载 · 功率、力率与谐振',
      '2026-circuits-q1 2025-circuits-q1 2024-circuits-q1 2022-circuits-q1 2021-circuits-q1 2018-circuits-q1 2017-circuits-q2 2016-circuits-q1 2015-circuits-q2 2014-circuits1-q1',
      '先写清要优化的是有功功率、功率因数还是电流幅值。负载电阻和电抗能否独立调整决定能否共轭匹配。若电导也随频率变化，电纳为零与电流最小可能出现在不同频率。'],
    ['circuit', '电源变换 · 戴维南与诺顿',
      '2023-circuits-q1 2019-circuits-q1 2017-circuits-q1 2015-circuits-q1',
      '先圈出观察端口，求开路电压时保留独立源，求等效电阻时再置零。换到电容两端观察时，原来的负载电阻可能已经是等效网络的一部分。'],
    ['circuit', '开关与外部激励 · 一阶和二阶响应',
      '2017-circuits-q3 2017-circuits-q4 2016-circuits-q2 2016-circuits-q3 2015-circuits-q3 2014-circuits2-q1',
      '用切换前状态确定电容电压或电感电流，再对切换后的电路列方程。指数激励与自然模态重合或特征方程有重根时，需要含时间因子的解。'],
  ];

  const periods = [
    { id: 'unknown', start: 2021, end: 2026, label: '2021–2026 · 规则未注明' },
    { id: 'required', start: 2018, end: 2019, label: '2018–2019 · 三科必答' },
    { id: 'choose', start: 2014, end: 2017, label: '2014–2017 · 三选二' }
  ];

  const trends = {
    circuit: {
      choose: '2014–2017 年，暂态常单独出题。2016 分别考 RC 非零初值和 RLC 重根，2017 则改为指数激励与双电感耦合。',
      required: '2018、2019 两年都把二端口与暂态放在第 2 题。2018 追加矩形脉冲，2019 要建立二阶方程。第 1 题从谐振换成电源等效。',
      unknown: '2021–2026 连续六年，回路理论第 2 题都把二端口与暂态放在一起。2024 追加延迟脉冲，2025 要从输出端读出诺顿等效，2026 改为对照 T 形和 π 形网络。'
    },
    physics: {
      choose: '2014–2017 年都出现约束或正则运动与量子问题。2015–2017 连续三年考无限深势阱，2016 同卷还要处理势阶散射，边界条件不能混用。',
      required: '2018 先处理半圆柱约束，量子部分问势阶和叠加态。2019 加入磁场中的泊松括号，量子题把势阶换成无限深势阱。',
      unknown: '2024–2026 的力学分为两部分。前半都涉及约束运动和泊松括号，后半从矩形势垒变为 δ 势，再到阶梯势。三种势场的接面条件和远处允许的解不同。'
    },
    em: {
      choose: '2014–2017 年都从场方程考到波动。2016 要保留导电项，2017 关注均匀无源介质中的横波条件，不能一开始就假定真空。',
      required: '2018、2019 都考平面波，但静电题从同轴电容转为点电荷和带电球。选高斯面前先判断电荷分布是否具备足够的对称性。',
      unknown: '2024–2026 连续三年出现散度或旋度。麦克斯韦方程的问法也在变，2024 推波动方程，2025 从环量转到微分式，2026 要解释位移电流为什么必不可少。'
    }
  };

  function groups(data, ratings) {
    const lookup = new Map(data.total.rows.map(row => [row.q, row]));
    const result = [];
    for (const [subject, name, keys, note] of patterns) {
      const rows = keys.split(' ').map(key => lookup.get('waseda-eps-' + key)).filter(Boolean);
      if (!rows.length) continue;
      const hits = new Set(rows.map(row => row.year));
      const frequency = periods.map(({ start, end }) => {
        const years = data.years.filter(y => y.year >= start && y.year <= end);
        if (!years.length) return '';
        const range = years.length === 1 ? years[0].year : years.at(-1).year + '–' + years[0].year;
        return range + ' 年 ' + years.filter(y => hits.has(y.year)).length + '/' + years.length;
      }).filter(Boolean).join(' · ');
      const first = rows[0];
      const pair = [first, rows.find(row => row.year !== first.year) || rows[1]];
      const older = rows.at(-1);
      if (pair[1] && older.year < pair[1].year && (older.year <= 2017 || (older.year <= 2019 && first.year >= 2021))) pair.push(older);
      result.push({ subject, name, note, rows, pair, frequency,
        mean: rows.reduce((sum, row) => sum + row.score, 0) / rows.length,
        questions: rows.map(row => ({ row, parts: ratings[row.p].questions[row.q].parts })) });
    }
    return result;
  }

  root.EPSReport = { periods, groups, trends };
  if (typeof module !== 'undefined') module.exports = root.EPSReport;
})(globalThis);
