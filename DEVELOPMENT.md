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

---

## Architecture & Data Flow

### Directory Structure

```
webtelnet/
├── src/
│   ├── lib/
│   │   ├── index.js           # Library entry point (exports all components)
│   │   ├── telnet.js          # TelnetClient class (core business logic)
│   │   ├── Terminal.svelte    # Terminal display & connection UI
│   │   ├── VirtualKeyboard.svelte  # On-screen keyboard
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
│         │                    │  update terminalContent                    │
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
| F1-F12 | `\x1bOP` through `\x1b[24~` |

---

### 2. Terminal Component (`src/lib/Terminal.svelte`)

**Purpose**: Main terminal UI component with connection controls, display rendering, and input handling.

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
| `connected` | boolean | Connection status |
| `connecting` | boolean | Connecting in progress |
| `client` | TelnetClient | Instance of TelnetClient |
| `fontSize` | number | Font size in pixels |

**Derived State** (using `$derived`):

| State | Description |
|-------|-------------|
| `currentTheme` | Theme colors object based on `theme` prop |
| `displayContent` | Terminal content with ANSI sequences stripped |

**Theme System**:

```javascript
const themes = {
  dark: { bg: '#1d1d1f', text: '#f5f5f7', cursor: '#34c759' },
  light: { bg: '#f5f5f7', text: '#1d1d1f', cursor: '#0071e3' },
  green: { bg: '#0a0a0a', text: '#34c759', cursor: '#28a745' },
  amber: { bg: '#1a1a1a', text: '#ffb300', cursor: '#ffc107' }
};
```

**Lifecycle**:

1. `onMount()`: Adds keyboard event listeners if `autoConnect` is true
2. Connection state machine: `disconnected` → `connecting` → `connected` or `error`
3. On data received: Appends to `terminalContent`, scrolls to bottom
4. Cleanup: Removes keyboard listeners on unmount

---

### 3. VirtualKeyboard Component (`src/lib/VirtualKeyboard.svelte`)

**Purpose**: On-screen keyboard for mobile/non-keyboard input.

**Props**:

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `compact` | boolean | `false` | Hide number row for compact view |
| `onKeyPress` | function | undefined | Callback with `{ key }` object |

**Keyboard Layout**:

- **Full mode**: 4 rows (numbers + 3 rows letters)
- **Compact mode**: 3 rows (letters only)

**Special Keys Row**:
- Enter, Tab, Space, Backspace, Escape, Arrow keys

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

### ANSI Escape Sequence Stripping

**Purpose**: Remove terminal control sequences for display while preserving content.

```javascript
// src/lib/Terminal.svelte:37-40
function stripAnsi(str) {
  // Remove CSI (Control Sequence Introducer) sequences: ESC[...letter
  return str.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '');
}
```

**How it works**:
- Matches escape sequences starting with `\x1b[` (CSI)
- Accepts digits and semicolons in the parameter section
- Ends with a letter (parameter terminator)
- Replaces with empty string

### Auto-Scroll to Bottom

**Purpose**: Keep terminal scrolled to latest content.

```javascript
// src/lib/Terminal.svelte:88-92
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
3. Check if ANSI sequences are being stripped: `console.log(stripAnsi(content))`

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

#### 5. Auto-Scroll Not Working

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

### Adding New Special Keys

1. Add key mapping in `telnet.js` `sendSpecialKey` method
2. Add key handling in `Terminal.svelte` `handleKeyDown` function
3. Add key button in `VirtualKeyboard.svelte` `specialKeys` array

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

### Custom ANSI Processing

Modify `stripAnsi` function in `Terminal.svelte` to handle additional sequences:

```javascript
function stripAnsi(str) {
  // Original CSI sequences
  str = str.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '');
  // Add OSC (Operating System Command) sequences
  str = str.replace(/\x1b\][0-9];[^\\]*(?:\x1b\\|\x07)/g, '');
  return str;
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

### Issue: Double Enter Key on Connect

**Problem**: Some telnet servers receive extra newline on connect.

**Solution**: Delay first input or handle in proxy:

```javascript
// In proxy.js, don't send welcome message for telnet
// Or in Terminal.svelte, wait for server prompt before allowing input
```

### Issue: WebSocket Binary Type Mismatch

**Problem**: Data not received correctly.

**Solution**: Set binary type explicitly:

```javascript
this.ws = new WebSocket(wsUrl);
this.ws.binaryType = 'arraybuffer';  // Required for binary data
```

---

## Testing Checklist

When modifying code, verify:

- [ ] Terminal connects to proxy successfully
- [ ] Physical keyboard input is sent correctly
- [ ] Virtual keyboard input works
- [ ] Special keys (arrows, F-keys) map correctly
- [ ] ANSI sequences are stripped for display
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
npm run build      # Creates lib/ directory with .es.js and .umd.js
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
