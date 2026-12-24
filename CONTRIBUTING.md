# 从源码开始

欢迎改进游戏模板、无障碍操作、教学案例和存储测试。请先用最小例子说明期望行为，再提交可以复现改动的测试或截图。请移除姓名、设备序列号、私人路径、网络设置和调试日志中的敏感信息，不要提交商业游戏、设备备份或第三方固件。

## 仅运行逻辑测试

准备 Bash、C11 编译器与 Node.js 20 或更新版本。在仓库根目录运行以下命令。

```sh
bash check.sh
```

测试覆盖游戏计分、过桥、单词选择与 MAKE、存储损坏回退、字节中断与 GPIO 静态查重。也可单独执行 `node playcard/build.cjs` 生成离线写卡实验。实验页链接到本地 Studio，须先完成下面的完整构建才能跳转。

## 构建离线工作室

另需 Python 3、支持 ARM 和 WebAssembly 的 Clang，以及 Zig 0.13.0 提供的两个链接器。将 zig 加入 PATH，或将 ZIG 环境变量指向其可执行文件。游戏文字以预渲染的整句点阵保存在头文件中，运行时无需加载字体。

```sh
bash build.sh
```

运行 `bash sdk/test.sh` 可在临时目录测试命令行工具。生成的入口为 `studio/GameBox.html` 和 `playcard/双区写卡演示.html`。只改 Studio 前端时，可在首次构建后进入 studio 目录单独运行 `python3 bundle.py`。

## 可选浏览器回归

安装 Playwright 和 Chromium 后执行以下命令。

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
bash check.sh --browser
```

如果已在其他位置安装，可设置 PLAYWRIGHT_MODULE 和 CHROMIUM。测试在新建的浏览器上下文中运行，不需要连接硬件。自动化流程默认只跑 C 和 Node.js 测试。

## 代码位置

- `studio/src/game.c` 、`bridge.c` 和 `maze.c` 分别实现三个游戏，共用 `runtime.h`、`platform.h` 和 `make.h`。
- `studio/src/projects.js` 处理编辑器历史版本，`sdk/playbit.js` 负责工程格式和校验。修改参数布局时要同步修改旧工程升级逻辑、导出模板和测试。
- `studio/src/devices.json` 控制预览配置。新的设备布局请附窄屏与宽屏测试。
- `playcard/card.js` 只处理字节和提交顺序。项目数据须另做语义校验。

## 离线体验包

在仓库根目录构建并完成回归后，运行 `python3 package.py`。脚本按文件清单重新生成 `PlayBit-offline.zip`，其中包含从示例工程构建的七个 GBA 文件。打包前如需保留同名的旧包，请先另存。
