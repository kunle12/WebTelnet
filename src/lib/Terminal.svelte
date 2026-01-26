<script>
  import { onMount } from 'svelte';
  import { TelnetClient } from './telnet.js';
  import VirtualKeyboard from './VirtualKeyboard.svelte';

  let {
    host = 'localhost',
    port = 23,
    autoConnect = false,
    showKeyboard = false,
    theme = 'dark',
    onconnect,
    ondisconnect,
    onerror,
    ondata,
    onsend,
    onclear
  } = $props();

  let terminalContainer = $state();
  let terminalContent = $state('');
  // Rendered content with backspaces processed
  let renderedContent = $state('');
  // Track cursor position for proper backspace handling
  let cursorPos = $state(0);
  let connected = $state(false);
  let connecting = $state(false);
  let client = $state(null);
  let fontSize = $state(14);

  const themes = {
    dark: { bg: '#1d1d1f', text: '#f5f5f7', cursor: '#34c759' },
    light: { bg: '#f5f5f7', text: '#1d1d1f', cursor: '#0071e3' },
    green: { bg: '#0a0a0a', text: '#34c759', cursor: '#28a745' },
    amber: { bg: '#1a1a1a', text: '#ffb300', cursor: '#ffc107' }
  };

  let currentTheme = $derived(themes[theme] || themes.dark);

  // Filter out telnet option negotiation sequences (IAC commands)
  // Telnet protocol uses IAC (0xFF) followed by command and option bytes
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

  // Process incoming data, handling backspace characters
  function processData(data) {
    terminalContent += data;

    let i = 0;
    while (i < data.length) {
      const char = data[i];
      const code = char.charCodeAt(0);

      if (code === 0x1b && i + 1 < data.length && data[i + 1] === '[') {
        // CSI sequence - parse it
        let j = i + 2;
        // Extract the parameter (digits before the final character)
        let paramStart = j;
        while (j < data.length && data[j] >= '0' && data[j] <= '9') {
          j++;
        }
        // Get the numeric value (default is 1)
        let param = 1;
        if (j > paramStart) {
          param = parseInt(data.substring(paramStart, j), 10) || 1;
        }

        // Final character determines the action
        if (j < data.length) {
          const finalChar = data[j];
          const maxPos = renderedContent.length;

          switch (finalChar) {
            case 'D': // Cursor Left (CUU)
              cursorPos = Math.max(0, cursorPos - param);
              break;
            case 'C': // Cursor Right (CUD)
              cursorPos = Math.min(maxPos, cursorPos + param);
              break;
            case 'A': // Cursor Up (CUU)
              // For simple line-based terminals, move back by param * 80 (approx)
              // or just stay on same line - just move back param
              cursorPos = Math.max(0, cursorPos - param);
              break;
            case 'B': // Cursor Down (CND)
              cursorPos = Math.min(maxPos, cursorPos + param);
              break;
            case 'H': // Cursor Home (ECH to end of line) or CUP (position)
              cursorPos = 0;
              break;
            case 'F': // Cursor End
              cursorPos = maxPos;
              break;
            case 'K': // Erase in Line
              // ESC[K clears from cursor to end of line
              if (param === 0 || param === 2) {
                // Keep content before cursor, remove after
                renderedContent = renderedContent.slice(0, cursorPos);
              }
              break;
            case 'J': // Erase in Display
              if (param === 2 || param === 3) {
                // Clear entire screen - keep content after cursor
                renderedContent = renderedContent.slice(cursorPos);
                cursorPos = 0;
              }
              break;
            // Other sequences we don't handle - just skip
          }
        }
        i = j + 1;
      } else if (code === 0x08) {
        // Backspace - move cursor back, delete previous character if any
        if (cursorPos > 0) {
          const before = renderedContent.slice(0, cursorPos - 1);
          const after = renderedContent.slice(cursorPos);
          renderedContent = before + after;
          cursorPos--;
        }
        i++;
      } else if (code === 0x7f) {
        // DEL character
        if (cursorPos > 0) {
          const before = renderedContent.slice(0, cursorPos - 1);
          const after = renderedContent.slice(cursorPos);
          renderedContent = before + after;
          cursorPos--;
        }
        i++;
      } else if (code < 32 && code !== 0x0a) {
        // Other control characters (except newline) - update cursor but don't display
        if (code === 0x0d) {
          // Carriage return - move cursor to end
          cursorPos = renderedContent.length;
        }
        i++;
      } else {
        // Normal character - insert at cursor position
        const before = renderedContent.slice(0, cursorPos);
        const after = renderedContent.slice(cursorPos);
        renderedContent = before + char + after;
        cursorPos++;
        i++;
      }
    }
  }

  // Display with cursor indicator
  let displayWithCursor = $derived.by(() => {
    const content = renderedContent;
    const pos = Math.min(cursorPos, content.length);
    if (pos < content.length) {
      // Replace the character at cursor position with cursor block
      return content.slice(0, pos) + '\u2588' + content.slice(pos + 1);
    } else {
      // At end of content, append cursor
      return content + '\u2588';
    }
  });

  onMount(() => {
    if (autoConnect) connect();

    const handleKeyDown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        sendData('\r\n');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        sendData('\x7f');
      } else if (e.key === 'Delete') {
        e.preventDefault();
        sendData('\x1b[3~');
      } else if (e.key === 'Tab') {
        e.preventDefault();
        sendData('\t');
      } else if (e.key === 'Escape') {
        e.preventDefault();
        sendData('\x1b');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        sendData('\x1b[A');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        sendData('\x1b[B');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        sendData('\x1b[D');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        sendData('\x1b[C');
      } else if (e.ctrlKey && e.key === 'c') {
        e.preventDefault();
        sendData('\x03');
      } else if (!e.ctrlKey && !e.metaKey && e.key.length === 1) {
        e.preventDefault();
        sendData(e.key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  function scrollToBottom() {
    if (terminalContainer) {
      terminalContainer.scrollTop = terminalContainer.scrollHeight;
    }
  }

  function sendData(data) {
    if (client && connected) {
      client.send(data);
    }
    onsend?.({ data });
  }

  async function connect() {
    if (connected || connecting) return;

    connecting = true;

    try {
      client = new TelnetClient({
        host,
        port,
        timeout: 5000,
        onData: (data) => {
          const filteredData = filterTelnetOptions(data);
          processData(filteredData);
          setTimeout(scrollToBottom, 0);
          ondata?.({ data: filteredData });
        },
        onConnect: () => {
          connected = true;
          connecting = false;
          cursorPos = 0;
          onconnect?.();
        },
        onDisconnect: () => {
          connected = false;
          ondisconnect?.();
        },
        onError: (err) => {
          connecting = false;
          onerror?.({ error: err.message || 'Connection error' });
        }
      });

      client.connect(host, port);
    } catch (err) {
      connecting = false;
      onerror?.({ error: err.message });
    }
  }

  function disconnect() {
    if (client) {
      client.disconnect();
      client = null;
    }
    connected = false;
    connecting = false;
    ondisconnect?.();
  }

  function clearTerminal() {
    terminalContent = '';
    renderedContent = '';
    cursorPos = 0;
    onclear?.();
  }

  // Handle virtual keyboard input
  function handleVirtualKey(key) {
    if (key === 'Enter') {
      sendData('\r\n');
    } else if (key === 'Backspace') {
      sendData('\x7f');
    } else if (key === 'Tab') {
      sendData('\t');
    } else if (key === 'Escape') {
      sendData('\x1b');
    } else if (key === 'Space' || key === ' ') {
      sendData(' ');
    } else if (key === 'Up') {
      sendData('\x1b[A');
    } else if (key === 'Down') {
      sendData('\x1b[B');
    } else if (key === 'Left') {
      sendData('\x1b[D');
    } else if (key === 'Right') {
      sendData('\x1b[C');
    } else if (key.length === 1) {
      sendData(key);
    }
  }
</script>

<div class="terminal-wrapper flex flex-col h-full bg-apple-dark">
  <!-- Status bar -->
  <div class="status-bar flex items-center justify-between px-4 py-2 bg-apple-dark border-b border-gray-800">
    <div class="flex items-center gap-4">
      <div class="connection-status flex items-center gap-2">
        {#if connecting}
          <span class="status-dot w-3 h-3 rounded-full bg-apple-yellow animate-pulse"></span>
          <span class="text-xs text-gray-400">Connecting...</span>
        {:else if connected}
          <span class="status-dot w-3 h-3 rounded-full bg-apple-green"></span>
          <span class="text-xs text-gray-300">{host}:{port}</span>
        {:else}
          <span class="status-dot w-3 h-3 rounded-full bg-gray-500"></span>
          <span class="text-xs text-gray-500">Disconnected</span>
        {/if}
      </div>
    </div>

    <div class="flex items-center gap-2">
      <button
        class="text-xs px-3 py-1 rounded bg-gray-800 text-gray-300 hover:bg-gray-700 transition-colors cursor-pointer"
        onclick={() => fontSize = Math.max(10, fontSize - 2)}
      >
        A-
      </button>
      <button
        class="text-xs px-3 py-1 rounded bg-gray-800 text-gray-300 hover:bg-gray-700 transition-colors cursor-pointer"
        onclick={() => fontSize = Math.min(24, fontSize + 2)}
      >
        A+
      </button>
      <button
        class="text-xs px-3 py-1 rounded bg-gray-800 text-gray-300 hover:bg-gray-700 transition-colors cursor-pointer"
        onclick={clearTerminal}
      >
        Clear
      </button>
      {#if !connected}
        <button
          class="text-xs px-4 py-1 rounded bg-apple-blue text-white hover:bg-blue-600 transition-colors cursor-pointer"
          onclick={connect}
        >
          Connect
        </button>
      {:else}
        <button
          class="text-xs px-4 py-1 rounded bg-apple-red text-white hover:bg-red-600 transition-colors cursor-pointer"
          onclick={disconnect}
        >
          Disconnect
        </button>
      {/if}
    </div>
  </div>

  <!-- Terminal display -->
  <div
    bind:this={terminalContainer}
    class="terminal-content flex-1 p-4 overflow-auto font-mono text-sm"
    style="
      background-color: {currentTheme.bg};
      color: {currentTheme.text};
      font-size: {fontSize}px;
    "
  >
    <pre class="whitespace-pre-wrap break-all m-0">{displayWithCursor}</pre>
  </div>

  <!-- Virtual keyboard -->
  {#if showKeyboard}
    <div class="keyboard-container border-t border-gray-800">
      <VirtualKeyboard onKeyPress={(e) => handleVirtualKey(e.key)} />
    </div>
  {/if}
</div>

<style>
  .terminal-wrapper {
    height: 100%;
    min-height: 400px;
  }

  .status-bar {
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif;
  }

  .terminal-content {
    scrollbar-width: thin;
    scrollbar-color: #444 transparent;
  }

  .terminal-content::-webkit-scrollbar {
    width: 8px;
  }

  .terminal-content::-webkit-scrollbar-track {
    background: transparent;
  }

  .terminal-content::-webkit-scrollbar-thumb {
    background-color: #444;
    border-radius: 4px;
  }
</style>
