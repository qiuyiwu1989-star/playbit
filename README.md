# PlayBit · 创造机

**自己画飞船，改一条游戏规则，把作品交给朋友。**

PlayBit 是一套面向创客课堂和亲子共创的开源游戏工具。第一版提供离线游戏编辑器、原创像素游戏《星际接球员》和双区写卡实验。只用浏览器就可以体验。

[下载离线体验包](https://github.com/qiuyiwu1989-star/playbit/releases/latest/download/PlayBit-offline.zip) · [开发与贡献](CONTRIBUTING.md) · [创造卡格式](playcard/README.md) · [Apache-2.0](LICENSE)

![PlayBit Studio 中的星际接球员与可编辑的游戏规则](docs/studio.png)

## 第一个挑战 · 三颗星值多少分？

1. 下载体验包，解压后在电脑浏览器打开 `studio/GameBox.html`。从源码运行请看[构建说明](CONTRIBUTING.md)。
2. 选「标准」，按 **Z** 出发。用 **← →** 移动，按住 **X** 加速，空格暂停。连续接到三颗星会得到 30 分。
3. 点橙色 **MAKE**，按一次 **↑** 选中「连击翻倍」，再按两次 **←**，把 5 改成 3。按 **Z** 应用并重新开局。第三颗星现在值 20 分，三颗合计 40 分。
4. 在「画面」里画一艘新飞船。点击标题给作品取名，点「保存工程」，把得到的 `.playbit.json` 发给朋友，对方点「打开工程」即可继续改。

「保存版本」只保存在当前浏览器。清除浏览器存储前，请先保存工程文件。「导出 GBA」会生成 32 KiB 的自制游戏，供兼容的运行环境使用。游戏内 MAKE 改动只在当前运行期间生效。

## 第二个挑战 · 写到一半断电会怎样？

打开 `playcard/双区写卡演示.html`，依次尝试断电、完整提交、最新区损坏。每一步都能下载读回的工程，再拿到 Studio 里验证。实验使用内存模型，不访问电脑的 USB 或存储卡。

![模拟写入中断后，从上一版恢复五连规则](docs/card.png)

## 项目进度

| 目录 | 已经可以做什么 |
| --- | --- |
| [studio](studio/) | 用同一份 C 游戏代码构建 WebAssembly 预览和 GBA 模板。支持像素编辑、规则修改、工程往返、键盘映射和三种设备布局 |
| [playcard](playcard/) | 运行双区存储实验，测试写入中断、校验和旧版本回退 |
| [hardware](hardware/) | 查看 PlayBit ONE 的候选引脚分配和验证方向 |

当前发布的是浏览器版和软件实验。设备预览只模拟显示布局与按键。原生系统、USB 双向同步、实体光线卡和自研主板仍处在研发阶段。仓库不含商业游戏、厂商固件、设备备份或刷写工具。

## English

PlayBit is an offline game-making toolkit for maker classrooms. [Download the offline bundle](https://github.com/qiuyiwu1989-star/playbit/releases/latest/download/PlayBit-offline.zip), unzip it and open **studio/GameBox.html**. The interface is in Chinese. Press **Z** to start, use the arrow keys to move, hold **X** to boost and press **Space** to pause. Select **MAKE** to edit the rules. **playcard/双区写卡演示.html** simulates interrupted saves and recovery. No physical device is required.

## 许可

本仓库以 [Apache License 2.0](LICENSE) 发布，参见 [NOTICE](NOTICE)。设备名称仅用于描述预览布局。
