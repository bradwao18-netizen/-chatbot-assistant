# X_ITE VS Code Extension

[![VS Code marketplace](https://img.shields.io/static/v1?label=VS%20Code%20Marketplace&message=x-ite-vscode&color=blue)](https://marketplace.visualstudio.com/items?itemName=create3000.x-ite-vscode)
[![Open VSX Registry](https://img.shields.io/static/v1?label=Open%20VSX%20Registry&message=x-ite-vscode&color=c160ef)](https://open-vsx.org/extension/create3000/x-ite-vscode)
[![DeepScan grade](https://deepscan.io/api/teams/23540/projects/28575/branches/920521/badge/grade.svg)](https://deepscan.io/dashboard#view=project&tid=23540&pid=28575&bid=920521)

This extension integrates the [X_ITE X3D Browser](https://create3000.github.io/x_ite/) into VS Code and compatible editors.

## Preview and Debug X3D, VRML, glTF and Other 3D Models Directly in the Editor

![X3D Logo Pieces](https://github.com/create3000/x_ite-vscode/raw/HEAD/images/logo-pieces.png)

There is a command name: `X3D: Preview 3D Model`, with default key binding for Windows: <kbd>CTRL</kbd> + <kbd>ALT</kbd> + <kbd>X</kbd>, and for macOS: <kbd>COMMAND</kbd> + <kbd>OPTION</kbd> + <kbd>X</kbd>.

The above model and other sample models can be obtained from the X_ITE [media](https://github.com/create3000/media/tree/main/docs/examples) repository.

With this extension you can preview 3D files in X_ITE. A new VS Code column is opened with the file preview.

## Supported File Formats

| Encoding         | File Extension | MIME Type         |
|------------------|----------------|-------------------|
| X3D XML          | .x3d, .x3dz    | model/x3d+xml     |
| X3D JSON         | .x3dj, .x3djz  | model/x3d+json    |
| X3D Classic VRML | .x3dv, .x3dvz  | model/x3d+vrml    |
| VRML 2.0         | .wrl, .wrz     | model/vrml        |
| glTF             | .gltf, .glb    | model/gltf+json   |
| VRM              | .vrm           | model/vrm         |
| Wavefront OBJ    | .obj           | model/obj         |
| STL              | .stl           | model/stl         |
| PLY              | .ply           | model/ply         |
| SVG Document     | .svg, .svgz    | image/svg+xml     |

## Console Output

Console messages are directly visible in the Preview tab if any. Additionally, console messages are redirected to the Output panel of VS Code when switching to the "X_ITE" channel.

![Output](https://github.com/create3000/x_ite-vscode/raw/HEAD/images/output.png)

## License

This software is licensed under the [MIT License](https://github.com/create3000/x_ite-vscode/blob/HEAD/LICENSE.md).

## See Also

* [X3D Syntax Highlighting](https://marketplace.visualstudio.com/items?itemName=create3000.x3d-vscode-syntax-highlighting)
* [X_ITE VS Code Formatter](https://marketplace.visualstudio.com/items?itemName=create3000.x-ite-vscode-formatter)
