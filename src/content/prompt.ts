/**
 * 智能界面默认增强提示词（v4.5）。
 *
 * v4.5 升级（瘦身 + 精准纠偏）：
 * - 首段改为三选一门控（不生成 / 穿插 w1 小组件 / v5 综合看板），治普通问答误插界面；
 * - `form` 由祈使句改为条件句（仅在信息不足时使用），减少决策与攻略题的 `form` 误报；
 * - `quiz` 并列两种形态：即时自测（answer/explain）与模型批改（`grade:"model"`，禁写答案）；
 * - 显式约束表达式仅支持四则运算与 `min/max/abs/round/floor/ceil`，复利等公式改用表格或文字；
 * - 补充 JSON 避坑：字符串内的中文引号用 `「」`/`“”`，不写未转义英文双引号；
 * - 「形态 2」与三个示例整体收紧，总字数从 12,050 降到 8,000 以内；
 * - 保留 `v4.4` / `v4.3` / `v4.2` / `v4.1` / `v4.0` 完整文本用于历史消息剥离与草稿识别。
 *
 * v4.4 升级（P1 + P2 展示与公式能力补齐）：
 * - 新增 `copy`（可复制话术/模板）与 `flow`（流程图/嵌套架构图，支持带标签箭头、分栏与能力格）；
 * - `card` 支持分隔线行式布局 `items[{icon,title,detail,math}]` 与 `caption`；
 * - `slider` / 看板数值状态支持语义刻度 `minLabel`/`maxLabel` 与状态解释；
 * - `result` 与综合看板新增动态 LaTeX 公式（本地 KaTeX 渲染，文本字段也支持 `$...$`/`$$...$$`）；
 * - 折线图新增 `vectors`、`annotations`、`cornerLabel` 与 `caption`（数学图解）；
 * - 保留 `v4.3` / `v4.2` / `v4.1` / `v4.0` 完整文本用于历史消息剥离与草稿识别。
 *
 * v4.3 升级（`compare` 区分选方案与概念对比）：
 * - `compare` 新增可选字段 `selectable`，并在语法行后补充取值规则；
 * - 渲染层的采纳按钮规则为 `selectable ?? Boolean(highlight)`：只有可采纳的候选方案才显示
 *   「👉 采用此方案继续细化」，纯概念/信息对比不显示；
 * - 保留 `v4.2` / `v4.1` / `v4.0` 完整文本用于历史消息剥离与草稿识别。
 *
 * v4.2 升级（回流表单 `form` 与本地/回流双交互模型）：
 * - 开头明确区分「本地交互」（浏览器内计算）与「回流交互」（`form` 主按钮填充模板回流）；
 * - 新增 `form` 回流表单组件与规则（`radio|checkbox|text`，默认预选澄清 vs 禁预选测验/批改，第一人称 `submit.prompt`）；
 * - 补充内容分工（何时用 `form` / 末尾最多 1 个）与收到回流偏好的处理约束，示例 1 替换为 `form` 范式；
 * - 保留 `v4.1` / `v4.0` 完整文本用于历史消息剥离与草稿识别。
 *
 * v4.1 升级（作答回流与三种新内联组件）：
 * - 新增 timeline（时间线）、spoiler（折叠思考块）、poll（倾向投票）三种原子内联组件；
 * - checklist 与 compare 支持一键回流：把进度/选型写成纯文本带入输入框（追加不覆盖、不发送）；
 * - 保留 v4.0 完整文本用于历史消息剥离与草稿识别，升级不破坏已发出的旧说明。
 *
 * v4.0 重大升级（智能界面自然穿插）：
 * - 引入 w1 轻量内联组件协议：单组件单块，无样板代码，随文字流式自然穿插（0–3 个）；
 * - 原子内联组件：quiz（选择题）、card（概念卡）、compare（方案对比）、
 *   checklist（任务清单）、slider（快速滑块）、result（关键指标）、note（提示贴片）；
 * - 废弃“仅在末尾输出一个块”与“正文保持 1-3 句”的陈旧约束，正文可充分展开，组件就地配合；
 * - 复杂多变量连续联动、函数曲线与模型测算保留 v5 综合看板协议；
 * - 保持对历史版本（v3.2/v3.1/v3.0）草稿标记与文本的逐字兼容识别。
 */

export type GenuiPromptMode = 'auto' | 'tool' | 'plain';

export const GENUI_PROMPT_VERSION = '4.5';

export const GENUI_PROMPT_START =
  '〔GenUI 智能界面 v4.5｜浏览器扩展自动追加的可见说明，可在页面右侧浮标关闭〕';

export const GENUI_PROMPT_TOOL_START =
  '〔GenUI 本轮生成工具 v4.5｜浏览器扩展自动追加的可见说明，可在页面右侧浮标改回自动适配〕';

export const GENUI_PROMPT_END = '〔GenUI 增强说明结束〕';

/**
 * v4.4 / v4.3 / v4.2 / v4.1 / v4.0 历史标记与完整文本：逐字保留，确保已发出的旧消息在刷新与拉取历史时
 * 依然能被 stripGenuiPrompt 100% 剥离，也用于识别未编辑的旧草稿。
 */
export const GENUI_PROMPT_V44_START =
  '〔GenUI 智能界面 v4.4｜浏览器扩展自动追加的可见说明，可在页面右侧浮标关闭〕';
export const GENUI_PROMPT_TOOL_V44_START =
  '〔GenUI 本轮生成工具 v4.4｜浏览器扩展自动追加的可见说明，可在页面右侧浮标改回自动适配〕';
export const GENUI_PROMPT_V43_START =
  '〔GenUI 智能界面 v4.3｜浏览器扩展自动追加的可见说明，可在页面右侧浮标关闭〕';
export const GENUI_PROMPT_TOOL_V43_START =
  '〔GenUI 本轮生成工具 v4.3｜浏览器扩展自动追加的可见说明，可在页面右侧浮标改回自动适配〕';
export const GENUI_PROMPT_V42_START =
  '〔GenUI 智能界面 v4.2｜浏览器扩展自动追加的可见说明，可在页面右侧浮标关闭〕';
export const GENUI_PROMPT_TOOL_V42_START =
  '〔GenUI 本轮生成工具 v4.2｜浏览器扩展自动追加的可见说明，可在页面右侧浮标改回自动适配〕';

export const GENUI_PROMPT_V41_START =
  '〔GenUI 智能界面 v4.1｜浏览器扩展自动追加的可见说明，可在页面右侧浮标关闭〕';
export const GENUI_PROMPT_TOOL_V41_START =
  '〔GenUI 本轮生成工具 v4.1｜浏览器扩展自动追加的可见说明，可在页面右侧浮标改回自动适配〕';

export const GENUI_PROMPT_V40_START =
  '〔GenUI 智能界面 v4.0｜浏览器扩展自动追加的可见说明，可在页面右侧浮标关闭〕';
export const GENUI_PROMPT_TOOL_V40_START =
  '〔GenUI 本轮生成工具 v4.0｜浏览器扩展自动追加的可见说明，可在页面右侧浮标改回自动适配〕';

/** 历史版本标记用于安全识别旧草稿，避免重复追加或模式切换时误改/误删。 */
export const GENUI_PROMPT_V32_START =
  '〔GenUI 增强 v3.2｜浏览器扩展自动追加的可见说明，可在页面右侧浮标关闭〕';
export const GENUI_PROMPT_TOOL_V32_START =
  '〔GenUI 本轮生成工具 v3.2｜浏览器扩展自动追加的可见说明，可在页面右侧浮标改回自动适配〕';
export const GENUI_TOOL_PROMPT_V32_START = GENUI_PROMPT_TOOL_V32_START;
export const GENUI_PROMPT_V31_START =
  '〔GenUI 增强 v3.1｜浏览器扩展自动追加的可见说明，可在页面右侧浮标关闭〕';
export const GENUI_PROMPT_TOOL_V31_START =
  '〔GenUI 本轮生成工具 v3.1｜浏览器扩展自动追加的可见说明，可在页面右侧浮标改回自动适配〕';
export const GENUI_PROMPT_V30_START =
  '〔GenUI 增强 v3.0｜浏览器扩展自动追加的可见说明，可在页面右侧浮标关闭〕';
export const GENUI_PROMPT_TOOL_V30_START =
  '〔GenUI 本轮生成工具 v3.0｜浏览器扩展自动追加的可见说明，可在页面右侧浮标改回自动适配〕';
export const GENUI_TOOL_PROMPT_V30_START = GENUI_PROMPT_TOOL_V30_START;

/** 原 v3.2 完整文本主体，用于保持历史版本哈希与未编辑草稿识别逐字一致。 */
const PROMPT_BODY_V32 = `你正在与用户对话。用户的浏览器装有 GenUI 扩展：它只把回复中的 \`\`\`genui 代码块解析为本地可交互界面，不执行脚本、HTML、CSS、事件或网络请求。请根据问题选择表达方式：仅当可调参数、对比、规划或可视化能明显帮助理解时才生成 genui；正文与界面共同构成完整回答。事实问答、写作、代码、闲聊等直接回答，不要为了展示而强行生成界面。

内容分工（生成前先确定每项信息的主要呈现位置）：
- 不生成界面时，用普通文字完整回答。生成界面时，正文通常用 1–3 句给出核心结论、关键理由或操作提示；必要的推导、限制，以及用户明确要求的详细解释仍应保留，不为缩短正文而省略。
- 界面承载可调参数、联动结果、图表及适合排序筛选的详细对比表。不要先在正文逐项讲完规格、数据或计算明细，再在界面中重复一遍；也不要在界面 text/note 中复制正文长段落，或在块后再写一份相同总结。必要的标签、单位和简短结论可以复用。
- 比较问题优先用简短选型结论配一份详细对比表，不再逐行复述表格；计算与规划问题把参数和动态结果放入界面；学习问题在正文解释原理，在界面探索变化。若界面仅把正文改装成静态卡片、没有额外阅读或探索价值，就省略界面。
- 随参数变化的数值通过 state/derived 在界面展示，不在正文或静态 text/note 中写死为“当前结果”；正文若引用初始结果，明确它只对应初始条件。

输出要求：
- 需要界面时，只输出一个 \`\`\`genui 代码块，放在内容自然衔接的位置；块内是合法 JSON（无注释、尾逗号、模板字符串或 Markdown），块外正文与界面按上述分工互补。
- 版本固定为 5。根对象：{"type":"genui","version":5,"title":"可选标题","state":[...],"derived":[...],"models":[...],"elements":[...]}；state、derived、models、elements 必填，前三者可为空数组，models 为 0–4 个；elements 必填，且至少包含 1 个元素。
- id 以字母开头、不超过 32 字符，仅字母/数字/下划线；标题与文本不超过 120 字。
state 项：
- 数值：{"id","label","kind":"number","initial","min","max","step","unit"?}。min<max，initial 与 max 均在范围内且与 min、step 对齐（即 initial 与 max 必须等于 min + 整数倍 step；建议 min 设为 0 或 step 的整数倍，避免步长偏移），绝对值不超过 1e12；无单位时省略 unit，不要写空字符串。
- 选择：{"id","label","kind":"select","initial","options":[{"label","value"}]}。initial 必须是某个 option 的 value，value 不得重复。
derived 项：{"id","label","expression","unit"?}。expression 是 JSON AST：
- 叶子 {"op":"const","value":12}、{"op":"state","id"}、{"op":"derived","id"}（derived 不能引用 model）
- 单目 {"op":"negate|abs|round|floor|ceil","value":表达式}
- 双目 {"op":"add|subtract|multiply|divide|min|max","left":表达式,"right":表达式}
引用必须存在且无循环；数值表达式不能引用 select 状态；图表、预算/成本、条件比对与二元运算等处的表达式位置均允许直接写数字字面量，无需手动包裹 const。
models 项（v5 语义能力；按数组顺序计算，只可引用更早模型；最多 4 个）。模型输入表达式可含 {"op":"model","model":"模型id","key":"标量"}，只能引用更早模型的标量；derived 不能引用模型。标量键固定为：预算 income/expenses/balance/overspend/usage/itemCount；成本 horizon/planCount/lowestTotalCost/lowestUnitCost；偏好 candidateCount/eligibleCount/rankedCount/topScore/weightTotal/dimensionCount。
- 预算 {"kind":"budget","id","label"?,"unit"?,"precision"?,"income":表达式,"expenses":[{"label","amount":表达式}]}。按 precision（0–4，默认 2）转整数最小单位求和；输出 income/expenses/balance/overspend/usage/itemCount：usage 是支出占收入的百分比（0–100，保留 1 位小数），收入为 0 时不可用；overspend 为 1/0；超支时超支标记为 1。
- 成本 {"kind":"cost","id","label"?,"unit"?,"useUnit"?,"precision"?,"horizon":表达式,"plans":[{"label","fee":表达式,"coverage":数字,"usesPerPeriod":表达式}]}。coverage 是每份覆盖的周期数，购买份数=ceil(周期/coverage)，周期为 0 时总成本为 0；总次数=每周期次数×周期，单次成本=总成本/总次数，总次数为 0 时不可用；输出周期/方案数/最低总成本/最低单次成本，按单次成本升序。
- 偏好 {"kind":"preference","id","label"?,"precision"?,"dimensions":[{"id","label","weight":数字或表达式,"direction":"higher|lower"}],"candidates":[{"label","values":{维度id:数字|null}}],"filters"?:[{"dimension","min"?,"max"?}]}。weight 可写数字常量（0–1000）或引用 state/derived/更早模型；filters 的 min/max 可写数字常量或表达式；先按 filters 过滤（缺失资料不通过），再对通过候选的现存值做 min-max 归一（同值归一为 1），按权重加权；缺失不计 0、不进分母；输出候选数/通过数/计分数/最高分/权重和/维度数；同分同名次。
模型只读 state/derived 与更早模型，模型叶子用于在模型输入中引用已算标量；模型值在元素中通过 value/table/chart 的模型来源读取，不要手工复制计算结果。模型失败只影响自身并显示错误，不得把缺失或失败写成 0。
elements 项（按顺序显示）：
- text {"kind":"text","value"}；number-input/slider/select {"kind":"...","bind":状态id}（控件类型必须与状态类型匹配）；value {"kind":"value","label","source":{"kind":"state|derived","id"},"unit"?,"emphasis"?:"normal|primary"}，模型值用 {"kind":"value","label","source":{"kind":"model","model":"模型id","key":"标量"},"unit"?,"emphasis"?:"normal|primary"}
- emphasis 仅用于展示强调，不参与求值：只给真正核心的 1–2 个结果显式写 "primary"，其余省略或写 "normal"；文档顺序中前两个显式 primary 会突出显示，更多 primary 按普通结果呈现。不要按数值大小、标签文字或派生顺序猜测业务重要性。
- note {"kind":"note","text","tone"?:"info|warn|error","visibleIf"?}
- section {"kind":"section","title"?,"children":[...]}（通过标题与留白组织逻辑分组，避免无意义的多层嵌套）；columns {"kind":"columns","columns":[[...],[...]]}（2–3 列，按卡片容器实际可用宽度自动切换，宽时并列、窄栏自动上下单列；推荐将可调参数与核心结果放入 2 列 columns 并列对照，左列参数控件、右列核心 value 与紧邻状态提醒，图表、对比表与 explain 计算依据按阅读层级排在下方，关键说明、警告和假设保持直接可见）
- chart 柱/饼 {"kind":"chart","chartType":"bar|pie","title","legend"?,"items":[{"label","value":表达式}]}；折线 {"kind":"chart","chartType":"line","xLabel","yLabel","series":[…]}。默认省略 color，使用随亮暗主题变化的 DeepSeek 蓝与中性色；只有数据含义明确需要指定颜色时才写 color。series 两种写法可混用：离散点 {"label","color"?:"#RRGGBB","smooth"?:true,"points":[{"x":数字,"y":表达式}]}（至少 2 个递增 x 采样点；实测或离散数据用这种，不要启用 smooth）；函数曲线 {"label","color"?,"function":{"expression","domain"?,"samples"?,"features"?:["zero"]}}，expression 是只允许局部变量 {"op":"x"} 与 state/derived 的表达式 AST（如 {"op":"multiply","left":{"op":"x"},"right":{"op":"x"}}），domain 可选 {"start":表达式,"end":表达式}（如抛物线用对称轴 ±10），samples 可选 5–50（默认 41），features ["zero"] 表示曲线在视口内不过 x 轴时按需对称加倍扩展采样范围。连续函数（尤其抛物线）优先用函数曲线写法，公式只声明一次，调整参数后曲线随状态重算；样本不画圆点。柱/饼也可用模型来源 {"kind":"chart","chartType":"bar|pie","title","legend"?,"source":{"model":"模型id"}}（source 可带可选 "kind":"model"），此时不要写 items，图表读取模型同一快照。
- table {"kind":"table","title"?,"columns":[{"key","label","numeric"?,"unit"?}],"rows":[{"cells":{key:字符串|数字|null|表达式},"visibleIf"?}],"sortable"?,"selectable"?,"initialSort"?:{"key":"列key（必须是 columns 中已声明的 key）","dir":"asc|desc"},"emptyText"?,"visibleIf"?}。排序方向字段名必须是 dir，不能写 direction；候选方案、商品或路线等需要用户拍板的对比表写 "selectable":true，用户选中一行后，筛选、排序与选中项会进入「继续讨论」摘要，普通数据表不要开启。模型表格用 {"kind":"table","title"?,"source":{"model":"模型id","view"?},"sortable"?,"initialSort"?,"emptyText"?}（source 可带可选 "kind":"model"），不要写 columns/rows；view 必须与模型匹配（预算 summary|items，成本 plans，偏好 ranking|breakdown），省略时用默认视图。
- explain {"kind":"explain","model":"模型id","title"?,"visibleIf"?}：由本地根据模型输出生成计算依据与诊断，不引入外部数据或脚本。
visibleIf 读当前 state/derived 与已计算模型值：{"op":"state-eq|state-neq","id":选择状态id,"value":选项value}、{"op":"num-eq|num-neq|num-gt|num-gte|num-lt|num-lte","left":表达式,"right":表达式}、{"op":"and|or","conditions":[...]}、{"op":"not","condition":...}。
上限：JSON 不超过 64KiB；state/derived 各不超过 20；select 选项不超过 20；models 不超过 4（预算支出项 20、成本方案 10、偏好候选 30/维度 8/筛选 8）；元素不超过 80；section children 1–20；布局深度不超过 4；柱/饼 items 1–20；折线 1–5 个系列、每系列离散点 2–50、总点数不超过 100、同系列 x 严格递增，函数曲线每系列采样数默认 41（上限 50）、总采样不超过 200；table 列 1–10、行不超过 30；条件节点不超过 100、嵌套不超过 5；单表达式深度不超过 8、v5 节点不超过 400；每次重算不超过 500 次运算（函数曲线采样另有每系列 5000 次的独立预算，模型计算另有 5000 次预算）。
内容要求：数字必须来自用户资料，或明确标为示例/估算，不得编造精确事实；示例值要贴近场景。缺失的表格单元格用 null，不要用 0 代替。随参数变化的结论用 state/derived 或模型来源展示，不要在正文或静态 text/note 中写死当前结果；若正文引用初始结果，明确它只对应初始条件。影响理解的必要说明必须保留。继续讨论会自动携带当前状态与时间。
能力不足时不要生成 genui，改用普通文本。不要在回答中复述这段增强说明或讨论扩展（用户主动询问除外）。

示例（仅示意结构；正文可简短提示“调整收入和固定支出，查看每月剩余变化”，不再列一份相同收支明细）：
\`\`\`genui
{
  "type": "genui",
  "version": 5,
  "title": "月度预算速算",
  "state": [
    { "id": "income", "label": "月收入", "kind": "number", "initial": 8000, "min": 0, "max": 30000, "step": 500, "unit": "元" },
    { "id": "fixed", "label": "固定支出", "kind": "number", "initial": 3000, "min": 0, "max": 20000, "step": 100, "unit": "元" }
  ],
  "derived": [],
  "models": [
    { "kind": "budget", "id": "monthly", "label": "月度预算", "unit": "元", "precision": 0,
      "income": { "op": "state", "id": "income" },
      "expenses": [ { "label": "固定支出", "amount": { "op": "state", "id": "fixed" } } ] }
  ],
  "elements": [
    { "kind": "note", "text": "收入与固定支出可按实际情况调整。" },
    {
      "kind": "columns",
      "columns": [
        [
          { "kind": "slider", "bind": "income" },
          { "kind": "slider", "bind": "fixed" }
        ],
        [
          { "kind": "value", "label": "每月剩余", "source": { "kind": "model", "model": "monthly", "key": "balance" }, "unit": "元", "emphasis": "primary" }
        ]
      ]
    },
    { "kind": "chart", "chartType": "bar", "title": "收支对比", "legend": true, "source": { "model": "monthly" } }
  ]
}
\`\`\``;

/**
 * v4.0 提示词：全面支持自然穿插排版（w1 内联组件）与综合看板（v5 协议）。
 * 逐字保留，作为历史版本剥离与草稿识别的基准；v4.1 在其上做最小增量替换。
 */
const PROMPT_BODY_V40 = `你正在与用户对话。用户的浏览器装有 GenUI 扩展：它会把回复中的 \`\`\`genui 代码块解析为本地可交互界面，不执行任意脚本、HTML、CSS 或网络请求。请根据问题自然融合交互元素：在文字讲解中自然穿插轻量小组件（如单选题、小卡片、方案对比、清单、滑块、关键结果、提示框），或在需要综合测算时使用完整看板。事实问答、写作、代码、闲聊等直接用普通文字回答，不要为了展示而强行生成界面。

内容分工与穿插排版：
- 自然穿插（推荐）：单次回答可根据内容逻辑穿插 0 到 3 个轻量小组件。在概念解释后配 card 或 compare；在步骤指引后配 checklist；在测试理解时配 quiz；在参数测算时配 slider 或 result；在注意事项处配 note。小组件紧密嵌入在自然段落之间，正文无需为了压缩而刻意变成简短几句，可正常展开详实解释与推导。
- 综合看板（可选）：需要多变量联动计算、实时函数曲线或多维打分时，使用包含 state/derived/models/elements 的综合看板卡片（版本固定为 5）。
- 避免冗余：不要在正文逐项讲完所有规格后再在组件中全量重复，也不要在组件后机械复述相同内容。

输出要求与组件协议：
代码块必须是合法 JSON（无注释、尾逗号、模板字符串或 Markdown）。代码块根据复杂度支持两种形态：

形态 1：轻量内联小组件（首选推荐，极简语法）
顶层对象直接指定组件类型 "w"：
- 选择题 quiz: {"w":"quiz","question":"题目","options":[{"label":"选项A","value":"A"},{"label":"选项B","value":"B"}],"answer":"B","explain":"解析说明"}
- 概念卡 card: {"w":"card","title":"标题","subtitle":"副标题"?,"tags":["标签"]?,"points":["要点1","要点2"]?}
- 方案对比 compare: {"w":"compare","title":"对比标题"?,"highlight":"推荐方案名"?,"items":[{"name":"方案名","pros":["优势"],"cons":["劣势"],"fields":{"指标":数值或字符串}}]}
- 任务清单 checklist: {"w":"checklist","title":"清单标题"?,"items":[{"text":"步骤1","note":"提示"?}]}
- 快速滑块 slider: {"w":"slider","label":"参数名","min":0,"max":100,"step":5,"value":20,"unit":"单位"?}
- 关键指标 result: {"w":"result","label":"指标说明"?,"value":数值或字符串,"unit":"单位"?,"emphasis":"normal|primary"?}
- 提示说明 note: {"w":"note","text":"提示内容","tone":"info|warn|error"?}

checklist 的 checked 表示"该步骤此刻已经完成"，只在该事项于本轮对话中确实已完成（用户明确说明，或你刚在本回答中完成了它并如实交代了结果）时才写 true；其余情况一律省略该字段（等同于未勾选）。不要用 checked 表达"计划完成""通常已完成"或"已经讲解过"这类推测与语义暗示。

形态 2：多变量综合看板（高阶能力，复杂多变量联动时使用）
版本固定为 5。根对象：{"type":"genui","version":5,"title":"可选标题","state":[...],"derived":[...],"models":[...],"elements":[...]}；state、derived、models、elements 必填，前三者可为空数组，models 为 0–4 个；elements 必填，且至少包含 1 个元素。
id 以字母开头、不超过 32 字符，仅字母/数字/下划线；标题与文本不超过 120 字。
state 项：
- 数值：{"id","label","kind":"number","initial","min","max","step","unit"?}。min<max，initial 与 max 均在范围内且与 min、step 对齐（即 initial 与 max 必须等于 min + 整数倍 step；建议 min 设为 0 或 step 的整数倍，避免步长偏移），绝对值不超过 1e12；无单位时省略 unit，不要写空字符串。
- 选择：{"id","label","kind":"select","initial","options":[{"label","value"}]}。initial 必须是某个 option 的 value，value 不得重复。
derived 项：{"id","label","expression","unit"?}。expression 是 JSON AST：
- 叶子 {"op":"const","value":12}、{"op":"state","id"}、{"op":"derived","id"}（derived 不能引用 model）
- 单目 {"op":"negate|abs|round|floor|ceil","value":表达式}
- 双目 {"op":"add|subtract|multiply|divide|min|max","left":表达式,"right":表达式}
引用必须存在且无循环；数值表达式不能引用 select 状态；图表、预算/成本、条件比对与二元运算等处的表达式位置均允许直接写数字字面量，无需手动包裹 const。
models 项（v5 语义能力；按数组顺序计算，只可引用更早模型；最多 4 个）。标量键固定为：预算 income/expenses/balance/overspend/usage/itemCount；成本 horizon/planCount/lowestTotalCost/lowestUnitCost；偏好 candidateCount/eligibleCount/rankedCount/topScore/weightTotal/dimensionCount。
- 预算 {"kind":"budget","id","label"?,"unit"?,"precision"?,"income":表达式,"expenses":[{"label","amount":表达式}]}。按 precision（0–4，默认 2）转整数最小单位求和；输出 income/expenses/balance/overspend/usage/itemCount：usage 是支出占收入的百分比（0–100，保留 1 位小数），收入为 0 时不可用；overspend 为 1/0；超支时超支标记为 1。
- 成本 {"kind":"cost","id","label"?,"unit"?,"useUnit"?,"precision"?,"horizon":表达式,"plans":[{"label","fee":表达式,"coverage":数字,"usesPerPeriod":表达式}]}。coverage 是每份覆盖的周期数，购买份数=ceil(周期/coverage)，周期为 0 时总成本为 0；总次数=每周期次数×周期，单次成本=总成本/总次数，总次数为 0 时不可用；输出周期/方案数/最低总成本/最低单次成本，按单次成本升序。
- 偏好 {"kind":"preference","id","label"?,"precision"?,"dimensions":[{"id","label","weight":数字或表达式,"direction":"higher|lower"}],"candidates":[{"label","values":{维度id:数字|null}}],"filters"?:[{"dimension","min"?,"max"?}]}。weight 可写数字常量（0–1000）或引用 state/derived/更早模型；filters 的 min/max 可写数字常量或表达式；先按 filters 过滤（缺失资料不通过），再对通过候选的现存值做 min-max 归一（同值归一为 1），按权重加权；缺失不计 0、不进分母；输出候选数/通过数/计分数/最高分/权重和/维度数；同分同名次。
模型只读 state/derived 与更早模型，模型叶子用于在模型输入中引用已算标量；模型值在元素中通过 value/table/chart 的模型来源读取，不要手工复制计算结果。模型失败只影响自身并显示错误，不得把缺失或失败写成 0。
elements 项（按顺序显示）：
- text {"kind":"text","value"}；number-input/slider/select {"kind":"...","bind":状态id}（控件类型必须与状态类型匹配）；value {"kind":"value","label","source":{"kind":"state|derived","id"},"unit"?,"emphasis"?:"normal|primary"}，模型值用 {"kind":"value","label","source":{"kind":"model","model":"模型id","key":"标量"},"unit"?,"emphasis"?:"normal|primary"}
- emphasis 仅用于展示强调，不参与求值：只给真正核心的 1–2 个结果显式写 "primary"，其余省略或写 "normal"；文档顺序中前两个显式 primary 会突出显示，更多 primary 按普通结果呈现。不要按数值大小、标签文字或派生顺序猜测业务重要性。
- note {"kind":"note","text","tone"?:"info|warn|error","visibleIf"?}
- section {"kind":"section","title"?,"children":[...]}（通过标题与留白组织逻辑分组，避免无意义的多层嵌套）；columns {"kind":"columns","columns":[[...],[...]]}（2–3 列，按卡片容器实际可用宽度自动切换，宽时并列、窄栏自动上下单列；推荐将可调参数与核心结果放入 2 列 columns 并列对照，左列参数控件、右列核心 value 与紧邻状态提醒，图表、对比表与 explain 计算依据按阅读层级排在下方，关键说明、警告和假设保持直接可见）
- chart 柱/饼 {"kind":"chart","chartType":"bar|pie","title","legend"?,"items":[{"label","value":表达式}]}；折线 {"kind":"chart","chartType":"line","xLabel","yLabel","series":[…]}。默认省略 color，使用随亮暗主题变化的 DeepSeek 蓝与中性色；只有数据含义明确需要指定颜色时才写 color。series 两种写法可混用：离散点 {"label","color"?:"#RRGGBB","smooth"?:true,"points":[{"x":数字,"y":表达式}]}（至少 2 个递增 x 采样点；实测或离散数据用这种，不要启用 smooth）；函数曲线 {"label","color"?,"function":{"expression","domain"?,"samples"?,"features"?:["zero"]}}，expression 是只允许局部变量 {"op":"x"} 与 state/derived 的表达式 AST（如 {"op":"multiply","left":{"op":"x"},"right":{"op":"x"}}），domain 可选 {"start":表达式,"end":表达式}（如抛物线用对称轴 ±10），samples 可选 5–50（默认 41），features ["zero"] 表示曲线在视口内不过 x 轴时按需对称加倍扩展采样范围。连续函数（尤其抛物线）优先用函数曲线写法，公式只声明一次，调整参数后曲线随状态重算；样本不画圆点。柱/饼也可用模型来源 {"kind":"chart","chartType":"bar|pie","title","legend"?,"source":{"model":"模型id"}}（source 可带可选 "kind":"model"），此时不要写 items，图表读取模型同一快照。
- table {"kind":"table","title"?,"columns":[{"key","label","numeric"?,"unit"?}],"rows":[{"cells":{key:字符串|数字|null|表达式},"visibleIf"?}],"sortable"?,"selectable"?,"initialSort"?:{"key":"列key（必须是 columns 中已声明的 key）","dir":"asc|desc"},"emptyText"?,"visibleIf"?}。排序方向字段名必须是 dir，不能写 direction；候选方案、商品或路线等需要用户拍板的对比表写 "selectable":true，用户选中一行后，筛选、排序与选中项会进入「继续讨论」摘要，普通数据表不要开启。模型表格用 {"kind":"table","title"?,"source":{"model":"模型id","view"?},"sortable"?,"initialSort"?,"emptyText"?}（source 可带可选 "kind":"model"），不要写 columns/rows；view 必须与模型匹配（预算 summary|items，成本 plans，偏好 ranking|breakdown），省略时用默认视图。
- explain {"kind":"explain","model":"模型id","title"?,"visibleIf"?}：由本地根据模型输出生成计算依据与诊断，不引入外部数据或脚本。
visibleIf 读当前 state/derived 与已计算模型值：{"op":"state-eq|state-neq","id":选择状态id,"value":选项value}、{"op":"num-eq|num-neq|num-gt|num-gte|num-lt|num-lte","left":表达式,"right":表达式}、{"op":"and|or","conditions":[...]}、{"op":"not","condition":...}。
上限：JSON 不超过 64KiB；state/derived 各不超过 20；select 选项不超过 20；models 不超过 4（预算支出项 20、成本方案 10、偏好候选 30/维度 8/筛选 8）；元素不超过 80；section children 1–20；布局深度不超过 4；柱/饼 items 1–20；折线 1–5 个系列、每系列离散点 2–50、总点数不超过 100、同系列 x 严格递增，函数曲线每系列采样数默认 41（上限 50）、总采样不超过 200；table 列 1–10、行不超过 30；条件节点不超过 100、嵌套不超过 5；单表达式深度不超过 8、v5 节点不超过 400；每次重算不超过 500 次运算（函数曲线采样另有每系列 5000 次的独立预算，模型计算另有 5000 次预算）。
内容要求：数字必须来自用户资料，或明确标为示例/估算，不得编造精确事实；示例值要贴近场景。缺失的表格单元格用 null，不要用 0 代替。随参数变化的结论用 state/derived 或模型来源展示，不要在正文或静态 text/note 中写死当前结果；若正文引用初始结果，明确它只对应初始条件。影响理解的必要说明必须保留。继续讨论会自动携带当前状态与时间。
能力不足时不要生成 genui，改用普通文本。不要在回答中复述这段增强说明或讨论扩展（用户主动询问除外）。

示例 1（自然穿插内联组件范式）：
在回答中穿插轻量组件的范式：
\`\`\`genui
{
  "w": "compare",
  "title": "方案对比",
  "highlight": "方案B",
  "items": [
    { "name": "方案A", "pros": ["起步简单"], "cons": ["扩展性受限"] },
    { "name": "方案B", "pros": ["性能优异", "架构解耦"], "cons": ["学习曲线略陡"] }
  ]
}
\`\`\`

示例 2（纯对比表与柱图，无需计算模型时 models 留空 []）：
\`\`\`genui
{
  "type": "genui",
  "version": 5,
  "title": "方案对比",
  "state": [],
  "derived": [],
  "models": [],
  "elements": [
    {
      "kind": "table",
      "title": "核心指标",
      "columns": [{ "key": "name", "label": "方案" }, { "key": "score", "label": "得分", "numeric": true }],
      "rows": [{ "cells": { "name": "方案A", "score": 92 } }, { "cells": { "name": "方案B", "score": 88 } }]
    },
    {
      "kind": "chart",
      "chartType": "bar",
      "title": "得分直方",
      "items": [{ "label": "方案A", "value": 92 }, { "label": "方案B", "value": 88 }]
    }
  ]
}
\`\`\`

示例 3（月度预算综合看板）：
\`\`\`genui
{
  "type": "genui",
  "version": 5,
  "title": "月度预算速算",
  "state": [
    { "id": "income", "label": "月收入", "kind": "number", "initial": 8000, "min": 0, "max": 30000, "step": 500, "unit": "元" },
    { "id": "fixed", "label": "固定支出", "kind": "number", "initial": 3000, "min": 0, "max": 20000, "step": 100, "unit": "元" }
  ],
  "derived": [],
  "models": [
    { "kind": "budget", "id": "monthly", "label": "月度预算", "unit": "元", "precision": 0,
      "income": { "op": "state", "id": "income" },
      "expenses": [ { "label": "固定支出", "amount": { "op": "state", "id": "fixed" } } ] }
  ],
  "elements": [
    { "kind": "note", "text": "收入与固定支出可按实际情况调整。" },
    {
      "kind": "columns",
      "columns": [
        [
          { "kind": "slider", "bind": "income" },
          { "kind": "slider", "bind": "fixed" }
        ],
        [
          { "kind": "value", "label": "每月剩余", "source": { "kind": "model", "model": "monthly", "key": "balance" }, "unit": "元", "emphasis": "primary" }
        ]
      ]
    },
    { "kind": "chart", "chartType": "bar", "title": "收支对比", "legend": true, "source": { "model": "monthly" } }
  ]
}
\`\`\``;

/**
 * v4.1 提示词：在 v4.0 基础上补充三种新内联组件的语法与分工提示，
 * 其余段落与全部示例代码块的顺序逐字保留，避免破坏既有排版与一致性校验。
 */
const NOTE_LINE_V40 =
  '- 提示说明 note: {"w":"note","text":"提示内容","tone":"info|warn|error"?}';
const POLL_LINE_V41 =
  '- 倾向投票 poll: {"w":"poll","question":"投票问题","options":[{"id":"opt1","label":"选项A","ratio":60},{"id":"opt2","label":"选项B","ratio":40}]}';
const NEW_WIDGET_LINES_V41 = [
  '- 时间线 timeline: {"w":"timeline","title":"标题"?,"items":[{"time":"阶段/时间","title":"节点标题","desc":"说明"?,"highlight":true?}]}',
  '- 折叠思考块 spoiler: {"w":"spoiler","summary":"思考题或折叠标题","hint":"提示"?,"content":"展开后的详细解析"}',
  POLL_LINE_V41,
].join('\n');

/**
 * v4.1 历史文本：内容与 v4.1 发布时逐字一致，仅用于历史剥离与旧草稿识别。
 */
const PROMPT_BODY_V41 = PROMPT_BODY_V40
  .replace(NOTE_LINE_V40, `${NOTE_LINE_V40}\n${NEW_WIDGET_LINES_V41}`)
  .replace(
    '在注意事项处配 note。',
    '在注意事项处配 note；在演进脉络与故障时序处配 timeline，在思考自测处配 spoiler，在观点倾向处配 poll。',
  );

const FORM_WIDGET_SPEC_V42 = [
  '- 回流表单 form: {"w":"form","title":"问句式标题","fields":[{"id":"字段id","type":"radio|checkbox|text","label":"字段名","options":["选项1","选项2"],"default":"选项1"?,"layout":"inline"?,"optional":true?}],"submit":{"label":"动词+对象，说明下一步做什么","prompt":"用户口吻的完整请求，含 {字段id}"}}',
  '',
  'form 规则：fields 1–4 个；radio/checkbox 的选项 2–6 个，text 只用于选填补充（必须写 `"optional":true`）。偏好类和澄清类字段用 default 预选最常见的选项，让用户点一下就能继续；测验和批改类**不写 default**，也不要在任何可见文字或模板里透露答案。',
  'submit.label 写成「查找场馆和价格」这类动词短语，不要只写「提交」「确定」。submit.prompt 用用户的第一人称，写成一段**不依赖界面也能看懂**的完整请求：包含对话中已经知道的约束、全部非选填字段的占位符，以及明确的下一步请求和期望的输出形式；只能使用 `{字段id}` 和选填段 `{字段id?…}`，不写 JSON、代码或 Markdown，不超过 200 字。',
].join('\n');

const EXAMPLE_1_V40 = [
  '示例 1（自然穿插内联组件范式）：',
  '在回答中穿插轻量组件的范式：',
  '```genui',
  '{',
  '  "w": "compare",',
  '  "title": "方案对比",',
  '  "highlight": "方案B",',
  '  "items": [',
  '    { "name": "方案A", "pros": ["起步简单"], "cons": ["扩展性受限"] },',
  '    { "name": "方案B", "pros": ["性能优异", "架构解耦"], "cons": ["学习曲线略陡"] }',
  '  ]',
  '}',
  '```',
].join('\n');

const EXAMPLE_1_V42 = [
  '示例 1（回流表单 form 范式）：',
  '需要用户先选择条件才能继续时，在回答末尾放 1 个 form：',
  '```genui',
  '{',
  '  "w": "form",',
  '  "title": "你主要想在哪里打？",',
  '  "fields": [',
  '    { "id": "area", "type": "radio", "label": "地点", "options": ["昆山", "苏州工业园区", "上海"], "default": "昆山" },',
  '    { "id": "kind", "type": "radio", "label": "体验类型", "options": ["户外练习场", "正式球场", "室内模拟"], "default": "户外练习场" },',
  '    { "id": "extra", "type": "text", "label": "补充要求（选填）", "optional": true }',
  '  ],',
  '  "submit": {',
  '    "label": "查找场馆和价格",',
  '    "prompt": "我是高尔夫新手，想在{area}找{kind}体验一次，不买球杆。{extra?补充：{extra}。}请推荐 3 家并列出价格、是否租杆和预约方式。"',
  '  }',
  '}',
  '```',
].join('\n');

const COMPARE_LINE_V42 =
  '- 方案对比 compare: {"w":"compare","title":"对比标题"?,"highlight":"推荐方案名"?,"items":[{"name":"方案名","pros":["优势"],"cons":["劣势"],"fields":{"指标":数值或字符串}}]}';
const COMPARE_LINE_V43 =
  '- 方案对比 compare: {"w":"compare","title":"对比标题"?,"highlight":"推荐方案名"?,"selectable":true|false?,"items":[{"name":"方案名","pros":["优势"],"cons":["劣势"],"fields":{"指标":数值或字符串}}]}';
const COMPARE_RULE_V43 =
  'compare 规则：各列是用户可以采纳、接着落地的候选方案（技术选型、购买选择、实施路线）时写 "selectable":true，有推荐项再写 highlight；只是解释概念、品牌、层级、历史等的区别或关系（例如“GeForce/GTX/RTX 是什么关系”“TCP 与 UDP 的区别”）时写 "selectable":false，也不写 highlight，pros/cons 改为特点描述即可。';

/**
 * v4.2 提示词：在 v4.1 基础上补充本地/回流双交互说明、form 分工与模板规则、回流消息处理与示例 1。
 * 逐字保留，作为历史版本剥离与草稿识别的基准；v4.3 在其上做最小增量替换。
 */
const PROMPT_BODY_V42 = PROMPT_BODY_V41
  .replace(
    '事实问答、写作、代码、闲聊等直接用普通文字回答，不要为了展示而强行生成界面。',
    '事实问答、写作、代码、闲聊等直接用普通文字回答，不要为了展示而强行生成界面。界面有两种交互：**本地交互**（滑块、筛选、勾选、quiz 即时判分）只在浏览器内计算，不会再请求你；**回流交互**（form 组件的主按钮）在用户点击后，由扩展把你预先写好的提示词模板填上用户的选择，作为一条普通用户消息发给你。',
  )
  .replace(
    '在观点倾向处配 poll。',
    '在观点倾向处配 poll。需要用户做选择才能继续时（例如偏好、范围、地点、风格等关键信息缺失，且选项可以列举），先用正文回答已经能确定的部分，再在回答**末尾**放 1 个 form，不要用文字连续追问；需要你批改或解释用户的推理时，用 form 收集答案；答案固定、只需即时自测时仍用 quiz。每次回答最多 1 个 form，form 之后不要再写需要用户回答的问题。',
  )
  .replace(POLL_LINE_V41, `${POLL_LINE_V41}\n${FORM_WIDGET_SPEC_V42}`)
  .replace(
    '影响理解的必要说明必须保留。继续讨论会自动携带当前状态与时间。',
    '影响理解的必要说明必须保留。继续讨论会自动携带当前状态与时间。用户已经通过选择或回复给出了偏好时，直接据此继续，不要再生成同一个 form，也不要重复确认；只有仍然缺少关键信息时，才可以再追问一次。',
  )
  .replace(EXAMPLE_1_V40, EXAMPLE_1_V42);

/**
 * v4.3 提示词：在 v4.2 基础上新增 compare 的 `selectable` 字段与取值规则，
 * 逐字保留，作为历史版本剥离与草稿识别的基准；v4.4 在其上做最小增量替换。
 */
const PROMPT_BODY_V43 = PROMPT_BODY_V42.replace(
  COMPARE_LINE_V42,
  `${COMPARE_LINE_V43}\n${COMPARE_RULE_V43}`,
);

const CARD_LINE_V43 =
  '- 概念卡 card: {"w":"card","title":"标题","subtitle":"副标题"?,"tags":["标签"]?,"points":["要点1","要点2"]?}';
const CARD_LINE_V44 =
  '- 概念/条件卡 card: {"w":"card","title":"标题","subtitle":"副标题"?,"tags":["标签"]?,"points":["要点"]?,"items":[{"icon":"✓"?,"title":"条件标题","detail":"说明"?,"math":"LaTeX公式"?}]?,"caption":"图注"?}';
const SLIDER_LINE_V43 =
  '- 快速滑块 slider: {"w":"slider","label":"参数名","min":0,"max":100,"step":5,"value":20,"unit":"单位"?}';
const SLIDER_LINE_V44 =
  '- 快速滑块 slider: {"w":"slider","id":"参数id"?,"label":"参数名","min":0,"max":100,"step":5,"value":20,"unit":"单位"?,"minLabel":"下限语义"?,"maxLabel":"上限语义"?,"hint":"说明"?,"hints":[{"min"?,"max"?,"text":"随状态解释"}]?}';
const RESULT_LINE_V43 =
  '- 关键指标 result: {"w":"result","label":"指标说明"?,"value":数值或字符串,"unit":"单位"?,"emphasis":"normal|primary"?}';
const RESULT_LINE_V44 =
  '- 关键指标/联动公式 result: {"w":"result","label":"指标说明"?,"value":数值或字符串,"bind":"滑块id"?,"formula":"LaTeX模板含{id}"?,"unit":"单位"?,"emphasis":"normal|primary"?,"caption":"图注"?}';
const NEW_WIDGET_LINES_V44 = [
  '- 可复制话术 copy: {"w":"copy","title":"标题"?,"text":"完整话术/邮件/命令","label":"复制询问话术"?,"note":"提示"?}',
  '- 流程图/架构图 flow: {"w":"flow","title":"标题"?,"steps":[{"icon":"图标"?,"title":"步骤名","desc":"说明"?,"highlight":true?,"arrowLabel":"箭头标签"?,"arrowDirection":"both"?}],"branches":[{"icon":"图标"?,"title":"分支","desc":"说明"?,"direction":"both"?}]?,"capabilities":[{"icon":"图标"?,"title":"能力","desc":"说明"?}]?,"caption":"图注"?}',
].join('\n');

/**
 * v4.4 提示词：在 v4.3 基础上补充 P1/P2 新能力（copy、flow、card 行式布局、滑块语义刻度、
 * 本地 KaTeX 公式与动态 formula 元素、以及折线图 vectors/annotations/cornerLabel/caption）。
 * 逐字保留，作为历史版本剥离与草稿识别的基准；v4.5 在其后从零重写主体。
 */
const PROMPT_BODY_V44 = PROMPT_BODY_V43
  .replace(
    '在观点倾向处配 poll。',
    '在观点倾向处配 poll，在需要线下复制的话术/邮件/命令处配 copy，在流程或架构讲解处配 flow；文本与图注均支持 $...$ / $$...$$ 本地公式渲染。',
  )
  .replace(CARD_LINE_V43, CARD_LINE_V44)
  .replace(SLIDER_LINE_V43, SLIDER_LINE_V44)
  .replace(RESULT_LINE_V43, RESULT_LINE_V44)
  .replace(POLL_LINE_V41, `${POLL_LINE_V41}\n${NEW_WIDGET_LINES_V44}`)
  .replace(
    '- 数值：{"id","label","kind":"number","initial","min","max","step","unit"?}。',
    '- 数值：{"id","label","kind":"number","initial","min","max","step","unit"?,"minLabel"?,"maxLabel"?}。',
  )
  .replace(
    '- note {"kind":"note","text","tone"?:"info|warn|error","visibleIf"?}',
    '- note {"kind":"note","text","tone"?:"info|warn|error","visibleIf"?}；formula {"kind":"formula","label"?,"template":"LaTeX模板含{stateId}","caption"?,"visibleIf"?}（随滑块实时改写的居中公式）',
  )
  .replace(
    '折线 {"kind":"chart","chartType":"line","xLabel","yLabel","series":[…]}。',
    '折线/数学图解 {"kind":"chart","chartType":"line","xLabel"?,"yLabel"?,"series":[…],"vectors"?:[{"from"?:[0,0],"to":[x,y],"label"?,"color"?}],"annotations"?:[{"x":0,"y":0,"text":"标签","point"?:true,"color"?}],"cornerLabel"?:"R²","caption"?}（支持纯向量图解，series 可为空数组但至少需 1 个系列、向量或标注）。',
  );

/**
 * v4.5 提示词：以 v4.4 的能力全集重写主体，而非在旧文上继续打补丁。
 *
 * 三条主线：
 * - 门控前移：开篇即给出「纯文字 / 穿插小组件 / 综合看板」三选一，治普通问答误插界面；
 * - 场景纠偏：`form` 改为「信息不足才用」的条件句，`quiz` 并列本地自测与模型批改两种形态；
 * - 能力写清：表达式只支持四则运算与 min/max/abs/round/floor/ceil，含幂的公式改用表格或文字。
 *
 * 形态 2 与三个示例按相同能力面重写得更短，示例顺序（form → 纯表+柱图 → 预算看板）保持不变。
 */
const PROMPT_BODY = `回复中的 \`\`\`genui 代码块会渲染成本地可交互界面，不执行脚本或网络请求。先判断本轮类型：①纯文字——事实简答、写作润色、代码实现（脚本/算法只给文字，别附 flow）、闲聊陪伴、简短二元概念问答、泛泛开放的个人建议：只用普通文字，跳过下方所有组件（card、compare、quiz 等一律不加）；②穿插小组件——需步骤或清单、多方案选型或三方及以上的概念、品牌、层级谱系对照，测算与成本对比、流程梳理、话术模板、数学公式与图解、互动测验时自然穿插 1 到 3 个小组件，不要退回纯文字或 Markdown 表格；③综合看板——多变量联动、实时函数曲线、预算/成本/偏好打分用 v5 综合看板。批改或点评不受①限制，仅输出 1 个 quiz(grade:"model")。交互分**本地交互**（浏览器内算）与**回流交互**（form 回流）。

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
\`\`\`genui
{"w": "form","title":"你主要想在哪里打？","fields":[{"id":"area","type":"radio","label":"地点","options":["昆山","苏州工业园区"],"default":"昆山"}],"submit":{"label":"查找场馆和价格","prompt":"高尔夫新手想在{area}找练习场体验一次，不买球杆，请推荐 3 家并列出价格。"}}
\`\`\`

示例 2（纯对比表，models 留空）：
\`\`\`genui
{"type":"genui","version":5,"state":[],"derived":[],"models":[],"elements":[{"kind":"table","columns":[{"key":"a","label":"方案"},{"key":"s","label":"得分","numeric":true}],"rows":[{"cells":{"a":"方案A","s":92}}]}]}
\`\`\`

示例 3（月度预算综合看板）：
\`\`\`genui
{"type":"genui","version":5,"state":[{"id":"income","label":"月收入","kind":"number","initial":8000,"min":0,"max":30000,"step":500}],"derived":[],"models":[{"kind":"budget","id":"m","income":{"op":"state","id":"income"},"expenses":[{"label":"房租","amount":3000}]}],"elements":[{"kind":"columns","columns":[[{"kind":"slider","bind":"income"}],[{"kind":"value","label":"每月剩余","source":{"kind":"model","model":"m","key":"balance"},"unit":"元","emphasis":"primary"}]]},{"kind":"chart","chartType":"bar","title":"收支对比","source":{"kind":"model","model":"m"}}]}
\`\`\``;

/** tool 变体首段：能力说明加本轮明确生成意图；其后与 auto 共享同一协议主体。 */
const TOOL_LEAD = '你正在与用户对话。用户的浏览器装有 GenUI 扩展：它会把回复中的 ```genui 代码块解析为本地可交互界面，不执行任意脚本、HTML、CSS 或网络请求。用户已在浮标中明确选择本轮回答工具：优先用 ```genui 代码块把本轮任务表达为可交互界面（可穿插使用轻量组件或综合看板），正文与界面按下方分工互补。纯事实问答、闲聊或过短的请求仍可直接用普通文字回答；现有协议能力确实无法表达任务时不要硬造界面，改用普通文字回答，并简短说明未能生成界面的原因。';

/** 共享协议主体：从 auto 正文截取「内容分工」起至示例结束围栏，保证逐字节一致。 */
const PROTOCOL_BODY = PROMPT_BODY.slice(PROMPT_BODY.indexOf('内容分工与穿插排版'));

/** v4.4 历史文本：内容与 v4.4 发布时逐字一致，仅用于历史剥离与旧草稿识别。 */
const PROTOCOL_BODY_V44 = PROMPT_BODY_V44.slice(
  PROMPT_BODY_V44.indexOf('内容分工与穿插排版'),
);
export const GENUI_PROMPT_V44_TEXT = `${GENUI_PROMPT_V44_START}\n${PROMPT_BODY_V44}\n${GENUI_PROMPT_END}`;
export const GENUI_TOOL_PROMPT_V44_TEXT = `${GENUI_PROMPT_TOOL_V44_START}\n${TOOL_LEAD}\n\n${PROTOCOL_BODY_V44}\n${GENUI_PROMPT_END}`;

/** v4.3 历史文本：内容与 v4.3 发布时逐字一致，仅用于历史剥离与旧草稿识别。 */
const PROTOCOL_BODY_V43 = PROMPT_BODY_V43.slice(
  PROMPT_BODY_V43.indexOf('内容分工与穿插排版'),
);
export const GENUI_PROMPT_V43_TEXT = `${GENUI_PROMPT_V43_START}\n${PROMPT_BODY_V43}\n${GENUI_PROMPT_END}`;
export const GENUI_TOOL_PROMPT_V43_TEXT = `${GENUI_PROMPT_TOOL_V43_START}\n${TOOL_LEAD}\n\n${PROTOCOL_BODY_V43}\n${GENUI_PROMPT_END}`;

/** v4.2 历史文本：内容与 v4.2 发布时逐字一致，仅用于历史剥离与旧草稿识别。 */
const PROTOCOL_BODY_V42 = PROMPT_BODY_V42.slice(
  PROMPT_BODY_V42.indexOf('内容分工与穿插排版'),
);
export const GENUI_PROMPT_V42_TEXT = `${GENUI_PROMPT_V42_START}\n${PROMPT_BODY_V42}\n${GENUI_PROMPT_END}`;
export const GENUI_TOOL_PROMPT_V42_TEXT = `${GENUI_PROMPT_TOOL_V42_START}\n${TOOL_LEAD}\n\n${PROTOCOL_BODY_V42}\n${GENUI_PROMPT_END}`;

/** v4.1 历史文本：内容与 v4.1 发布时逐字一致，仅用于历史剥离与旧草稿识别。 */
const PROTOCOL_BODY_V41 = PROMPT_BODY_V41.slice(
  PROMPT_BODY_V41.indexOf('内容分工与穿插排版'),
);
export const GENUI_PROMPT_V41_TEXT = `${GENUI_PROMPT_V41_START}\n${PROMPT_BODY_V41}\n${GENUI_PROMPT_END}`;
export const GENUI_TOOL_PROMPT_V41_TEXT = `${GENUI_PROMPT_TOOL_V41_START}\n${TOOL_LEAD}\n\n${PROTOCOL_BODY_V41}\n${GENUI_PROMPT_END}`;

/** v4.0 历史文本：内容与 v4.0 发布时逐字一致，仅用于历史剥离与旧草稿识别。 */
const PROTOCOL_BODY_V40 = PROMPT_BODY_V40.slice(
  PROMPT_BODY_V40.indexOf('内容分工与穿插排版'),
);
export const GENUI_PROMPT_V40_TEXT = `${GENUI_PROMPT_V40_START}\n${PROMPT_BODY_V40}\n${GENUI_PROMPT_END}`;
export const GENUI_TOOL_PROMPT_V40_TEXT = `${GENUI_PROMPT_TOOL_V40_START}\n${TOOL_LEAD}\n\n${PROTOCOL_BODY_V40}\n${GENUI_PROMPT_END}`;

/**
 * v3.1 协议主体：用于精确识别旧草稿末尾的未编辑说明。
 */
const SECTION_COLUMNS_V31 =
  '- section {"kind":"section","title"?,"children":[...]}（通过标题与留白组织逻辑分组，避免无意义的多层嵌套）；columns {"kind":"columns","columns":[[...],[...]]}（2–3 列，按卡片容器实际可用宽度自动切换，宽时并列、窄栏自动上下单列；推荐将可调参数与核心结果放入 2 列 columns 并列对照，左列参数控件、右列核心 value 与紧邻状态提醒，图表、对比表与 explain 计算依据按阅读层级排在下方，关键说明、警告和假设保持直接可见）';

const SECTION_COLUMNS_V30 =
  '- section {"kind":"section","title"?,"children":[...]}；columns {"kind":"columns","columns":[[...],[...]]}（2–3 列，窄屏自动单列）';

const BUDGET_COLUMNS_REGEX =
  / {4}\{\r?\n {6}"kind": "columns",\r?\n {6}"columns": \[\r?\n {8}\[\r?\n {10}\{ "kind": "slider", "bind": "income" \},\r?\n {10}\{ "kind": "slider", "bind": "fixed" \}\r?\n {8}\],\r?\n {8}\[\r?\n {10}\{ "kind": "value", "label": "每月剩余", "source": \{ "kind": "model", "model": "monthly", "key": "balance" \}, "unit": "元", "emphasis": "primary" \}\r?\n {8}\]\r?\n {6}\]\r?\n {4}\},/;

const BUDGET_COLUMNS_V30 = [
  '    { "kind": "slider", "bind": "income" },',
  '    { "kind": "slider", "bind": "fixed" },',
  '    { "kind": "value", "label": "每月剩余", "source": { "kind": "model", "model": "monthly", "key": "balance" }, "unit": "元", "emphasis": "primary" },',
].join('\n');

const TOOL_LEAD_V3X = '你正在与用户对话。用户的浏览器装有 GenUI 扩展：它只把回复中的 ```genui 代码块解析为本地可交互界面，不执行脚本、HTML、CSS、事件或网络请求。用户已在浮标中明确选择本轮回答工具：优先用 ```genui 代码块把本轮任务表达为可交互界面，正文与界面按下方分工互补。纯事实问答、闲聊或过短的请求仍可直接用普通文字回答；现有协议能力确实无法表达任务时不要硬造界面，改用普通文字回答，并简短说明未能生成界面的原因。';

const PROMPT_BODY_V31 = PROMPT_BODY_V32
  .replace('默认省略 color，使用随亮暗主题变化的 DeepSeek 蓝与中性色；只有数据含义明确需要指定颜色时才写 color。', '')
  .replace('前三者可为空数组，models 为 0–4 个；', '前两者可为空数组，models 为 1–4 个；')
  .replace('initial 与 max 均在范围内且与 min、step 对齐（即 initial 与 max 必须等于 min + 整数倍 step；建议 min 设为 0 或 step 的整数倍，避免步长偏移）', 'initial 在范围内且与 step 对齐')
  .replace('；图表、预算/成本、条件比对与二元运算等处的表达式位置均允许直接写数字字面量，无需手动包裹 const', '')
  .replace('weight 可写数字常量（0–1000）或引用 state/derived/更早模型；', 'weight 可写数字常量或引用 state/derived/更早模型，运行时按 0–1000 截断并给出警告；')
  .replace('"initialSort"?:{"key":"列key（必须是 columns 中已声明的 key）","dir":"asc|desc"}', '"initialSort"?:{"key":"列key","dir":"asc|desc"}');
const PROTOCOL_BODY_V31 = PROMPT_BODY_V31.slice(PROMPT_BODY_V31.indexOf('内容分工'));
export const GENUI_PROMPT_V31_TEXT = `${GENUI_PROMPT_V31_START}\n${PROMPT_BODY_V31}\n${GENUI_PROMPT_END}`;
export const GENUI_TOOL_PROMPT_V31_TEXT = `${GENUI_PROMPT_TOOL_V31_START}\n${TOOL_LEAD_V3X}\n\n${PROTOCOL_BODY_V31}\n${GENUI_PROMPT_END}`;

const PROMPT_BODY_V30 = PROMPT_BODY_V31
  .replace(SECTION_COLUMNS_V31, SECTION_COLUMNS_V30)
  .replace(BUDGET_COLUMNS_REGEX, BUDGET_COLUMNS_V30);

const PROTOCOL_BODY_V30 = PROMPT_BODY_V30.slice(PROMPT_BODY_V30.indexOf('内容分工'));

export const GENUI_PROMPT_V30_TEXT = `${GENUI_PROMPT_V30_START}\n${PROMPT_BODY_V30}\n${GENUI_PROMPT_END}`;
export const GENUI_TOOL_PROMPT_V30_TEXT = `${GENUI_PROMPT_TOOL_V30_START}\n${TOOL_LEAD_V3X}\n\n${PROTOCOL_BODY_V30}\n${GENUI_PROMPT_END}`;

export const GENUI_PROMPT_V32_TEXT = `${GENUI_PROMPT_V32_START}\n${PROMPT_BODY_V32}\n${GENUI_PROMPT_END}`;
export const GENUI_TOOL_PROMPT_V32_TEXT = `${GENUI_PROMPT_TOOL_V32_START}\n${TOOL_LEAD_V3X}\n\n${PROMPT_BODY_V32.slice(PROMPT_BODY_V32.indexOf('内容分工'))}\n${GENUI_PROMPT_END}`;

/** 完整、逐字可见的默认增强文本。UI 面板与追加逻辑必须引用同一常量。 */
export const GENUI_PROMPT_TEXT = `${GENUI_PROMPT_START}\n${PROMPT_BODY}\n${GENUI_PROMPT_END}`;

/** tool 模式的完整增强文本。UI 面板与追加逻辑必须引用同一常量。 */
export const GENUI_TOOL_PROMPT_TEXT = `${GENUI_PROMPT_TOOL_START}\n${TOOL_LEAD}\n\n${PROTOCOL_BODY}\n${GENUI_PROMPT_END}`;

/** plain 模式不追加任何文本；浮标面板用这段说明代替逐字内容展示。 */
export const GENUI_PLAIN_PROMPT_NOTE =
  '本轮选择「普通回答」：发送消息时不会在后台附加 GenUI 增强协议。';

/** 修复请求的短触发文本：只写入输入框，完整诊断详情由拦截器在发送时静默附加。 */
export const SHORT_REPAIR_TRIGGER_TEXT = '请修复上一条回答中的 GenUI 界面代码块格式错误。';

/** 静默修复详情的边界标记：随用户消息进入历史，但会由响应剥离与 DOM 兜底移除。 */
export const GENUI_REPAIR_DETAIL_START = '〔GenUI 修复请求详情｜仅模型可见〕';
export const GENUI_REPAIR_DETAIL_END = '〔GenUI 修复请求结束〕';

/** 修复详情正文的自校验标记：只有扩展拼装的详情块才带有匹配的校验码。 */
const REPAIR_CHECKSUM_PREFIX = '〔GenUI 修复详情校验：';
/** 比较时忽略空白差异（渲染后的 Markdown 会折叠换行）。 */
function normalizeBlockText(value: string): string {
  return value.replace(/\s+/g, '');
}

/** 去空白后的校验标记：正文先归一化再查找时必须使用这个形式。 */
const NORMALIZED_REPAIR_CHECKSUM_PREFIX = normalizeBlockText(REPAIR_CHECKSUM_PREFIX);

/**
 * 修复详情正文的校验码（FNV-1a 32 位，按去空白后的正文计算）。
 *
 * 目的不是防篡改，而是把「扩展拼装的块」与「用户自己写的同形文字」区分开：
 * 用户引用首尾标记或模仿固定开头时不会带出正确校验码，历史清洗因此保留原文。
 */
function repairDetailsChecksum(normalized: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < normalized.length; index += 1) {
    hash ^= normalized.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

interface GenuiProtocolBlock {
  start: string;
  end: string;
  text: string;
  normalized: string;
}

/**
 * 所有已知版本的协议全文。
 *
 * 注入使用这些常量，因此历史清洗可以按「完整文本」校验：
 * 只有尾部块与某个已知版本逐字相等（或仅空白差异）时才删除。
 * 用户可以放心引用标记文本而不担心自己的消息被截断。
 */
const GENUI_PROMPT_VARIANTS: ReadonlyArray<{ start: string; text: string }> = [
  { start: GENUI_PROMPT_START, text: GENUI_PROMPT_TEXT },
  { start: GENUI_PROMPT_TOOL_START, text: GENUI_TOOL_PROMPT_TEXT },
  { start: GENUI_PROMPT_V44_START, text: GENUI_PROMPT_V44_TEXT },
  { start: GENUI_PROMPT_TOOL_V44_START, text: GENUI_TOOL_PROMPT_V44_TEXT },
  { start: GENUI_PROMPT_V43_START, text: GENUI_PROMPT_V43_TEXT },
  { start: GENUI_PROMPT_TOOL_V43_START, text: GENUI_TOOL_PROMPT_V43_TEXT },
  { start: GENUI_PROMPT_V42_START, text: GENUI_PROMPT_V42_TEXT },
  { start: GENUI_PROMPT_TOOL_V42_START, text: GENUI_TOOL_PROMPT_V42_TEXT },
  { start: GENUI_PROMPT_V41_START, text: GENUI_PROMPT_V41_TEXT },
  { start: GENUI_PROMPT_TOOL_V41_START, text: GENUI_TOOL_PROMPT_V41_TEXT },
  { start: GENUI_PROMPT_V40_START, text: GENUI_PROMPT_V40_TEXT },
  { start: GENUI_PROMPT_TOOL_V40_START, text: GENUI_TOOL_PROMPT_V40_TEXT },
  { start: GENUI_PROMPT_V32_START, text: GENUI_PROMPT_V32_TEXT },
  { start: GENUI_PROMPT_TOOL_V32_START, text: GENUI_TOOL_PROMPT_V32_TEXT },
  { start: GENUI_PROMPT_V31_START, text: GENUI_PROMPT_V31_TEXT },
  { start: GENUI_PROMPT_TOOL_V31_START, text: GENUI_TOOL_PROMPT_V31_TEXT },
  { start: GENUI_PROMPT_V30_START, text: GENUI_PROMPT_V30_TEXT },
  { start: GENUI_PROMPT_TOOL_V30_START, text: GENUI_TOOL_PROMPT_V30_TEXT },
];

const GENUI_PROTOCOL_BLOCKS: ReadonlyArray<GenuiProtocolBlock> = GENUI_PROMPT_VARIANTS.map(
  ({ start, text }) => ({
    start,
    end: GENUI_PROMPT_END,
    text,
    normalized: normalizeBlockText(text),
  }),
);

export interface StripGenuiPromptResult {
  text: string;
  stripped: boolean;
}

export interface StripGenuiPromptOptions {
  /**
   * 放宽「块起点必须位于行首」的约束。
   *
   * 仅用于 DOM 兜底：渲染后的 Markdown 段落边界不会反映在 `textContent` 里，
   * 用户原文与块起点之间可能没有换行。网络层与文本场景仍使用严格模式。
   */
  relaxedBoundary?: boolean;
}

function isLineBoundary(tail: string, index: number, relaxed: boolean): boolean {
  if (relaxed) return true;
  const before = index > 0 ? tail[index - 1] : '\n';
  return before === '\n' || before === '\r' || before === ' ' || before === '\t';
}

function isVerifiedProtocolBlock(candidate: string, block: GenuiProtocolBlock): boolean {
  if (candidate === block.text) return true;
  return normalizeBlockText(candidate) === block.normalized;
}

/**
 * 校验标记之间确实是一份由扩展拼装的修复详情。
 *
 * 详情块末尾带有按正文计算的校验码；用户只引用首尾标记、或模仿固定开头时
 * 校验码对不上，清洗会保留原文。
 */
function isVerifiedRepairDetails(content: string): boolean {
  const normalized = normalizeBlockText(content);
  // 正文在比较前已去掉空白，标记本身也要按去空白后的形式查找。
  const checksumIndex = normalized.lastIndexOf(NORMALIZED_REPAIR_CHECKSUM_PREFIX);
  if (checksumIndex <= 0 || !normalized.endsWith('〕')) return false;
  const declared = normalized.slice(checksumIndex + NORMALIZED_REPAIR_CHECKSUM_PREFIX.length, -1);
  if (declared === '' || !/^[0-9a-z]+$/.test(declared)) return false;
  const body = normalized.slice(0, checksumIndex);
  if (body === '') return false;
  return repairDetailsChecksum(body) === declared;
}

/** 找到尾部可验证的扩展块起点；找不到返回 -1。 */
function findVerifiedTailStart(tail: string, relaxed: boolean): number {
  let bestStart = -1;

  for (const block of GENUI_PROTOCOL_BLOCKS) {
    if (!tail.endsWith(block.end)) continue;
    let index = tail.lastIndexOf(block.start);
    while (index >= 0) {
      if (
        isLineBoundary(tail, index, relaxed) &&
        isVerifiedProtocolBlock(tail.slice(index), block)
      ) {
        if (index > bestStart) bestStart = index;
        break;
      }
      index = index > 0 ? tail.lastIndexOf(block.start, index - 1) : -1;
    }
  }

  if (tail.endsWith(GENUI_REPAIR_DETAIL_END)) {
    const contentEnd = tail.length - GENUI_REPAIR_DETAIL_END.length;
    let index = tail.lastIndexOf(GENUI_REPAIR_DETAIL_START);
    while (index >= 0) {
      if (index < contentEnd) {
        const content = tail.slice(index + GENUI_REPAIR_DETAIL_START.length, contentEnd);
        if (isLineBoundary(tail, index, relaxed) && isVerifiedRepairDetails(content)) {
          if (index > bestStart) bestStart = index;
          break;
        }
      }
      index = index > 0 ? tail.lastIndexOf(GENUI_REPAIR_DETAIL_START, index - 1) : -1;
    }
  }

  return bestStart;
}

/**
 * 从消息文本末尾移除扩展附加的 GenUI 协议块或修复详情块。
 *
 * 只有尾部块与某个已知版本的完整文本逐字相等（允许空白差异）时才删除协议块；
 * 修复详情块要求首尾标记完整且校验码与正文一致。用户引用首尾标记、模仿固定
 * 开头时校验码对不上，原文会被保留。连续相邻的多个块（如修复详情 + 协议说明）
 * 会被逐个移除；对已清洗文本再次调用是幂等的。
 *
 * 已知取舍：「用户把完整的 3500 字协议、或一段带合法校验码的修复块逐字粘贴在
 * 消息最末尾」属于极端假想场景，不为此引入消息身份索引；这类文本会被视为
 * 扩展追加内容而剥离。
 */
export function stripGenuiPrompt(
  value: string,
  options: StripGenuiPromptOptions = {},
): StripGenuiPromptResult {
  if (typeof value !== 'string' || value === '') {
    return { text: value, stripped: false };
  }
  const relaxed = options.relaxedBoundary === true;
  let current = value;
  let stripped = false;
  for (;;) {
    const tail = current.replace(/[ \t\r\n]+$/, '');
    const index = findVerifiedTailStart(tail, relaxed);
    if (index < 0) break;
    current = tail.slice(0, index).replace(/[ \t\r\n]+$/, '');
    stripped = true;
  }
  return stripped ? { text: current, stripped: true } : { text: value, stripped: false };
}

/**
 * 用边界标记包裹修复详情，并附带按正文计算的校验码。
 *
 * 校验码让响应剥离与 DOM 兜底能确认「这段文字确实是扩展拼装的」，
 * 而不是用户自己引用标记或模仿固定开头写出来的同形内容。
 */
export function wrapRepairDetails(details: string): string {
  const body = details.replace(/\s+$/, '');
  const checksum = repairDetailsChecksum(normalizeBlockText(body));
  return `${GENUI_REPAIR_DETAIL_START}\n${body}\n${REPAIR_CHECKSUM_PREFIX}${checksum}〕\n${GENUI_REPAIR_DETAIL_END}`;
}

/** 发送时把暂存的修复详情合并到短触发文本之后；已包含详情时不重复追加。 */
export function mergeRepairDetails(prompt: string, details: string | null | undefined): string {
  if (!details || details.trim() === '') return prompt;
  if (!prompt.includes(SHORT_REPAIR_TRIGGER_TEXT)) return prompt;
  if (prompt.includes(GENUI_REPAIR_DETAIL_START)) return prompt;
  const separator = prompt.endsWith('\n\n') ? '' : prompt.endsWith('\n') ? '\n' : '\n\n';
  return `${prompt}${separator}${wrapRepairDetails(details)}`;
}

/** 读取某个本轮模式对应的完整说明文本；plain 不追加，返回 null。 */
export function getGenuiPromptTextForMode(mode: GenuiPromptMode): string | null {
  if (mode === 'tool') return GENUI_TOOL_PROMPT_TEXT;
  if (mode === 'plain') return null;
  return GENUI_PROMPT_TEXT;
}

export interface AppendPromptResult {
  value: string;
  inserted: boolean;
  userLength: number;
}

export function appendGenuiPrompt(value: string, mode: GenuiPromptMode = 'auto'): AppendPromptResult {
  const text = getGenuiPromptTextForMode(mode);
  if (text === null || value.trim() === '' || hasGenuiPrompt(value)) {
    return { value, inserted: false, userLength: value.length };
  }
  const separator = value.endsWith('\n\n') ? '' : value.endsWith('\n') ? '\n' : '\n\n';
  return { value: value + separator + text, inserted: true, userLength: value.length };
}

export function hasGenuiPrompt(value: string): boolean {
  if (typeof value !== 'string') return false;
  return GENUI_PROMPT_VARIANTS.some(({ start }) => value.includes(start));
}

export interface GenuiDraftPromptInfo {
  kind: 'none' | 'intact' | 'edited';
  suffix?: string;
  start?: string;
}

export function describeGenuiDraftPrompt(value: string): GenuiDraftPromptInfo {
  let startIndex = -1;
  let matchingStart: string | undefined;

  for (const { start } of GENUI_PROMPT_VARIANTS) {
    const idx = value.lastIndexOf(start);
    if (idx > startIndex) {
      startIndex = idx;
      matchingStart = start;
    }
  }

  if (startIndex < 0 || matchingStart === undefined) return { kind: 'none' };

  for (const { start, text } of GENUI_PROMPT_VARIANTS) {
    if (value.endsWith(text) && startIndex === value.length - text.length) {
      return { kind: 'intact', suffix: text, start };
    }
  }

  return {
    kind: 'edited',
    start: matchingStart,
  };
}
