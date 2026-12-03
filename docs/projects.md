---
description: Open source projects by urin — the Web Visual Editor extension for VS Code and the moove command line tool.
---

# Projects

Qrono is one of several open source projects developed and maintained by [urin](https://github.com/urin). This page introduces the others.

## Web Visual Editor

A Visual Studio Code extension for editing HTML files visually in real time.

Click any element in the preview to select it. Selections stay in sync with the source editor in both directions, and edits made in the preview — changing content, copying, cutting, pasting, deleting, and dragging elements to rearrange them — are written back to the source instantly. Edits in the source are likewise reflected in the preview on every keystroke, and linked resources such as CSS and images refresh automatically when they are saved. Everything runs inside VS Code: no additional processes or windows, and the preview follows your VS Code theme.

<img src="https://raw.githubusercontent.com/urin/vscode-web-visual-editor/main/docs/demo.webp" alt="Demo">

### How to use

1. Install **Web Visual Editor** from the [Visual Studio Code Marketplace](https://marketplace.visualstudio.com/items?itemName=Urin.vscode-web-visual-editor).
2. Open an HTML file in VS Code and open it in the visual editor.
3. Click elements in the preview to select and edit them. `Ctrl+Click` adds elements to the selection, and undo/redo work as usual — every edit is a regular source edit.

Optional settings (`webVisualEditor.*` in `settings.json`) enable dragging elements to move them, allow scripts to run inside the preview, and inject global scripts into every previewed page.

- [Visual Studio Code Marketplace](https://marketplace.visualstudio.com/items?itemName=Urin.vscode-web-visual-editor)
- [GitHub](https://github.com/urin/vscode-web-visual-editor)

## moove

A command line tool for renaming and moving files and directories using a text editor.

moove lists file and directory names in your editor much like `ls`, and renames or moves them exactly as you edit the list. It is distributed as a single pre-compiled executable with no dependencies.

![Demo](https://raw.githubusercontent.com/urin/moove/main/README-demo.webp)

- [GitHub](https://github.com/urin/moove)
