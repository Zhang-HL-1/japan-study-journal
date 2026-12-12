# 练习题录入与判题

[返回项目首页](../README.md) · [逐题题库规范](question-bank.md)

## 原卷与逐题练习

原卷练习由 `scripts/build-paper-practice.cjs` 从过去问目录生成至 `paper-practice-data.js`，通过 `questions.js` 加载。已校对的逐题卷登记在 `question-bank-index.json`，由刷题页分开列出。

原卷与逐题练习分别记录完成状态。原卷完成标记不计入正确率。逐题页展示原题裁图，供学习者自行作答、标记和记笔记。

## 独立题目

以下格式适用于 `questions.js` 的 `individualQuestions` 数组。当前数组为空，以下判题规则仅适用于今后按此格式录入的题目。

每道题包含稳定的 `id`、`subject`、`chapter`、`difficulty`、`type`、`title`、`prompt`、`answerText`、`explanation`（步骤数组）及 `hint`。

- `choice`：添加 `options` 数组及从 0 开始的正确选项 `answer`。
- `numeric`：添加数值 `answer`、绝对误差 `tolerance`，可选 `unit`。
- `written`：参考解答配合自评，不做自动文本判分。

新增题目应使用独一无二的 ID；不要更换已发布题目的 ID，以免练习记录对应错误。`source` 字段填写来源：若加入有权使用的真题，请标明学校、年份和出处；原创题应明确标注原创。数学表达式使用 Unicode 文本，页面不依赖外部公式 CDN。

## 判题与记录

- 单选题和数值题自动判题。数值题接受小数、科学计数法、分数及题目规定的误差，输入时不带单位。
- 解答题展示参考推导，由学习者自评。正确率包含自评结果。
- 提前查看客观题答案不计成绩，点击「重新作答」后可判题。
- 答错进入错题本，再次答对移出。点击「更新题单」刷新错题列表。
