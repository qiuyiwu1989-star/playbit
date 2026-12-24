# PlayBit ONE · 候选硬件

目标是两台能离线交换可编辑作品的彩屏掌机。首轮聚焦独立 MAKE 键、一个卡槽，以及普通作品卡和光线卡。没有卡也能玩、修改和保存在机内。

[one-evt.json](one-evt.json) 是候选模组的资源预算。引脚是 GPIO 编号，不代表已通过接线验证。不能据此直接制作电路板、给现有掌机接线或写入固件。实物样机仍需核对上电状态、接口保护、总线隔离、天线净空和电源完整性。

- 先用独立台架验证普通卡的双区恢复，预期只在关机时换卡。
- 再接入光线输入，让一台设备改写“遮光时出现桥”的条件，另一台能恢复相同的玩法。
- 桌面实验只模拟存储。真实 EEPROM 的寻址、页写、掉电和触点抖动仍需实测。

候选件资料见[乐鑫模组手册](https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf)、[Microchip AT24CM01](https://www.microchip.com/en-us/product/AT24CM01) 和 [TI OPT3001](https://www.ti.com/product/OPT3001)。
