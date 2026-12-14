# 音之形 · 靈母 | The Shape of Sound

**个人非商业使用免费；商业使用须事先取得作者书面许可。**

**Free for personal, non-commercial use. Commercial use requires the author's prior written permission.**

一个小小的音乐玩具：让一位叫「靈母」的光之精灵在宇宙里旅行，随着音乐舒展、流动和起舞。做这个项目只是因为觉得有趣，希望它也能为你带来几分钟的快乐。

A little music toy: a spirit of light named Lingmu travels through space and dances with your music. This project was made for fun and shared in the hope that it brings you a few joyful moments.

**[在线体验 / Try it online](https://wilsonwen1971-byte.github.io/shape-of-sound/)** · [备用地址 / Alternative site](https://wenxin.top/music/index.html)

## 软件画面 | Screenshots

以下是应用实际运行时的画面；灵母和星空会随着音乐与每次旅程而变化。

These screenshots show the application in use. Lingmu and the starfield change with the music and each journey.

![选择语言时，红色的灵母漂浮在星海中 / The red spirit floats among the stars as you choose a language](screenshot-language.jpg)

选择语言，开启一段星海之旅。  
Choose a language and begin a journey among the stars.

![灵母在星云和新星旁随音乐流动 / Lingmu flows to the music beside a nebula and a nova](screenshot-starlight.jpg)

音乐流动时，光点舒展、聚拢、旋转。  
As the music flows, the particles spread, gather, and turn.

![灵母经过黑洞，字幕讲述她的故事 / Lingmu passes a black hole while captions tell her story](screenshot-blackhole.jpg)

穿越星云、行星与黑洞，聆听靈母的故事。  
Travel past nebulae, planets, and a black hole while listening to Lingmu's story.

## 如何使用 | How to use

1. 打开页面，选择中文、English、Español 或 Français。  
   Open the page and choose Chinese, English, Spanish, or French.
2. 点击播放，欣赏约一分钟的序章。字幕结束后，底部会出现操作菜单。  
   Press play to watch the approximately one-minute prologue. The controls appear after the captions finish.
3. 在菜单中选择 **星海歸途（樣本）**、**本機音樂**或**麥克風**。麦克风需要浏览器授权。  
   Choose the **Homeward (Sample)** track, a **local music file**, or the **microphone**. The microphone requires browser permission.
4. 使用右上角设置按钮调整声音灵敏度、形体大小和亮度，或重播序章。  
   Use the settings button in the upper right to adjust sound sensitivity, spirit size, and brightness, or replay the prologue.

也可以下载本仓库，用浏览器打开 `index.html`；页面已内含画面和样本音乐。推荐使用支持 WebGL 的新版 Chrome 或 Edge，并开启图形加速。在线使用麦克风需要 HTTPS 或 localhost。

You can also download this repository and open `index.html` in a browser; the page includes its visuals and sample music. A recent WebGL-capable Chrome or Edge with graphics acceleration is recommended. Online microphone use requires HTTPS or localhost.

## 它是怎么做的 | How it works

网页使用 HTML、CSS 和 JavaScript 编写，用 Three.js 和 WebGL 绘制粒子与宇宙场景，通过浏览器的 Web Audio API 分析声音。画面根据音量、频率、节奏和估计的旋律起伏变化，是一种艺术表达，不能准确识别人的情绪。

The page uses HTML, CSS, and JavaScript, with Three.js and WebGL for the particles and space scenes, and the browser's Web Audio API to analyze sound. Its visuals respond to volume, frequency, rhythm, and estimated melodic movement; they are an artistic interpretation, not a reliable detector of human emotion.

本机音乐和麦克风声音直接在浏览器中处理，不需要账号或服务器处理音频。麦克风只有在点击按钮并授权后才会启用。

Local music and microphone audio are processed in the browser, without an account or server-side audio processing. The microphone is enabled only after you select it and grant permission.

## 从源代码构建 | Build from source

仓库中的 `index.html` 是已经构建好的独立网页。如需修改代码，安装 Node.js 和 npm 后，在项目目录运行：

The repository's `index.html` is already built and self-contained. To modify the code, install Node.js and npm, then run the following in the project directory:

```bash
npm ci
npm run build
```

构建会重新生成 `index.html`。`main.js`、`tide.js`、`fluid.js`、`cosmos.js`、`listen.js`、`melody.js` 和 `phrases.js` 等是主要源文件；`index.template.html` 包含页面结构和样式，`locales.js` 保存四种语言的文字。样本音乐和三个 WebP 图像会被嵌入生成的网页。

The build regenerates `index.html`. Main source files include `main.js`, `tide.js`, `fluid.js`, `cosmos.js`, `listen.js`, `melody.js`, and `phrases.js`. `index.template.html` contains the page structure and styling, while `locales.js` contains the four languages. The sample music and three WebP images are embedded in the generated page.

## 使用许可 | License

本项目当前版本免费供个人非商业使用；禁止未经作者事先书面许可的商业使用。允许在非商业条件下分享，须保留版权和许可声明。完整条款请看 [LICENSE](LICENSE)，第三方组件许可请看 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

The current project version is free for personal, non-commercial use. Commercial use is prohibited without the author's prior written permission. Non-commercial sharing is permitted with the copyright and license notices retained. See [LICENSE](LICENSE) for the full terms and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for third-party licenses.

许可历史：V1.14 曾于 2026 年 12 月 14 日按 MIT 许可公开发布；当前许可不撤销他人依据该早期版本已获得的授权。

License history: V1.14 was publicly released under the MIT License on December 14, 2026; the current license does not revoke permissions already received under that earlier version.
