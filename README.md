# GTVK Museum Prototype

A small canvas-based portfolio game: a quiet white museum with temporary doors into project worlds.

Current slice:

- White Museum with a Hyou visitor sprite.
- Ashes mini field using assets copied from `ashes-of-a-dying-world`.
- Eris child world with interactive nodes and a mock terminal.
- Touch D-pad and interact button for mobile.

## Run

Use a local server because the app loads ES modules:

```bash
python -m http.server 8080
```

Open:

```text
http://localhost:8080
```

## Controls

- `WASD` or arrow keys: move
- `E` or `Enter`: interact
- `Escape`: close the Eris terminal
- Mobile: D-pad and `E`

## Structure

```text
gtvk-u01/
├── index.html
├── styles.css
├── script.js
├── src/
│   └── game-core.js
├── tests/
│   └── game-core.test.js
└── assets/
    └── ashes/
        ├── field-01.png
        ├── hyou-walk-4dir.png
        ├── hyou-slash.png
        └── slime-sheet.png
```

## Test

```bash
npm.cmd test
```

On PowerShell, `npm test` may be blocked by script execution policy. Use `npm.cmd test`.

## Notes

The Ashes and Eris worlds are web-native mini slices. The Godot projects stay separate; this repo only copies selected demo assets and implements lightweight browser interactions.
