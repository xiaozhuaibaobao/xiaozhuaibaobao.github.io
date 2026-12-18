# 小猪爱宝宝

> 噜噜和噜妹的小小宇宙：一条围巾、七个「如果」，和数不清、想和你一起过的明天。

[![Deploy to GitHub Pages](https://github.com/xiaozhuaibaobao/xiaozhuaibaobao.github.io/actions/workflows/pages.yml/badge.svg)](https://github.com/xiaozhuaibaobao/xiaozhuaibaobao.github.io/actions/workflows/pages.yml)

![小猪爱宝宝预览](assets/img/og-cover.jpg)

**线上地址**：<https://xiaozhuaibaobao.github.io/>  
**GitHub 仓库**：<https://github.com/xiaozhuaibaobao/xiaozhuaibaobao.github.io>

这是一个纯静态、零运行时依赖的个人主页。它把「小猪永远爱宝宝」做成了一封可以点开、可以听、可以收藏的网页情书。

## 有什么好玩的

- **电影感开屏**：手写「小猪爱宝宝」、漂浮的小卡片和会呼吸的插画。
- **七个「如果」**：七幅专属插画 + 七种回答，可以自动轮播，也可以点选、用 `↑ ↓ ← →` 切换。
- **红线日记**：一条随滚动生长的红线，把「初见、习惯、并肩、以后」串起来。
- **一封真的能拆开的信**：信封上的火漆章、信纸弹窗和飘落的爱心。
- **把喜欢存进明天**：按一下大红心，收集一次心动；数字会保存在浏览器里，下次回来还在。
- **会自己响的小情歌**：用 Web Audio 现场合成的 4 小节音乐盒，没有外部音频文件，点右上角「小情歌」即可播放。
- **鼠标爱心拖尾**：桌面端移动鼠标时会掉下小爱心。
- **细节控**：响应式布局、键盘可达、`prefers-reduced-motion`、无外部 CDN、自托管字体子集。
- **彩蛋**：信纸打开时会有爱心彩纸；信里藏着一句最重要的话。

## 本地预览

不需要安装任何依赖。在这个文件夹里启动一个静态服务器即可：

```bash
# 任选一种
python -m http.server 8000
npx serve .
```

然后打开 <http://localhost:8000>。直接双击 `index.html` 也能看，但通过本地服务器打开时字体的加载和音频行为最接近线上效果。

## 已经挂到 GitHub Pages

当前线上地址是 <https://xiaozhuaibaobao.github.io/>，仓库的 Pages 发布方式已经设置为 **GitHub Actions**。`.github/workflows/pages.yml` 会在每次推送到 `main` 时自动构建并发布，通常几十秒完成。

日常更新只需要：

```bash
git add .
git commit -m "更新主页内容"
git push
```

也可以到仓库的 **Actions** 页面手动运行 `Deploy to GitHub Pages`（`workflow_dispatch`）。

### 迁移到别的账号或改名

1. 在 GitHub 新建一个公开仓库（公开仓库才能免费使用 Pages）。
2. 把 `index.html` 里 `canonical`、`og:url`、`og:image`、`twitter:image` 中的账号名和仓库名换成新地址。
3. 把代码推送到新仓库的 `main` 分支：

   ```bash
   git remote set-url origin https://github.com/<新的用户名>/<新的仓库名>.git
   git push -u origin main
   ```

   如果是一个全新的本地副本，用 `git init`、`git add .`、`git commit`、`git branch -M main`，再添加新的远端。
4. 打开仓库的 **Settings → Pages**，把 **Build and deployment → Source** 设为 **GitHub Actions**。之后的推送会由 `pages.yml` 自动发布。

如果不想用 Actions，也可以把 Source 改成 **Deploy from a branch**，分支选 `main`、目录选 `/ (root)`；仓库里的 `.nojekyll` 会避免 Jekyll 处理静态文件。

### 关于个人主页根地址

当前仓库名是 `xiaozhuaibaobao.github.io`，所以站点直接发布在根地址 <https://xiaozhuaibaobao.github.io/>。如果以后改成普通仓库名，则会发布到 `https://<用户名>.github.io/<仓库名>/`；本站所有资源都使用相对路径，不需要改文件名或路径。

### 分享卡片

分享卡片图片是 `assets/img/og-cover.jpg`（1200×630），`index.html` 里的 `og:image` 和 `twitter:image` 已经指向线上完整地址。如果换了域名，记得把这两处和 `canonical`、`og:url` 一起更新，例如：

```html
<meta property="og:image" content="https://<你的用户名>.github.io/assets/img/og-cover.jpg">
```

## 想改成你们自己的版本

| 想改什么 | 去哪里改 |
| --- | --- |
| 标题、正文、信的内容 | `index.html` |
| 七个「如果」的标题、回答、备注 | `assets/js/main.js` 中的 `worlds` 数组 |
| 配色、字体、圆角、间距 | `assets/css/style.css` 顶部的 `:root` 变量 |
| 初始心动值（默认 520） | `assets/js/main.js` 中的 `let heartCount = 520` |
| 七幅插画 | 替换 `assets/img/world-01.webp` ~ `world-07.webp` |
| 首页大图、关于页照片 | `assets/img/hero.webp`、`assets/img/about-pair.webp` |
| 信纸里的落款和情话 | `index.html` 的 `#letterDialog` |
| 小情歌旋律 | `assets/js/main.js` 中的 `chords` 和 `melody` 数组 |

> 小提示：修改中文文案后，自托管字体是只包含现有文案的子集；新出现的生僻字会自动回退到系统字体。如果希望新文案也完全使用定制字体，可以重新运行字体子集化。字体文件位于 `assets/fonts/`。

## 目录结构

```text
.
├── index.html                  # 单页结构、全部文案
├── assets/
│   ├── css/style.css           # 样式、动效、响应式
│   ├── js/main.js              # 交互、音频、动画逻辑
│   ├── img/                    # 插画、图标、分享卡片
│   └── fonts/                  # 自托管字体子集与 OFL 授权文本
├── .github/workflows/pages.yml # GitHub Pages 自动部署
├── site.webmanifest
├── .nojekyll
├── .gitignore
└── README.md
```

`_raw/` 是制作过程中的大图、字体源文件和工作稿，已写入 `.gitignore`，不会进入仓库或 Pages 构建产物。

## 字体与插画

- **字体**：Ma Shan Zheng（马善政毛笔楷书）、ZCOOL XiaoWei（站酷小薇）、Noto Serif SC、Cormorant Garamond，均以 SIL Open Font License 授权，已按本站文案子集化后自托管；授权文本见 `assets/fonts/licenses/`。
- **插画**：基于「噜噜和噜妹」毛绒形象生成的 7 幅场景插画与 1 张首页主视觉，保存在 `assets/img/`。
- **音乐**：全部由 `assets/js/main.js` 中的 Web Audio 代码现场合成，不使用采样。
- **图标与装饰**：手写 SVG，无第三方图标库。

## 说明

这是一个写给「宝宝」的私人小主页。欢迎参考代码和布局，但请把插画与文案留给噜噜和噜妹；不要直接搬运去商用或冒充原创。

---

小猪永远爱宝宝。永远，永远。
