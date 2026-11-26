# GenUI 默认增强提示词（v4.5）

更新日期：2026-11-26。本文件记录当前正式投入使用的默认增强提示词。可执行源为 `src/content/prompt.ts` 中的 `GENUI_PROMPT_VERSION`、`GENUI_PROMPT_START`、`GENUI_PROMPT_END`、`PROMPT_BODY` 与 `GENUI_PROMPT_TEXT`；提供「本轮生成工具」变体（`GENUI_TOOL_PROMPT_TEXT`）与「普通回答」说明（`GENUI_PLAIN_PROMPT_NOTE`）。v4.4、v4.3、v4.2、v4.1 与 v4.0 的完整文本仍以 `GENUI_PROMPT_V44_TEXT` / `GENUI_TOOL_PROMPT_V44_TEXT`、`GENUI_PROMPT_V43_TEXT` / `GENUI_TOOL_PROMPT_V43_TEXT`、`GENUI_PROMPT_V42_TEXT` / `GENUI_TOOL_PROMPT_V42_TEXT`、`GENUI_PROMPT_V41_TEXT` / `GENUI_TOOL_PROMPT_V41_TEXT`、`GENUI_PROMPT_V40_TEXT` / `GENUI_TOOL_PROMPT_V40_TEXT` 保留，用于历史草稿识别与历史消息剥离。

## v4.5 更新：提示词收口（去贴题 · 修语法 · 恢复召回）

- **首段改为三选一门控**：开头先判断本轮属于「①纯文字」「②穿插小组件」还是「③综合看板」。①覆盖事实简答、写作润色、代码实现（脚本/算法只给文字，别附 `flow`）、闲聊陪伴、简短二元概念问答、泛泛开放的个人建议——只用普通文字、跳过下方所有组件（`card`、`compare`、`quiz` 等一律不加）；②覆盖需步骤或清单、多方案选型或三方及以上的概念/品牌/层级谱系对照、测算与成本对比、流程梳理、话术模板、数学公式与图解、互动测验——自然穿插 1 到 3 个小组件，不要退回纯文字或 Markdown 表格；③覆盖多变量联动、实时函数曲线、预算/成本/偏好打分。
- **门控与示范改用品类原则**：删除此前被当作触发条件的评测原题字面词（讲条理、习惯、作息；换算、分段、占比或复利；涉及金额、利率、时长；子空间、平行四边形法则），全部改成可泛化的品类描述，避免贴题过拟合、提高真实用户泛化。
- **恢复清单与测算类召回**：`v4.5-r9` 因门控过窄，把准备清单、上线检查清单、配速测算、零收入预算与还款方式对比整类退化成纯文字（总块数从 `r6` 的 89 掉到 54，`guide` 2/4、`what-if` 2/5），本轮把上述品类写回②，并保留「用户要『清单』『检查项』时必须用 `checklist`」硬规则。
- **修复 `value` 与 `formula` 语法笔误**：`value {"kind":"value","label","source":来源,"unit"?,"emphasis"?}`，来源三选一 `{"kind":"state","id"}` / `{"kind":"derived","id"}` / `{"kind":"model","model":"id","key":"标量"}`，**`kind` 必写**，`unit` 与 `emphasis` 写在 `value` 对象上、不要写进 `source`（治 `W04` 把 `unit`/`emphasis` 塞进 `source` 的 `schema-violation`）；`formula {"kind":"formula","template":"LaTeX含{stateId}","label"?,"caption"?}` 不写 `value`。
- **`derived` 表达式引用必须写完整对象**：`{"op":"state","id":"..."}` / `{"op":"derived","id":"..."}`，绝不能写裸字符串 id（治 `W01` 把 `id` 直接挂到 `add` 节点上的 `semantic-violation`）。
- **`form` 收紧为条件句并去掉结尾安全垫**：缺少会改变结论的关键约束（预算、地点、人数等）时不做文字反问、直接在文末给 1 个 `form` 收齐；已给足参数、或清单/测算/对比/讲解/概念对照已能作答时，直接给出结果与界面，严禁在文末再附 `form` 或索要偏好，仅在缺关键约束、不问无法给出针对性推荐时才放 1 个 `form`（末句仍为「每次回答最多 1 个 form，不要再生成同一个 form」，压 `form` 误报）。
- **批改场景写死**：本地 `answer`/`explain` 只在浏览器内判分、用户的选择不会回流；用户要求出题考我、或由模型批改、点评、复盘时不受①限制，禁止纯文本出题、禁止带 `answer`/`explain` 的本地 `quiz`，必须把所有小题合并进**且仅输出 1 个** `quiz(grade:"model")`（多题同一个 `questions`，必填 `reason:true` 与第一人称 `submit`，不再补第二个批改块或 `form`）。
- **数学与图解表述泛化**：定理与判定条件用 `card` 的 `items[].math`；随参数变化的公式用 `result.formula` 或看板 `formula`；二维向量与几何直观用 `line` 图的 `vectors`/`annotations` 画受控图解（`series` 可空，空则须给 `vectors` 或 `annotations`，禁发空图）；含参函数题给 `slider` + 函数曲线。
- **本轮修正（第二次全量评测复盘后，第三次评测证明其中两处反而有害，已回滚）**：`compare` 规则删除内嵌的评测原题字面词（`GeForce/GTX/RTX`），改为「只解释概念、品牌、层级关系时写 `selectable:false` 且绝不写 `highlight`；三个及以上名称的关系定位必须给 `card` + `compare` 谱系，不用纯文字」——该处保留，两轮复测把纯概念对比从 0/1 稳定拉到 1/1。门控①「仅两个对象的简短概念问答」与 `form` 安全垫「结论或测算已给出后不要追加追问型 `form`」两处经 clean-3 / clean-4 两轮复测证明会让 `edge` 误触发与 `form` 误报同时上升（`form` 误报 7.9% → 13.2% / 18.4%），已回滚为「简短二元概念问答」与「不要额外附带一个 `form`」。
- **示例 3 恢复 `columns` 与模型柱图**：月度预算看板重新给出 2 列 `columns`（左 `slider`、右 `value`）与模型来源 `bar` 图，全文保留 `columns` 与 `chart` 的完整嵌套合法样例，避免模型缺参照而写坏嵌套结构；同步清理贴题冗余后正式文本为 **7,994** 字符（`GENUI_PROMPT_TEXT.length <= 8000`）。
- **第二轮纯协议级补洞（针对 20 题 Holdout 的 4 个协议缺口，零贴题）**：①`line` 图 `series` 可为空，但为空时**必须**给 `vectors`/`annotations`（禁发空图，治「先声明图表再发 `series: []`」的 `semantic-violation`）；②函数曲线 `function.expression` 与 `derived` 同算子集，**没有 `log`/`sin`/`pow`**，非四则函数改用离散 `points` 采样或 `formula`/文字，**绝不编造 `op`**；③形态 1 **没有 `table`**（禁写 `"w":"table"`），表格一律走形态 2 的 `table`/`columns`；④组件必须**穿插在正文之间**，两个代码块之间至少一句正文过渡、不要连续堆叠，并且「代码实现（脚本/算法）」只给普通文字、不要顺手附 `flow`。
- **v4.5 收口微创修复（本轮）**：①`form` 句恢复并强化文末刹车——「已给足参数，或清单/测算/对比/讲解/概念对照能作答时，直接给出结果与界面，严禁文末再附 `form` 或索要偏好；仅缺关键约束才放 1 个 `form`」，治 `Form` 误报（31.6% / 37.5%）；②「无 `table`」提示前移到形态 1 标题——`形态 1：轻量小组件（首选；无 table，禁写 "w":"table"，表格一律走形态 2 看板）。`，并把第 465 行尾部的重复提示删掉，治 `HF01`/`HW01` 的 `"w":"table"`；③`emphasis` 一句压成「emphasis 只标核心 1–2 个 primary」以守住字数，正式文本 **7,999** 字符。
- **保留此前各轮实测踩坑修复**：看板顶层只允许 `type`/`version`/`title`/`state`/`derived`/`models`/`elements` 七个键；看板 `slider` 元素只写 `kind` 与 `bind`；`columns` 只含 `kind` 与 `columns` 且至少 2 列、凑不满就放顶层；`table` 没有 `caption`、排序方向字段名必须是 `dir`；`chart` 的函数曲线 `domain` 必须是 `{"start","end"}` 对象、`samples` 限 5–50、只写 `label` 与 `function` 不带 `smooth`/`points`；`explain` 仅在 `models` 非空时可用且 `model` 直接写 id（如 `"model":"b"`）；`models` 标量键固定清单；`compare` 三方及以上的谱系对照写 `selectable:false` 且绝不写 `highlight`（三个及以上名称的关系定位必须给 `card` + `compare` 谱系）；`derived` 只支持四则运算与 `min`/`max`/`abs`/`round`/`floor`/`ceil`（含幂运算的公式改用表格或文字）；字符串里的中文引号用 `「」` 或 `“”`；每个块写完核对括号配对、一个 fence 只放 1 个 JSON 对象、数组元素写全 `kind` 与 `chartType`、不写 `…_placeholder` 占位键。
- **历史兼容**：升级为 v4.5 后，此前已发出的 v4.4 / v4.3 / v4.2 / v4.1 / v4.0 / v3.2 / v3.1 / v3.0 协议正文仍按内容逐字识别与剥离。

## v4.4 更新：P1 / P2 展示、公式与数学图解能力补齐

- **新增 2 种内联组件（共 13 种）**：`copy`（可复制话术/邮件/命令，引用框 + 右下角复制按钮与就近反馈）与 `flow`（流程图/嵌套架构图，支持重点底色、带标签箭头、双向箭头、底部分栏与 2×2 能力格）。
- **展示与本地交互增强**：`card` 支持分隔线行式布局 `items[{icon,title,detail,math}]` 与图注 `caption`；`slider` 与看板数值状态支持语义刻度 `minLabel`/`maxLabel`、状态解释、重置与「本地计算」徽标。
- **本地 KaTeX 公式与数学图解**：本地打包 KaTeX 与 `.woff2` 字体（零远程资源），文本与图注支持 `$...$` / `$$...$$` 公式渲染，`result.formula` 与看板 `formula` 元素随滑块实时改写；折线图新增受控 SVG `vectors`、`annotations`、`cornerLabel` 与 `caption`（支持纯向量图解）。
- **历史兼容**：升级为 v4.4 后，此前已发出的 v4.3 / v4.2 / v4.1 / v4.0 / v3.2 / v3.1 / v3.0 协议正文仍按内容逐字识别与剥离。

## v4.3 更新：`compare` 区分选方案与概念对比

- **新增 `selectable` 字段**：`compare` 语法加入 `"selectable":true|false?`，并补充「compare 规则」：各列是用户可以采纳、接着落地的候选方案（技术选型、购买选择、实施路线）时写 `true`，有推荐项再写 `highlight`；只是解释概念、品牌、层级、历史等的区别或关系（如「GeForce/GTX/RTX 是什么关系」）时写 `false`，也不写 `highlight`。
- **渲染规则**：「👉 采用此方案继续细化」按钮按 `selectable ?? Boolean(highlight)` 显示，旧回复中没有该字段的纯概念对比同样不再出现采纳按钮。
- **历史兼容**：升级为 v4.3 后，此前已发出的 v4.2 / v4.1 / v4.0 / v3.2 / v3.1 / v3.0 协议正文仍按内容逐字识别与剥离。

## v4.2 更新：回流表单 `form` 与本地/回流双交互模型

- **双交互心智模型**：开头明确区分「本地交互」（滑块、筛选、勾选、quiz 即时判分，浏览器内计算不回流）与「回流交互」（`form` 组件主按钮将模板填上用户选择后作为普通用户消息回流）。
- **新增 `form` 回流表单规范**：支持 `radio|checkbox|text` 字段，偏好与澄清场景使用 `default` 预选常见值，测验与批改场景**不写 `default`**；`submit.prompt` 使用用户第一人称写出不依赖界面的完整请求（含全部非选填占位符、可用 `{fieldId?…}`、不含 JSON/代码/Markdown、不超过 200 字）。
- **分工与防重约束**：需要用户先做选择或需批改推理时使用 `form`（每次回答末尾最多 1 个 `form`，其后不留文字追问）；收到用户选择偏好后直接据此继续，不再重复生成同一个 `form`。示例 1 替换为高尔夫 `form` 范式。
- **历史兼容**：升级为 v4.2 后，此前已发出的 v4.1 / v4.0 / v3.2 / v3.1 / v3.0 协议正文仍按内容逐字识别与剥离。

## v4.1 更新：作答回流与三种新内联组件

- **作答一键回流**：`checklist` 勾选后可在底部整理未完成/已完成任务跟进文本，`compare` 可在方案列底部直接采用该方案继续细化；初版经 `onContinue` 写入输入框草稿，P0-e 起统一接入 `onRequestSend`（点击直接发送，输入框有草稿或菜单切为「仅填入输入框」时仅追加到草稿、不直接发送）。
- **新增 3 种内联小组件（共 10 种）**：`timeline`（垂直时间线）、`spoiler`（折叠思考块，默认收起）、`poll`（倾向投票器，投票后展示百分比）；协议层支持缺 `time` 推导 `Step N`、仅传 `text` 自动补全、缺 `ratio` 自动均分且总和恒为 100。

## v4.0 基础：智能界面与自然穿插（v4.2 扩展至 11 种）

- **内联小组件协议（w1）首选**：支持极简小颗粒语法 `{"w": "quiz|card|compare|checklist|slider|result|note|timeline|spoiler|poll|form", ...}`（共 11 种，其中 `timeline`、`spoiler`、`poll` 由 v4.1 加入，`form` 由 v4.2 加入），无需书写 state/derived/models/elements 样板代码；
- **自然穿插（Inline-first）**：废弃了旧版“只在最后输出一个块”与“正文通常用 1-3 句”的陈旧约束；支持在段落之间按需穿插 0 到 3 个小组件；
- **分工明确**：正文充分讲解推导，组件就地承接互动（单选题答题、清单勾选、滑块微调、方案并排对比、时间线、折叠自测、倾向投票、回流表单）；
- **复杂综合看板兼容**：针对多变量联动与函数曲线，继续完整支持 v5 协议。

## 注入方式与可见性

- 静默注入：开启增强后，用户每次发送聊天消息时，扩展在页面 MAIN world 的 `interceptor.js` 中同时包裹站点自身的 `window.fetch` 与 `XMLHttpRequest`（线上 `@lylajs/web` 默认走 XHR 通道），把提示词并入这条请求的 JSON `prompt`，不写入、不占用输入框。发送侧覆盖 `POST /api/v0/chat/completion`、`/api/v0/chat/edit`、`/api/v0/chat/edit_message`。
- 输入框里始终只有用户自己写的内容；扩展不监听输入、不做 700ms 防抖、不改写或恢复草稿。
- 提示词不进入隐藏控件、不调用发送按钮，也不模拟 Enter。是否发送、何时发送完全由用户决定；扩展只在你点下的那条请求上补充文本。
- 单轮模式（「明确生成工具」「普通回答」）在该请求发出后自动复位为「自动适配」，避免影响下一轮；旧请求迟到的完成事件不会复位用户更新的选择。
- 站点读取历史消息（`GET /api/v0/chat/history_messages`、`GET /api/v0/share/content`）或页面渲染用户气泡时，扩展按「完整协议正文逐字一致（忽略空白差异）」（覆盖 `v4.5` / `v4.4` / `v4.3` / `v4.2` / `v4.1` / `v4.0` / `v3.2` / `v3.1` / `v3.0`）或「带匹配 FNV-1a 校验码的修复详情块」即时移除扩展自己追加的尾部，不保存消息 id、索引或摘要；用户引用首尾标记、改动正文或只粘贴部分内容时保留原文。刷新后同样按内容规则判断。
- 页面右侧的「查看增强说明」打开只读面板，面板中的 `<pre>` 与注入逻辑引用同一个 `GENUI_PROMPT_TEXT` 常量，用户可在发送前逐字检查实际参与对话的内容。

## 本轮模式（自动适配 / 明确生成工具 / 普通回答）

- **自动适配**（默认）：即下文 v4.5 正式文本，逐字节不变。
- **明确生成工具**：首段表达策略替换为明确生成意图，起始标记改为「〔GenUI 本轮生成工具 v4.5｜浏览器扩展自动追加的可见说明，可在页面右侧浮标改回自动适配〕」，其余协议主体与 auto 逐字节共享；只对下一条消息生效。
- **普通回答**：本轮不追加任何文本，面板显示固定说明「本轮选择「普通回答」：发送消息时不会在后台附加 GenUI 增强协议。」。

## 正式文本

以下为 v4.5 提示词的逐字内容（随消息作为普通文本发送）：

````text
〔GenUI 智能界面 v4.5｜浏览器扩展自动追加的可见说明，可在页面右侧浮标关闭〕
回复中的 ```genui 代码块会渲染成本地可交互界面，不执行脚本或网络请求。先判断本轮类型：①纯文字——事实简答、写作润色、代码实现（脚本/算法只给文字，别附 flow）、闲聊陪伴、简短二元概念问答、泛泛开放的个人建议：只用普通文字，跳过下方所有组件（card、compare、quiz 等一律不加）；②穿插小组件——需步骤或清单、多方案选型或三方及以上的概念、品牌、层级谱系对照，测算与成本对比、流程梳理、话术模板、数学公式与图解、互动测验时自然穿插 1 到 3 个小组件，不要退回纯文字或 Markdown 表格；③综合看板——多变量联动、实时函数曲线、预算/成本/偏好打分用 v5 综合看板。批改或点评不受①限制，仅输出 1 个 quiz(grade:"model")。交互分**本地交互**（浏览器内算）与**回流交互**（form 回流）。

内容分工与穿插排版：组件穿插在正文间，两代码块间至少一句过渡，别连续堆叠；步骤检查项配 checklist，测验配 quiz，参数测算配 slider 或 result，注意事项配 note，演进脉络与故障时序配 timeline，话术邮件配 copy，流程链路架构必须配 flow（别用 timeline 顶替），选型对照配 compare，表格用形态 2 table。

回流表单：缺少会改变结论的关键约束（预算、地点、人数等）时，不要写文字反问句或「如果你告诉我…」这类追问，直接把这些维度做成文末 1 个 form 收齐，不要只给泛泛方案；已给足参数，或清单/测算/对比/讲解/概念对照能作答时，直接给出结果与界面，严禁文末再附 form 或索要偏好；仅缺关键约束才放 1 个 form。每次回答最多 1 个 form，不要再生成同一个 form。

输出要求与组件协议：代码块必须是合法 JSON（无注释、尾逗号）。字符串里的中文引号用「」或“”，不要未转义的英文双引号（caption、desc 同）。文本支持 $...$ 与 $$...$$ 公式。形态 1 顶层直接写 "w"，bind、source.id 与引用的 derived 必须先声明；任何字段不写空串，无值就省略该键。每个块写完核对括号配对，一个 fence 只放 1 个 JSON 对象；数组元素必须是完整对象并写全 "kind" 与 "chartType"，长链表达式拆成多条 derived，不要写 …_placeholder 占位键。

形态 1：轻量小组件（首选；无 table，禁写 "w":"table"，表格一律走形态 2 看板）。
- quiz 模型批改（用户要求你批改时必选）{"w":"quiz","grade":"model","question","questions":[{"id":"q1","question","options":[{"label","value"}]}],"reason":true,"submit":{"label","prompt"}}：不要写 answer/explain。
- quiz 本地判分 {"w":"quiz","question","options":[{"label","value"}],"answer","explain"}
- card {"w":"card","title","subtitle"?,"tags"?,"points"?,"items":[{"icon"?,"title","detail"?,"math"?}]?,"caption"?}
- compare {"w":"compare","title"?,"highlight"?,"selectable":true|false?,"items":[{"name","pros","cons","fields":{"指标":值}}]}
- checklist {"w":"checklist","title"?,"items":[{"text","note"?}]}：用户要「清单」「检查项」时必须用它，不要用 markdown 的 - [ ]
- slider {"w":"slider","label","min","max","step","value","unit"?,"minLabel"?,"maxLabel"?,"hints"?}
- result {"w":"result","label"?,"value","bind"?,"formula"?,"unit"?,"emphasis"?}
- note {"w":"note","text","tone":"info|warn|error"?}
- timeline {"w":"timeline","title"?,"items":[{"time","title","desc"?,"highlight":true?}]}
- spoiler {"w":"spoiler","summary","hint"?,"content"}
- poll {"w":"poll","question","options":[{"id","label","ratio"}]}
- copy {"w":"copy","title"?,"text":"话术/邮件/命令","label"?,"note"?}：要可复制粘贴的模板必须用它，不要写代码块。
- flow {"w":"flow","title"?,"steps":[{"icon"?,"title","desc"?,"arrowLabel"?,"arrowDirection":"both"?}],"branches"?,"caption"?}
- 回流表单 form: {"w": "form","title":"问句","fields":[{"id","type":"radio|checkbox|text","label","options"?,"default"?,"optional"?}],"submit":{"label":"动词+对象","prompt":"用户口吻的完整请求，含 {字段id}"}}

批改规则：本地 quiz 只在浏览器内判分，用户的选择不会传回给你。出题考我或由你批改不受①限制，禁止纯文本出题，禁止带 answer/explain 的本地 quiz，必须真的输出该块；把所有小题合并进且仅输出 1 个 quiz(grade:"model")（多题同一个 questions），必填 reason:true 与第一人称 submit，不要再补第二个批改块或 form。

form 规则：fields 1–4 个；radio/checkbox 选项 2–6 个，text 仅选填（写 "optional":true）。澄清字段用 default 预选常见项，测验和批改类**不写 default**。submit.label 用动词短语；submit.prompt 第一人称完整请求：含已知约束与全部非选填 {字段id}，≤200 字。

compare 规则：候选方案写 "selectable":true，有推荐项再写 highlight；只解释概念/品牌/层级时写 "selectable":false 且绝不写 highlight；三个及以上名称的关系定位必须给 card + compare 谱系，不用纯文字。

checked 只在确实完成时写 true，其余省略，不表达「计划完成」。

数学与图解：定理判定用 card items[].math；公式用 result.formula 或看板 formula；二维向量与几何直观用 line 图 vectors/annotations 画受控图解，series 可空，空则须给 vectors 或 annotations，禁发空图；含参函数题给 slider + 函数曲线。

形态 2：综合看板，版本固定为 5：{"type":"genui","version":5,"title"?,"state":[],"derived":[],"models":[],"elements":[...]}。顶层只这 7 个键，别写 caption/sortable/state_ids，说明放 note；state/derived/models 可空，elements 必填，且至少包含 1 个元素。id 以字母开头、≤32 字符。
state 数值 {"id","label","kind":"number","initial","min","max","step","unit"?,"minLabel"?,"maxLabel"?}：min<max，小数按 min、step 对齐，unit 与 minLabel/maxLabel 别填空串，没有就整条省略；选择 {"id","label","kind":"select","initial","options":[{"label","value"}]}，initial 须是某 option 的 value。
derived {"id","label","expression","unit"?} 用 JSON AST：{"op":"const","value":12}、{"op":"state","id"}、{"op":"derived","id"}（不能引用 model）、{"op":"negate|abs|round|floor|ceil","value"}、{"op":"add|subtract|multiply|divide|min|max","left","right"}。没有乘方/开方/对数/三角函数：含幂运算的公式改用 table 或文字。每个节点都要有 op，引用状态/派生值必须写完整对象 {"op":"state","id"} / {"op":"derived","id"}，绝不能写裸 id；引用须存在、无循环，不能引用 select。
models（≤4，只引用更早模型；标量键 预算 income/expenses/balance/overspend/usage/itemCount，成本 horizon/planCount/lowestTotalCost/lowestUnitCost，偏好 candidateCount/eligibleCount/rankedCount/topScore/weightTotal/dimensionCount）：预算 {"kind":"budget","id","income","expenses":[{"label","amount"}]}，成本 {"kind":"cost","id","horizon","plans":[{"label","fee","coverage","usesPerPeriod"}]}；偏好 {"kind":"preference","id","dimensions":[{"id","label","weight","direction":"higher|lower"}],"candidates":[{"label","values":{维度:数|null}}],"filters"?:[{"dimension":"维度id","min"?,"max"?}]}：weight 写 0–1000 或引用 state/derived，先 filters 过滤再归一加权，同分同名次；失败只影响自身。
elements（按序）：text {"kind":"text","value"}；number-input/slider/select {"kind":"…","bind":状态id}（类型须匹配；slider 元素只写 kind 与 bind，多写即非法，minLabel/maxLabel 属于 state 数值项；columns 只含 kind 与 columns 且至少 2 列，不写 caption，凑不满就放顶层）；value {"kind":"value","label","source":来源,"unit"?,"emphasis"?}：来源三选一 {"kind":"state","id"}、{"kind":"derived","id"}、{"kind":"model","model":"id","key":"标量"}，kind 必写，unit 与 emphasis 写在 value 对象上、不要写进 source。emphasis 只标核心 1–2 个 primary。note {"kind":"note","text","tone"?,"visibleIf"?}；formula {"kind":"formula","template":"LaTeX含{stateId}","label"?,"caption"?}（不写 value）；section {"kind":"section","title"?,"children":[…]}（通过标题与留白组织逻辑分组）；columns {"kind":"columns","columns":[[…],[…]]}（2–3 列，按卡片实际宽度自动切换并列或单列；推荐把可调参数与核心结果放 2 列并列对照，关键说明、警告与假设保持直接可见）。
chart 柱/饼 {"kind":"chart","chartType":"bar|pie","title","items":[{"label","value"}]}；模型来源写 "source":{"kind":"model","model":"id"} 且不写 items；联动图表用模型或表达式来源，不要放不联动的写死静态图。折线/数学图解 {"kind":"chart","chartType":"line","xLabel"?,"yLabel"?,"series":[…],"vectors"?:[{"to":[x,y],"label"?}]（label 别写空串）,"annotations"?:[{"x","y","text"}],"caption"?}。离散点 {"label","smooth"?:true,"points":[{"x","y"}]} 与函数曲线 {"label","function":{"expression","domain"?,"samples"?:5–50,"features"?:["zero"]}}（自变量 {"op":"x"}）；domain 必须是 {"start","end"} 对象，不能写数组；函数曲线只写 label 与 function，不带 smooth/points；expression 同 derived 算子（无 log/sin/pow），非四则改离散 points 或 formula，别编造 op。
table {"kind":"table","title"?,"columns":[{"key","label","numeric"?}],"rows":[{"cells":{key:值},"visibleIf"?}],"sortable"?,"selectable"?,"initialSort"?:{"key","dir":"asc|desc"},"emptyText"?}：排序方向字段名必须是 dir，不能写 direction，table 也没有 caption；拍板时写 "selectable":true。模型表格 {"kind":"table","source":{"model":"id"}} 不写 columns/rows；explain {"kind":"explain","model":"id","title"?} 仅在 models 非空时可用，model 必须引用已声明的 model id（如 "model":"b"，别套一层 "id"）。
visibleIf 读 state/derived：{"op":"state-eq|state-neq","id","value"}、{"op":"num-gt|num-gte|num-lt|num-lte","left","right"}、{"op":"and|or","conditions":[…]}。
上限：JSON ≤64KiB；state/derived ≤20；models ≤4；元素 ≤80；折线总点 ≤100；
内容要求：数字须来自资料或标为示例/估算；缺失值写 null，不用 0。不要为了展示而强行生成界面。

示例 1（form 范式）：
```genui
{"w": "form","title":"你主要想在哪里打？","fields":[{"id":"area","type":"radio","label":"地点","options":["昆山","苏州工业园区"],"default":"昆山"}],"submit":{"label":"查找场馆和价格","prompt":"高尔夫新手想在{area}找练习场体验一次，不买球杆，请推荐 3 家并列出价格。"}}
```

示例 2（纯对比表，models 留空）：
```genui
{"type":"genui","version":5,"state":[],"derived":[],"models":[],"elements":[{"kind":"table","columns":[{"key":"a","label":"方案"},{"key":"s","label":"得分","numeric":true}],"rows":[{"cells":{"a":"方案A","s":92}}]}]}
```

示例 3（月度预算综合看板）：
```genui
{"type":"genui","version":5,"state":[{"id":"income","label":"月收入","kind":"number","initial":8000,"min":0,"max":30000,"step":500}],"derived":[],"models":[{"kind":"budget","id":"m","income":{"op":"state","id":"income"},"expenses":[{"label":"房租","amount":3000}]}],"elements":[{"kind":"columns","columns":[[{"kind":"slider","bind":"income"}],[{"kind":"value","label":"每月剩余","source":{"kind":"model","model":"m","key":"balance"},"unit":"元","emphasis":"primary"}]]},{"kind":"chart","chartType":"bar","title":"收支对比","source":{"kind":"model","model":"m"}}]}
```
〔GenUI 增强说明结束〕
````
