<script>
  let { compact = false, onKeyPress } = $props();
  
  let rows = $derived(compact ? [
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm']
  ] : [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm']
  ]);
  
  const specialKeys = [
    { key: 'Enter', label: 'Enter', width: 'flex-2' },
    { key: 'Tab', label: 'TAB', width: 'flex-1.5' },
    { key: 'Space', label: 'Space', width: 'flex-4' },
    { key: 'Backspace', label: '⌫', width: 'flex-1.5' },
    { key: 'Escape', label: 'ESC', width: 'flex-1' },
    { key: 'Up', label: '↑', width: 'flex-1' },
    { key: 'Down', label: '↓', width: 'flex-1' },
    { key: 'Left', label: '←', width: 'flex-1' },
    { key: 'Right', label: '→', width: 'flex-1' }
  ];
  
  function handleKeyPress(key) {
    if (onKeyPress) {
      onKeyPress({ key });
    }
  }
</script>

<div class="virtual-keyboard bg-apple-gray border-t border-gray-300 p-2" role="application" aria-label="Virtual Keyboard">
  <!-- Special keys row -->
  <div class="flex gap-1.5 mb-2">
    {#each specialKeys.slice(0, 4) as key}
      <button
        class="key {key.width} bg-white border border-gray-400 rounded-md px-3 py-2 text-sm font-medium text-apple-dark
               hover:bg-gray-100 active:bg-gray-200 transition-colors cursor-pointer"
        onclick={() => handleKeyPress(key.key)}
      >
        {key.label}
      </button>
    {/each}
  </div>
  
  <!-- Navigation keys row -->
  <div class="flex gap-1.5 mb-2">
    {#each specialKeys.slice(4) as key}
      <button
        class="key {key.width} bg-white border border-gray-400 rounded-md px-3 py-2 text-sm font-medium text-apple-dark
               hover:bg-gray-100 active:bg-gray-200 transition-colors cursor-pointer"
        onclick={() => handleKeyPress(key.key)}
      >
        {key.label}
      </button>
    {/each}
  </div>
  
  <!-- Letter/Number rows -->
  {#each rows as row}
    <div class="flex gap-1 mb-1.5">
      {#each row as key}
        <button
          class="key flex-1 bg-white border border-gray-400 rounded-md py-1.5 text-sm font-medium text-apple-dark
                 hover:bg-gray-100 active:bg-gray-200 transition-colors cursor-pointer"
          onclick={() => handleKeyPress(key)}
        >
          {key}
        </button>
      {/each}
    </div>
  {/each}
</div>

<style>
  .key {
    min-height: 36px;
    touch-action: manipulation;
    user-select: none;
  }
  
  .key:focus {
    outline: 2px solid #0071e3;
    outline-offset: 1px;
  }
  
  .key:active {
    background-color: #e5e5e5;
  }
</style>
