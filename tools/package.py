"""Write a compact, standalone shareable archive without project or save data."""
from build import build,root
from zipfile import ZipFile,ZIP_DEFLATED

def package():
    html=build()
    note=root/'试玩说明.txt'
    path=root/'dist'/'余光站Ⅱ-离线试玩版.zip'
    path.parent.mkdir(exist_ok=True)
    with ZipFile(path,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
        z.write(html,html.name)
        z.writestr(note.name,note.read_text(encoding='utf-8').replace('\n','\r\n').encode('utf-8-sig'))
    with ZipFile(path) as z:
        assert z.testzip() is None and z.read(html.name)==html.read_bytes()
    print(path,path.stat().st_size)
if __name__=='__main__':
    package()
