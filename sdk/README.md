# PlayBit SDK 0.4

这是两个内置模板的本地开发工具，适合在课前生成一批不同规则的示例。Node.js 20 或更新版本即可运行。源码仓库需要先[完成构建](../CONTRIBUTING.md)，离线体验包解压后可直接在根目录运行。

## 用一份课程工程生成三个玩法

在空的输出目录中开始。以下命令在当前目录新增文件，同名文件会被保留。

```sh
node sdk/cli.cjs new bridge shade.json
node sdk/cli.cjs set shade.json sun.json trigger=1 threshold=55
node sdk/cli.cjs set shade.json words.json trigger=2 goal=5
node sdk/cli.cjs check shade.json sun.json words.json
node sdk/cli.cjs build sun.json sun.gba
node sdk/cli.cjs card sun.json sun.pbc
node sdk/cli.cjs extract sun.pbc recovered.json
```

`new` 支持 star、bridge 和 quiz。用 `set` 改动规则会生成一个子版本，重算内容指纹和验证用例。保留源文件即可比较两个版本。两个人从同一版分头修改时，请分别保存工程，当前没有自动合并功能。

## 参数表

| 模板 | 字段 | 范围 | 含义 |
| --- | --- | --- | --- |
| 两者 | lives | 1 至 5 | 初始生命 |
| starcatch@2 | moveSpeed | 60 至 150，步长 5 | 飞船速度百分比 |
| starcatch@2 | meteorPercent | 0 至 50，步长 5 | 陨石出现百分比 |
| starcatch@2 | dropInterval | 18 至 60 | 初始掉落间隔帧数 |
| starcatch@2 | fallSpeed | 60 至 160，步长 5 | 下落速度百分比 |
| starcatch@2 | comboThreshold | 2 至 5 | 开始翻倍的连击数 |
| bridge@1 | speed16 | 16 至 40，步长 2 | 每帧移动量，16 表示 1 像素 |
| bridge@1 | threshold | 10 至 90，步长 5 | 光线阈值，单位为百分比 |
| bridge@1 | graceFrames | 0 至 90，步长 5 | 光线超出条件后桥保留的帧数 |
| bridge@1 | trigger | 0、1、2 | 遮光、见光、答题 |
| bridge@1 | goal | 1 至 5 | 过桥次数 |

## 带到 PixelOne

建议先用临时文件夹模拟。下面的命令只会新增 GBA 文件，写完重新读取并核对内容。

```sh
mkdir -p test-card/roms/gba
node sdk/cli.cjs sd shade.json test-card
```

换用读卡器时，先备份 microSD 并确认目标根目录。工具要求卡上已有 roms/gba 目录，遇到重名会停止。工程文件请另存。GBA 中只保留运行参数和图案，Studio 可以从完全匹配本次构建的 GBA 新建副本，无法恢复原项目身份或掌机内临时修改。

## 代码接口

[playbit.js](playbit.js) 由 Studio 和命令行共用，负责工程解析、参数范围、规则测试和可执行模板打包。工程内不加载脚本。内容指纹只用于区分版本。

[bridge.h](bridge.h) 是独立的 C 规则示例。用 bridge_start 初始化，按每秒 60 次传入移动方向、标准化光线和答题结果，读取阶段、位置、生命与通过次数。设备驱动应先完成传感器校准与按键处理。参考 [bridge.c](../studio/src/bridge.c) 和[无界面测试](../studio/tests/bridge.c)。新增完整游戏目前仍需注册模板、绑定界面和重新构建工作室。

## 积木规则和兼容性

无积木的工程沿用 `playbit-project/0.1`。含积木的工程使用 `playbit-project/0.2`，新增有序的 blocks 数组，参见[星光冲刺](../examples/星光冲刺.playbit.json)。只升级 Studio 即可读取旧版 JSON 和作品卡。旧版 Studio 无法读取含积木的工程。GBA 取回仅支持与工作室当前构建匹配的可执行模板。

每条规则有五个可读字段，编码后为四字节，最多四条。第一个字节为事件，第二个字节合并条件与条件值，第三、四字节为动作和值。配置前 125 字节保持旧布局。GBA 固定预留后续 16 字节，空位以零填充，工程指纹和文件名只计算实际使用的配置字节。计分和搭桥测试仍校验基础规则。积木顺序、时机和作用另有 C 和浏览器测试。

| 字段 | 定义 |
| --- | --- |
| when | start 游戏开始，success 接星或到达旗帜，damage 受伤，special 漏接或桥出现 |
| if 和 limit | always 取 0，livesAtMost 或 progressAtLeast 取 1 到 5 |
| do 和 value | heal 取 1，boost 为 1 到 5 秒，spark 为金、冰蓝、粉三色之一，依次取 1、2、3 |

[sdk/blocks.h](blocks.h) 在实际游戏中执行规则。每个事件最多扫描四行，不能运行任意脚本。显示设置、收藏和当前局进度不写入 GBA。

## 晶洞工程

`node sdk/cli.cjs new maze level.json` 创建 cavern@1 工程，使用格式 playbit-project/0.3。可用 `set` 调整 lives、speed、damage、heal、dash、frameInterval。地图宽 10 高 6，按行保存。地面、墙、起点、出口、水晶、尖刺和补给依次取 0 至 6。explorer 下的 pixels 与 stride 分别是两个 13 × 9 像素帧。

配置为 318 字节。前 125 字节含参数和站姿，接下来 16 字节为积木，未用位置补零。偏移 141 开始是 60 个图块，偏移 201 开始是 117 个第二帧像素。没有使用积木时 blocks 为空数组。

`node sdk/cli.cjs native level.json level.h` 可生成供 ESP-IDF 工程编译的资源数组。生成 GBA 或原生资源时会拒绝空白角色帧和被墙隔断的目标。校验只检查地图连通性，不预测尖刺伤害。详见[原生原型说明](../firmware/README.md)。

## 导出独立网页

~~~sh
node sdk/cli.cjs web examples/晶洞探险.playbit.json index.html
~~~

使用固定模板编译出的 WebAssembly 与校验后的参数。不含工程编号、历史和课堂观察记录。脚本拒绝覆盖已有文件。展示前请人工检查图案和标题。详见 [PlayBit Lab](../docs/lab.md)。

## 自编题库

bridge@1 的可选扩展使用 playbit-project/0.4。questions 含 3 至 5 组 prompt、answer、foil、bitmap。Studio 从本机字体生成单色点阵，SDK 和游戏使用已保存的点阵。修改文字应通过出题工作台重新生成字形。导入校验长度和内容指纹，无法证明字形语义与文字一致。

自编配置占 3982 字节。前 141 字节为基本配置及补零的积木区，偏移 141 是题数，142 起有 5 条 768 字节记录。每条前 128 字节是 64、32、32 字节的 UTF-8 零填充字段，后 640 字节是 160×16、80×16、80×16 的单色行优先位图，每字节最高位在左，JSON 使用 Base64。未使用记录清零。没有自编题库时工程沿用原格式，桥模板的 ROM 扩展区保持零值。

独立网页仅使用当前玩法需要的字形，去掉可编辑文字区和未用记录。完整工程、虚拟卡和 GBA 保留全部记录。不要将自编题库用于保密考试。
