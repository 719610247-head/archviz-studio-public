# ArchViz Studio · Public Edition
$
[正式体验 ArchViz Studio](https://archviz-studio-public.vercel.app/)$

建筑可视化提示词工作台。支持 WebGL 2 专业镜头、参考图用途筛选、通道图编辑、双语提示词和本地规则生成。

![公开工作台截图](public/demos/workspace.png)

三个预设为公开版专门制作的合成建筑示意，包含建筑外部、室内和白模取景。

需要 Node.js 20.19+ 或 22 LTS。首次运行 `npm ci`。使用 `npm run dev -- -H 127.0.0.1 -p 3188` 打开 [本地工作台](http://127.0.0.1:3188/)。本产品采用 Next.js、React、TypeScript、原生 CSS 和 WebGL 2。站点保留 Node 路由，部署时运行 `npm run build`。

打开「AI 连接」，输入自己的 [DeepSeek API Key](https://platform.deepseek.com/api_keys)。文字及图片测试成功后可使用 deepseek-flash，费用由该 Key 对应的账户承担。密钥只保留在当前页内存，刷新或断开即清除。主动请求分析时，图片经本站转发到 DeepSeek。浏览器用 IndexedDB 保存本地草稿，服务端不保存上传图片。没有 Key 时仍可进行本地生成。应用限制不超过 4 张压缩图，单次请求体不超过 3.2 MB。

可在本仓库 Issues 反馈问题，请移除私人素材和密钥。项目现阶段没有新增开源许可。更多说明见 [本地使用](LOCAL_USAGE.md)、[设计规范](DESIGN.md) 及 [更新记录](CHANGELOG.md)。
