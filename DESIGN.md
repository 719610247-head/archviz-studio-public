# ArchViz Studio 设计规范

面向建筑设计师的提示词工作台。首页左侧编辑意图、图像和控制条件，右侧阅读输出。以建筑图像和内容组织视觉层级，沿用 Soft Glass + Architectural Minimalism。

## 视觉基准

样式来源为 `app/studio-tokens.css`、`studio-glass.css`、`studio-home.css`。背景用 studio-paper，正文用 studio-ink，辅助说明用 studio-muted，主操作与焦点用 studio-accent。V2.1 的 ink、secondary、rim、glass、well、pressed、blue 已限定在首页作用域。新控件继承这些变量。颜色识别的 HEX 仅用于对应图像的色样。

- 字体继承首页系统栈，Windows 优先 Segoe UI 与微软雅黑，macOS 优先系统字体与苹方。主标题约 24–31px、字重 550；分组标题 16–18px、正文及控件 14–16px、辅助文字 12–14px。
- 间距以 8、16、24、32px 为主。首页桌面双栏约 40∶60，镜头窗口约 70∶30；窄屏按操作顺序纵向排布。长文件名提供完整可访问名称，标签组允许换行。
- 面板沿用 radius-panel，控件沿用 radius-control。玻璃边缘用 rim 与 glass-edge，阴影复用 lift 或 control-shadow。
- 内容及图像为不透明层。导航和弹窗使用浅色磨砂，主面板用轻量半透明边缘建立层次。缺少 backdrop-filter 时仍有可读的实体底色。高对比度或减少透明度时优先实体色。

## 控件与交互

使用项目的 studio-button、studio-link、studio-primary、studio-switch 与原生表单语义。主要按钮执行生成或应用，链接用于次级操作。当前查看、参与生成和采纳要素是三个单独状态。按下采用轻微缩放，悬停改变边框或底色，选中同时显示文字或 aria-pressed。禁用说明依赖条件。异步请求只锁定相应操作，失败消息保留可编辑输入。

普通状态过渡使用 studio-fast，折叠使用 studio-fold，配合 studio-ease。尊重 prefers-reduced-motion。键盘按顺序到达上传入口、用途、多选项和区域操作。原生 details/summary 提供展开状态，input 与 label 对应。错误和操作结果用 role=status 表达。

## 图像、取景与输出

缩略图裁切仅用于列表。拾取与参考图导出使用原图坐标和最终画幅，正片表面不叠玻璃。选区高亮只出现在编辑画布，不改变源像素；连通块与全色选择可明确区分。三维视口沿用已验收的环绕、平移、滚轮、快捷键与方向立方体。

镜头摘要显示摄影意图，完整技术数据留在相机详情。参考图分析建议先供审阅，选定用途与确认要素决定输出。更换观察方向时通道信息只用于语义定位。提供模型输出和本地回退的真实来源。

## 资源与验收

| 来源 | 项目使用方式 |
|---|---|
| [shadcn MCP](https://ui.shadcn.com/docs/mcp) | 使用 Codex 配置检索组件结构和键盘操作。项目保持原生 CSS。 |
| [React Bits 许可](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md) | 参考 TS/CSS 微交互；MIT 加 Commons Clause，限制组件本身的转售和再分发。例如 [Animated Content](https://github.com/DavidHDev/react-bits/blob/main/src/ts-default/Animations/AnimatedContent/AnimatedContent.tsx) 使用 GSAP 与 ScrollTrigger，本项目只参考反馈时序。 |
| [Kokonut UI](https://github.com/kokonut-labs/kokonutui) | 免费仓库 MIT；参考分析状态，其 Tailwind、Motion 组件不直接引入。 |
| [Animate UI Skills](https://animate-ui.com/docs/skills) | 官方安装入口为 npx skills add imskyleen/animate-ui，可用于 Codex。仅参考焦点与动效，不执行迁移动作。 |
| [Bencho](https://bencho.dev/) 与 [Design Spells](https://designspells.com/) | 浏览公开 Hover、Press、Loading 与选择反馈。商业组件及付费 MCP 不在使用范围。 |
| [ibelick Skills](https://github.com/ibelick/skills) | MIT。优先 baseline-ui 与 fixing-motion-performance，已有设计基线时不重复提取风格。 |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | MIT 知识检索参考。采用本项目设计变量与已确认的交互。 |

验收使用同一浏览器、语言、视窗、缩放及示例。保留 1440、1920、390px 的空白与示例截图，另录制真实上传、切换、确认、删除与恢复。视觉检查包括对比度、焦点、溢出与图像可读性。功能记录区分实际模型、预设示例、本地分析和手动输入。
## 公开发行

公开首页、入场路径、示例和截图使用原创合成演示。公开连接面板沿用工作台控件，以同页内存和费用归属作为操作提示。
