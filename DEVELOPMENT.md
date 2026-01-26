# WebTelnet Developer Guide

This document provides comprehensive documentation for developers who need to understand, modify, debug, or extend the WebTelnet codebase.

## Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture & Data Flow](#architecture--data-flow)
3. [Component Details](#component-details)
4. [Key Algorithms & Patterns](#key-algorithms--patterns)
5. [Debugging Guide](#debugging-guide)
6. [Extension Points](#extension-points)
7. [Common Issues & Solutions](#common-issues--solutions)

---

## Project Overview

**WebTelnet** is a modular, Apple-style virtual telnet terminal web application. It consists of:

- **Frontend**: Svelte 5 + Tailwind CSS for the UI
- **Client Library**: `TelnetClient` class for WebSocket communication
- **Proxy Server**: Node.js WebSocket-to-Telnet bridge

### Core Purpose

The application enables browser-based telnet connections via a WebSocket proxy:
```
Browser WebSocket --> Proxy Server --> Telnet Server
```

### New Features (Recent Updates)

- **Cursor Position Tracking**: Maintains cursor position for proper backspace and cursor movement
- **Shift/Caps Lock Support**: Virtual keyboard now has full shift keys and caps lock toggle
- **Telnet Option Filtering**: Removes IAC (0xFF) telnet option negotiation sequences from display
- **ANSI Sequence Processing**: Handles CSI escape sequences for cursor movement and erase operations

---

## Architecture & Data Flow

### Directory Structure

```
webtelnet/
├── src/
│   ├── lib/
│   │   ├── index.js           # Library entry point (exports all components)
│   │   ├── telnet.js          # TelnetClient class (core business logic)
│   │   ├── Terminal.svelte    # Terminal display & connection UI with cursor tracking
│   │   ├── VirtualKeyboard.svelte  # On-screen keyboard with shift/caps lock
│   │   └── styles.css         # Global styles
│   ├── App.svelte             # Demo application
│   └── main.js                # Entry point
├── proxy.js                   # WebSocket-to-Telnet proxy (Node.js)
├── index.html                 # HTML template
├── package.json               # Dependencies
├── vite.config.js             # Vite bundler config
├── tailwind.config.js         # Tailwind config
└── DEVELOPMENT.md             # This file
```

### Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              Browser Process                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────┐      ┌─────────────┐      ┌─────────────┐                 │
│  │   App.svelte│      │ Terminal    │      │ TelnetClient│                 │
│  │  (Demo App) │      │ .svelte     │      │  (lib)      │                 │
│  └──────┬──────┘      └──────┬──────┘      └──────┬──────┘                 │
│         │                    │                    │                          │
│         │  props + events    │                    │                          │
│         │───────────────────>│                    │                          │
│         │                    │                    │                          │
│         │                    │  new TelnetClient()                          │
│         │                    │────────────────────>│                          │
│         │                    │                    │                          │
│         │                    │  client.connect()  │                          │
│         │                    │───────────────────>│                          │
│         │                    │                    │                          │
│         │                    │  WebSocket: ws://host:port                  │
│         │                    │═══════════════════════════════════════════>  │
│         │                    │                    │         │                │
│         │                    │                    │         │ WebSocket      │
│         │                    │                    │         │                │
│         │                    │  onData callback  │<════════╛                │
│         │                    │<───────────────────│                          │
│         │                    │                    │                          │
│         │                    │  processData() - cursor tracking            │
│         │                    │                    │                          │
│         │                    │  render ANSI-stripped content              │
│         │                    │                    │                          │
│         └────────────────────┴────────────────────┴────────────────────────┘
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      │ WebSocket
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          proxy.js (Node.js)                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  WebSocketServer (ws)                          Net.Socket (TCP)             │
│         │                                               │                   │
│         │  ws.on('message')                            │                   │
│         │<─────────────────────────────────────────────│                   │
│         │                                              │                   │
│         │─────────────────────────────────────────────>│ telnetSocket.write│
│         │                                              │                   │
│         │              createConnection()              │                   │
│         │<─────────────────────────────────────────────│                   │
│         │                                              │                   │
│         │─────────────────────────────────────────────>│ telnetSocket.on   │
│         │              telnetSocket.on('data')         │('data')           │
│         │<─────────────────────────────────────────────│                   │
│         │                                              │                   │
│         │              ws.send(data)                   │                   │
│         │─────────────────────────────────────────────>│                   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      │ TCP Socket
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         External Telnet Server                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Component Details

### 1. TelnetClient (`src/lib/telnet.js`)

**Purpose**: Handles WebSocket connection and data communication with the proxy server.

**Key Properties**:
```javascript
{
  host: string,           // Target proxy host
  port: number,           // Target proxy port
  timeout: number,        // Connection timeout (ms)
  onData: function,       // Callback when data received
  onConnect: function,    // Callback when connected
  onDisconnect: function, // Callback when disconnected
  onError: function,      // Callback on error
  ws: WebSocket,          // Internal WebSocket instance
  connected: boolean,     // Connection status
  maxReconnectAttempts: number  // Max reconnection tries
}
```

**Key Methods**:

| Method | Description |
|--------|-------------|
| `connect(host, port)` | Establishes WebSocket connection to proxy |
| `send(data)` | Sends string or Uint8Array to server |
| `sendKey(key)` | Sends single key character |
| `sendSpecialKey(key)` | Sends ANSI escape sequences for special keys |
| `disconnect()` | Closes WebSocket connection |
| `isConnected()` | Returns connection status |

**Special Key Mappings** (used in `sendSpecialKey`):

| Key | Escape Sequence |
|-----|-----------------|
| Enter | `\r` |
| Tab | `\t` |
| Escape | `\x1b` |
| Backspace | `\x7f` |
| Up | `\x1b[A` |
| Down | `\x1b[B` |
| Left | `\x1b[D` |
| Right | `\x1b[C` |
| Home | `\x1b[H` |
| End | `\x1b[F` |
| PageUp | `\x1b[5~` |
| PageDown | `\x1b[6~` |
| F1-F12 | `\x1bOP` through `\x1b[24~` |
| Delete | `\x1b[3~` |

---

### 2. Terminal Component (`src/lib/Terminal.svelte`)

**Purpose**: Main terminal UI component with connection controls, display rendering, cursor tracking, and input handling.

**Props (Svelte 5 Runes)**:

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `host` | string | `'localhost'` | Proxy server IP |
| `port` | number | `23` | Proxy server port |
| `autoConnect` | boolean | `false` | Auto-connect on mount |
| `showKeyboard` | boolean | `false` | Show virtual keyboard |
| `theme` | string | `'dark'` | Theme name |
| `onconnect` | function | undefined | Connect event callback |
| `ondisconnect` | function | undefined | Disconnect event callback |
| `onerror` | function | undefined | Error event callback |
| `ondata` | function | undefined | Data received callback |
| `onsend` | function | undefined | Data sent callback |
| `onclear` | function | undefined | Clear terminal callback |

**Internal State** (using `$state`):

| State | Type | Description |
|-------|------|-------------|
| `terminalContainer` | element | Reference to terminal DOM element |
| `terminalContent` | string | All received data (includes ANSI codes) |
| `renderedContent` | string | Processed content with backspaces applied |
| `cursorPos` | number | Current cursor position (0-based) |
| `connected` | boolean | Connection status |
| `connecting` | boolean | Connecting in progress |
| `client` | TelnetClient | Instance of TelnetClient |
| `fontSize` | number | Font size in pixels |

**Derived State** (using `$derived`):

| State | Description |
|-------|-------------|
| `currentTheme` | Theme colors object based on `theme` prop |
| `displayWithCursor` | Terminal content with cursor block indicator |

**Theme System**:

```javascript
const themes = {
  dark: { bg: '#1d1d1f', text: '#f5f5f7', cursor: '#34c759' },
  light: { bg: '#f5f5f7', text: '#1d1d1f', cursor: '#0071e3' },
  green: { bg: '#0a0a0a', text: '#34c759', cursor: '#28a745' },
  amber: { bg: '#1a1a1a', text: '#ffb300', cursor: '#ffc107' }
};
```

**Cursor Tracking System**:

The terminal maintains a cursor position that affects how data is processed:

- **Normal characters**: Inserted at cursor position
- **Backspace (0x08, 0x7f)**: Delete character before cursor
- **CSI sequences**: Update cursor position based on escape codes

**Lifecycle**:

1. `onMount()`: Adds keyboard event listeners if `autoConnect` is true
2. Connection state machine: `disconnected` → `connecting` → `connected` or `error`
3. On data received: Appends to `terminalContent`, processes CSI sequences, updates cursor
4. Cleanup: Removes keyboard listeners on unmount

---

### 3. VirtualKeyboard Component (`src/lib/VirtualKeyboard.svelte`)

**Purpose**: On-screen keyboard for mobile/non-keyboard input with full keyboard layout.

**Props**:

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `compact` | boolean | `false` | Hide number row for compact view |
| `onKeyPress` | function | undefined | Callback with `{ key }` object |

**Keyboard Layout**:

- **Full mode**: 5 rows (numbers + 3 rows letters + arrow keys)
- **Shift support**: Temporary shift via Shift keys, sticky until key press
- **Caps Lock**: Toggle for permanent uppercase letters

**Special Features**:

| Feature | Description |
|---------|-------------|
| Shift | Temporary shift (resets after key press) |
| Caps Lock | Permanent toggle for uppercase |
| Arrow Keys | Up, Down, Left, Right with navigation |
| Escape | Sends ESC character |
| Tab | Sends tab character |
| Backspace | Sends 0x7f delete character |
| Enter | Sends newline |

---

### 4. Proxy Server (`proxy.js`)

**Purpose**: Bridges WebSocket connections from browser to TCP telnet servers.

**Usage**:

```bash
# Default: ws://localhost:8080 -> localhost:23
node proxy.js

# Custom ports
node proxy.js 8080 192.168.1.100 23

# Arguments: [wsPort] [telnetHost] [telnetPort]
```

**Key Logic**:

1. Creates WebSocketServer on specified port
2. On client connection: creates TCP connection to telnet server
3. Forwards data bidirectionally (WebSocket ↔ TCP)
4. Logs all traffic with direction indicators

---

## Key Algorithms & Patterns

### Telnet Option Filtering

**Purpose**: Remove IAC (0xFF) telnet option negotiation sequences from display.

```javascript
// src/lib/Terminal.svelte:42-58
function filterTelnetOptions(input) {
  let result = '';
  let i = 0;
  while (i < input.length) {
    const code = input.charCodeAt(i);
    // First IAC marks start of telnet option negotiation
    if (code === 0xfffd) { // ignore every chars in this string
      return result;
    }
    // Pass through everything else
    result += input[i];
    i++;
  }
  return result;
}
```

### Cursor Position Tracking

**Purpose**: Track cursor position for proper backspace and cursor movement.

```javascript
// src/lib/Terminal.svelte:60-161
function processData(data) {
  terminalContent += data;

  let i = 0;
  while (i < data.length) {
    const char = data[i];
    const code = char.charCodeAt(0);

    if (code === 0x1b && i + 1 < data.length && data[i + 1] === '[') {
      // CSI sequence - parse it
      // ... parse parameter and final character
      // Update cursorPos based on sequence type
    } else if (code === 0x08 || code === 0x7f) {
      // Backspace/DEL - delete at cursor position
      if (cursorPos > 0) {
        const before = renderedContent.slice(0, cursorPos - 1);
        const after = renderedContent.slice(cursorPos);
        renderedContent = before + after;
        cursorPos--;
      }
    } else {
      // Normal character - insert at cursor position
      const before = renderedContent.slice(0, cursorPos);
      const after = renderedContent.slice(cursorPos);
      renderedContent = before + char + after;
      cursorPos++;
    }
  }
}
```

### CSI Sequence Processing

**Purpose**: Handle ANSI escape sequences for cursor and display control.

| Sequence | Action |
|----------|--------|
| `ESC[D` (Cursor Left) | Move cursor left by parameter |
| `ESC[C` (Cursor Right) | Move cursor right by parameter |
| `ESC[A` (Cursor Up) | Move cursor up by parameter |
| `ESC[B` (Cursor Down) | Move cursor down by parameter |
| `ESC[H` (Home) | Move cursor to position 0 |
| `ESC[F` (End) | Move cursor to end |
| `ESC[K` (Erase in Line) | Clear from cursor to end of line |
| `ESC[2J` (Erase in Display) | Clear entire screen |

### Auto-Scroll to Bottom

**Purpose**: Keep terminal scrolled to latest content.

```javascript
// src/lib/Terminal.svelte:220-224
function scrollToBottom() {
  if (terminalContainer) {
    terminalContainer.scrollTop = terminalContainer.scrollHeight;
  }
}
```

Called after each data reception via `setTimeout(scrollToBottom, 0)` to ensure DOM has updated.

### Binary Data Handling

**Purpose**: Properly decode ArrayBuffer from WebSocket.

```javascript
// src/lib/telnet.js:44-52
if (event.data instanceof ArrayBuffer) {
  const bytes = new Uint8Array(event.data);
  const decoder = new TextDecoder('utf-8', { fatal: false });
  data = decoder.decode(bytes);
} else {
  data = event.data;
}
```

- Uses `TextDecoder` with `fatal: false` to handle invalid UTF-8 gracefully
- Preserves ESC character (0x1b) for terminal control

---

## Debugging Guide

### Common Issues

#### 1. Connection Failed

**Symptoms**: Terminal shows "Disconnected", status dot is gray

**Debug Steps**:
1. Check if proxy server is running: `node proxy.js`
2. Verify WebSocket URL: `ws://host:port`
3. Check browser console for WebSocket errors
4. Verify firewall allows connection

**Debug in Terminal.svelte**:
```javascript
onerror: (err) => {
  console.log('Connection error:', err);  // Add logging
}
```

#### 2. Garbled/Incorrect Text Display

**Symptoms**: Characters don't render correctly, missing symbols

**Debug Steps**:
1. Check if TextDecoder is working: `new TextDecoder('utf-8', { fatal: false })`
2. Verify the proxy is forwarding raw bytes (not converting encoding)
3. Check if CSI sequences are being processed correctly
4. Verify cursor position is within bounds

#### 3. Keyboard Input Not Working

**Symptoms**: Physical keyboard doesn't send input to terminal

**Debug Steps**:
1. Check if focus is on terminal: Click on terminal area
2. Verify event listener is attached: `window.addEventListener('keydown', handleKeyDown)`
3. Check `e.preventDefault()` isn't blocking: Add console logs
4. Verify `client.send()` is being called

**Key Mapping Debug**:
```javascript
// Add this in Terminal.svelte handleKeyDown
console.log('Key pressed:', e.key, 'code:', e.code);
```

#### 4. Virtual Keyboard Not Appearing

**Symptoms**: Keyboard toggle doesn't show keyboard

**Debug Steps**:
1. Check `showKeyboard` prop is being passed: `Terminal {showKeyboard}`
2. Verify conditional render: `{#if showKeyboard}`
3. Check VirtualKeyboard `onKeyPress` callback is set
4. Verify `handleVirtualKey` processes the key

#### 5. Cursor Not Tracking Properly

**Symptoms**: Backspace removes wrong characters, cursor in wrong position

**Debug Steps**:
1. Check `cursorPos` state is being updated correctly
2. Verify `processData` handles all CSI sequences
3. Check for edge cases at cursor position 0
4. Verify `displayWithCursor` uses correct position

#### 6. Auto-Scroll Not Working

**Symptoms**: Terminal doesn't scroll to new content

**Debug Steps**:
1. Check `terminalContainer` is bound: `bind:this={terminalContainer}`
2. Verify scroll height calculation: `scrollTop = scrollHeight`
3. Ensure `scrollToBottom` is called after data update
4. Check CSS: `overflow-auto` and `flex-1` classes

---

### Debug Mode

Add verbose logging to `TelnetClient`:

```javascript
// In telnet.js connect method
connect(host = this.host, port = this.port) {
  const wsUrl = `ws://${host}:${port}`;
  console.log(`[TelnetClient] Connecting to ${wsUrl}`);
  // ... rest of code
}
```

### Browser DevTools Tips

1. **Network Tab**: Verify WebSocket upgrade request
2. **Console**: Check for `console.log` output from callbacks
3. **Elements**: Inspect terminal content structure
4. **Sources**: Set breakpoints in Svelte components

---

## Extension Points

### Adding New Themes

Edit `themes` object in `Terminal.svelte`:

```javascript
const themes = {
  dark: { bg: '#1d1d1f', text: '#f5f5f7', cursor: '#34c759' },
  light: { bg: '#f5f5f7', text: '#1d1d1f', cursor: '#0071e3' },
  green: { bg: '#0a0a0a', text: '#34c759', cursor: '#28a745' },
  amber: { bg: '#1a1a1a', text: '#ffb300', cursor: '#ffc107' },
  // Add new theme
  nord: { bg: '#2e3440', text: '#d8dee9', cursor: '#88c0d0' }
};
```

### Adding New CSI Sequences

Edit `processData` function in `Terminal.svelte` to handle additional CSI sequences:

```javascript
// In processData switch statement
switch (finalChar) {
  case 'D': // Cursor Left
    cursorPos = Math.max(0, cursorPos - param);
    break;
  // Add new sequence handling
  case 'G': // Cursor Position (column)
    cursorPos = Math.min(maxPos, param - 1);
    break;
}
```

### Adding New Special Keys

1. Add key mapping in `telnet.js` `sendSpecialKey` method
2. Add key handling in `Terminal.svelte` `handleKeyDown` function
3. Add key button in `VirtualKeyboard.svelte` `rows` array

Example for Insert key:
```javascript
// In telnet.js keyMap
'Insert': '\x1b[2~',

// In Terminal.svelte handleKeyDown
} else if (e.key === 'Insert') {
  e.preventDefault();
  sendData('\x1b[2~');
```

### Custom Connection Logic

Subclass `TelnetClient` for custom behavior:

```javascript
import { TelnetClient } from './telnet.js';

class CustomTelnetClient extends TelnetClient {
  connect(host, port) {
    console.log('Custom connection logic');
    super.connect(host, port);
  }
}
```

---

## Common Issues & Solutions

### Issue: Memory Leak with Event Listeners

**Problem**: Event listeners not cleaned up on component unmount.

**Solution**: Always return cleanup function from `onMount`:

```javascript
onMount(() => {
  const handleKeyDown = (e) => { /* ... */ };
  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
});
```

### Issue: Terminal Content Growing Unbounded

**Problem**: Large sessions cause memory issues.

**Solution**: Implement content limit:

```javascript
onData: (data) => {
  terminalContent += data;
  // Keep last 100,000 characters
  if (terminalContent.length > 100000) {
    terminalContent = terminalContent.slice(-100000);
  }
  setTimeout(scrollToBottom, 0);
  ondata?.({ data });
}
```

### Issue: Cursor Position Out of Bounds

**Problem**: Cursor position becomes invalid after operations.

**Solution**: Always clamp cursor position:

```javascript
cursorPos = Math.max(0, Math.min(cursorPos, renderedContent.length));
```

### Issue: WebSocket Binary Type Mismatch

**Problem**: Data not received correctly.

**Solution**: Set binary type explicitly:

```javascript
this.ws = new WebSocket(wsUrl);
this.ws.binaryType = 'arraybuffer';  // Required for binary data
```

### Issue: Backspace Deletes Wrong Character

**Problem**: Backspace doesn't delete at cursor position.

**Solution**: Ensure cursor position is tracked correctly in `processData`:

```javascript
} else if (code === 0x08 || code === 0x7f) {
  if (cursorPos > 0) {
    const before = renderedContent.slice(0, cursorPos - 1);
    const after = renderedContent.slice(cursorPos);
    renderedContent = before + after;
    cursorPos--;
  }
```

---

## Testing Checklist

When modifying code, verify:

- [ ] Terminal connects to proxy successfully
- [ ] Physical keyboard input is sent correctly
- [ ] Virtual keyboard input works with shift/caps lock
- [ ] Special keys (arrows, F-keys) map correctly
- [ ] CSI sequences are processed for cursor tracking
- [ ] Backspace deletes characters at correct position
- [ ] Auto-scroll works on new content
- [ ] Theme switching works
- [ ] Disconnect/reconnect works
- [ ] Proxy forwards data bidirectionally
- [ ] No memory leaks (event listeners cleaned up)
- [ ] Responsive design on mobile

---

## Build & Deploy

### Development

```bash
npm run dev        # Start Vite dev server
node proxy.js      # Start WebSocket proxy
```

### Production Build

```bash
npm run build      # Creates dist/ directory with .es.js and .umd.js
npm run preview    # Preview production build
```

### Deploy Proxy

```bash
# On server
node proxy.js 8080 telnet.example.com 23

# Use systemd or PM2 for production
```

---

## Code Style Guidelines

- **Svelte 5**: Use runes (`$state`, `$derived`, `$props`) instead of options API
- **ES Modules**: Use `export`/`import` syntax
- **No any**: Use explicit types in JSDoc comments
- **Console**: Use `console.log` with context prefix for debugging
- **CSS**: Use Tailwind classes where possible, custom CSS only when needed
