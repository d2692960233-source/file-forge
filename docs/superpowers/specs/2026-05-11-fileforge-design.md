# FileForge — 全能文件转换器 设计文档

**日期**: 2026-05-11
**类型**: 纯前端 Web 应用 + PWA

## 概述

FileForge 是一个零成本部署的全能文件格式转换工具。所有处理在浏览器本地完成，不上传任何文件到服务器。支持图片、文档、音频三大类格式的转换、无损压缩和去水印。作为 PWA 可安装到桌面/手机主屏幕。

## 技术架构

```
index.html (主页面)
├── css/style.css                    # 全局样式
├── js/
│   ├── app.js                       # 主控：文件类型识别 + 操作分发
│   ├── converter.js                 # 格式转换引擎
│   ├── compression.js               # 无损/有损压缩引擎
│   ├── watermark.js                 # 去水印引擎
│   ├── ui.js                        # UI交互（拖拽、进度、状态）
│   └── pwa.js                       # PWA注册 + Service Worker通信
├── sw.js                            # Service Worker（离线缓存 + FFmpeg缓存）
├── manifest.json                    # PWA清单
└── assets/icons/                    # PWA图标 (192x192, 512x512)
```

**核心原则**：
- 所有处理在浏览器本地完成，文件不上传任何服务器
- 第三方库通过 CDN 按需加载，不加构建步骤
- FFmpeg.wasm（31MB）仅在首次使用音频功能时按需加载，由 Service Worker 缓存
- 图片处理全部使用浏览器原生 Canvas API，零依赖

## 第三方依赖

| 库 | CDN 地址 | 用途 | 加载策略 |
|-----|---------|------|---------|
| PDF-lib | cdnjs | PDF生成/修改 | 首次PDF操作时加载 |
| pdf.js | mozilla CDN | PDF渲染 | 首次PDF操作时加载 |
| mammoth.js | cdnjs | Word → HTML | 首次Word操作时加载 |
| SheetJS | cdnjs | Excel解析生成 | 首次Excel操作时加载 |
| marked | cdnjs | Markdown渲染 | 首次MD操作时加载 |
| JSZip | cdnjs | 文档压缩/批量下载 | 首次压缩/批量时加载 |
| FFmpeg.wasm | unpkg | 音频格式转换+压缩 | 首次音频操作时加载 |
| Turndown | cdnjs | HTML → Markdown | 首次HTML转MD时加载 |

## 功能设计

### 1. 格式转换矩阵

**图片**（纯 Canvas API，零依赖）：
```
PNG ↔ JPEG ↔ WebP ↔ AVIF ↔ BMP ↔ ICO
SVG → PNG（Canvas渲染）
```

**文档**：
```
PDF  → PNG/JPEG/HTML/TXT (pdf.js渲染)
     ← PNG/JPEG/HTML/TXT (PDF-lib生成)
Word → HTML/MD/TXT/PDF (mammoth.js解析)
Excel → CSV/JSON/HTML/PDF (SheetJS)
MD   ↔ HTML/TXT/PDF (marked渲染 + PDF-lib)
CSV  ↔ JSON/Excel (SheetJS)
TXT  → PDF/HTML/MD
```

**音频**（FFmpeg.wasm 按需加载）：
```
MP3 ↔ WAV ↔ OGG ↔ AAC ↔ FLAC ↔ M4A
```

灰色按钮标识不可转换方向。

### 2. 无损压缩引擎

| 类型 | 方法 | 预期效果 |
|------|------|---------|
| PNG | Canvas重编码 + 索引色优化 | 减小10-40% |
| JPEG | 元数据剥离 + 渐进式最优编码 | 减小5-15% |
| WebP | Canvas重编，无损模式 | 减小5-20% |
| PDF | 内嵌图片重压缩 + 字体子集化 | 减小20-50% |
| DOCX/XLSX | JSZip内部流重压缩(本质为ZIP) | 减小10-30% |
| 音频 | FFmpeg降比特率(可选有损/无损) | 用户可调节 |

压缩前后文件大小对比显示，质量滑块实时预览。

### 3. 去水印

**图片去水印**：
- 用户在图片上框选水印区域
- 提供三种处理方式：
  - 智能填充（内容感知填充简化版，用周边像素填充选中区）
  - 高斯模糊（选中区域模糊处理）
  - 裁剪（直接切除含水印区域）
- 左右对比预览：原图 vs 处理后

**PDF去水印**：
- pdf.js逐页渲染 → 检测半透明层/重复文字水印
- PDF-lib移除对应图层或覆盖白色遮罩
- 逐页预览确认

### 4. 工具箱

- 批量重命名
- 文件格式检测（MIME识别）
- 元数据查看（EXIF等）
- 批量导出为ZIP

## UI设计

- **风格**: 暗色主题，深灰底(#0d1117)，卡片式面板，毛玻璃模糊效果
- **强调色**: 单一电光蓝(#3b82f6)，其余全部灰阶
- **字体**: 系统默认，无装饰，靠留白营造高级感
- **动画**: 仅hover微妙过渡，拖拽时区域加亮边框
- **响应式**: 手机/平板/桌面全适配
- **布局**: 顶部标题栏 — 中央拖拽区 — 底部操作栏/结果区

## PWA配置

- manifest.json 配置 name/icons/theme_color
- Service Worker 缓存所有静态资源 + CDN库
- 离线可用（已加载过的功能离线工作）
- 可安装到桌面/主屏幕，像原生APP

## 部署

- GitHub Pages（免费，无限流量）
- 或 Cloudflare Pages（国内访问更快）
- 自定义域名绑定
- HTTPS 自动提供（PWA必须）

## 错误处理

- 不支持的格式给出明确提示
- 转换失败显示具体原因
- 大文件（>100MB）预警并建议压缩
- 浏览器不支持某格式时推荐替代格式
- FFmpeg加载失败时音频功能降级提示

## 不做的事

- 视频格式转换/压缩（第一版不做）
- 视频去水印（纯前端不可行）
- 用户账户/登录系统（完全本地化）
- 后端存储（零服务器）
- 构建工具/打包（保持简单）
