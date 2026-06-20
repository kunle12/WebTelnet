/**
 * ImageStreamClient - WebSocket client for receiving RTP-relayed JPEG frames
 *
 * Receives binary JPEG data from an RTP-to-WebSocket relay proxy.
 */

export class ImageStreamClient {
  constructor(options = {}) {
    this.host = options.host || 'localhost';
    this.port = options.port || 8081;
    this.timeout = options.timeout || 5000;
    this.onData = options.onData || (() => {});
    this.onConnect = options.onConnect || (() => {});
    this.onDisconnect = options.onDisconnect || (() => {});
    this.onError = options.onError || (() => {});

    this.ws = null;
    this.connected = false;
  }

  /**
   * Connect to the RTP relay WebSocket proxy
   */
  connect(host = this.host, port = this.port) {
    const wsUrl = `ws://${host}:${port}`;

    try {
      this.ws = new WebSocket(wsUrl);
      this.ws.binaryType = 'arraybuffer';

      this.ws.onopen = () => {
        this.connected = true;
        this.onConnect();
      };

      this.ws.onmessage = (event) => {
        if (event.data instanceof ArrayBuffer) {
          this.onData(event.data);
        }
      };

      this.ws.onclose = () => {
        this.connected = false;
        this.ws = null;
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
   * Send a text message to the relay (e.g., subscribe commands)
   */
  send(message) {
    if (!this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    try {
      this.ws.send(message);
      return true;
    } catch (error) {
      this.onError(error);
      return false;
    }
  }

  /**
   * Disconnect from the relay
   */
  disconnect() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.close();
    }
    this.ws = null;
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

export default ImageStreamClient;
