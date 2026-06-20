<script>
  import { onMount } from 'svelte';
  import { ImageStreamClient } from './ImageStreamClient.js';

  let {
    host = 'localhost',
    port = 8081,
    autoConnect = false,
    theme = 'dark',
    width = undefined,
    height = undefined,
    fit = 'contain',
    showStats = false,
    showControls = false,
    onconnect,
    ondisconnect,
    onerror,
    onframe
  } = $props();

  let connected = $state(false);
  let connecting = $state(false);
  let client = $state(null);
  let currentImageUrl = $state(null);
  let prevImageUrl = $state(null);
  let frameCount = $state(0);
  let lastFrameTime = $state(0);
  let fps = $state(0);

  const themes = {
    dark: { bg: '#1d1d1f', text: '#f5f5f7', overlay: 'rgba(0,0,0,0.6)' },
    light: { bg: '#f5f5f7', text: '#1d1d1f', overlay: 'rgba(0,0,0,0.3)' },
    green: { bg: '#0a0a0a', text: '#34c759', overlay: 'rgba(0,0,0,0.6)' },
    amber: { bg: '#1a1a1a', text: '#ffb300', overlay: 'rgba(0,0,0,0.6)' }
  };

  let currentTheme = $derived(themes[theme] || themes.dark);

  let containerStyle = $derived.by(() => {
    let s = `background-color: ${currentTheme.bg}; color: ${currentTheme.text}; overflow: hidden; display: flex; align-items: center; justify-content: center;`;
    if (width) s += ` width: ${typeof width === 'number' ? width + 'px' : width};`;
    if (height) s += ` height: ${typeof height === 'number' ? height + 'px' : height};`;
    return s;
  });

  let imgStyle = $derived.by(() => {
    let s = `max-width: 100%; max-height: 100%; object-fit: ${fit}; transition: opacity 0.15s ease;`;
    if (width) s += ` width: ${typeof width === 'number' ? width + 'px' : width};`;
    if (height) s += ` height: ${typeof height === 'number' ? height + 'px' : height};`;
    return s;
  });

  let fpsText = $derived(fps > 0 ? `${fps.toFixed(1)} FPS` : '-- FPS');

  onMount(() => {
    if (autoConnect) connect();
    return () => {
      if (prevImageUrl) URL.revokeObjectURL(prevImageUrl);
      if (currentImageUrl) URL.revokeObjectURL(currentImageUrl);
    };
  });

  function handleFrame(data) {
    const now = performance.now();
    frameCount++;

    if (lastFrameTime > 0) {
      const delta = now - lastFrameTime;
      fps = 1000 / delta;
    }
    lastFrameTime = now;

    // Revoke previous blob URL
    if (prevImageUrl) URL.revokeObjectURL(prevImageUrl);
    prevImageUrl = currentImageUrl;

    // Create new blob URL from JPEG data
    const blob = new Blob([data], { type: 'image/jpeg' });
    currentImageUrl = URL.createObjectURL(blob);

    onframe?.({ frameCount, fps, blob });
  }

  async function connect() {
    if (connected || connecting) return;
    connecting = true;

    try {
      client = new ImageStreamClient({
        host,
        port,
        timeout: 5000,
        onData: (data) => {
          handleFrame(data);
        },
        onConnect: () => {
          connected = true;
          connecting = false;
          onconnect?.();
        },
        onDisconnect: () => {
          connected = false;
          connecting = false;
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
</script>

<div
  class="image-stream-wrapper relative"
  style={containerStyle}
>
  {#if currentImageUrl}
    <img
      src={currentImageUrl}
      alt=""
      style={imgStyle}
      class="image-stream-frame"
    />
  {:else if connected}
    <div class="text-gray-400 text-sm">Waiting for frames...</div>
  {:else}
    <div class="text-gray-500 text-sm">No stream</div>
  {/if}

  <!-- Connection status bar -->
  <div class="absolute top-0 left-0 right-0 flex items-center justify-between px-3 py-1.5 z-10"
       style="background: {currentTheme.overlay}; backdrop-filter: blur(4px);">
    <div class="flex items-center gap-2">
      {#if connecting}
        <span class="w-2 h-2 rounded-full bg-yellow-400 animate-pulse"></span>
        <span class="text-xs" style="color: {currentTheme.text}">Connecting...</span>
      {:else if connected}
        <span class="w-2 h-2 rounded-full bg-green-400"></span>
        <span class="text-xs" style="color: {currentTheme.text}">{host}:{port}</span>
      {:else}
        <span class="w-2 h-2 rounded-full bg-gray-500"></span>
        <span class="text-xs" style="color: {currentTheme.text}">Disconnected</span>
      {/if}
    </div>
    <div class="flex items-center gap-2">
      {#if showStats && connected}
        <span class="text-xs font-mono" style="color: {currentTheme.text}">
          {fpsText} | {frameCount} frames
        </span>
      {/if}
      {#if showControls}
        {#if !connected}
          <button
            class="text-xs px-3 py-1 rounded bg-apple-blue text-white hover:bg-blue-600 transition-colors cursor-pointer"
            onclick={connect}
          >
            Connect
          </button>
        {:else}
          <button
            class="text-xs px-3 py-1 rounded bg-apple-red text-white hover:bg-red-600 transition-colors cursor-pointer"
            onclick={disconnect}
          >
            Disconnect
          </button>
        {/if}
      {/if}
    </div>
  </div>
</div>

<style>
  .image-stream-wrapper {
    min-height: 200px;
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif;
  }

  .image-stream-frame {
    display: block;
  }
</style>
