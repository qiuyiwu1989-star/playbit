# PlayBit OS · ESP32-S3 串口原型

这个 ESP-IDF 工程验证《晶洞探险》的本地运行、输入、双区保存和串口收发和像素输出。目标芯片为 ESP32-S3。游戏逻辑与 Studio 的 WebAssembly 和 GBA 目标共用 [maze.c](../studio/src/maze.c)，直接运行 C 程序。原生菜单目前只提供一个编译时内置的作品。

## 核对与构建

在仓库根目录运行 `bash check.sh` 可在电脑上执行原生核心测试，覆盖 28 步通关、RGB565 扫描行、MAKE、RAM 恢复和开机默认值。

已使用 ESP-IDF 6.1.0 交叉编译。激活 ESP-IDF 环境后执行以下命令。

```sh
cd firmware
idf.py set-target esp32s3
idf.py build
```

构建不需要连接掌机。不要将此工程作为 PixelOne 升级包。没有适配原机分区、液晶屏、按键电路、SD 卡或电源管理，也没有验证实机启动。桌面掌机 OS 的完整作品库和收藏功能尚未移植。

## 更换内置工程

在仓库根目录完成 Studio 构建后，用命令行从一个晶洞工程生成资源。默认文件 `firmware/main/cavern_asset.h` 由示例工程生成，供回归测试使用。若想保留默认文件，在独立源码副本中替换它。

```sh
node sdk/cli.cjs native examples/晶洞探险.playbit.json my_level.h
```

将生成的文件用作副本中的 `firmware/main/cavern_asset.h`，再构建。自定义关卡需要自己的路径测试。

## 串口操作与屏幕接口

控制台配置为 USB Serial/JTAG，输出文字棋盘。Z 开始或确认，WASD 移动，P 暂停，暂停时按 Z 进入 MAKE，X 取消。H 回主页，Z 继续。V 写入 NVS，主页按 R 重开最近的 RAM 副本。开机载入最新有效存档，无可用存档时回到内置样例。详见[串口收发原型](../docs/board.md)。

`pb_tick` 接受逻辑按键掩码。`pb_scanline` 以 240 × 160、RGB565 本机字节序输出一行，不依赖显示屏型号。下一步需在独立测试板上确认 LCD 控制器、字节顺序、刷新时序、按键极性和电源再实现板级驱动。
