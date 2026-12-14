# 音之形 · 靈母 | The Shape of Sound

一个小小的音乐玩具：让一位叫「靈母」的光之精灵在宇宙里旅行，随着音乐舒展、流动和起舞。

做这个项目只是因为觉得有趣。希望它也能为你带来几分钟的快乐。欢迎自由使用、修改和分享。✨

**[在线体验](https://wenxin.top/music/index.html)** · [English](#english)

## 如何使用

1. 打开页面，选择中文、English、Español 或 Français。
2. 点击播放，欣赏大约一分钟的序章。字幕结束后，底部会出现操作菜单。
3. 菜单中可以选择：
   - **星海歸途（樣本）**：播放或暂停内置的样本音乐。
   - **本機音樂**：选择电脑或手机上的音乐文件。
   - **麥克風**：允许浏览器使用麦克风，让它聆听周围播放的音乐。
4. 点击右上角的设置按钮，可以调整声音灵敏度、形体大小和亮度，也可以重播序章。

也可以下载本仓库，在电脑上用浏览器打开 `index.html`；这个网页已包含画面和样本音乐。推荐使用支持 WebGL 的较新版本 Chrome 或 Edge，并开启浏览器图形加速。麦克风需要浏览器授权；在网络上使用时需要 HTTPS 或 localhost。

## 它是怎么做的

网页使用 **HTML、CSS 和 JavaScript** 编写，用 **Three.js / WebGL** 绘制粒子和宇宙场景，通过浏览器的 **Web Audio API** 分析声音。它会根据音量、频率、节奏和估计的旋律起伏来驱动画面，表达的是一种艺术上的感受，并不能准确识别人的情绪。

网页直接在浏览器中处理选择的音乐和麦克风声音，不需要账号或服务器处理音频。麦克风只有在点击相应按钮并授权后才会启用。

## 从源代码构建

仓库里的 `index.html` 是已构建好的独立网页；想要修改代码时，可以安装 Node.js 和 npm，在项目目录执行：

```bash
npm ci
npm run build
```

构建会重新生成根目录的 `index.html`。主要源代码在 `main.js`、`tide.js`、`fluid.js`、`cosmos.js`、`listen.js`、`melody.js`、`phrases.js` 等文件中；`index.template.html` 包含页面结构和样式，`locales.js` 保存四种语言的文字。`星海归途.mp3` 和三个 `.webp` 文件会被嵌入构建后的页面。

## 自由使用

本项目按 [MIT 许可证](LICENSE)免费开放：可以使用、复制、修改、分享，也可以用于商业用途；请保留许可证和版权说明。项目使用的第三方库及其许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

---

<a id="english"></a>
## English

**The Shape of Sound** is a little music toy made for the joy of sharing. A spirit named Lingmu travels through space and dances with your music. Pick a language, play the short prologue, and then choose the sample track, a local audio file, or your microphone.

[Try it online](https://wenxin.top/music/index.html), or download the repository and open `index.html` in a modern WebGL-capable browser. The page processes audio locally in the browser. Microphone input requires permission and a secure context such as HTTPS or localhost.

Built with HTML, CSS, JavaScript, Three.js, WebGL and the Web Audio API. The visuals respond to estimated audio characteristics; they are an artistic interpretation, not a detector of human emotion.

To rebuild: install Node.js and npm, then run `npm ci` and `npm run build`. The result is a self-contained `index.html`.

Free to use, change, and share under the [MIT License](LICENSE). Third-party notices are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
