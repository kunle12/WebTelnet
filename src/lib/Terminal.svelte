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

  // Strip ANSI escape sequences from display
  function stripAnsi(str) {
    // Remove CSI (Control Sequence Introducer) sequences: ESC[...letter
    return str.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '');
  }

  let displayContent = $derived(stripAnsi(terminalContent));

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
          terminalContent += data;
          setTimeout(scrollToBottom, 0);
          ondata?.({ data });
        },
        onConnect: () => {
          connected = true;
          connecting = false;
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
    <pre class="whitespace-pre-wrap break-all m-0">{displayContent}</pre>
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
