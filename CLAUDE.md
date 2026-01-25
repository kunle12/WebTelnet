# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

WebTelnet is a modular, Apple-style virtual telnet terminal web application built with Svelte 5 and Tailwind CSS. It connects to telnet servers via a WebSocket proxy.

## Commands

```bash
# Development
npm run dev              # Start Vite dev server at localhost:5173

# Build library (outputs to dist/ as ES and UMD modules)
npm run build

# Preview production build
npm run preview

# Start WebSocket-to-Telnet proxy
node proxy.js [wsPort] [telnetHost] [telnetPort]
# Example: node proxy.js 8080 localhost 23
```

## Architecture

The application consists of two main parts:

### Frontend Library (`src/lib/`)
- **Terminal.svelte**: Main terminal UI component. Uses Svelte 5 runes (`$state`, `$derived`, `$props`) for state management. Handles keyboard input, connection state, and ANSI-stripped display rendering.
- **telnet.js**: `TelnetClient` class that manages WebSocket connections. Maps special keys (arrows, F-keys, etc.) to ANSI escape sequences.
- **VirtualKeyboard.svelte**: On-screen keyboard with compact mode option.

### Proxy Server (`proxy.js`)
Node.js WebSocket-to-Telnet bridge. Bridges browser WebSocket connections to TCP telnet servers.

## Key Implementation Details

- **Theme system**: Defined in `Terminal.svelte` as a `themes` object with `bg`, `text`, and `cursor` colors. Uses inline styles for dynamic theming.
- **ANSI stripping**: The `stripAnsi()` function removes CSI escape sequences (`\x1b[...letter`) for display.
- **Svelte 5 patterns**: Uses runes (`$state`, `$derived`, `$props`) instead of options API.
- **Binary data handling**: WebSocket uses `binaryType = 'arraybuffer'` with `TextDecoder` for UTF-8 decoding.

## Build Output

The `vite.config.js` builds as a library:
- Entry: `./src/lib/index.js`
- Output formats: `webtelnet.es.js` (ES module) and `webtelnet.umd.js` (UMD)
- Library name: `WebTelnet`
