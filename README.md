# AP Macroeconomics Practice

静态 AP 宏观经济选择题练习网页。当前题库包含 162 道已确认选择题，支持本地打开和 GitHub Pages 部署。

## Matching Game

AP Macroeconomics key concept matching game:

```text
https://pjmarymeer-lab.github.io/macro-MCQ-practice/macro-matching-game/
```

## 功能

- Unit / Topic 筛选
- 顺序练习
- 随机限时训练
  - 选中 Topic：随机 3-5 题
  - 选中 Unit 且 Topic 为全部：随机 10-15 题，并覆盖该 Unit 内每个 Topic
  - 每题平均 1.2 分钟
- 自动错题本：答错自动加入，答对自动移出
- 5 题 Quiz
- 中文考点、中文解析、错项点评、AP Topic、Skill、Learning Objective

## 本地使用

打开：

```text
ap-macro-practice/index.html
```

或在 `ap-macro-practice` 目录运行本地服务器：

```bash
python3 -m http.server 8000
```

然后访问 `http://localhost:8000/`。

## GitHub Pages

推送到 GitHub 后，在仓库 Settings -> Pages 中设置：

- Source: Deploy from a branch
- Branch: `main`
- Folder: `/ (root)`

根目录 `index.html` 会自动跳转到 `ap-macro-practice/`。启用后访问：

```text
https://pjmarymeer-lab.github.io/macro-MCQ-practice/
```

## 数据原则

`questions.js` 只包含题干和 A-E 选项完整、经两轮判断或人工确认的题。被剔除题记录在 `ap-macro-practice/review-log.json`。
