# 鞭策 Codex

一个趴在电脑前敲代码的 3D 机器人桌宠。点一下，它会做出表情、冒出台词，连续点击还能触发连击。支持 macOS 桌面悬浮和离线网页，中英文都能用。

[下载 Mac 版](https://github.com/Eddy2073/codex-whip/releases/download/v1.7.0/Codex-Whip-macOS-arm64.zip) · [下载离线网页](https://github.com/Eddy2073/codex-whip/releases/download/v1.7.0/Codex-Whip.html) · [观看 12 秒演示](https://github.com/Eddy2073/codex-whip/releases/download/v1.7.0/Codex-Whip-demo.mp4) · [全部版本](https://github.com/Eddy2073/codex-whip/releases)

![D 终端，绿屏点阵表情、伸缩天线和复古键盘](docs/terminal.png)

## 开始使用

- **Mac 桌宠** 适用于 Apple 芯片和 macOS 13 或更高版本。解压 ZIP 后打开应用。这个版本使用本机临时签名，未经 Apple 公证，首次打开时系统可能会拦截。也可以按下方说明从源码构建。
- **离线网页** 下载 HTML 后用浏览器打开。图像和声音都已内嵌，无需启动服务器。

## 六款皮肤

首次打开默认使用 **D「终端」**。六款皮肤各有自己的机身、表情和电脑外观。切换皮肤会保留当前计数和正在播放的台词。

![皮肤选择面板，包含白瓷、星环、黑曜、终端、竞速和声波](docs/skins.png)

- Mac 版把鼠标移到桌宠上，点击衣服图标，也可以右键选择「换皮肤」。
- 网页版点击右上角「换皮肤」，或直接按 A 到 F。面板里用方向键移动，回车确认，Esc 退出。

Mac 版和网页版各自记住最后一次选择。网页版依赖浏览器本地存储，移动 HTML 文件或更换浏览器后可能需要重新选择。

## 从源码构建

在仓库根目录使用 Node.js 18 或更高版本和 Python 3。仓库已附带渲染好的机身、图标和声音。

运行以下命令生成单文件网页 `out/Codex-Whip.html`。

```sh
node art/assemble.cjs
python3 src/build.py
```

在安装了 Xcode 命令行工具的 Apple 芯片 Mac 上，运行 `sh src/bundle.sh` 可在 `out/` 同时生成网页、Mac 应用和 ZIP。

## 修改造型

- [皮肤定义与表情](src/models.cjs) 和 [动作](src/performance.js)
- [皮肤切换](src/skins.js) 和 [Mac 菜单及偏好设置](src/Companion.swift)
- [场景和交互代码的组装脚本](art/assemble.cjs) 生成 `src/action.js` 和 `src/scene.svg`，请在对应的源文件中修改。

如需重新渲染机身，用 Clang 和 libpng 执行 `sh art/render.sh 3 2`。脚本默认使用 Apple 芯片版 Homebrew 的头文件和库路径。更新缩略图和应用图标需安装 sharp，再运行 `node art/icon.cjs`。最后重新构建。

## 测试

在 Mac 上安装 Google Chrome 和 Playwright，构建网页后依次运行下列测试。录音测试使用模拟麦克风。

```sh
node test/skins.cjs
node test/verify.js
node test/booth.js
```
