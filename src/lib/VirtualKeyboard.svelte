<script>
  let { compact = false, onKeyPress } = $props();
  let shiftActive = $state(false);
  let capsLockActive = $state(false);

  function toggleShift() {
    shiftActive = !shiftActive;
  }

  function toggleCapsLock() {
    capsLockActive = !capsLockActive;
  }

  function isLetter(key) {
    return /^[a-z]$/.test(key);
  }

  const shiftMap = {
    '1': '!', '2': '@', '3': '#', '4': '$', '5': '%',
    '6': '^', '7': '&', '8': '*', '9': '(', '0': ')',
    '-': '_', '=': '+',
    ';': ':', "'": '"', '/': '?', '\\': '|', ',': '<', '.': '>',
    '[': '{', ']': '}'
  };

  function getKeyLabel(key, label) {
    if (shiftActive && shiftMap[key]) {
      return shiftMap[key];
    }
    if ((shiftActive || capsLockActive) && isLetter(key)) {
      return label.toUpperCase();
    }
    return label;
  }

  function handleKeyPress(key) {
    if (key === 'Shift') {
      toggleShift();
      return;
    }

    if (key === 'CapsLock') {
      toggleCapsLock();
      return;
    }

    if (!key || !onKeyPress) return;

    const shouldUppercase = (shiftActive || capsLockActive) && isLetter(key);
    const shouldResetShift = shiftActive && (isLetter(key) || shiftMap[key]);
    const finalKey = shiftActive && shiftMap[key] ? shiftMap[key] : (shouldUppercase ? key.toUpperCase() : key);

    onKeyPress({ key: finalKey });

    if (shouldResetShift) {
      shiftActive = false;
    }
  }

  // Module-level constant - keyboard layout
  const KEYBOARD_ROWS = [
    // Row 1: Number row
    [
      { key: 'Escape', label: 'Esc', width: 'flex-1.25' },
      { key: '1', label: '1', width: 'flex-1' },
      { key: '2', label: '2', width: 'flex-1' },
      { key: '3', label: '3', width: 'flex-1' },
      { key: '4', label: '4', width: 'flex-1' },
      { key: '5', label: '5', width: 'flex-1' },
      { key: '6', label: '6', width: 'flex-1' },
      { key: '7', label: '7', width: 'flex-1' },
      { key: '8', label: '8', width: 'flex-1' },
      { key: '9', label: '9', width: 'flex-1' },
      { key: '0', label: '0', width: 'flex-1' },
      { key: '-', label: '-', width: 'flex-1' },
      { key: '=', label: '=', width: 'flex-1' },
      { key: 'Backspace', label: '⌫', width: 'flex-2' }
    ],
    // Row 2: QWERTY
    [
      { key: 'Tab', label: 'TAB', width: 'flex-1.5' },
      { key: 'q', label: 'q', width: 'flex-1' },
      { key: 'w', label: 'w', width: 'flex-1' },
      { key: 'e', label: 'e', width: 'flex-1' },
      { key: 'r', label: 'r', width: 'flex-1' },
      { key: 't', label: 't', width: 'flex-1' },
      { key: 'y', label: 'y', width: 'flex-1' },
      { key: 'u', label: 'u', width: 'flex-1' },
      { key: 'i', label: 'i', width: 'flex-1' },
      { key: 'o', label: 'o', width: 'flex-1' },
      { key: 'p', label: 'p', width: 'flex-1' },
      { key: '[', label: '[', width: 'flex-1' },
      { key: ']', label: ']', width: 'flex-1' },
      { key: '\\', label: '\\', width: 'flex-1' }
    ],
    // Row 3: ASDF
    [
      { key: 'CapsLock', label: 'CAPS', width: 'flex-1.75', isCaps: true },
      { key: 'a', label: 'a', width: 'flex-1' },
      { key: 's', label: 's', width: 'flex-1' },
      { key: 'd', label: 'd', width: 'flex-1' },
      { key: 'f', label: 'f', width: 'flex-1' },
      { key: 'g', label: 'g', width: 'flex-1' },
      { key: 'h', label: 'h', width: 'flex-1' },
      { key: 'j', label: 'j', width: 'flex-1' },
      { key: 'k', label: 'k', width: 'flex-1' },
      { key: 'l', label: 'l', width: 'flex-1' },
      { key: ';', label: ';', width: 'flex-1' },
      { key: "'", label: "'", width: 'flex-1' },
      { key: 'Enter', label: 'Enter', width: 'flex-2.25' }
    ],
    // Row 4: ZXCV
    [
      { key: 'Shift', label: 'Shift', width: 'flex-2.25', isShift: true },
      { key: 'z', label: 'z', width: 'flex-1' },
      { key: 'x', label: 'x', width: 'flex-1' },
      { key: 'c', label: 'c', width: 'flex-1' },
      { key: 'v', label: 'v', width: 'flex-1' },
      { key: 'b', label: 'b', width: 'flex-1' },
      { key: 'n', label: 'n', width: 'flex-1' },
      { key: 'm', label: 'm', width: 'flex-1' },
      { key: ',', label: ',', width: 'flex-1' },
      { key: '.', label: '.', width: 'flex-1' },
      { key: '/', label: '/', width: 'flex-1' },
      { key: 'Shift', label: 'Shift', width: 'flex-2.75', isShift: true }
    ],
    // Arrow keys and spacebar row
    [
      { key: 'Up', label: '↑', width: 'w-20' },
      { key: 'Left', label: '←', width: 'w-20' },
      { key: 'Space', label: '', width: 'flex-1' },
      { key: 'Down', label: '↓', width: 'w-20' },
      { key: 'Right', label: '→', width: 'w-20' },
    ]
  ];
</script>

<div class="virtual-keyboard bg-apple-gray border-t border-gray-300 p-2" role="application" aria-label="Virtual Keyboard">
  {#each KEYBOARD_ROWS as row}
    <div class="flex gap-1 mb-1.5">
      {#each row as key}
        <button
          class="key {key.width} bg-white border border-gray-400 rounded-md px-1 py-1.5 text-sm font-medium text-apple-dark
                 hover:bg-gray-100 active:bg-gray-200 transition-colors cursor-pointer
                 {key.key === 'Space' ? 'rounded-bl-md rounded-tl-md' : ''}
                 {key.key === 'Enter' ? 'rounded-br-md rounded-tr-md' : ''}
                 {key.key === 'Backspace' ? 'rounded-br-md rounded-tr-md' : ''}
                 {key.key === 'Shift' && key.width === 'flex-2.75' ? 'rounded-br-md rounded-tr-md' : ''}
                 {key.key === 'Shift' && key.width === 'flex-2.25' ? 'rounded-bl-md rounded-tl-md' : ''}
                 {shiftActive && key.isShift ? 'bg-gray-300' : ''}
                 {capsLockActive && key.isCaps ? 'bg-gray-300' : ''}"
          onclick={() => handleKeyPress(key.key)}
          disabled={!key.key}
        >
          {getKeyLabel(key.key, key.label)}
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

  .key:disabled {
    visibility: hidden;
  }
</style>
