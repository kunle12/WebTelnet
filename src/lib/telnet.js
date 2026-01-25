/**
 * WebTelnet - A modular telnet client library
 * 
 * This module provides telnet connection capabilities using WebSocket
 * to connect to a telnet-to-websocket proxy server.
 */

export class TelnetClient {
  constructor(options = {}) {
    this.host = options.host || 'localhost';
    this.port = options.port || 23;
    this.timeout = options.timeout || 5000;
    this.onData = options.onData || (() => {});
    this.onConnect = options.onConnect || (() => {});
    this.onDisconnect = options.onDisconnect || (() => {});
    this.onError = options.onError || (() => {});
    
    this.ws = null;
    this.connected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = options.maxReconnectAttempts || 5;
  }

  /**
   * Connect to a telnet server via WebSocket proxy
   * The proxy should be configured to forward telnet traffic
   */
  connect(host = this.host, port = this.port) {
    // WebSocket URL to telnet proxy (you can use tools like
    // websockify or a custom proxy for actual telnet servers)
    const wsUrl = `ws://${host}:${port}`;
    
    try {
      this.ws = new WebSocket(wsUrl);
      this.ws.binaryType = 'arraybuffer';
      
      this.ws.onopen = () => {
        this.connected = true;
        this.onConnect();
      };
      
      this.ws.onmessage = (event) => {
        let data;
        if (event.data instanceof ArrayBuffer) {
          const bytes = new Uint8Array(event.data);
          // Decode bytes to string, replacing invalid sequences with replacement character
          // but preserving ESC character (0x1b)
          const decoder = new TextDecoder('utf-8', { fatal: false });
          data = decoder.decode(bytes);
        } else {
          data = event.data;
        }
        this.onData(data);
      };
      
      this.ws.onclose = () => {
        this.connected = false;
        this.onDisconnect();
      };
      
      this.ws.onerror = (error) => {
        this.onError(error);
      };
    } catch (error) {
      this.onError(error);
    }
  }

  /**
   * Send data to the telnet server
   * @param {string|Uint8Array} data - Data to send
   */
  send(data) {
    if (!this.connected || !this.ws) {
      return false;
    }

    try {
      if (typeof data === 'string') {
        this.ws.send(data);
      } else if (data instanceof Uint8Array) {
        this.ws.send(data);
      }
      return true;
    } catch (error) {
      this.onError(error);
      return false;
    }
  }

  /**
   * Send a key press
   * @param {string} key - Key character or escape sequence
   */
  sendKey(key) {
    return this.send(key);
  }

  /**
   * Send special key codes
   * @param {string} key - Special key name
   */
  sendSpecialKey(key) {
    const keyMap = {
      'Enter': '\r',
      'Tab': '\t',
      'Escape': '\x1b',
      'Backspace': '\x7f',
      'Up': '\x1b[A',
      'Down': '\x1b[B',
      'Right': '\x1b[C',
      'Left': '\x1b[D',
      'Home': '\x1b[H',
      'End': '\x1b[F',
      'PageUp': '\x1b[5~',
      'PageDown': '\x1b[6~',
      'F1': '\x1bOP',
      'F2': '\x1bOQ',
      'F3': '\x1bOR',
      'F4': '\x1bOS',
      'F5': '\x1b[15~',
      'F6': '\x1b[17~',
      'F7': '\x1b[18~',
      'F8': '\x1b[19~',
      'F9': '\x1b[20~',
      'F10': '\x1b[21~',
      'F11': '\x1b[23~',
      'F12': '\x1b[24~'
    };

    if (keyMap[key]) {
      return this.send(keyMap[key]);
    }
    return this.send(key);
  }

  /**
   * Disconnect from the server
   */
  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
    this.onDisconnect();
  }

  /**
   * Check if connected
   */
  isConnected() {
    return this.connected;
  }
}

export default TelnetClient;
