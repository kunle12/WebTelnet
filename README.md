# WebTelnet - Modular Svelte Virtual Telnet Terminal

A minimalist, Apple-style virtual telnet terminal web application built with Svelte 5 and Tailwind CSS. Features an optional virtual keyboard with shift/caps lock support and RTP image streaming capabilities, all integrable as a module into other webapps.

![WebTelnet Screenshot](docs/screenshot.png)

## Features

- **Modular Design**: Components can be extracted and used independently
- **Apple-Style UI**: Clean, minimalist design with flat colors
- **Optional Virtual Keyboard**: On-screen keyboard with special key support, shift/caps lock
- **Multiple Themes**: Dark, Light, Green, and Amber color schemes
- **Cursor Tracking**: Proper backspace and cursor movement handling
- **Font Size Control**: Adjustable font size in the UI
- **Responsive Design**: Works on desktop and mobile devices
- **WebSocket Proxy**: Built-in Node.js proxy for telnet connections
- **RTP Image Streaming**: Receive and display JPEG frames streamed via RTP/UDP (CCRTP protocol)

## Quick Start

### Installation

```bash
npm install
```

### Development

```bash
# Terminal 1: Start the development server
npm run dev

# Terminal 2: Start the WebSocket proxy (if connecting to telnet servers)
node proxy.js
```

The app will start at `http://localhost:5173`

### Building for Production

```bash
npm run build
```

This creates a library build in the `dist/` directory that can be imported by other applications.

## Usage

### Standalone Web Application

1. Configure your target server in `.env`:

```env
VITE_TARGET_IP=your-telnet-server-ip
VITE_TARGET_PORT=8080
```

2. Start the development server and proxy:

```bash
npm run dev
node proxy.js 8080 your-telnet-server-ip 23
```

3. Open http://localhost:5173 in your browser

4. Click "Connect" to establish a connection

### Using the Proxy Server

The `proxy.js` script bridges WebSocket connections from the browser to TCP telnet servers, and optionally listens for RTP/UDP image streams:

```bash
# Connect to a local telnet server
node proxy.js

# Connect to a remote telnet server on custom port
node proxy.js 8080 192.168.1.100 23

# Start with RTP image relay (listens for JPEG frames on UDP port 35210)
node proxy.js --rtp-port 35210

# Custom RTP payload type
node proxy.js --rtp-port 35210 --payload-type 101

# Usage:
#   Positional:  node proxy.js [wsPort] [telnetHost] [telnetPort]
#   Named:       node proxy.js --rtp-port <port> [--payload-type <pt>]
# - wsPort: Port for WebSocket server (default: 8080)
# - telnetHost: Target telnet server (default: localhost)
# - telnetPort: Target telnet port (default: 23)
# - rtpPort: UDP port for RTP image stream (default: 35210)
# - payloadType: RTP payload type to accept (default: 101)
```

### Environment Variables

Create a `.env` file:

```env
VITE_TARGET_IP=your-telnet-server-ip
VITE_TARGET_PORT=8080
```

Or set when running:

```bash
VITE_TARGET_IP=192.168.1.100 npm run dev
```

## Usage as a Module

WebTelnet can be imported as a library into other Svelte applications.

### Import Individual Components

```javascript
import { TelnetClient, Terminal, VirtualKeyboard, ImageStreamClient, ImageStreamViewer } from 'webtelnet';
```

### Use Terminal in Your Svelte App

```svelte
<script>
  import { Terminal } from 'webtelnet';
</script>

<Terminal
  host="192.168.1.100"
  port={23}
  theme="dark"
  showKeyboard={true}
  onconnect={() => console.log('Connected!')}
  ondisconnect={() => console.log('Disconnected!')}
  onerror={(e) => console.error(e)}
  ondata={(e) => console.log('Data:', e.data)}
/>
```

### Use ImageStreamViewer in Your Svelte App

```svelte
<script>
  import { ImageStreamViewer } from 'webtelnet';
</script>

<ImageStreamViewer
  host="localhost"
  port={8080}
  autoConnect={true}
  theme="dark"
  width="640px"
  height="480px"
  fit="contain"
  showStats={true}
  showControls={true}
/>
```

### Direct TelnetClient Usage

```javascript
import { TelnetClient } from 'webtelnet';

const client = new TelnetClient({
  host: '192.168.1.100',
  port: 23,
  onData: (data) => console.log('Received:', data),
  onConnect: () => console.log('Connected!'),
  onDisconnect: () => console.log('Disconnected!'),
  onError: (error) => console.error('Error:', error)
});

client.connect();
```

### Direct ImageStreamClient Usage

```javascript
import { ImageStreamClient } from 'webtelnet';

const client = new ImageStreamClient({
  host: 'localhost',
  port: 8080,
  onData: (jpegData) => {
    // jpegData is an ArrayBuffer containing a JPEG frame
    const blob = new Blob([jpegData], { type: 'image/jpeg' });
    const url = URL.createObjectURL(blob);
    // display in <img> tag
  },
  onConnect: () => console.log('Connected to image relay!'),
  onDisconnect: () => console.log('Disconnected'),
  onError: (err) => console.error('Error:', err)
});

client.connect();
```

## Component API

### Terminal Component

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `host` | string | `'localhost'` | Proxy server IP |
| `port` | number | `23` | Proxy server port |
| `autoConnect` | boolean | `false` | Auto-connect on mount |
| `showKeyboard` | boolean | `false` | Show virtual keyboard |
| `theme` | string | `'dark'` | Theme (dark/light/green/amber) |

### Terminal Events

| Event | Description |
|-------|-------------|
| `onconnect` | Fired when connected |
| `ondisconnect` | Fired when disconnected |
| `onerror` | Fired on error `{ error }` |
| `ondata` | Fired when data received `{ data }` |
| `onsend` | Fired when data sent `{ data }` |
| `onclear` | Fired when terminal cleared |

### VirtualKeyboard Component

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `compact` | boolean | `false` | Compact mode without number row |
| `onKeyPress` | function | undefined | Callback receiving `{ key }` |

### ImageStreamViewer Component

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `host` | string | `'localhost'` | WebSocket relay host |
| `port` | number | `8081` | WebSocket relay port |
| `autoConnect` | boolean | `false` | Auto-connect on mount |
| `theme` | string | `'dark'` | Theme (dark/light/green/amber) |
| `width` | string/number | undefined | Fixed width (e.g. `'640px'` or `640`) |
| `height` | string/number | undefined | Fixed height (e.g. `'480px'` or `480`) |
| `fit` | string | `'contain'` | CSS object-fit (`contain`, `cover`, `fill`) |
| `showStats` | boolean | `false` | Show FPS/frame count overlay |
| `showControls` | boolean | `false` | Show Connect/Disconnect buttons |

### ImageStreamViewer Events

| Event | Description |
|-------|-------------|
| `onconnect` | Fired when connected to relay |
| `ondisconnect` | Fired when disconnected |
| `onerror` | Fired on error `{ error }` |
| `onframe` | Fired on each received frame `{ frameCount, fps, blob }` |

### ImageStreamClient

| Method | Description |
|--------|-------------|
| `connect(host, port)` | Connect to the RTP relay WebSocket |
| `send(message)` | Send a text message (e.g. `subscribe:image`) |
| `disconnect()` | Close the connection |
| `isConnected()` | Returns connection status |

### ImageStreamClient Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `host` | string | `'localhost'` | Relay host |
| `port` | number | `8081` | Relay port |
| `timeout` | number | `5000` | Connection timeout |
| `onData` | function | noop | Called with binary JPEG ArrayBuffer |
| `onConnect` | function | noop | Called on connect |
| `onDisconnect` | function | noop | Called on disconnect |
| `onError` | function | noop | Called on error |

## Themes

WebTelnet includes four built-in themes:

| Theme | Background | Text | Cursor |
|-------|------------|------|--------|
| `dark` | #1d1d1f | #f5f5f7 | #34c759 |
| `light` | #f5f5f7 | #1d1d1f | #0071e3 |
| `green` | #0a0a0a | #34c759 | #28a745 |
| `amber` | #1a1a1a | #ffb300 | #ffc107 |

Switch themes using the dropdown in the header.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Enter | Send newline (`\r\n`) |
| Backspace | Send backspace (0x7f) |
| Delete | Send Delete (0x1b[3~) |
| Tab | Send tab |
| Escape | Send ESC (0x1b) |
| Arrow keys | Send ANSI escape sequences |
| Ctrl+C | Send interrupt (0x03) |
| F1-F12 | Send function key sequences |

## Virtual Keyboard

The virtual keyboard provides:

- **Full mode**: Number row + letter rows + special keys
- **Shift and Caps Lock**: Full keyboard layout with shift keys and caps lock toggle
- **Special keys**: Enter, Tab, Space, Backspace, Escape, Arrow keys
- **Font size controls**: Adjustable font size (A-/A+ buttons)
- **Clear terminal**: Clear button to reset terminal content

## RTP Image Streaming

WebTelnet can receive and display JPEG image frames streamed over RTP/UDP, compatible with the CCRTP protocol used by [PyRIDE](https://github.com/anomalco/pyride).

### Architecture

```
Camera/ROS2 → PyRIDE DeviceController → RTP/UDP (JPEG payload, PT=101)
    ↓
proxy.js (UDP listener) → parses RTP header, extracts JPEG payload
    ↓ WebSocket (binary)
ImageStreamViewer.svelte → renders JPEG via <img> blob URL
```

### Protocol Details

| Aspect | Detail |
|-------|--------|
| **Transport** | UDP (IPv4) |
| **RTP payload type** | Dynamic, default `101` (configurable) |
| **Clock rate** | 90000 Hz |
| **JPEG encoding** | Standard JPEG (libjpeg-compressed) |
| **RTP timestamp** | Monotonically incrementing counter |
| **Fragmentation** | None — each JPEG frame is one RTP packet |

The proxy listens for RTP packets on a configurable UDP port (default `35210`, matching PyRIDE's `PYRIDE_VIDEO_STREAM_BASE_PORT`), parses the 12-byte RTP header, and forwards the raw JPEG payload as a binary WebSocket message to all subscribed clients.

### Proxy Commands

Clients subscribe to the image stream by sending a text message:

```
subscribe:image    → Start receiving JPEG frames
unsubscribe:image  → Stop receiving frames
ack:subscribed     → Proxy acknowledgment
ack:unsubscribed   → Proxy acknowledgment
```

## Architecture

```
webtelnet/
├── src/
│   ├── lib/
│   │   ├── index.js                 # Library entry point
│   │   ├── telnet.js                # TelnetClient class
│   │   ├── Terminal.svelte          # Terminal component with cursor tracking
│   │   ├── VirtualKeyboard.svelte   # On-screen keyboard
│   │   ├── ImageStreamClient.js     # RTP image stream WebSocket client
│   │   ├── ImageStreamViewer.svelte # JPEG frame display component
│   │   └── styles.css               # Global styles
│   ├── App.svelte                   # Main demo app
│   └── main.js
├── proxy.js                         # WebSocket-to-Telnet proxy + RTP relay
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

### Data Flow

```
Browser --> WebSocket --> proxy.js --> Telnet Server
   |                         |
   <----- WebSocket ---------+
         (telnet responses)

Browser --> WebSocket --> proxy.js --> UDP RTP listener
   |                         |
   <--- binary JPEG ---------+
        (via subscribe:image)
```

## Development

See [DEVELOPMENT.md](DEVELOPMENT.md) for:

- Detailed component documentation
- Debugging guide
- Extension points
- Code style guidelines

### Running Tests

```bash
# No test framework configured yet
# Manual testing via: npm run dev
```

### Debug Mode

Add logging to `src/lib/telnet.js`:

```javascript
// In the connect method
console.log(`[TelnetClient] Connecting to ws://${host}:${port}`);
```

## Customization

### Adding Custom Themes

Edit `themes` object in `src/lib/Terminal.svelte`:

```javascript
const themes = {
  dark: { bg: '#1d1d1f', text: '#f5f5f7', cursor: '#34c759' },
  // Add your theme
  nord: { bg: '#2e3440', text: '#d8dee9', cursor: '#88c0d0' }
};
```

### Adding Custom Key Mappings

Edit `src/lib/telnet.js` `sendSpecialKey` method:

```javascript
const keyMap = {
  // ... existing keys
  'Insert': '\x1b[2~',
  'Delete': '\x1b[3~',
};
```

### Styling

The terminal uses inline styles for dynamic theming. Edit the `themes` object in `Terminal.svelte` to add custom themes.

For structural styling, edit the Svelte components directly or override Tailwind classes.

## Troubleshooting

### Connection Failed

1. Check if proxy server is running: `node proxy.js`
2. Verify WebSocket URL and port
3. Check firewall settings
4. Check browser console for errors

### Garbled Text

1. Ensure proxy is forwarding raw bytes
2. Check encoding settings
3. Try different themes for visibility

### Keyboard Not Working

1. Click on terminal area to focus
2. Check if Caps Lock is on
3. Try virtual keyboard as fallback

### Backspace Not Working

1. The terminal uses cursor position tracking - backspace deletes at cursor
2. Some applications may expect different backspace behavior (0x7f vs 0x08)

### No Image Frames Received

1. Ensure proxy is running with `--rtp-port` flag
2. Verify the RTP source is sending to the correct UDP port
3. Check payload type matches (`--payload-type 101`)
4. Confirm browser sent `subscribe:image` message
5. Check proxy console for UDP packet logs

## License

MIT

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make changes
4. Submit a pull request

## Credits

Built with:
- [Svelte 5](https://svelte.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Vite](https://vitejs.dev/)
- [ccRTP](https://www.gnu.org/software/ccrtp/) (reference protocol)
