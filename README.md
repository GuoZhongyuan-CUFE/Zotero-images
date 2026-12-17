# Zotero-images V 1.0.1（页内图片增强版）

![Zotero 7-10](https://img.shields.io/badge/Zotero-7.0%20--%2010.*-cc2936?style=flat-square)
![Version 1.0.1](https://img.shields.io/badge/Release-v1.0.1-2563eb?style=flat-square)
![License MIT](https://img.shields.io/badge/License-MIT-16a34a?style=flat-square)
![Offline Tests](https://img.shields.io/badge/Offline_Tests-5%2F5_Passing-0f766e?style=flat-square)

[English](README.en.md) · [v1.0.1 更新亮点](#v101-更新亮点100-之后的新增与优化) · [效果演示图文](#效果演示) · [安装与升级](https://github.com/GuoZhongyuan-CUFE/zotero-page-images-plus/releases) · [使用说明](docs/USAGE.md) · [变更日志](CHANGELOG.md) · [验证状态](docs/VALIDATION.md)

面向 **Zotero 7 / 8 / 9 / 10**（已实机验证于 **Windows 11 / Zotero 10.0.10–10.0.11 64-bit**，Zotero 7 / 8 / 9 已完成核心 API 跨版本兼容适配）的 PDF 图片批注增强插件：既可以在 PDF 页面空白处直接放置、拖动、缩放、折叠、分色并导出浮动图片卡片，也可以直接在 Zotero 原生批注的**评论框**中插入并预览图片。

---

## v1.0.1 更新亮点（1.0.0 之后的新增与优化）

在 `v1.0.0` 实现页内浮动图片与批注评论插图双模式融合的基础上，`v1.0.1` 围绕**多图视觉辨识**与**同页叠放体验**进行了重点升级：

1. **单张图片独立配色 · 内置 14 套高对比配色（8 种 Zotero 高亮同色 + 6 套精选学术配色）**
   - 每张贴图顶栏新增彩色圆点按钮，点击可弹出分组配色菜单（双击放大弹窗内也可同步修改），**同一篇 PDF 内不同图片可独立使用不同配色**，互不干扰。
   - 完整内置 **Zotero 原生 8 种高亮同色**（黄色 / 红色 / 绿色 / 蓝色 / 紫色 / 洋红色 / 橙色 / 灰色），可让贴图边框与对应的高亮句子保持同色，读长文时一眼定位关联段落。
   - 同步保留并优化 **6 套高对比精选学术配色**（深海钴蓝 / 墨青黛绿 / 极简墨黑 / 藏青深顶栏 / 学院靛紫 / 胭脂酒红），并加宽弹出面板至 `232px`，彻底解决文字截断问题；单图配色随本地 JSON 备份与「导出 PDF（含图片）」逐图还原。
2. **卡片高对比边框与加粗黑体标题**
   - 将原版较淡的 `1px` 浅蓝边框升级为 **`2px` 高对比彩色边框**与柔和顶栏底色，标题采用**加粗黑体**（`700 12px "SimHei", "Microsoft YaHei", "PingFang SC"`），在 `24px` 折叠条模式下也能清晰可读、垂直居中对齐。
3. **同页多图智能图层排序（告别遮挡与误叠）**
   - **展开框永远置顶于折叠条之上**：同一页内存在多张图片时，所有展开状态的卡片（`z-index: 200+`）永远显示在折叠状态标题条（`z-index: 25+`）上方，彻底解决先贴的展开图被后贴折叠条“横切遮挡”的问题。
   - **多图展开由上到下层叠（最下置顶、最上置底）**：多张卡片同时展开或重叠时，按页面纵向坐标自动分层，位置越靠下层叠越靠上；拖拽/缩放过程中临时置顶（`z-index: 400`），且导出 PDF 时同步遵循上底下标的绘制顺序。

---

## 项目来源与致谢

本项目是在以下两个开源 Zotero 10 插件（均采用 MIT 许可证）的基础上**融合改造**而成的衍生增强版本：

1. **[YIKUYOO/zotero-page-images](https://github.com/YIKUYOO/zotero-page-images)**（`v1.0.0-beta.1`，MIT License）
   - 作为本项目的基础代码框架，提供了**页内浮动图片卡片**（放置、拖动、缩放、折叠/隐藏/恢复、说明编辑）、本地 JSON 备份与校验，以及基于 `pdf-lib` 的**含图 PDF 导出（保留原生批注）**功能。
2. **[LXX006/zotero-rich-annotation](https://github.com/LXX006/zotero-rich-annotation)**（`v0.3.3`，MIT License；其上游为 [qrkks/zotero-annotation-markdown](https://github.com/qrkks/zotero-annotation-markdown)）
   - 借鉴其**“批注评论中插图”**核心设计，包括：通过 `Zotero.Attachments.importEmbeddedImage()` 将图片作为受管附件存入单 PDF 专属资源笔记、基于文件头魔数的图片格式校验、Gecko 跨隔间 `Components.utils.cloneInto` 处理、捕获阶段剪贴板/拖放拦截，以及对 `zra-image:` 引用的兼容读取。

向原作者 **YIKUYOO**、**LXX006** 及 **qrkks** 致谢。

<details>
<summary>点击查看 v1.0.0 基础融合与底层兼容性修复详情</summary>

- **适配 Zotero 10.0.10（64-bit，Gecko 140）**：补充 Zotero 10 强制校验的 `applications.zotero.update_url` 字段并将 `strict_max_version` 放宽至 `10.*`；修复冷启动主窗口未就绪时 `bootstrap.js` / `images.js` 的空窗口异常，并补充 `onMainWindowLoad` / `onMainWindowUnload` 生命周期挂载。
- **轻量、非侵入式批注评论插图**（`extension/comment-images.js`）：不替换 Zotero 原生评论框（不引入重型 Markdown/LaTeX 编辑器），支持侧边栏与悬浮弹窗「插图」按钮、评论框内 `Ctrl+V` 粘贴、拖放图片三种入口；在评论下方自动渲染完整不裁剪（`object-fit: contain`）的缩略图画廊，支持灯箱放大查看与 `×` 一键移除，并兼容显示 `zra-image:` 既有图片。
- **修复再次点击批注不显示图片与按钮的问题**：修复在 Gecko 中脱离 `Window` 上下文调用 `requestAnimationFrame` 导致的调度卡死问题，确保每次重新打开悬浮批注弹窗都能稳定注入「插图」按钮与图片预览。
- **修复拖动页内图片粘连背后文字的问题**：针对 Zotero `pdf_view_PDFView` 在窗口捕获阶段监听 `mousedown` 触发划词的问题，在拖动、缩放与点选配色期间正确阻断并复位原生选区状态（`_pointerDownTriggered` / `_clearPointerAction()` + 拖动期 `user-select: none`）。

</details>

---

## 两种图片批注方式对比与工作流

```mermaid
flowchart LR
    A["截图 / 本地图片 (PNG/JPEG/WebP/GIF)"] --> B{"选择放置方式"}
    B -->|"阅读器工具栏「图片」"| C["页内浮动图片卡片"]
    B -->|"批注「插图」 / Ctrl+V / 拖放"| D["批注评论插图画廊"]
    C --> C1["14 色单图分色 · 句图同色对应"]
    C --> C2["展开置顶 / 最小化 24px / 导出含图 PDF"]
    D --> D1["生成 zpi-image:&lt;Key&gt; 附件引用"]
    D --> D2["缩略图画廊 + 灯箱预览 · 随 Zotero 同步"]
```

| 维度 | 页内浮动图片（源自 `zotero-page-images`） | 批注评论插图（借鉴 `zotero-rich-annotation`） |
| --- | --- | --- |
| **操作入口** | 阅读器工具栏右侧 **图片** 按钮 | 批注右上角 **插图** 按钮 / 评论框内 `Ctrl+V` / 拖放图片到批注卡片 |
| **展示形式** | 悬浮在 PDF 页面坐标，可拖动、缩放、折叠、**14 色单图分色与智能叠序** | 以 `![批注图片](zpi-image:<Key>)` 存入评论，评论下方渲染缩略图画廊（点击灯箱放大） |
| **存储位置** | 本机 `Zotero 数据目录/page-image-notes/<libraryID>-<key>.json` | Zotero 原生嵌入图片附件，挂在带 `page-images-comment-assets:<pdfKey>` 标签的资源笔记下 |
| **是否随 Zotero 同步** | 否（本机独立图层；跨设备需导出/导入 JSON 备份） | **是**（评论文本随数据同步，图片附件随 Zotero 文件同步 / WebDAV 同步） |
| **包含在“导出 PDF（含图片）”中** | **是**（逐图保留对应配色与叠放顺序，与原生批注一并写入新 PDF） | 否（评论内保留引用标记；暂未实现将评论图片渲染进导出 PDF） |
| **适用场景** | 图表对照、句图同色关联、页边补充示意图、需要连同批注一起导出分享 | 为某条高亮/笔记补充截图、公式图、实验结果图并跨设备同步 |

---

## 效果演示

### 1. v1.0.1 单图独立 14 色配色 · 句图同色对应

点击任意贴图顶栏彩色圆点（或双击图片弹窗），即可为**单张贴图独立选择配色**——既可用 **Zotero 8 种原生高亮同色** 与高亮正文一一对应，也可选用 **6 套精选学术配色** 搭配加粗黑体标题在白底论文中快速定位：

![14 种卡片配色与句图同色示例](docs/assets/themes-14-showcase.svg)

<details>
<summary>点击展开 14 套内置配色方案色值与搭配速查表</summary>

#### Zotero 原生高亮同色（8 种）

| 配色名 | 标识 ID | 边框色 | 顶栏底色 | 标题文字 | 适用搭配 |
| --- | --- | --- | --- | --- | --- |
| **黄色** | `z-yellow` | `#e5b800` | `#fffbeb` | `#1f2937` | 对应 Zotero 黄色核心结论高亮 |
| **红色** | `z-red` | `#ff6666` | `#fff1f2` | `#450a0a` | 对应 Zotero 红色质疑/关键警告高亮 |
| **绿色** | `z-green` | `#5fb236` | `#f2faee` | `#143308` | 对应 Zotero 绿色实证/稳健性高亮 |
| **蓝色** | `z-blue` | `#2ea8e5` | `#eff9fe` | `#0c2d48` | 对应 Zotero 蓝色方法/定义高亮 |
| **紫色** | `z-purple` | `#a28ae5` | `#f5f2fd` | `#2e1a66` | 对应 Zotero 紫色机制/假设高亮 |
| **洋红色** | `z-magenta` | `#e56eee` | `#fdf2fe` | `#4a044e` | 对应 Zotero 洋红色补充对照高亮 |
| **橙色** | `z-orange` | `#f19837` | `#fff7ed` | `#431407` | 对应 Zotero 橙色案例/数据高亮 |
| **灰色** | `z-gray` | `#9ca3af` | `#f5f5f5` | `#1f2937` | 对应 Zotero 灰色背景说明高亮 |

#### 精选学术配色（6 种）

| 配色名 | 标识 ID | 边框色 | 顶栏底色 | 标题文字 | 风格定位 |
| --- | --- | --- | --- | --- | --- |
| **深海钴蓝**（默认） | `cobalt` | `#2563eb` | `#eff6ff` | `#0f172a` | 清爽学术蓝调，白底辨识度高 |
| **墨青黛绿** | `teal` | `#0f766e` | `#f0fdfa` | `#134e4a` | 冷静护眼青黛，适合长篇精读 |
| **极简墨黑** | `ink` | `#1e293b` | `#f1f5f9` | `#09090b` | 高对比中性灰黑，不抢高亮色 |
| **藏青深顶栏** | `navy` | `#1e3a5f` | `#1e3a5f` | `#ffffff` | 深底白字高对比，折叠条一眼定位 |
| **学院靛紫** | `indigo` | `#4f46e5` | `#eef2ff` | `#1e1b4b` | 典雅靛蓝偏紫，区别常规荧光色 |
| **胭脂酒红** | `wine` | `#9f1239` | `#fff1f2` | `#4c0519` | 沉稳重点提示，端庄醒目 |

</details>

### 2. v1.0.1 同页多图智能图层排序

同页贴了多张可折叠图片时，再也不用担心“下方折叠条压在上方展开图中间”——展开的图片框始终自动置顶于折叠条之上；多张图片同时展开时则按从上到下的顺序层叠（最下方置顶）：

![同页多图智能图层排序对比](docs/assets/layer-order-showcase.svg)

### 3. 页内浮动图片（全图展开）

直接将截图或图表卡片悬浮放置在 PDF 页面空白处，支持拖动顶栏移动（已拦截底层划词选区）、拖动右下角自由缩放：

![页内浮动图片示例](docs/assets/page-overlay-card.jpg)

### 4. 双击放大、自定义说明与弹窗分色

双击页内贴图可弹出大图预览窗口，在底部「图片说明」输入框中自定义中文或英文标题/备注，也可顺手切换该图配色并一并保存：

![自定义贴图说明示例](docs/assets/page-overlay-caption.jpg)

### 5. 最小化 / 全图自由切换

点击卡片顶栏的 `−` / `+` 按钮，可在 `24px` 最小化标题条与完整全图之间一键切换；最小化状态下仅占用一行高度，加粗黑体说明清晰可辨，不遮挡 PDF 正文阅读：

![页内图片最小化折叠示例](docs/assets/page-overlay-collapsed.jpg)

### 6. 批注评论插图

在 Zotero 原生高亮/笔记批注弹窗或侧边栏点击「插图」（或直接在评论框粘贴/拖放图片），评论下方即刻展示完整不裁剪缩略图画廊，点击可灯箱放大查看：

![批注评论插图示例](docs/assets/comment-image-popup.jpg)

---

## 安装与从 v1.0.0 升级

### 安装步骤

1. 从本仓库 [Releases](https://github.com/GuoZhongyuan-CUFE/zotero-page-images-plus/releases) 页面下载最新的 `zotero-images-1.0.1.xpi` 安装包。
2. 打开 Zotero，进入 **工具 → 插件**，点击右上角齿轮图标 → **从文件安装插件…**（或直接把 `.xpi` 拖入插件管理器窗口）。

### 从 v1.0.0 或早期测试版升级说明

- **从 `v1.0.0` 升级**：插件 ID 保持 `zotero-images@guozhongyuan-cufe.github.io` 不变，直接安装 `zotero-images-1.0.1.xpi` 即可**无缝覆盖升级**，原有的页内图片、坐标位置和批注评论插图会全部自动保留（旧记录默认显示为「深海钴蓝」，可随时在顶栏点选切换）。
- **从早期测试版 `page-images@local.research` 升级**：请先在插件管理器中卸载旧测试版，再安装 `zotero-images-1.0.1.xpi`；原有 `page-image-notes/` 数据与资源笔记会自动保留。

---

## 常用操作速查

| 功能需求 | 操作路径 | 说明 |
| --- | --- | --- |
| **放置页内图片** | 阅读器右上角 **图片 → 粘贴图片 / 选择图片…** | 支持 PNG / JPEG / WebP；进入放置状态后点击 PDF 页面即可落位（`Esc` 取消） |
| **调整位置与大小** | 拖动卡片顶栏 / 拖动右下角斜线角标 | 拖动期间已屏蔽底层 PDF 划词选区，不会粘连正文文字 |
| **独立切换单图配色** | 点击卡片顶栏 **彩色圆点按钮** | 14 套配色即点即换；展开态、24px 折叠态及导出 PDF 均生效 |
| **编辑标题说明** | **双击图片** → 填写「图片说明」→ **保存说明** | 弹窗内也可同时修改当前图片的配色 |
| **折叠 / 隐藏 / 恢复** | 顶栏 `−` / `+`、`×`；工具栏 **图片 → 隐藏图片 / 恢复上一张** | 折叠与隐藏仍会保留原坐标，并在导出 PDF 时完整展开写入 |
| **导出带图 PDF** | 工具栏 **图片 → 导出 PDF（含图片）…** | 保留原生高亮/批注与各图配色、叠放顺序，输出到文献库 `storage` 外的新文件 |
| **批注评论插图** | 点击批注右上角 **插图** / 评论框 `Ctrl+V` / 拖放图片 | 支持 PNG / JPEG / GIF / WebP（<= 20 MB），支持灯箱放大与 `×` 移除 |

---

## 运行环境、存储与限制

- **兼容范围**：`strict_min_version` 为 `7.0`、`strict_max_version` 为 `10.*`，支持 **Zotero 7 / 8 / 9 / 10**。已在 **Windows 11 / Zotero 10.0.10–10.0.11 (64-bit)** 完成实机验证；**Zotero 7 / 8 / 9** 已在代码层面补齐核心 API 跨版本兜底（`nsIFilePicker`、`Timer`、`md5` 兼容），当前作为实验性支持，欢迎提交 Issue 反馈实机体验；Zotero 6 不支持。macOS、Linux 及移动端尚未完成实机验证；界面语言当前为中文。
- **页内浮动图片限制**：每份 PDF 最多保存 100 条记录 / 80 MB（含软删除记录以便恢复）；不修改原始 PDF，但若原 PDF 发生内容变化（MD5 不匹配），插件会锁定该文档的图片定位以防错位。加密、数字签名或带非零固有页面旋转的 PDF 尚未经过实机导出验收。
- **批注评论插图限制**：请勿手动删除带 `page-images-comment-assets:<pdfKey>` 标签的资源笔记或其子附件，否则评论中的对应图片将无法加载；从评论中移除图片标记时不会自动删除底层附件文件（与 `zotero-rich-annotation` 行为一致）。
- **隐私与安全**：无任何网络请求、遥测、账号或在线翻译接口；仅通过文件头魔数校验图片格式，绝不加载外部 `http(s)://` 或本地 `file://` 图片路径。

<details>
<summary>常见问题（FAQ）</summary>

1. **为什么升级后旧的页内贴图还是蓝色，没有自动变成不同颜色？**
   旧版本（`v1.0.0`）记录里不含单图配色字段，升级到 `v1.0.1` 后会安全兼容并默认采用「深海钴蓝」；只需点击任意图片顶栏的彩色圆点按钮即可按需切换并持久化保存。
2. **折叠状态的 24px 窄条还能切换配色吗？**
   可以。配色菜单挂载在 PDF 阅读器顶层并以固定定位贴边弹出，不会被折叠卡片的 `overflow: hidden` 裁切。
3. **导出含图 PDF 应该点哪个按钮？**
   请务必使用阅读器右上角 **图片 → 导出 PDF（含图片）…**，不要使用 Zotero 原生 `文件 → 导出 PDF`，否则独立页内图片图层不会被写入导出件。

</details>

---

## 开发与构建

需要 **Node.js 22+**、**npm** 和 **Python 3.10+**（构建脚本仅使用 Python 标准库）。

```sh
npm ci
npm run check
npm run vendor:check
npm test
npm run build
```

构建完成后，安装包、`update.json` 与 `SHA256SUMS.txt` 会生成在 `dist/` 目录中。若当前环境未安装 `node_modules`，也可直接运行零外部依赖的离线回归测试：

```sh
npm run test:offline
```

### 目录结构

```text
extension/
  manifest.json            插件清单（Zotero 7.0 - 10.*，当前 v1.0.1）
  bootstrap.js             Zotero 7-10 启动/卸载、定时器回退与主窗口生命周期钩子
  core.js                  页内图片坐标换算、单图主题校验与本地 JSON 校验
  images.js                页内浮动图片图层、14 色分色、智能叠序、PDF 导出与防划词拖动控制
  comment-images.js        批注评论插图、资源笔记存储、画廊预览与灯箱
  pdf-lib.js               内置 pdf-lib 1.17.1 打包文件及第三方许可
tests/
  plugin.test.cjs          jsdom 完整行为测试与 pdf-lib 导出往返测试
  vendor.test.cjs          第三方 pdf-lib 一致性测试
  comment-images.test.cjs  零依赖批注评论插图回归测试
  drag-selection.test.cjs  零依赖拖图防文字粘连回归测试
  theme-switcher.test.cjs  零依赖 14 色单图分色与持久化测试
  layer-order.test.cjs     零依赖同页多图图层排序与导出叠序测试
  compat-zotero7.test.cjs  零依赖 Zotero 7-10 API 跨版本回退测试
scripts/
  build.py                 确定性 XPI 构建与 update.json 生成脚本
  vendor.cjs               pdf-lib 校验脚本
docs/
  USAGE.md                 详细使用说明
  VALIDATION.md            实机与自动化测试记录
  assets/                  效果截图与功能示意图
```

---

## 许可证

本项目延续上游项目采用 **[MIT 许可证](LICENSE)**。内置的 `pdf-lib 1.17.1` 同样采用 MIT 许可证，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。本项目为独立开源工具，与 Zotero 官方无隶属关系。
