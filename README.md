# Zotero-images V 1.0.0（页内图片增强版）

[English](README.en.md) · [下载安装包](https://github.com/GuoZhongyuan-CUFE/zotero-page-images-plus/releases) · [问题反馈](https://github.com/GuoZhongyuan-CUFE/zotero-page-images-plus/issues) · [使用说明](docs/USAGE.md) · [验证状态](docs/VALIDATION.md)

面向 **Zotero 10**（实机验证于 **Windows / Zotero 10.0.10 64-bit**）的 PDF 图片批注增强插件：既可以在 PDF 页面空白处直接放置、拖动、缩放并导出图片卡片，也可以直接在 Zotero 原生批注的**评论框**中插入并预览图片。

## 项目来源与致谢

本项目是在以下两个开源 Zotero 10 插件（均采用 MIT 许可证）的基础上**融合改造**而成的衍生增强版本：

1. **[YIKUYOO/zotero-page-images](https://github.com/YIKUYOO/zotero-page-images)**（`v1.0.0-beta.1`，MIT License）
   - 作为本项目的基础代码框架，提供了**页内浮动图片卡片**（放置、拖动、缩放、折叠/隐藏/恢复、说明编辑）、本地 JSON 备份与校验，以及基于 `pdf-lib` 的**含图 PDF 导出（保留原生批注）**功能。
2. **[LXX006/zotero-rich-annotation](https://github.com/LXX006/zotero-rich-annotation)**（`v0.3.3`，MIT License；其上游为 [qrkks/zotero-annotation-markdown](https://github.com/qrkks/zotero-annotation-markdown)）
   - 借鉴其**“批注评论中插图”**核心设计，包括：通过 `Zotero.Attachments.importEmbeddedImage()` 将图片作为受管附件存入单 PDF 专属资源笔记、基于文件头魔数的图片格式校验、Gecko 跨隔间 `Components.utils.cloneInto` 处理、捕获阶段剪贴板/拖放拦截，以及对 `zra-image:` 引用的兼容读取。

向原作者 **YIKUYOO**、**LXX006** 及 **qrkks** 致谢。

### 本项目的新增融合与修复

- **适配 Zotero 10.0.10（64-bit，Gecko 140）**：补充 Zotero 10 强制校验的 `applications.zotero.update_url` 字段并将 `strict_max_version` 放宽至 `10.*`；修复冷启动主窗口未就绪时 `bootstrap.js` / `images.js` 的空窗口异常，并补充 `onMainWindowLoad` / `onMainWindowUnload` 生命周期挂载。
- **轻量、非侵入式批注评论插图**（`extension/comment-images.js`）：不替换 Zotero 原生评论框（不引入重型 Markdown/LaTeX 编辑器），支持侧边栏与悬浮弹窗「插图」按钮、评论框内 `Ctrl+V` 粘贴、拖放图片三种入口；在评论下方自动渲染完整不裁剪（`object-fit: contain`）的缩略图画廊，支持灯箱放大查看与 `×` 一键移除，并兼容显示 `zra-image:` 既有图片。
- **修复再次点击批注不显示图片与按钮的问题**：修复在 Gecko 中脱离 `Window` 上下文调用 `requestAnimationFrame` 导致的调度卡死问题，确保每次重新打开悬浮批注弹窗都能稳定注入「插图」按钮与图片预览。
- **修复拖动页内图片粘连背后文字的问题**：针对 Zotero `pdf_view_PDFView` 在窗口捕获阶段监听 `mousedown` 触发划词的问题，在拖动与点击卡片期间正确阻断并复位原生选区状态（`_pointerDownTriggered` / `_clearPointerAction()` + 拖动期 `user-select: none`）。

---

## 两种图片批注方式对比

| 维度 | 页内浮动图片（源自 `zotero-page-images`） | 批注评论插图（借鉴 `zotero-rich-annotation`） |
| --- | --- | --- |
| **操作入口** | 阅读器工具栏右侧 **图片** 按钮 | 批注右上角 **插图** 按钮 / 评论框内 `Ctrl+V` / 拖放图片到批注卡片 |
| **展示形式** | 直接悬浮在 PDF 页面指定坐标，可拖动、缩放、折叠 | 以 `![批注图片](zpi-image:<Key>)` 保存在评论中，并在评论下方展示缩略图画廊（点击放大） |
| **存储位置** | 本机 `Zotero 数据目录/page-image-notes/<libraryID>-<key>.json` | Zotero 原生嵌入图片附件，挂在带 `page-images-comment-assets:<pdfKey>` 标签的资源笔记下 |
| **是否随 Zotero 同步** | 否（本机独立图层；跨设备需导出/导入 JSON 备份） | **是**（评论文本随数据同步，图片附件随 Zotero 文件同步 / WebDAV 同步） |
| **包含在“导出 PDF（含图片）”中** | **是**（与 Zotero 原生批注一并写入新 PDF） | 否（评论内保留引用标记；暂未实现将评论图片渲染进导出 PDF） |
| **适用场景** | 图表对照、页边补充示意图、需要把图片连同批注一起导出分享 | 为某条高亮/笔记补充截图、公式图、实验结果图并随库同步 |

---

## 效果演示

### 1. 页内浮动图片（全图展开）

直接将截图或图表卡片悬浮放置在 PDF 页面空白处，支持拖动顶栏移动、拖动右下角自由缩放：

![页内浮动图片示例](docs/assets/page-overlay-card.jpg)

### 2. 双击放大与自定义贴图说明

双击页内贴图可弹出大图预览窗口，并在底部「图片说明」输入框中自定义中文或英文标题/备注并保存：

![自定义贴图说明示例](docs/assets/page-overlay-caption.jpg)

### 3. 最小化 / 全图自由切换

点击卡片顶栏的 `−` / `+` 按钮，可在最小化标题条与完整全图之间一键切换；最小化状态下仅占用一行高度，既不遮挡 PDF 正文阅读，又能直观展示自定义的贴图说明：

![页内图片最小化折叠示例](docs/assets/page-overlay-collapsed.jpg)

### 4. 批注评论插图

在 Zotero 原生高亮/笔记批注弹窗或侧边栏点击「插图」（或直接在评论框粘贴/拖放图片），评论下方即刻展示完整缩略图画廊，点击可灯箱放大查看：

![批注评论插图示例](docs/assets/comment-image-popup.jpg)

---

## 安装与使用

1. 从本仓库 [Releases](https://github.com/GuoZhongyuan-CUFE/zotero-page-images-plus/releases) 页面下载最新的 `zotero-images-1.0.0.xpi` 安装包。
2. 打开 Zotero，进入 **工具 → 插件**，点击右上角齿轮图标 → **从文件安装插件…**，选择 `.xpi` 文件。
   > 若此前安装过测试版 `page-images@local.research`，因本版已切换为独立插件 ID（`zotero-images@guozhongyuan-cufe.github.io`），请先在插件管理器中卸载旧测试版再安装本版；原有的 `page-image-notes/` 本地贴图数据与批注资源笔记会自动保留，不会丢失。
3. **使用页内浮动图片**：
   - 打开 PDF，点击工具栏右侧 **图片** → **粘贴图片** 或 **选择图片…**（支持 PNG / JPEG / WebP），点击 PDF 页面放置（按 `Esc` 取消）。
   - 拖动顶栏移动，拖动右下角缩放；双击图片可放大并自定义贴图说明，点击顶栏 `−` / `+` 可在最小化标题条与全图之间自由切换；分享时使用 **图片 → 导出 PDF（含图片）…**（切勿使用 Zotero 原生导出/打印，且不可覆盖原 PDF）。
4. **使用批注评论插图**：
   - 选中或打开一条 PDF 高亮/文本/注释批注，点击批注右上角 **插图**（选择「粘贴图片」或「选择图片…」），或直接在评论框内 `Ctrl+V` 粘贴、将本地图片拖放到批注卡片上（支持 PNG / JPEG / GIF / WebP，单张不超过 20 MB）。
   - 评论下方会自动出现缩略图：点击可灯箱放大（`Esc` 关闭），悬停点击右上角 `×` 可从评论中移除该图片引用。

---

## 运行环境、存储与限制

- **兼容范围**：面向 Windows 上的 **Zotero 10.0.x**（已实机验证 **10.0.10 64-bit**）。Zotero 7/8、macOS、Linux 及移动端尚未完成实机验证；界面语言当前为中文。
- **页内浮动图片限制**：每份 PDF 最多保存 100 条记录 / 80 MB（含软删除记录以便恢复）；不修改原始 PDF，但若原 PDF 发生内容变化（MD5 不匹配），插件会锁定该文档的图片定位以防错位。加密、数字签名或带非零固有页面旋转的 PDF 尚未经过实机导出验收。
- **批注评论插图限制**：请勿手动删除带 `page-images-comment-assets:<pdfKey>` 标签的资源笔记或其子附件，否则评论中的对应图片将无法加载；从评论中移除图片标记时不会自动删除底层附件文件（与 `zotero-rich-annotation` 行为一致）。
- **隐私与安全**：无任何网络请求、遥测、账号或在线翻译接口；仅通过文件头魔数校验图片格式，绝不加载外部 `http(s)://` 或本地 `file://` 图片路径。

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

构建完成后，安装包、`update.json` 与 `SHA256SUMS.txt` 会生成在 `dist/` 目录中。若当前环境未安装 `node_modules`，也可直接运行零外部依赖的回归测试：

```sh
npm run test:offline
```

### 目录结构

```text
extension/
  manifest.json            插件清单（Zotero 10.0 - 10.*）
  bootstrap.js             Zotero 10 启动/卸载与主窗口生命周期钩子
  core.js                  页内图片坐标换算与本地 JSON 校验
  images.js                页内浮动图片图层、PDF 导出与防划词拖动控制
  comment-images.js        批注评论插图、资源笔记存储、画廊预览与灯箱
  pdf-lib.js               内置 pdf-lib 1.17.1 打包文件及第三方许可
tests/                     jsdom 行为测试、pdf-lib 测试与零依赖回归测试
scripts/                   确定性 XPI 构建脚本与第三方依赖校验脚本
docs/                      详细使用说明与验证记录
```

---

## 许可证

本项目延续上游项目采用 **[MIT 许可证](LICENSE)**。内置的 `pdf-lib 1.17.1` 同样采用 MIT 许可证，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。本项目为独立开源工具，与 Zotero 官方无隶属关系。
