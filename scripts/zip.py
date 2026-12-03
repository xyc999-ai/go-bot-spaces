import pathlib
import sys
import zipfile

source, target = map(pathlib.Path, sys.argv[1:])
with zipfile.ZipFile(target, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
    for item in sorted(source.rglob('*')):
        if item.is_symlink():
            raise ValueError('Packages cannot contain symlinks')
        if item.is_file():
            archive.write(item, item.relative_to(source).as_posix())
