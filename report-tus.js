(function (root) {
  'use strict';

  // 两种入试可共用解法，频率只在当前入试和原卷科目内计算。
  const patterns = [
    ['electronics', '运放 · 节点方程与频率响应',
      '2025-intl-denshi-q1 2025-general-denshi-q1 2024-intl-denshi-q1 2024-general-denshi-q1 2023-general-denshi-q1 2016-general-denshi-q1 2014-general-denshi-q1 2013-general-denshi-q1 2012-general-denshi-q1 2011-general-denshi-q1 2010-general-denshi-q1 2009-general-denshi-q1 2007-general-denshi-q2 2004-general-denshi-q1 2001-general-denshi-q1 2000-general-denshi-q2 1999-general-denshi-q1 1998-general-denshi-q1',
      '先确认负反馈，再用虚短和输入端电流为零列方程。反馈网络有中间节点时要另列电流式。若已给通带增益和截止频率，先从低频或高频极限求电阻比，再用时间常数定绝对值。'],
    ['electronics', '放大器 · 小信号模型与负反馈',
      '2025-intl-denshi-q2 2025-general-denshi-q2 2024-intl-denshi-q2 2024-general-denshi-q2 2021-general-denshi-q1',
      '共射电路先用 h 参数连接输入电流和输出电流，FET 则从栅源电压控制漏极电流入手。发射极或源极电阻若未旁路，输入电压就不能直接当成控制电压。计算灵敏度时比较增益的相对变化。'],
    ['electronics', '反馈选频 · 振荡与非线性',
      '2023-general-denshi-q2 2021-general-denshi-q2 2015-general-denshi-q2 2008-general-denshi-q1 2005-general-denshi-q1 2002-general-denshi-q1 1997-general-denshi-opamp-fragment',
      '振荡题先找环路相位满足条件的频率，再把频率代回增益条件。遇到迟滞或二极管限幅时，分别假定输出状态或导通区间，最后检查切换阈值是否与假设一致。'],
    ['electronics', '组合逻辑 · 标准形与门实现',
      '2025-intl-denshi-q3 2025-general-denshi-q3 2024-intl-denshi-q3 2024-general-denshi-q3 2023-general-denshi-q3 2021-general-denshi-q3 2015-general-denshi-q1 2013-general-denshi-q2 2007-general-denshi-q1 2005-general-denshi-q2 2004-general-denshi-q2 2002-general-denshi-q2 2001-general-denshi-q2 2000-general-denshi-q1 1999-general-denshi-q2 1997-general-denshi-logic-fragment',
      '从真值表列出最小项，检查相邻项能否合并。限定 NAND 或 NOR 时先用德摩根律安排反相位置，再核对门数和输入数。涉及 CMOS 版图时还要检查上拉、下拉网络及扩散区共享。'],
    ['electronics', '时序逻辑 · 触发器与计数器',
      '2016-general-denshi-q2 2015-general-denshi-q3 2014-general-denshi-q2 2012-general-denshi-q2 2011-general-denshi-q2 2010-general-denshi-q2 2009-general-denshi-q2 2008-general-denshi-q2',
      '先区分当前状态和下一状态，再用激励表反推触发器输入。非二进制计数器要检查未用状态的去向。序列检测要保留仍可能成为新序列开头的后缀。'],
    ['circuit', '交流网络 · 相量、轨迹与功率',
      '2025-intl-kairo-q1 2025-general-kairo-q1 2024-intl-kairo-q1 2024-general-kairo-q1 2023-general-kairo-q1 2015-general-kairo-q1 2014-general-kairo-q1 2013-general-kairo-q1 2011-general-kairo-q1 2010-general-kairo-q1 2007-general-kairo-q1 2005-general-kairo-q1 2001-general-kairo-q2',
      '先看给定量是电压还是电流，再选阻抗或导纳。画复平面轨迹时用零频和高频极限定位端点，用虚部符号定方向。遇到谐波要按各自频率求响应，平均功率才可按正交性相加。'],
    ['circuit', '开关暂态 · 初值、终值与阻尼',
      '2025-general-kairo-q2 2024-intl-kairo-q3 2024-general-kairo-q3 2023-general-kairo-q3 2021-general-kairo-q1 2016-general-kairo-q1 2015-general-kairo-q2 2014-general-kairo-q2 2012-general-kairo-q2 2010-general-kairo-q2 2008-general-kairo-q2 2007-general-kairo-q2 2004-general-kairo-q3 2002-general-kairo-q2 2000-general-kairo-q1',
      '按切换时刻分段，沿用电容电压和电感电流，重算新回路的终值。单储能元件可用时间常数，二阶回路还需初始导数。矩形输入可拆为两个相反的延迟阶跃。'],
    ['circuit', '电源等效与电阻网络',
      '2025-intl-kairo-q2 2023-general-kairo-q2 2004-general-kairo-q2 2001-general-kairo-q1',
      '开路电压和短路电流都要保留独立源。求等效电阻时再把独立电压源短路、电流源开路。遇到零压降条件，直接用两端等势约束节点方程。'],
    ['circuit', '谐振与反谐振',
      '2024-general-kairo-q2 2021-general-kairo-q2',
      '先写端口阻抗，再分别寻找阻抗的零点和极点。若用并联谐振反测电容，则改从总导纳虚部为零出发，检查未知电容的正值条件。'],
    ['circuit', '传输线 · 传播、匹配与反射',
      '2024-general-kairo-q4 2021-general-kairo-q3 2011-general-kairo-q2',
      '先分清观察位置与负载位置。负载等于特性阻抗时没有反射，开路端则要求合成电流为零。若问时域波形，还要加入往返传播时延。'],
    ['circuit', '二端口 · F 参数与端接条件',
      '2016-general-kairo-q2 2013-general-kairo-q2 2012-general-kairo-q1 2009-general-kairo-q1 2008-general-kairo-q1 2005-general-kairo-q2 2004-general-kairo-q1 2002-general-kairo-q1 2001-general-kairo-q3 2000-general-kairo-q2 1999-general-kairo-q1 1999-general-kairo-q2',
      '先在图上标出第二端口电流方向，按网络顺序级联传输矩阵。给定负载时用端口电压电流比消元，求像阻抗时则要同时满足两端的匹配关系。'],
    ['circuit', '三相回路 · 接线与对称分量',
      '2024-intl-kairo-q2 2009-general-kairo-q2',
      '平衡负载先把 Y 和 Δ 折到相同接法，核对线电压与相电压的比例。不平衡激励要先分解对称分量，不能直接套用三倍单相功率。'],
    ['em', '球对称与点电荷 · 场强和电位',
      '2025-intl-denjiki-q1 2025-general-denjiki-q1 2024-intl-denjiki-q1 2021-general-denjiki-q1 2016-general-denjiki-q1 2015-general-denjiki-q1 2014-general-denjiki-q1 2011-general-denjiki-q1 2010-general-denjiki-q2 2008-general-denjiki-q1 2005-general-denjiki-q1 2002-general-denjiki-q5 2000-general-denjiki-q1 2000-general-denjiki-q2',
      '导体球内部场为零，均匀体电荷球的内部场随半径变化。先用各区域实际包围的电荷求场，再从外向内积分并保持电位连续。离散点电荷则须按方向叠加。'],
    ['em', '电像法与导线电容',
      '2023-general-denjiki-q1 2021-general-denjiki-q2 2012-general-denjiki-q1 2004-general-denjiki-q1 2001-general-denjiki-q3',
      '先用接地平面等势确定像电荷的符号与位置，再由真实电荷和像电荷合成场。求导线单位长度电容时用电位差，求力时排除真实电荷的自场。'],
    ['em', '介质与电容 · 边界、能量和力',
      '2024-general-denjiki-q1 2023-general-denjiki-q2 2016-general-denjiki-q2 2014-general-denjiki-q2 2013-general-denjiki-q1 2012-general-denjiki-q2 2011-general-denjiki-q2 2001-general-denjiki-q2',
      '标出各层界面与电场的夹角，用法向电位移或切向电场的边界条件连接各层。求力或转矩时区分恒压和恒电荷，固定电压时要计入电源做功。'],
    ['em', '稳恒电流 · 导电介质与接地电阻',
      '2025-general-denjiki-q2 2007-general-denjiki-q1',
      '从等流面面积写出电流密度。圆柱面面积与半径成正比，半球面面积与半径平方成正比。由局部欧姆定律积分求电位差，再除以总电流。'],
    ['em', '磁路与线圈 · 气隙、自感和互感',
      '2025-intl-denjiki-q2 2025-intl-denjiki-q3 2024-intl-denjiki-q2 2024-general-denjiki-q2 2023-general-denjiki-q3 2016-general-denjiki-q3 2014-general-denjiki-q3 2013-general-denjiki-q2 2012-general-denjiki-q3 2011-general-denjiki-q3 2005-general-denjiki-q2 2002-general-denjiki-q3',
      '先按磁通路径拆分铁芯与气隙的磁阻，再按绕向叠加安匝数。自感用本线圈磁链，互感用另一线圈的交链磁通，交换激励后可用互易性核对。'],
    ['em', '电流磁场与受力',
      '2025-general-denjiki-q3 2024-intl-denjiki-q3 2024-intl-denjiki-q4 2024-general-denjiki-q3 2015-general-denjiki-q2 2010-general-denjiki-q3 2009-general-denjiki-q1 2008-general-denjiki-q2 2000-general-denjiki-q4',
      '长直导线先用右手定则判断各场方向，再合成目标导线处的外磁场。非共线时必须分解矢量。圆环轴向场可用对称性抵消横向分量。'],
    ['em', '麦克斯韦方程与位移电流',
      '2025-intl-denjiki-q4 2025-general-denjiki-q4 2024-general-denjiki-q4 2021-general-denjiki-q4 2021-general-denjiki-q5 2016-general-denjiki-q4 2015-general-denjiki-q3 2014-general-denjiki-q4 2013-general-denjiki-q3 2012-general-denjiki-q4 2011-general-denjiki-q4 2010-general-denjiki-q1 2009-general-denjiki-q2 2000-general-denjiki-q3',
      '由安培–麦克斯韦方程取散度可推出电荷守恒，取旋度则可推到波动方程。平板电容题要核对导线传导电流与板间电通量变化率，不能漏掉介质中的传导项。'],
    ['em', '传播与能量流',
      '2025-general-denjiki-q5 2023-general-denjiki-q4 2023-general-denjiki-q5 2007-general-denjiki-q2 2002-general-denjiki-q2 2002-general-denjiki-q4',
      '传播速度由介质参数决定，界面问题还要检查发生全反射的条件。求功率时先用电场与磁场的叉积确定流向，再投影到指定截面，区分瞬时值与时间平均值。'],
    ['em', '电磁感应与转矩',
      '2021-general-denjiki-q3 2000-general-denjiki-q5',
      '先规定面积法向和正向绕行方向，再对磁通求时间导数。旋转线圈还要核对机械功率与电功率的符号，感应转矩应阻碍引起变化的运动。'],
    ['em', '材料与物理量测量',
      '2002-general-denjiki-q1 2001-general-denjiki-q1',
      '区分可以直接读数的电压、电流与需要反推的材料参数。写清测量模型和几何尺寸，最后用量纲检查是否遗漏长度或截面积。'],
    ['communications', '调幅与频谱',
      '2004-general-tsushin-q1 2001-general-tsushin-q2',
      '先展开载波和调制信号的乘积，把边带定位到和频与差频。由频谱还原波形时分别检查载波幅值和边带幅值。'],
    ['communications', '数字通信 · 误码与功率比',
      '2004-general-tsushin-q2 2001-general-tsushin-q1 2001-general-tsushin-q3',
      '先判断题目比较的是单段链路还是多级再生中继。级联时按各段条件概率合成。分贝换算先确认给出的是电力比还是幅度比。'],
    ['english', '技术阅读与图示',
      '2010-general-english-q1 2009-general-english-q1 2008-general-english-q1 2007-general-english-q1 2007-general-english-q2',
      '把英文说明中的输入、输出和操作条件对应到图示。遇到波形题先标出时间轴和扫描方向，再把文字条件逐条落实到图中。'],
    ['english', '专业术语与缩写',
      '2010-general-english-q2 2009-general-english-q2 2008-general-english-q2',
      '先辨认题目要英文全称、缩写还是术语翻译。遇到器件或仪器名称，检查限定词与核心名词的次序。'],
  ];

  const general = {
    electronics: '2021、2023、2024、2025 四份卷子的第 3 题都考组合逻辑。前两题的顺序会变，2021 先问 FET 小信号，2023–2025 则先问运放。振荡题还要从频率响应转到环路相位和增益条件。',
    circuit: '2021、2023、2024、2025 都出现换接或暂态。2024 是 RC 矩形输入，2025 换成二阶 RLC，初始电流和电荷要一起保留。2021 和 2024 还单独考传输线，不能把反射时延当成 RC 时间常数。',
    em: '2021 从平板电容追问位移电流，2023 从平面波求功率，2024 从旋度方程推导场方程，2025 则把能流放进同轴结构。相同的场方程，最后一步可能是守恒证明，也可能是截面积分。',
    english: '2007–2010 有英语逐题。2007 只收录前两题，2008–2010 每年都有技术阅读和术语题。2009 要按示波器描述画波形，2010 要把分压电路关系写成英文。',
    communications: '仅 2001、2004 有通信逐题。两份都考调幅与误码，2004 把方波谐波搬到载频两侧，还要用分贝表示相对幅值。'
  };
  const intl = {
    electronics: '两年第 1 题都考运放。2024 要给 T 型反馈中点另列方程，2025 要从两路输入的系数反推条件。第 3 题从 CMOS 门的版图转到限定 NAND 门数量的逻辑变换。',
    circuit: '2024 有三相换算和 RL 切换，2025 转为并联 RLC 功率与电阻网络。两份第 1 题都涉及相位条件，但一个要检查电阻是否有正实解，另一个要保持总电流有效值不变。',
    em: '两年第 2 题都考气隙磁路。2024 要合并多段绕组的安匝数，2025 要联立磁通连续与环路定律。第 4 题从导线受力变为电荷守恒与波动方程。'
  };
  const earlier = {
    electronics: '2008–2012 的电子回路第 2 题连续五年涉及触发器或计数器。要从状态迁移反推激励输入，和近年从门电路读出布尔式的方向不同。',
    circuit: '2008、2009、2012、2013、2016 都出现 F 参数。早期题能用来核对级联和负载边界，但不能把有限二端口的代数方程直接套到时域行波上。',
    em: '2011–2016 的卷子都涉及麦克斯韦方程或位移电流。2012 要在积分形和微分形之间转换，2015 进一步要求消元得到电场波动方程。'
  };

  // 比较两种入试的原题，不合并它们的统计样本。
  const pairs = [
    ['electronics', 2025, '运放反推参数', 'denshi-q1', 'denshi-q1', '一般入试给通带增益和截止频率，要反求电阻。留学生入试要使两路输入系数等幅反号。'],
    ['electronics', 2024, '反馈节点', 'denshi-q1', 'denshi-q1', '一般入试先求同相端分压，留学生入试要对 T 型网络中点另列方程。'],
    ['circuit', 2025, '交流网络', 'kairo-q1', 'kairo-q1', '一般入试消去频率画复平面轨迹，留学生入试在总电流固定时优化电阻两端电压。'],
    ['circuit', 2024, '一阶暂态', 'kairo-q3', 'kairo-q3', '一般入试把矩形输入拆成两个阶跃，留学生入试在电源切换时接续电感电流。'],
    ['em', 2025, '静电场', 'denjiki-q1', 'denjiki-q1', '一般入试按高斯面包围的体电荷分区，留学生入试要逐个写共线点电荷的受力平衡。'],
    ['em', 2024, '气隙磁路', 'denjiki-q2', 'denjiki-q2', '一般入试看各气隙的磁通如何合成，留学生入试先按绕向合并安匝数，再求串联磁路的磁通。']
  ];

  function groups(data, ratings) {
    const lookup = new Map(data.total.rows.map(row => [row.q, row]));
    const result = [];
    for (const [subject, name, keys, note] of patterns) {
      const rows = keys.split(' ').map(key => lookup.get('tus-electrical-' + key)).filter(Boolean);
      if (!rows.length) continue;
      const scores = rows.map(r => r.score).filter(Number.isFinite);
      const questions = rows.map(row => ({ row, parts: ratings[row.p].questions[row.q]?.parts || [] }));
      const years = new Set(data.total.rows.filter(r => r.examSubject === subject).map(r => r.year));
      const hits = new Set(rows.map(r => r.year));
      const frequency = hits.size + '/' + years.size + ' 年 · ' + [...hits].join('、');
      const candidates = rows.filter(r => !r.unrated);
      const pair = candidates.filter((row, i) => !i || row.year !== candidates[i - 1].year);
      result.push({ subject, name, note, rows, questions, frequency,
        pair: pair.length > 2 ? [pair[0], pair[1], pair.at(-1)] : pair,
        mean: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null });
    }
    return result;
  }

  root.TUSReport = { groups, general, intl, earlier, pairs };
  if (typeof module !== 'undefined') module.exports = root.TUSReport;
})(globalThis);
