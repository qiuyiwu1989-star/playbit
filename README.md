# PlayBit · 创造机

**自己画角色，改一条游戏规则，把作品交给朋友。**

PlayBit 是一套面向创客课堂和亲子共创的开源游戏工具。0.9 版提供应用市场、开发者中心、六节挑战课、作品架、独立网页导出、地图编辑、两帧角色动画、积木编程、掌机 OS 原型、三款原创游戏、课堂实验、虚拟作品卡和开发工具。只用浏览器就可以体验。

[下载离线体验包](https://github.com/qiuyiwu1989-star/playbit/releases/latest/download/PlayBit-offline.zip) · [15 分钟课堂](docs/lesson.md) · [SDK](sdk/README.md) · [开发与贡献](CONTRIBUTING.md) · [创造卡格式](playcard/README.md) · [Apache-2.0](LICENSE)

## 用自己的作品办一场应用展

进入「应用市场」，搜索、试玩或把应用安装到浏览器的掌机 OS。点作品卡片查看详情，选择「改编副本」。在「开发者中心」打开规则代码实验室，改参数、测试、另存为新工程，再打包。审核台支持本机退回、上架、更新与下架。老师可选择已获得分发授权的包，用 SDK 生成一份独立的班级市场网页。

[开发规范与上架流程](docs/market.md) · [示例清单](market/manifest.json) · [独立板收发与保存原型](docs/board.md)

![PlayBit 本机应用市场](docs/store.png)

市场包只包含已经支持的模板数据。课堂工具使用本机存储，没有账号隔离，不能用于公网收稿或收费。独立板原型仅限专用测试板，勿部署至现有掌机。

## 让学生自己出题

在「游戏库」选择「直接挑战单词桥 → 自己出题」，输入 3 至 5 道题或粘贴三列表格，逐题预览后应用。工程、虚拟卡和本版 GBA 都保留题目与字形。到作品架勾选 1 至 8 个版本，导出可以离线玩的一页作品展。

[出题与办展指南](docs/quiz.md) · [自然探秘桥示例](examples/自然探秘桥.playbit.json)

![出题工作台和掌机预览](docs/bank.png)

## 从同桌试玩到作品展

完整解压后打开根目录的 index.html。先玩八个游戏实验中的任意一个，再进入创作中心。改一条规则、核对任务、请同桌试玩并留下建议，随后保存改进版。课程和观察记录都在本机。

「分享网页」把当前作品导出为独立的 index.html。用浏览器打开即可试玩。离线包里的 web 目录是一套可单独展示的示例作品展。联网上架需要另外部署和审核。

[六节课、教师记录和社区展示指南](docs/lab.md)

![PlayBit 创作中心的挑战课程和试玩入口](docs/hub.png)

## 从一张空白地图开始

解压后打开 `studio/GameBox.html`，在「游戏库」选《晶洞探险》。用方向键移动，按住 X 冲刺，收齐水晶再去出口。点击「演示通关」会自动走一条避开尖刺的路线，可随时接手。

![晶洞探险的地图画板与可通行路线](docs/cavern.png)

选择「地图 → 空白」画自己的关卡，在「画面」里画两个走路姿势，给「拾取水晶」加一条积木规则。工程、虚拟卡和本版 GBA 都能保留地图与两帧图案。

[课堂任务](docs/cavern.md) · [示例工程](examples/晶洞探险.playbit.json) · [ESP32-S3 串口原型](firmware/README.md)

![积木程序和实际触发次数](docs/blocks.png)

## 给游戏编程

解压离线包，打开 `studio/GameBox.html`。点击「积木」后使用示例，或在「打开工程」中选择 [星光冲刺](examples/星光冲刺.playbit.json) 或 [疾风信使](examples/疾风信使.playbit.json)。为事件选好条件和动作，再点「运行程序」，观察每条规则触发了几次。支持四条规则，可排序、撤销和导出 GBA。

[积木实验课](docs/blocks.md) · [工程兼容说明](sdk/README.md#积木规则和兼容性)

## 在掌机 OS 里试玩

点击预览区的「掌机 OS」。用方向键选择作品，Z 确认，X 返回，M 打开 MAKE。HOME 暂停并返回作品库。「另存到版本」会把改过的玩法存成 Studio 副本。该界面运行在独立的浏览器模拟环境中，未接入设备固件。

![PlayBit OS 作品库、收藏与设置](docs/os.png)

## 先玩一局 · 消失的桥

1. 完整解压后，用电脑浏览器打开 `studio/GameBox.html`。在「游戏库」选择《消失的桥》，点设备名可切换到黑色横握的 **PlayBit ONE 原型**。
2. 按 **Z** 开始，按 **X** 遮光，按住 **→** 走到旗帜。过桥后松开方向键。第二关起光线逐渐变化，途中可以再按 X。上下方向键可微调亮度。
3. 在「玩法」切换为见光或单词，在「实验」里预测结果。单词模式用 Z 选 A、X 选 B，答对再走。游戏内 MAKE 可调整生命、速度和目标。
4. 「带走作品」可下载虚拟卡。「打开工程」支持工程 JSON、虚拟卡和与本次构建匹配的 GBA。GBA 会重建为新的副本。保留完整版本信息请使用工程或虚拟卡。

[遮光起点](examples/消失的桥.playbit.json) · [见光改编](examples/见光搭桥.playbit.json) · [单词桥](examples/单词桥.playbit.json)

![PlayBit Studio 中的星际接球员与可编辑的游戏规则](docs/studio.png)

## 计分挑战 · 三颗星值多少分？

1. 下载体验包，解压后在电脑浏览器打开 `studio/GameBox.html`。在「游戏库」选《星际接球员》。从源码运行请看[构建说明](CONTRIBUTING.md)。
2. 选「标准」，按 **Z** 出发。用 **← →** 移动，按住 **X** 加速，空格暂停。连续接到三颗星会得到 30 分。
3. 点橙色 **MAKE**，按一次 **↑** 选中「连击翻倍」，再按两次 **←**，把 5 改成 3。按 **Z** 应用并重新开局。第三颗星现在值 20 分，三颗合计 40 分。
4. 在「画面」里画一艘新飞船。点击标题给作品取名，点「保存工程」，把得到的 `.playbit.json` 发给朋友，对方点「打开工程」即可继续改。

「保存版本」只保存在当前浏览器。清除浏览器存储前，请先保存工程文件。「导出 GBA」会生成 32 KiB 的自制游戏，供兼容的运行环境使用。GBA 游戏内的 MAKE 改动只在当前运行期间生效。

## 存储挑战 · 写到一半断电会怎样？

打开 `playcard/双区写卡演示.html`，依次尝试断电、完整提交、最新区损坏。每一步都能下载读回的工程，再拿到 Studio 里验证。实验使用内存模型，不访问电脑的 USB 或存储卡。

![模拟写入中断后，从上一版恢复五连规则](docs/card.png)

## 项目进度

| 目录 | 已经可以做什么 |
| --- | --- |
| [studio](studio/) | 用同一份 C 游戏代码构建 WebAssembly 预览和 GBA 模板。支持像素编辑、规则修改、工程往返、键盘映射和四个预设设备 |
| [sdk](sdk/) | 在命令行创建和校验工程，改规则，导出虚拟卡和 GBA，向挂载的 microSD 新增游戏 |
| [playcard](playcard/) | 运行双区存储实验，测试写入中断、校验和旧版本回退 |
| [firmware](firmware/) | ESP32-S3 原生串口原型，单关运行、MAKE、RAM 恢复、RGB565 行输出，尚未实机验证 |
| [hardware](hardware/) | 查看 PlayBit ONE 的候选引脚分配和验证方向 |

公开版包含离线工作室和独立的原生验证工程。设备预览模拟显示布局、按键和光线输入。原生系统、USB 双向同步、实体光线卡和自研主板仍处在研发阶段。仓库不含商业游戏、厂商固件、设备备份或刷写工具。

## English

PlayBit is an offline game-making toolkit for maker classrooms. [Download the offline bundle](https://github.com/qiuyiwu1989-star/playbit/releases/latest/download/PlayBit-offline.zip), unzip it and open **studio/GameBox.html**. The interface is in Chinese. Select 游戏库 for the game library. In the bridge game, press Z to start, X to change the simulated light, and move right to reach the flag. In Star Catch, use the controls below. Press **Z** to start, use the arrow keys to move, hold **X** to boost and press **Space** to pause. Select **MAKE** to edit the rules. **playcard/双区写卡演示.html** simulates interrupted saves and recovery. No physical device is required.

## 许可

本仓库以 [Apache License 2.0](LICENSE) 发布，参见 [NOTICE](NOTICE)。设备名称仅用于描述预览布局。
