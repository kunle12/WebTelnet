<script>
  let { host = 'localhost', port = 23 } = $props();
  
  let showKeyboard = $state(false);
  let theme = $state('dark');
  
  const themes = ['dark', 'light', 'green', 'amber'];
  
  function toggleKeyboard() {
    showKeyboard = !showKeyboard;
  }
</script>

<div class="app-container min-h-screen bg-apple-dark flex flex-col">
  <!-- Header -->
  <header class="flex items-center justify-between px-6 py-4 bg-apple-dark border-b border-gray-800">
    <div class="flex items-center gap-4">
      <h1 class="text-xl font-semibold text-white tracking-tight">WebTelnet</h1>
      <span class="text-xs text-gray-500 px-2 py-1 rounded bg-gray-800 font-mono">
        {host}:{port}
      </span>
    </div>
    
    <div class="flex items-center gap-4">
      <!-- Theme selector -->
      <select 
        bind:value={theme}
        class="text-sm px-3 py-1.5 rounded bg-gray-800 text-gray-300 border border-gray-700
               focus:border-apple-blue focus:outline-none cursor-pointer"
      >
        {#each themes as t}
          <option value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
        {/each}
      </select>
      
      <!-- Keyboard toggle -->
      <button
        class="flex items-center gap-2 text-sm px-4 py-1.5 rounded transition-colors cursor-pointer
               {showKeyboard ? 'bg-apple-blue text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'}"
        onclick={toggleKeyboard}
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9m-4 4v2m0 0h2m-2 0a2 2 0 10-4 0" />
        </svg>
        Keyboard
      </button>
    </div>
  </header>
  
  <!-- Terminal -->
  <main class="flex-1 flex flex-col overflow-hidden">
    <Terminal 
      {host} 
      port={port}
      {theme}
      autoConnect={false}
      {showKeyboard}
      onconnect={() => console.log('Connected')}
      ondisconnect={() => console.log('Disconnected')}
      onerror={(e) => console.log('Error:', e)}
      ondata={(e) => console.log('Data received')}
    />
  </main>
  
  <!-- Footer -->
  <footer class="px-6 py-3 bg-apple-dark border-t border-gray-800 text-xs text-gray-500 text-center">
    WebTelnet - Modular Svelte Terminal Client
  </footer>
</div>

<script module>
  import Terminal from './lib/Terminal.svelte';
</script>

<style>
  .app-container {
    height: 100vh;
    display: flex;
    flex-direction: column;
  }
</style>
