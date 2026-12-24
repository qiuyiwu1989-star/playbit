import base64,pathlib
p=pathlib.Path('src')
rom=(p/'template.gba').read_bytes()
html=(p/'ui.html').read_text().replace('@@OFFSET@@',str(rom.index(b'GBXSC002')+8)).replace('@@ROM@@',base64.b64encode(rom).decode()).replace('@@WASM@@',base64.b64encode((p/'preview.wasm').read_bytes()).decode())
for token,filename in [('PROJECT_JS','projects.js'),('PROJECT_CSS','projects.css'),('DEVICE_HTML','devices.html'),('DEVICE_CSS','devices.css'),('DEVICE_JS','devices.js'),('PROFILES','devices.json')]:
    html=html.replace('@@'+token+'@@',(p/filename).read_text())
pathlib.Path('GameBox.html').write_text(html)
