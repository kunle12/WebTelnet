# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

WebTelnet is a modular, Apple-style virtual telnet terminal web application built with Svelte 5 and Tailwind CSS. It connects to telnet servers via a WebSocket proxy and supports RTP image streaming (JPEG over RTP/UDP).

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

# Start proxy with RTP image relay
node proxy.js --rtp-port 35210

# Examples:
node proxy.js 8080 localhost 23
node proxy.js 8080 localhost 23 --rtp-port 35210
```

## Architecture

The application consists of two main parts:

### Frontend Library (`src/lib/`)
- **Terminal.svelte**: Main terminal UI component. Uses Svelte 5 runes (`$state`, `$derived`, `$props`) for state management. Handles keyboard input, connection state, and ANSI-stripped display rendering.
- **telnet.js**: `TelnetClient` class that manages WebSocket connections. Maps special keys (arrows, F-keys, etc.) to ANSI escape sequences.
- **VirtualKeyboard.svelte**: On-screen keyboard with compact mode option.
- **ImageStreamClient.js**: `ImageStreamClient` class for receiving binary JPEG frames from an RTP relay WebSocket.
- **ImageStreamViewer.svelte**: Configurable component that renders JPEG frames via blob URLs, with theme support, FPS stats, and connection controls.

### Proxy Server (`proxy.js`)
Node.js WebSocket-to-Telnet bridge with optional RTP/UDP image relay. Bridges browser WebSocket connections to TCP telnet servers and/or listens for RTP JPEG packets (payload type 101) to forward as binary WebSocket messages.

## Key Implementation Details

- **Theme system**: Defined in `Terminal.svelte` as a `themes` object with `bg`, `text`, and `cursor` colors. `ImageStreamViewer.svelte` has its own `themes` object with `bg`, `text`, and `overlay` colors. Both use inline styles for dynamic theming.
- **Cursor position tracking**: Maintains `cursorPos` and `renderedContent` state for proper cursor-based editing (backspace, insert at cursor position).
- **Telnet option filtering**: The `filterTelnetOptions()` function removes IAC (0xFF) negotiation sequences from received data.
- **CSI sequence processing**: The `processData()` function handles ANSI escape sequences:
  - Cursor movement: `D` (left), `C` (right), `A` (up), `B` (down), `H` (home), `F` (end)
  - Erase in line: `K` (clear from cursor to end of line)
  - Erase in display: `J` (clear screen)
- **Backspace handling**: Both 0x08 (BS) and 0x7f (DEL) delete the previous character at cursor position.
- **Delete key**: Sends `0x1b[3~` sequence.
- **Svelte 5 patterns**: Uses runes (`$state`, `$derived`, `$props`) instead of options API.
- **Binary data handling**: WebSocket uses `binaryType = 'arraybuffer'` with `TextDecoder` for UTF-8 decoding (telnet) or direct binary forwarding (RTP images).
- **RTP header parsing**: `parseRTPHeader()` in `proxy.js` extracts JPEG payload from RTP packets (RFC 3550), supporting CSRC list and extension headers.
- **Image rendering**: `ImageStreamViewer` creates blob URLs from binary JPEG data and renders via `<img>` tag with CSS `object-fit`. Old blob URLs are revoked to prevent memory leaks.
- **Proxy subscribe model**: Clients send `subscribe:image` / `unsubscribe:image` text messages to opt into the RTP image broadcast.

## Build Output

The `vite.config.js` builds as a library:
- Entry: `./src/lib/index.js`
- Output formats: `webtelnet.es.js` (ES module) and `webtelnet.umd.js` (UMD)
- Library name: `WebTelnet`
