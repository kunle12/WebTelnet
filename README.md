# WebTelnet - Modular Svelte Virtual Telnet Terminal

A minimalist, Apple-style virtual telnet terminal web application built with Svelte 5 and Tailwind CSS. Features an optional virtual keyboard with shift/caps lock support and can be integrated as a module into other webapps.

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

The `proxy.js` script bridges WebSocket connections from the browser to TCP telnet servers:

```bash
# Connect to a local telnet server
node proxy.js

# Connect to a remote telnet server on custom port
node proxy.js 8080 192.168.1.100 23

# Usage: node proxy.js [wsPort] [telnetHost] [telnetPort]
# - wsPort: Port for WebSocket server (default: 8080)
# - telnetHost: Target telnet server (default: localhost)
# - telnetPort: Target telnet port (default: 23)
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
import { TelnetClient, Terminal, VirtualKeyboard } from 'webtelnet';
```

### Use in Your Svelte App

```svelte
<script>
  import { Terminal } from 'webtelnet';
  import VirtualKeyboard from 'webtelnet/VirtualKeyboard.svelte';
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

## Architecture

```
webtelnet/
├── src/
│   ├── lib/
│   │   ├── index.js          # Library entry point
│   │   ├── telnet.js         # TelnetClient class
│   │   ├── Terminal.svelte   # Terminal component with cursor tracking
│   │   ├── VirtualKeyboard.svelte
│   │   └── styles.css
│   ├── App.svelte            # Main demo app
│   └── main.js
├── proxy.js                  # WebSocket-to-Telnet proxy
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
         (responses)
```

### Terminal Processing Features

- **Cursor Position Tracking**: Maintains cursor position for proper backspace handling
- **ANSI Escape Sequence Processing**: Handles cursor movement, erase in line/display
- **Telnet Option Filtering**: Removes telnet option negotiation sequences from display
- **Backspace Handling**: Properly deletes characters at cursor position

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
