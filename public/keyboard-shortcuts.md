# Keyboard Shortcuts

## Physical Keyboard

| Key | Action |
|-----|--------|
| `Enter` | Send newline (`\r\n`) |
| `Backspace` | Send backspace (0x7f) |
| `Delete` | Send Delete (0x1b[3~) |
| `Tab` | Send tab |
| `Escape` | Send ESC (0x1b) |
| `↑` / `↓` / `←` / `→` | Send ANSI arrow sequences |
| `Ctrl+C` | Send interrupt (0x03) |
| `Ctrl+A` | Send home (0x1b[H) |
| `Ctrl+E` | Send end (0x1b[F) |
| `F1` - `F12` | Send function key sequences |

## Virtual Keyboard

The on-screen virtual keyboard provides full keyboard support:

### Row 1: Number and Function Keys
| Key | Description |
|-----|-------------|
| `Esc` | Escape key |
| `1` - `0` | Number keys |
| `-` / `=` | Hyphen and equals |
| `⌫` | Backspace (delete) |

### Row 2: QWERTY
| Key | Description |
|-----|-------------|
| `Tab` | Tab key |
| `q` - `p` | Letter keys |
| `[` / `]` / `\` | Brackets and backslash |

### Row 3: ASDF
| Key | Description |
|-----|-------------|
| `CAPS` | Caps Lock toggle |
| `a` - `l` | Letter keys |
| `;` / `'` | Semicolon and apostrophe |
| `Enter` | Enter/Return |

### Row 4: ZXCV
| Key | Description |
|-----|-------------|
| `Shift` | Temporary shift (sticky) |
| `z` - `m` | Letter keys |
| `,` / `.` / `/` | Punctuation |
| `Shift` | Right shift key |

### Row 5: Navigation
| Key | Description |
|-----|-------------|
| `↑` | Up arrow |
| `←` | Left arrow |
| `Space` | Space bar |
| `↓` | Down arrow |
| `→` | Right arrow |

## Virtual Keyboard Features

### Shift
- Tap `Shift` once for temporary shift mode
- Shift applies to the next key press only
- Shift key highlights when active

### Caps Lock
- Tap `CAPS` to toggle caps lock
- Caps lock stays on until toggled again
- Caps lock key highlights when active

### Special Key Sequences

| Key | Sequence Sent |
|-----|---------------|
| Enter | `\r\n` |
| Tab | `\t` |
| Escape | `\x1b` |
| Backspace | `\x7f` |
| Delete | `\x1b[3~` |
| Up | `\x1b[A` |
| Down | `\x1b[B` |
| Left | `\x1b[D` |
| Right | `\x1b[C` |

## Tips
- Click on the terminal area to ensure keyboard focus
- Use `Ctrl+C` to send interrupt to programs
- Use the virtual keyboard on mobile devices
- Toggle Caps Lock for continuous uppercase input
