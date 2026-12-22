# 幕光 MUGUANG

正版免费的影视发现与播放平台。只收录公共领域、开放授权与官方免费的内容，不提供任何盗版、盗链或付费墙破解。

## 在线访问

- 官网：<http://42.121.218.229/muguang/>（部署于阿里云 ECS，nginx 静态托管，子路径 /muguang/）

## 功能

- **电影 / 电视剧 / 动画** 三大栏目，每个栏目都支持搜索与排序
- **多集剧集**：剧集列表 + 逐集播放
- **MP4 / WebM / HLS** 三种格式播放
- 收藏与观看记录（保存在浏览器本地）
- 响应式布局（桌面端 + 移动端）

## 技术栈

React 19 · TypeScript · Vite 6 · hls.js · lucide-react

## 本地运行

```bash
npm install
npm run dev
```

## 构建

```bash
npm run build   # 产物输出到 dist/
```

## 内容来源

片库由脚本从 Wikimedia Commons 等开放目录批量生成（公共领域 / 开放授权影片），
封面使用公开缩略图或原创视觉。影片文件由源站（Wikimedia、W3C、Unified Streaming 等）直接提供。

## 许可证

[MIT](./LICENSE)
