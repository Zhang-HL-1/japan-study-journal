(function (root) {
  'use strict';

  // 每题按主要解题方法归入一组。三位编号为实施年末两位和科内题号。
  const patterns = {
    math: [
      ['微分方程 · 特征根与换元', '251 221 212 192 181 171 161',
        '先判断方程能否直接用特征根。2022 要同时检验两根是否互异、解是否收敛，零根要单独看。2025 的关键提前到了换元，解完还要换回原变量。'],
      ['级数 · 展开与递推', '231 222',
        '有限等比和的末项和微分方程的递推式都容易差一位。先把最低次项单列，再统一求和下标，能避免漏掉决定指标根的条件。'],
      ['复变 · 极点与展开中心', '252 232 182 173 162',
        '2023 换元后要筛出单位圆内的极点。2025 末问改为围绕指定中心展开，先分离奇异项，再展开剩余因子。只会算留数覆盖不了后一种问法。'],
      ['傅里叶 · 对称性与频谱', '242 211 191 183 172 163',
        '先辨认题目要求的是级数系数、连续频谱还是离散频点。2024 利用对称性后仍要分奇偶次谐波。处理移位频谱时还要检查负频率和缩放。'],
      ['向量分析 · 球坐标换元', '241',
        '难点在最后的 δ 函数积分。体积元的球坐标因子和 δ 函数换元的导数因子要分别写出，不能只处理其中一个。']
    ],
    em: [
      ['静电场 · 对称性与分区积分', '251 241 191 182',
        '2024 的圆板要先合并两端电势再取大半径极限。2025 的体电荷要在观察点处分段，两侧薄片贡献的方向不同。两题都要先保留符号再做简化。'],
      ['导体与电容 · 边界条件', '231 221 211 172 161',
        '画出导体连接状态，再标明已知的是电势还是净电荷。2023 接地与分离改变约束，2022 恒压插入介质求力时还要考虑电源做功。'],
      ['磁场 · 电流分布与叠加', '242 232 171 162',
        '2023 叠加两线圈的中点场后，还要解释附近为何均匀。2024 远场的首项会抵消，提前舍掉下一项就会丢失角度信息。'],
      ['磁路 · 能量、力与感应', '252 192 181 183 163',
        '先分清问题要求磁通的时间变化还是能量对位置的变化。2025 恒流线圈求力，要固定电流对磁共能求位置导数，并核对受力方向。'],
      ['粒子运动 · 做功', '222',
        '粒子运动先看力和瞬时速度的夹角，轨迹弯曲不代表动能改变。把各段位移与受力方向分别标在图上，能直接判断哪些段不做功。'],
      ['电磁波 · 色散与相速', '212 173',
        '区分时间导数与空间导数，从场分量之间的关系推出相速。']
    ],
    circuit: [
      ['开关与暂态 · 初值和极点', '251 211 191 182 161',
        '2021 从传递函数的极点写阶跃响应。2025 连续切换时，电感电流沿用切换前的值，终值和时间常数却要按新回路重算。前面等效电阻算错，仍可单独写出连续条件。'],
      ['交流功率 · 匹配与三相', '241 242 231 212 172',
        '2023 要让导纳虚部对所有频率为零。2024 第 1 题要同时匹配实部和虚部，再排除元件值不可行的根。第 2 题转向三相功率，注意线电压和相电压的换算。'],
      ['有源电路 · 偏置与频率响应', '252 232 221 192 171 162',
        'MOS 题先验证工作区，再画小信号图。运放题从反馈约束消去中间节点。2025 即使完整传递函数没化简完，也可以用高低频极限检查波特图斜率。'],
      ['电阻网络 · 电源和网孔', '222 181',
        '先看电源接入点是否破坏串并联关系。需要电流比时，保留目标电流作未知量，优先消去其余网孔电流。']
    ],
    qm: [
      ['能级与算符 · 本征态和跃迁', '251 241 231 232',
        '2023 从厄米性证明正交，再看另一题如何串联详细平衡与辐射系数。2024 要核对本征矢分量的相对符号。2025 改为用可见波段筛选整数跃迁，还须说明为何没有遗漏。'],
      ['态密度 · 计数和换元', '252 242 192',
        '态密度题先按单位体积计数，再借色散关系换元。2025 要把带边能量从指数中分离，才能读出有效态密度系数。'],
      ['晶格 · 原始矢量与晶面', '182',
        '先确认题目以原始矢量还是常规晶胞为基底。晶面相同，换基后截距的表示会变，不能直接照抄常规晶胞里的指数。'],
      ['势阱与势垒 · 边界和概率流', '221 211 191 181 171 161',
        '有限势阱要检查阱外解是否衰减。阶梯势两侧波数不同时，透射率还取决于速度比，直接取透射振幅模平方会漏项。'],
      ['载流子 · 漂移与扩散', '222 212 172 162',
        '先标出电极或材料边界给出的条件，再解场和浓度。2022 最后一问要求把电场代回漂移项，和扩散项比较后才能说明近似成立的范围。']
    ]
  };

  // 固定五年对照，避免把不同卷长下的题数变化误读成趋势。
  const trends = {
    math: '2021–2025 年有 3 年以微分方程为主线。2023 虽然也给了微分方程，得出递推式才是关键，因此归入级数。单看方程出现次数会高估常规求解的比重。',
    em: '2021–2023 年每年都有一道电容或导体边界题。2024 和 2025 年第 1 题仍是静电场，难点转到连续电荷分布的积分和极限。只看“静电场”标签，看不出这一步变化。',
    circuit: '2023 年两题都涉及交流负载，其中一题还要算 MOS 增益。2024 年两题集中在匹配和三相功率，2025 年又拆成开关暂态与运放滤波。连续两年出现交流计算，不能据此认定题位固定。',
    qm: '2021、2022 年第 1 题都要处理波函数边界。2023–2025 年同一题位依次换成厄米算符、二能级演化和玻尔模型。后两年的第 2 题则都用到态密度。'
  };

  function groups(data, ratings) {
    const byId = new Map(data.total.rows.map(row => [row.q, row]));
    return Object.entries(patterns).flatMap(([subject, entries]) => entries.flatMap(([name, keys, note]) => {
      const rows = keys.split(' ').map(key =>
        byId.get('science-tokyo-ee-20' + key.slice(0, 2) + '-' + subject + '-' + key[2])).filter(Boolean);
      if (!rows.length) return [];
      const years = new Set(rows.map(r => r.year));
      const frequency = length => {
        const sample = data.years.filter(y => data.end - y.year < length);
        return sample.filter(y => years.has(y.year)).length + '/' + sample.length;
      };
      const earlier = data.years.filter(y => data.end - y.year >= 5);
      return [{ name, subject, note, rows, recent: frequency(3), five: frequency(5),
        earlier: earlier.length ? earlier.filter(y => years.has(y.year)).length + '/' + earlier.length : '',
        mean: rows.reduce((sum, row) => sum + row.score, 0) / rows.length,
        questions: rows.map(row => ({ row, parts: ratings[row.p].questions[row.q].parts })) }];
    }));
  }

  function distribution(rows, ratings) {
    const counts = [0, 0, 0];
    const hard = [];
    let peak = 0;
    for (const row of rows) {
      const question = ratings[row.p]?.questions[row.q];
      if (!question) continue;
      for (const section of question.sections || [question]) {
        for (const [label, score, reason] of section.parts) {
          counts[score < 4 ? 0 : score < 6 ? 1 : 2]++;
          peak = Math.max(peak, score);
          if (score >= 6) hard.push({ row, score, reason, label: section.originalQuestion
            ? '原题 ' + section.originalQuestion + ' · ' + label : label });
        }
      }
    }
    hard.sort((a, b) => b.score - a.score);
    return { counts, total: counts.reduce((a, b) => a + b), peak, hard };
  }

  function comparisons(data) {
    const [circuit, qm] = data.options;
    return data.comparisonYears.map((year, i) => {
      const a = circuit.subjectScores[i], b = qm.subjectScores[i];
      // 与表格显示精度一致，避免显示 0.20 却落在阈值之外。
      const gap = Math.abs(Math.round(a * 100) - Math.round(b * 100));
      return { year, circuit: a, qm: b, gap: gap / 100, close: gap <= 20 };
    });
  }

  root.EEReport = { groups, trends, distribution, comparisons };
  if (typeof module !== 'undefined') module.exports = root.EEReport;
})(globalThis);
