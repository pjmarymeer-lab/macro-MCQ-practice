# AP Macroeconomics Practice

静态 AP 宏观经济选择题练习网页，可直接本地打开，也可放到 GitHub Pages。

## 文件

- `index.html`: 入口页面
- `styles.css`: 页面样式
- `app.js`: 练习、随机、错题本和 5 题限时 Quiz 逻辑
- `questions.js`: 已确认题库与待确认/剔除日志
- `review-log.json`: 逐题状态清单

## 功能

- Unit / Topic 筛选
- 顺序练习
- 随机限时训练：Topic 下随机 3-5 题；Unit 下随机 10-15 题并覆盖该 Unit 内每个 Topic；每题平均 1.2 分钟
- 自动错题本：答错自动加入，答对自动移出
- 5 题 Quiz

## 数据原则

`questions.js` 只包含题干和 A-E 选项完整、两轮答案判断一致的无图题，以及经人工标注确认答案和图表匹配状态的图表题。图片/图表题、重复题、抽取残缺题、多答案风险题都记录在 `review-log.json`。

## 本地使用

直接双击 `index.html` 即可。若要模拟 GitHub Pages，可在本目录运行：

```bash
python3 -m http.server 8000
```

然后访问 `http://localhost:8000/`。
