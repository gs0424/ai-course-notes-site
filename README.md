# AI 课程笔记网站

一个无需构建工具即可部署的静态课堂笔记网站。

## 文件结构

```text
ai-course-notes-site/
├── index.html      # 网站内容
├── styles.css      # 视觉样式与响应式布局
├── script.js       # 搜索、目录、主题与清单交互
├── note.md         # 可下载的 Markdown 笔记
└── README.md
```

## 本地查看

直接打开 `index.html` 即可浏览。也可以在当前目录启动任意静态文件服务器。

## 更新笔记

- 修改正文：编辑 `index.html` 中对应的 `section.chapter`。
- 更新目录：同步修改侧边栏 `.chapter-nav` 和章节的 `id`、`data-chapter`。
- 更新 Markdown 版本：替换 `note.md`。

## 发布到 GitHub Pages

1. 将目录中的文件上传到 GitHub 仓库根目录。
2. 打开仓库的 **Settings → Pages**。
3. 在 **Build and deployment** 中选择 **Deploy from a branch**。
4. 选择 `main` 分支和 `/ (root)` 目录并保存。
5. 等待 Pages 构建完成，即可通过公开地址访问。
