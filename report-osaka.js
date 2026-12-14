(function (root) {
  'use strict';

  const periods = [
    ['joint', 2026, 2026, '合卷', '数学三题全答。电磁理论与电气电子回路合计四选二，可跨科，也可选同科两题。'],
    ['six', 2022, 2025, '专业六选三', '专业至少跨两个领域。量子电子物性有三题，不能只答这三题。'],
    ['seven', 2021, 2021, '专业七选三', '专业至少跨两个领域。量子电子物性有四题，最多选其中两题。'],
    ['nine', 2016, 2020, '专业九选三', '专业至少跨两个领域。电磁气工学两题、量子电子物性四题，另有控制、电力和信号处理。'],
    ['control', 2011, 2015, '六选三含控制', '系统・控制・电力工学方向至少答一道控制题。另四题涉及电力、算法、逻辑、信号处理。'],
    ['old', 2005, 2010, '七科分卷', '跨科选答资料不全。信息通信和系统控制分卷的第 5–7 题有重复内容，按分卷保留练习和评分，按年统计出现频率。']
  ].map(([id, start, end, text, rule]) => ({ id, start, end, rule, label: (start === end ? start : start + '–' + end) + ' · ' + text }));

  // 按原卷顺序逐题记录主要解法。基础和专业同号题分开，知识点标签仍可跨方向。
  const catalog = {
    math: ['数学', {
      lin: ['特征分解与矩阵幂', '先检查重根的特征空间维数。2025 年矩阵指数牵涉若尔当块，2026 年则把三阶递推写成状态向量，乘幂后取首分量。'],
      ode: ['微分方程与初值', '常系数方程先判特征根，变系数方程先找可降阶的结构。伯努利代换中除以未知函数后，要回查零解与取值区间。'],
      calc: ['多元积分与极值', '先画积分域、检查对称性。旋转坐标时把二次型的交叉项消掉，再核对雅可比与边界。'],
      cx: ['复积分与解析性', '先标出闭合路径、分支和内部极点，再算留数。实积分转复积分后，还需证明补上的弧段贡献可控。'],
      four: ['傅里叶展开与变换', '先看奇偶性和最小周期。用帕塞瓦尔等式求和时核对常数项，连续变换则要保持正反变换的系数一致。'],
      lap: ['拉普拉斯变换与移位', '把微分项的初值写全。含延迟时先把函数改写成移位后的自变量，再提取指数因子。'],
      prob: ['随机过程与统计', '先确定随机变量是到达时间、事件次数还是收益。等待时间可按第一步分情况，计算方差前要检查各段是否独立。']
    }],
    em: ['电磁理论', {
      field: ['电荷分布与静电边界', '对称性足够时用高斯面，否则从电势叠加出发。多层介质分区求场，区分自由电荷与极化电荷。'],
      mag: ['电流、磁通与感应', '先定电流和积分回路的正方向。磁通随位置变化时，区分场强变化与回路面积变化，再核对感应电压符号。'],
      wave: ['场方程、传播与色散', '从旋度方程消元得到传播关系。介电常数依赖频率时分开实部与虚部，求时均能流要对一个相量取共轭。'],
      motion: ['运动电荷与受力', '将速度拆成平行和垂直磁场的分量。纯磁场不改变动能，叠加电场后要重新检查能量关系。']
    }],
    circuit: ['回路与电子电路', {
      trans: ['换路与暂态', '先由换路前稳态确定储能初值，再按新拓扑求终值和时间常数。二阶回路还要由节点或回路方程补出初始导数。'],
      ac: ['交流端口与等效电源', '先从负载端向内看，分清开路电压和短路电流。求功率时检查相量使用峰值还是有效值。'],
      port: ['二端口参数与级联', '选参数前先看端口是开路、短路还是级联。传输矩阵输出端的电流方向与阻抗矩阵常用约定相反。'],
      fet: ['晶体管偏置与小信号', '先验算静态工作区，再替换小信号模型。源极带反馈时保留源极电位，不能直接把输入电压当成栅源电压。'],
      diode: ['二极管与整流', '先按输入极性判断导通区间，逐段写出负载电压，在切换点核对波形与二极管端电压。'],
      amp: ['运放、反馈与频率响应', '先确认负反馈与线性工作条件。写节点方程求闭环增益后，用低频和高频极限检查极点与零点。']
    }],
    control: ['控制工学', {
      loop: ['闭环稳定性与响应', '保留扰动注入点，分别求跟踪和扰动通道。先确定稳定参数区间，才能用终值定理计算稳态误差。'],
      state: ['状态空间与极点配置', '先检查可控、可观矩阵的秩。目标特征多项式要按反馈符号与闭环矩阵逐项配系数。']
    }],
    power: ['电力与电机', {
      motor: ['旋转电机与等效电路', '区分同步转速、转子转速与转差率。把每相等效电路的功率换成整机功率后，再扣除损耗。'],
      converter: ['功率变换与电机负载', '按开关导通区间画等效电路。连续导通时利用电感伏秒平衡，另检查电流谷值能否维持这个假设。']
    }],
    info: ['信息与信号', {
      code: ['熵、信源与编码', '先列联合与边缘概率，再区分熵和条件熵。线性码要固定比特顺序，用校验关系复核码字。'],
      comm: ['调制与网络传输', '模拟调制从相位求瞬时频率，包传输则按发送、传播、确认拆时间轴。注意带宽、比特率和吞吐量的单位。'],
      radio: ['平面波与介质界面', '先画入射面并分解偏振，再用切向场连续建立反射和透射关系。最后检查法向功率流。'],
      signal: ['离散系统与频谱', '先分清连续频率、离散角频率与 DFT 下标。采样和调制都可能复制频谱，滤波前检查各副本是否重叠。'],
      logic: ['逻辑与计算机硬件', '组合逻辑先列真值表，时序逻辑还要写状态转移。数值表示题先固定字长、符号位和溢出条件。'],
      algo: ['算法与数据结构', '排序与树操作先写出每步必须保持的不变量。链表修改前保存后继指针，再检查空表、首尾节点和重复键。']
    }],
    quantum: ['量子电子物性', {
      well: ['量子态与自由电子', '有限势垒匹配波函数与导数，电子气则从允许态计数出发。检查边界条件和自旋简并是否已经计入。'],
      carrier: ['载流子与能带', '先确定载流子浓度和费米能级的关系，再从漂移与扩散写出电流，区分电子运动与常规电流方向。'],
      device: ['结与半导体器件', '从能带图确定空间电荷区，再积分泊松方程。求微分电容时注意耗尽层宽度随偏压变化。'],
      material: ['极化与磁性', '先从单个偶极矩或磁矩求宏观响应，再区分局域场和外加场。交流激励下要保留相位滞后。']
    }],
    energy: ['电磁能源与等离子体', {
      binding: ['每核子结合能', '先看图中纵轴是平均量还是总量。比较反应前后时，把各自的每核子结合能乘以核子数再相加。'],
      relaxation: ['水的解离与弛豫', '先用平衡浓度写离子积，再考察小扰动后的浓度变化。由密度换算水的摩尔浓度时，注意体积单位。'],
      plasma: ['等离子体与放电', '把平衡密度和微扰分开，线性化后再求色散或屏蔽长度。碰撞、放电题还要辨认阈值和特征距离。'],
      particle: ['粒子运动与能量交换', '先判断哪些方向有动量守恒，再列能量收支。带电粒子在场中的轨道要同时检查受力方向和初始速度。'],
      light: ['光学、振动与辐射', '先从边界条件或共振条件确定允许频率。辐射与热统计问题要区分单个模式的能量和模式总数。']
    }]
  };

  const codes = new Map();
  function paper(year, booklet, order) {
    order.split(' ').forEach((code, i) => codes.set('osaka-ee-' + year + '-' + booklet + '-q' + (i + 1), code));
  }
  const energy = [
    'particle light light binding light', 'particle particle light light particle',
    'light particle light particle light relaxation', 'light particle plasma light particle',
    'light plasma plasma light particle', 'light plasma particle light plasma'
  ];
  energy.forEach((order, i) => {
    const y = 2005 + i;
    paper(y, 'denjien', order);
    paper(y, 'denjiki', 'field mag wave ' + (y === 2006 ? 'field' : 'motion'));
    paper(y, 'joho', 'code comm comm radio signal logic algo');
    paper(y, 'seigyo', ['state loop', 'loop loop', 'loop loop', 'loop state', 'loop loop', 'loop state'][i] + ' motor converter signal logic algo');
    paper(y, 'kairo', y === 2010 ? 'trans ac port diode' : 'trans ac ac ' + (y === 2009 ? 'fet' : 'port') + ' amp');
    paper(y, 'math', 'lin ode cx four lap');
    paper(y, 'ryoushi', 'well carrier device material material');
  });
  const foundation = [
    'lin calc lap four prob field wave trans fet', // 2011
    'lap ode cx four prob wave motion ac fet',
    'ode cx four lap prob mag wave trans amp',
    'calc ode four lap prob field wave trans fet',
    'calc cx cx lap prob field mag ac amp',
    'lin ode cx four prob mag motion trans fet', // 2016
    'lin cx four lap prob field mag ac amp',
    'lin ode cx four prob field motion trans fet',
    'lin ode cx lap prob field mag trans amp',
    'lin ode cx lap prob wave wave ac fet',
    'lin ode cx four prob field wave trans amp', // 2021
    'lin cx four lap prob mag mag trans fet',
    'lin ode cx four prob field wave ac amp',
    'lin calc cx lap prob field mag ac amp',
    'lin lap cx four prob mag motion trans fet'
  ];
  const specialist = [
    'loop state converter algo logic signal', // 2011
    'state loop converter algo logic signal',
    'state loop converter algo logic signal',
    'loop state converter algo logic signal',
    'loop state converter algo logic signal',
    'loop converter particle plasma well carrier material device signal', // 2016
    'loop converter particle plasma well carrier device material signal',
    'loop converter plasma plasma well carrier carrier material signal',
    'loop converter particle plasma well carrier device material signal',
    'loop converter plasma plasma well carrier material device signal',
    'loop particle well carrier material device signal', // 2021
    'loop plasma well carrier material signal',
    'loop plasma well device material signal',
    'loop plasma well device material signal',
    'loop particle well carrier material signal'
  ];
  foundation.forEach((order, i) => {
    paper(2011 + i, 'kiso', order);
    paper(2011 + i, 'electrical', specialist[i]);
  });
  paper(2026, 'electrical', 'lin ode four wave wave port fet');

  const directions = new Map();
  for (const [id, [name, patterns]] of Object.entries(catalog)) {
    for (const [key, code] of codes) if (patterns[code]) directions.set(key, { id, name });
  }

  function groups(data, ratings) {
    const result = [];
    for (const [subject, [, patterns]] of Object.entries(catalog)) {
      for (const [code, [name, note]] of Object.entries(patterns)) {
        const rows = data.total.rows.filter(r => codes.get(r.q) === code);
        if (!rows.length) continue;
        const years = [...new Set(rows.map(r => r.year))];
        const pair = [rows[0]];
        if (years.length > 1) pair.push(rows.find(r => r.year === years[1]));
        if (years.length > 2) pair.push(rows.find(r => r.year === years.at(-1)));
        const questions = rows.map(row => ({ row, parts: ratings[row.p].questions[row.q].parts }));
        const parts = questions.flatMap(q => q.parts);
        const hard = parts.filter(p => p[1] >= 6).length;
        result.push({ subject, rows, name, note, questions, pair,
          frequency: years.length + ' 年 · ' + hard + '/' + parts.length + ' 个小问 ≥6 分',
          mean: rows.reduce((sum, r) => sum + r.score, 0) / rows.length });
      }
    }
    return result;
  }

  // 只比较四选二的部分，不让三道必答数学稀释差异。
  function combinations(data) {
    const choices = data.total.rows.filter(r => r.year === 2026 && r.examSubject !== 'math');
    if (choices.length !== 4) return [];
    return choices.flatMap((a, i) => choices.slice(i + 1).map(b => [a, b]));
  }

  const bridges = [
    ['2025-kiso-q1', '2026-electrical-q1', '矩阵指数与递推', '前者要构造广义特征向量链，后者把递推改写成伴随矩阵的幂。先检查特征向量能否构成一组基。'],
    ['2025-kiso-q2', '2026-electrical-q2', '变系数方程', '前者利用拉普拉斯变换处理变量系数，后者用伯努利代换消去非线性项，回代时要检查符号和解区间。'],
    ['2023-kiso-q4', '2026-electrical-q3', '从变换到级数', '先区分连续谱和周期信号的离散系数。2026 年还要用平方平均求级数和，常数项必须单独计入。'],
    ['2020-kiso-q7', '2026-electrical-q4', '介电响应', '从等离子体与介质的介电常数，转到束缚电子的受迫振动。画色散曲线前先找共振点和零点。'],
    ['2024-kiso-q8', '2026-electrical-q6', '端口等效', '从等效电路与耦合回路转到阻抗矩阵。先固定两个端口的电流正方向，再逐一施加开路条件。'],
    ['2025-kiso-q9', '2026-electrical-q7', 'MOSFET 放大', '2025 年从直流工作点进入小信号分析。2026 年运放参与源极反馈，需要联立节点方程再求幅相。']
  ];

  root.OsakaReport = { periods, directions, groups, combinations, bridges };
  if (typeof module !== 'undefined') module.exports = root.OsakaReport;
})(globalThis);
