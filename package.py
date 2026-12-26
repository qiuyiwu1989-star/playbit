"""Assemble the browser, examples and SDK from a completed build."""
from base64 import b64encode
from struct import pack
from zlib import compress, crc32
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
files = [
    'LICENSE', 'NOTICE', 'docs/market.md', 'docs/developer.html', 'docs/board.md',
    'market/manifest.json','market/catalog.json','market/icon.svg','sdk/apps.js','sdk/market.cjs','sdk/board.js', 'studio/GameBox.html', 'docs/lesson.md', 'docs/blocks.md', 'docs/cavern.md',
    'playcard/双区写卡演示.html', 'playcard/三连星.playbit.json',
    'playcard/基线五连.playbit.json', 'playcard/card.js',
    'studio/src/preview.wasm', 'studio/src/template.gba',
    'studio/src/maze.wasm', 'studio/src/maze.gba',
    'studio/src/bridge.wasm', 'studio/src/bridge.gba',
    'sdk/cli.cjs', 'sdk/web.js', 'docs/lab.md', 'docs/quiz.md', 'sdk/playbit.js', 'sdk/README.md', 'sdk/bridge.h', 'sdk/blocks.h',
]
examples = ['playcard/三连星.playbit.json', 'examples/消失的桥.playbit.json',
            'examples/见光搭桥.playbit.json', 'examples/单词桥.playbit.json',
            'examples/星光冲刺.playbit.json', 'examples/疾风信使.playbit.json',
            'examples/晶洞探险.playbit.json','examples/自然探秘桥.playbit.json']
def cover(example):
    data = run(['node','studio/cover.cjs',example],cwd=root,capture_output=True,check=True).stdout
    assert len(data)==240*160*4
    def chunk(tag, content):
        return pack('>I',len(content))+tag+content+pack('>I',crc32(tag+content))
    rows = b''.join(b'\0'+data[i:i+960] for i in range(0,len(data),960))
    png = b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',pack('>IIBBBBB',240,160,8,6,0,0,0))
    return b64encode(png+chunk(b'IDAT',compress(rows))+chunk(b'IEND',b'')).decode()

def portal(pictures, studio):
    page=(root/'studio/src/start.html').read_text()
    games=[]
    for name,hint in [
        ('三连星','第三颗星能得多少分？'),('消失的桥','按 B 遮光，再向右走。'),
        ('单词桥','选对英文，给信使搭桥。'),('晶洞探险','找一条绕过尖刺的路线。'),
        ('星光冲刺','看看积木怎样改变接球。'),('疾风信使','观察桥出现时的变化。'),
        ('见光搭桥','对照遮光版，找出相反的条件。'),('自然探秘桥','看自然常识题，选对答案再过桥。')]:
        href=('web/' if studio else '')+name+'/index.html'
        games.append(f'<article><a href="{href}"><img alt="" src="data:image/png;base64,{pictures[name]}"><h3><span>试玩 →</span>{name}</h3><p>{hint}</p></a></article>')
    values = {
        'TITLE':'玩一局，改成你的游戏。' if studio else '选一个游戏，试试你的猜想。',
        'LEAD':'六节创作课，从改一个数字到做出同学能玩的新版。' if studio else '从三种玩法出发，发现一条规则能改变什么。',
        'NAV':'<a href="studio/GameBox.html#market">应用市场</a><a href="studio/GameBox.html#dev">开发者中心</a><a href="docs/developer.html">开发规范</a><a href="playcard/双区写卡演示.html">虚拟卡实验</a><a href="web/index.html">作品展 →</a>' if studio else '<small>PLAYBIT / 作品展</small>',
        'ACTIONS':'<a href="studio/GameBox.html#lab">进入创作中心 →</a><a href="studio/GameBox.html">直接编辑</a>' if studio else '',
        'GAMES':''.join(games)
    }
    for key,value in values.items():
        page=page.replace('@@'+key+'@@',value)
    assert '@@' not in page
    return page

intro = """PlayBit Studio 0.9.0 · 离线体验包

先完整解压，用浏览器打开 index.html。无需网络、账号或开发环境。

在「应用市场」搜索、试玩、安装到浏览器内的掌机 OS。通过「开发者中心」创建应用包，或在「审核台」导入 market/lab-cavern.app.playbit.json。审核、上架和安装仅保存在本机。
开发规范请打开 docs/developer.html。SDK 可生成静态班级市场。独立板收发原型见 docs/board.md，勿在 PixelOne 上刷入。

想自己出题可打开 examples/自然探秘桥.playbit.json，点「编辑题库」。详见 docs/quiz.md。
进入「创作中心」选挑战课，在作品架请同桌试玩，再到「分享网页」导出 index.html。
web/index.html 是独立作品展，web 内八个子目录各自可单独展示。上课与部署详见 docs/lab.md。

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
    demo = Path(tmp)/'lab-cavern.app.playbit.json'
    run(['node','sdk/market.cjs','pack','examples/晶洞探险.playbit.json','market/manifest.json',str(demo)],cwd=root,check=True)
    bundle.write(demo,'market/'+demo.name)
    pictures = {}
    for example in examples:
        name=Path(example).name.split('.')[0]
        pictures[name]=cover(example)
        webpage=Path(tmp)/(name+'.html')
        run(['node','sdk/cli.cjs','web',example,str(webpage)],cwd=root,check=True)
        # Project revisions may keep the original title. Give each exhibit its own label.
        html=webpage.read_text()
        if name=='见光搭桥':
            html=html.replace('消失的桥',name)
        bundle.writestr('web/'+name+'/index.html',html)
        folder = Path(tmp)/Path(example).stem
        (folder/'roms/gba').mkdir(parents=True)
        run(['node','sdk/cli.cjs','sd',example,str(folder)],cwd=root,check=True)
        game, = (folder/'roms/gba').glob('*.gba')
        bundle.write(game,'games/'+game.name)
        intro += game.name + '  ' + Path(example).name.split('.')[0] + '\n'
    intro += '\n项目与源码 https://github.com/qiuyiwu1989-star/playbit\n详见 LICENSE 和 NOTICE。\n'
    bundle.writestr('先读我.txt',intro)
    bundle.writestr('index.html',portal(pictures,True))
    bundle.writestr('web/index.html',portal(pictures,False))
