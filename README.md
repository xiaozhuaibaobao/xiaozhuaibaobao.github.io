# 小猪爱宝宝

> 噜噜和噜妹的小小宇宙：一条围巾、七个「如果」，和数不清、想和你一起过的明天。

![小猪爱宝宝预览](assets/img/og-cover.jpg)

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

## 挂到 GitHub Pages

### 方式一：GitHub Actions 自动部署（推荐）

1. 在 GitHub 新建一个仓库，例如 `xiaozhu-ai-baobao`（公开仓库才能免费使用 Pages）。
2. 把本目录的代码推送到 `main` 分支：

   ```bash
   git init
   git add .
   git commit -m "给小猪和宝宝的小宇宙"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/xiaozhu-ai-baobao.git
   git push -u origin main
   ```

3. 打开仓库的 **Settings → Pages**，把 **Build and deployment → Source** 设为 **GitHub Actions**。
4. 仓库已经包含 `.github/workflows/pages.yml`。每次推送到 `main`，Actions 会自动发布到：

   `https://<你的用户名>.github.io/xiaozhu-ai-baobao/`

   第一次部署需要等待 1–2 分钟；在仓库的 **Actions** 页面可以看到进度。

### 方式二：直接从分支发布

如果不想用 Actions，也可以：

**Settings → Pages → Build and deployment → Source** 选择 **Deploy from a branch**，分支选 `main`，目录选 `/ (root)`，保存即可。仓库里的 `.nojekyll` 会避免 Jekyll 处理静态文件。

### 换成个人主页根地址

如果仓库名是 `<你的用户名>.github.io`，Pages 会直接发布到 `https://<你的用户名>.github.io/`。本站所有资源都使用相对路径，不需要改文件名或路径。

### 部署后更新分享卡片

`index.html` 里的 `og:image` 和 `twitter:image` 目前使用相对地址。部署完成后，建议把这两处改成完整的线上地址，这样微信、X（Twitter）、Discord 等平台抓取分享卡片时更稳定，例如：

```html
<meta property="og:image" content="https://<你的用户名>.github.io/xiaozhu-ai-baobao/assets/img/og-cover.jpg">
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
