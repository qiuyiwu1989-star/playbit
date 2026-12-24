import json
from base64 import b64encode
from pathlib import Path

src = Path('src')
html = (src/'ui.html').read_text()
license_text = '\n'.join(Path('..',name).read_text() for name in ('NOTICE','LICENSE'))
html = html.replace('@@LICENSE@@', json.dumps(license_text))
for name, filename in [
    ('GALLERY_JS','gallery.js'),('BANK_JS','bank.js'),('BANK_CSS','bank.css'),('BANK_HTML','bank.html'),
    ('WEB_JS','../../sdk/web.js'), ('HUB_HTML','hub.html'), ('HUB_JS','hub.js'), ('HUB_CSS','hub.css'),
    ('CAVERN_JS','cavern.js'),('CAVERN_CSS','cavern.css'),
    ('MAKER_CSS','maker.css'), ('BLOCK_JS','blocks.js'), ('OS_HTML','os.html'), ('OS_JS','os.js'),
    ('SDK_JS','../../sdk/playbit.js'), ('LESSON_JS','lessons.js'), ('PROJECT_JS','projects.js'), ('PROJECT_CSS','projects.css'),
    ('DEVICE_HTML','devices.html'), ('DEVICE_CSS','devices.css'),
    ('DEVICE_JS','devices.js'), ('PROFILES','devices.json'),
    ('LIBRARY_HTML','library.html'), ('LIBRARY_JS','library.js'),
    ('LIBRARY_CSS','library.css'), ('PLAYCARD_JS','../../playcard/card.js')
]:
    html = html.replace('@@'+name+'@@', (src/filename).read_text())
for prefix, template, preview, marker in [
    ('', 'template', 'preview', b'GBXSC002'),
    ('MAZE_', 'maze', 'maze', b'PBXMA001'),
    ('BRIDGE_', 'bridge', 'bridge', b'PBXBR001')
]:
    rom = (src/(template+'.gba')).read_bytes()
    wasm = (src/(preview+'.wasm')).read_bytes()
    for field, value in [('OFFSET', str(rom.index(marker)+8)),
                         ('ROM', b64encode(rom).decode()),
                         ('WASM', b64encode(wasm).decode())]:
        html = html.replace('@@'+prefix+field+'@@',value)
assert '@@' not in html
Path('GameBox.html').write_text(html)
