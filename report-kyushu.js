(function (root) {
  'use strict';

  const periods = [
    ['full', 2024, 2026, '选科后全答', '专业 A–E 五选二。电路从四道减到三道，选 A 后三题都要答。'],
    ['transition', 2022, 2023, '电路四选三', '专业改为 A–E 五选二，A 科内仍可跳过一道题。F 计算机工学退出这套专业卷。'],
    ['split', 2010, 2021, '两组各选一', '数学六选三。专业Ⅰ从 A、B、C 选一科，专业Ⅱ从 D、E、F 选一科。电路四选三。'],
    ['first', 2009, 2009, '电路四选二', '数学六选三。专业Ⅰ和Ⅱ各选一科，电路四选二，计算机五选三。'],
    ['legacy', 2008, 2008, '两专攻', '数学五选四，计算机六选四。电气电子系统工学与电子器件工学的可选科目不同，试册组合资料不全，只按科目查看。']
  ].map(([id, start, end, text, rule]) => ({ id, start, end, rule, label: (start === end ? start : start + '–' + end) + ' · ' + text }));

  // 每行按该科原题顺序标注，跨年度题号变化不改变解法归类。
  const subjects = {
    m: ['数学', [
      'geo ode vec cx prob', 'lin ode vec four cx prob',
      ...Array(11).fill('lin ode vec cx prob proof'),
      'lin calc ode vec cx prob', ...Array(5).fill('lin calc vec prob')
    ], {
      lin: ['矩阵的秩与特征空间', '先找核与不变子空间。2023 年图拉普拉斯矩阵可先检查各行之和，2026 年则利用正交方向拆分矩阵的作用，避免直接展开高阶行列式。'],
      geo: ['位置向量与内分', '把内心写成三顶点的加权平均，权重由对边长确定，再与角平分线上的内分表示对照。'],
      ode: ['微分方程的降阶与代换', '先区分齐次、伯努利和 Riccati 型。已知特解时再作倒数代换，除以未知量后要回查漏掉的常值解。'],
      vec: ['矢量微分与曲面积分', '先看曲面是否闭合。开曲面的旋度积分可转成边界环流，闭曲面的通量可转成体积分。补面时要减去补面通量并核对法向。'],
      four: ['周期函数展开', '固定周期和基频，用奇偶性筛掉系数。间断点处级数取左右极限的平均。'],
      cx: ['解析函数、映射与留数', '先标出分支、极点和积分路径。变换区域时跟踪边界与内部测试点，遇到对数先固定辐角范围。'],
      prob: ['条件概率与随机变量', '2022 年逆序数可拆成指示变量求和。2025、2026 年先列联合事件，再用条件事件概率归一化，注意有序结果与无序组合的区别。'],
      proof: ['自然演绎与归结', '先区分要直接构造证明还是证明否定式不可满足。归结前统一变量、消去蕴含并化为子句集。'],
      calc: ['分析与微积分综合', '2022 年起这一题必答。2025 和 2026 都从二重积分延伸到其他工具，前者涉及拉普拉斯变换，后者涉及齐次微分方程。各小问先独立确认定义域。']
    }],
    a: ['A 电气回路', [
      'mut ac port switch','ac net mut switch','ac net net switch','net mut net switch','ac port net switch',
      'ac net port switch','ac port net switch','ac net net switch','ac net mut switch','ac port net switch',
      'ac port net switch','ac mut net switch','ac net mut switch','ac net net switch','ac net mut switch',
      'ac mut port switch','ac port switch','ac switch port','ac switch port'
    ], {
      ac: ['阻抗、相量与功率因数', '并联支路以电压为参考，先加导纳。串联支路以电流为参考，先加阻抗。由相角反求元件值时用电抗符号排除错误象限。'],
      net: ['网孔、等效电源与功率匹配', '端口开路求电压，独立源置零求内阻。允许调节复负载时可用共轭匹配，只有电阻可调时要重新求极值。'],
      port: ['二端口与级联', 'Z 参数在另一端开路时求，Y 参数在另一端短路时求。级联前统一输出电流方向，按接线顺序乘传输矩阵。'],
      mut: ['互感与等效变换', '用同名端判断互感项符号。把耦合线圈改写成 T 型等效时，分别检查开路自阻抗与互阻抗。'],
      switch: ['开关暂态与初值', '先求换路前电容电压、电感电流，再按新电路求终值。2023 年暂态还在可舍弃的第 4 题，2024 年移到第 3 题，2025、2026 年移到第 2 题。']
    }],
    b: ['B 电子电路', [
      'bias op','op clip','op clip','bias osc','op dac','clip osc','op osc','op osc clip','op clip osc','op op osc',
      'op clip osc','op clip osc','op op osc','op clip osc','op osc','op osc','op osc','clip op','clip osc'
    ], {
      bias: ['晶体管工作点与放大', '先用直流等效图验证工作区，再用小信号模型求增益，旁路电容是否可视为短路取决于频段。'],
      op: ['运放传递函数与差动放大', '先确认负反馈，写出两输入端节点方程。求传递函数后用直流和高频极限反查符号与零极点。'],
      clip: ['二极管分段波形', '按导通状态写分段式，再把解代回二极管两端检查。钳位要保留电容初值，齐纳限幅要区分正向和反向阈值。'],
      osc: ['RC 与 LC 振荡条件', '先断环求带符号的环路增益，分别解相位和幅值条件。起振需要增益余量，稳态等幅条件不能直接当作起振条件。'],
      dac: ['R–2R 梯形网络', '从末端逐级化简等效电阻，再按位权叠加各输入贡献，最后检查最高位和最低位的比值。']
    }],
    c: ['C 控制工学', [
      'loop freq freq state','freq loop loop state','freq loop loop','loop loop state','freq loop state','freq state state',
      'freq loop state','freq loop state','freq loop state','state loop state','loop state loop','freq state loop','freq freq state',
      'loop loop state','freq state loop','state state loop','loop freq state','freq state','loop state'
    ], {
      loop: ['闭环性能与稳定性', '跟踪与扰动通道分开列式。利用终值定理前检查闭环极点，含积分器时还需确认没有不稳定的内部消去。'],
      freq: ['频率响应与系统辨识', '先由低频增益、斜率变化判断极点和零点数量，再用相位或时域响应排除幅值相同的候选系统。'],
      state: ['状态实现、可控可观与反馈', '先确定输入与输出矩阵，再分别检查可控矩阵和可观矩阵。传递函数约分会隐藏内部模态，不能据此直接断定状态稳定。']
    }],
    d: ['D 电磁气学', [
      'cap cap mag mag','cap cap mag','field ind mag','cap mag cond','cap cond mag','cap cap ind',
      'field cap mag','field cap mag','cap ind mag','cap cond ind','cap mag ind','cap mag ind','cap cap mag',
      'field cap mag','field mag','cap ind','cap ind','field mag','cap mag'
    ], {
      cap: ['多导体电容与静电能', '逐层列高斯面上的包围电荷，再积分求各层电势差。插入介质或导体前先判定固定电荷还是固定电压，求力时计入电源做功。'],
      field: ['镜像、叠加与偶极场', '接地平面用镜像构造等势边界，求受力时排除自场。远场展开先检查总电荷是否为零，再决定首个保留项。'],
      mag: ['磁通、磁路与电感', '先由对称性选择安培回路或毕奥–萨伐尔积分。求电感时区分穿过单匝的磁通和总磁链，长导线题还要注明单位长度。'],
      ind: ['时变场、感应与能流', '先明确回路是否运动。求动生电动势时要分清进出磁场的区间，讨论能流时用坡印廷矢量与储能变化交叉检查。'],
      cond: ['分层介质中的稳恒电流', '径向电流通过不同半径的面积不同。先令总电流守恒，再按各层电导率积分电压，不能直接套均匀截面电阻。']
    }],
    e: ['E 半导体与电子器件', [
      ...Array(4).fill('car pn bjt mos'),'car car car mos','car pn bjt mos','car pn bjt mos',
      ...Array(3).fill(['car pn mos','car pn bjt']).flat(),'car pn mos','car bjt','pn mos','car mos','car pn','car contact'
    ], {
      car: ['能带、载流子与漂移扩散', '由电中性和质量作用定律联立求浓度，再判断多数载流子近似。掺杂不均时，平衡条件是漂移与扩散电流相消。'],
      pn: ['PN 结电势与耗尽层', '先用两侧空间电荷守恒确定宽度比，再分段积分泊松方程。反向偏压增大时，检查耗尽层变宽、结电容减小。'],
      bjt: ['双极晶体管与少子分布', '按结偏置画能带与少子边界值，再由基区浓度斜率求扩散电流。发射效率与基区输运损失要分开。'],
      mos: ['MOS 结构与沟道电流', '先判断衬底和栅压方向，区分积累、耗尽与反型。沿沟道积分时检查漏端是否已夹断。'],
      contact: ['金属与半导体接触', '先定势垒和耗尽区位置。由耗尽宽度写出微分电容，再看电容倒数平方与偏压的斜率和截距。']
    }],
    f: ['F 计算机工学', [
      'logic arch logic sys db algo','logic arch algo algo sys','logic logic arch algo','logic logic arch algo',
      ...Array(4).fill('logic arch algo'),'logic arch sys','algo logic arch','logic arch algo','logic algo','logic arch db','logic arch algo'
    ], {
      logic: ['逻辑化简与状态机', '真值表先标出无关项，再比较最简式和限定门型的实现成本。状态机合并前要检查所有输入下的后继状态。'],
      arch: ['指令、流水线与缓存', '流水线时钟由最慢一级限制，执行时间还要加填充与停顿。缓存题先拆标记、组号、块内偏移再逐次模拟。'],
      algo: ['算法与复杂度', '先写循环不变量或递归规模，再推时间复杂度。排序题追踪分区边界，散列表题要明确冲突后的探查顺序。'],
      sys: ['操作系统与并发', '按时间画事件序列，区分就绪、执行和等待。并发算法要逐一验证互斥、进展与有限等待。'],
      db: ['关系模式与查询', '由属性闭包检查候选键的最小性。关系代数先确定连接条件，再投影所需属性。']
    }],
    g: ['G 电力工学', ['cycle grid'], {
      cycle: ['朗肯循环', '标出循环状态点，用焓差分别计算汽轮机功、泵功和锅炉吸热量，再求净效率。'],
      grid: ['输电方式', '先统一送电功率与电压口径，再由各线电流和每根导线电阻比较总损耗。']
    }],
    h: ['H 能量转换工学', ['motor chop'], {
      motor: ['三相感应机', '从同步速度求转差率，按每相等效电路计算后再换算三相总功率。'],
      chop: ['斩波器', '分导通和关断两个区间列电感电压，以周期稳态下伏秒平衡求平均输出。']
    }]
  };

  const directions = new Map();
  for (const [letter, [name, orders, notes]] of Object.entries(subjects)) {
    const id = letter === 'm' ? 'math' : letter;
    orders.forEach((order, i) => order.split(' ').forEach((code, n) => {
      const key = 'kyushu-isee-ee-' + (2008 + i) + '-' + letter + (n + 1);
      directions.set(key, { id, name, code, pattern: notes[code] });
    }));
  }

  function groups(data, ratings) {
    const buckets = new Map();
    for (const row of data.total.rows) {
      const { code } = directions.get(row.q);
      if (!buckets.has(code)) buckets.set(code, []);
      buckets.get(code).push(row);
    }
    return [...buckets.values()].map(rows => {
      const { id: subject, pattern: [name, note] } = directions.get(rows[0].q);
      const years = [...new Set(rows.map(r => r.year))];
      const pair = [rows[0]];
      if (years.length > 1) pair.push(rows.find(r => r.year === years[1]));
      if (years.length > 2) pair.push(rows.find(r => r.year === years.at(-1)));
      const questions = rows.map(row => ({ row, parts: ratings[row.p].questions[row.q].parts }));
      const parts = questions.flatMap(q => q.parts);
      const hard = parts.filter(p => p[1] >= 6).length;
      const count = data.examSubjects.find(s => s.rows[0].direction === subject).years;
      return { subject, name, note, rows, questions, pair,
        frequency: years.length + '/' + count + ' 年 · ' + hard + '/' + parts.length + ' 个小问 ≥6 分',
        mean: rows.reduce((sum, r) => sum + r.score, 0) / rows.length };
    }).sort((a, b) => b.rows.length - a.rows.length);
  }

  const bridges = [
    ['2021-m4', '2024-m3', '矢量分析从六选三进入二选一', '前者先找平面法向，后者要沿指定曲线积分。选择积分定理之前先判断路径闭合性和方向。'],
    ['2023-a4', '2026-a2', '暂态从可跳过变成全答', '前者追踪电容电压，后者追踪电感电流。先确定连续的状态量，再从换路后的端口看进去求时间常数。'],
    ['2025-a1', '2026-a1', '相量图的参考量', '并联电感支路共用电压，先加导纳。串联 RC 共用电流，先加阻抗。两种相角的符号不能混用。'],
    ['2025-b1', '2026-b1', '从限幅到整流', '先分段验证二极管的通断条件。2026 年还要把整流后波形代入运放关系式，保留各段转折点。'],
    ['2024-c3', '2026-c2', '状态方程与可控性', '从矩阵指数和稳定性判断转到输出一致条件。比较两个状态的输出时，可先看初始状态差在输出端是否可见。'],
    ['2024-d1', '2026-d1', '同心球壳', '把每个区域的包围电荷列成表，先由电场求电位差，再分别用电荷与电位、场能积分核对静电能。'],
    ['2025-e2', '2026-e2', '从 PN 结到金属接触', '前者要分配两侧耗尽宽度，后者重点在半导体一侧。先画电荷密度，再看偏压如何改变微分电容。']
  ];

  root.KyushuReport = { periods, directions, groups, bridges };
  if (typeof module !== 'undefined') module.exports = root.KyushuReport;
})(globalThis);
