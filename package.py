"""Assemble the browser, examples and SDK from a completed build."""
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
files = [
    'LICENSE', 'NOTICE', 'studio/GameBox.html', 'docs/lesson.md', 'docs/blocks.md', 'docs/cavern.md',
    'playcard/双区写卡演示.html', 'playcard/三连星.playbit.json',
    'playcard/基线五连.playbit.json', 'playcard/card.js',
    'studio/src/preview.wasm', 'studio/src/template.gba',
    'studio/src/maze.wasm', 'studio/src/maze.gba',
    'studio/src/bridge.wasm', 'studio/src/bridge.gba',
    'sdk/cli.cjs', 'sdk/playbit.js', 'sdk/README.md', 'sdk/bridge.h', 'sdk/blocks.h',
]
examples = ['playcard/三连星.playbit.json', 'examples/消失的桥.playbit.json',
            'examples/见光搭桥.playbit.json', 'examples/单词桥.playbit.json',
            'examples/星光冲刺.playbit.json', 'examples/疾风信使.playbit.json',
            'examples/晶洞探险.playbit.json']
intro = """PlayBit Studio 0.6.0 · 离线体验包

先完整解压，用电脑浏览器打开 studio/GameBox.html。无需网络、账号或开发环境。

在「游戏库」选《晶洞探险》，先试「演示通关」，再点「空白」画地图，到「画面」编辑两个走路姿势。
方向键移动，按住 X 冲刺，收齐水晶后进入出口。详见 docs/cavern.md。

点「积木」使用示例，或打开 examples 下的星光冲刺和疾风信使，按「运行程序」试玩。
点「掌机 OS」，方向键选择作品，Z 确认，X 返回，M 修改玩法。另存到版本后可回到 Studio 编辑。
详见 docs/blocks.md。掌机 OS 在浏览器中模拟，不会写入掌机。

打开「游戏库」选《消失的桥》。按 Z 开始，按 X 遮光，按住 → 到达红旗。
过桥松开方向键，第二关起需要再次遮光。选择「实验」来预测判断结果。
选「见光」反转规则，或在「单词」里用 Z 和 X 答题。空格暂停。
点设备名切换到 PlayBit ONE 原型。所有传感器与卡片操作均为软件模拟。

「打开工程」可载入 examples 下的工程、playcard 下的三连星工程、虚拟作品卡或本版 GBA。
「带走作品」下载虚拟作品卡。工程和卡保留名称与版本，GBA 可恢复规则、积木与图案。
课堂活动见 docs/lesson.md。双区恢复实验请打开 playcard/双区写卡演示.html。
开发工具说明见 sdk/README.md。仅运行命令行工具需要 Node.js 20 或以上。

games 下的自制游戏可用于兼容的 GBA 运行环境。使用读卡器前请先备份原卡。
仅复制需要的 .gba 文件到已有的 roms/gba 目录，不要覆盖原有文件。

"""
with TemporaryDirectory() as tmp, ZipFile(root/'PlayBit-offline.zip','w',ZIP_DEFLATED) as bundle:
    for name in files + examples[1:]:
        bundle.write(root/name, name)
    for example in examples:
        folder = Path(tmp)/Path(example).stem
        (folder/'roms/gba').mkdir(parents=True)
        run(['node','sdk/cli.cjs','sd',example,str(folder)],cwd=root,check=True)
        game, = (folder/'roms/gba').glob('*.gba')
        bundle.write(game,'games/'+game.name)
        intro += game.name + '  ' + Path(example).name.split('.')[0] + '\n'
    intro += '\n项目与源码 https://github.com/qiuyiwu1989-star/playbit\n详见 LICENSE 和 NOTICE。\n'
    bundle.writestr('先读我.txt',intro)
