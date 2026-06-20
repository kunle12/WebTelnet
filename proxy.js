#!/usr/bin/env node

/**
 * WebSocket-to-Telnet Proxy with RTP Image Relay
 * 
 * Combines:
 *   - WebSocket <--> Telnet TCP proxy (existing)
 *   - UDP RTP listener --> WebSocket binary relay (new)
 * 
 * Usage:
 *   node proxy.js [wsPort] [telnetHost] [telnetPort]
 *   node proxy.js --rtp-port <port> [--payload-type <pt>]
 * 
 * Defaults:
 *   wsPort: 8080
 *   telnetHost: localhost
 *   telnetPort: 23
 *   rtpPort: 35210 (PyRIDE video stream base port)
 *   payloadType: 101
 */

import { WebSocketServer } from 'ws';
import { createConnection } from 'net';
import { createSocket } from 'dgram';

const args = process.argv.slice(2);

// Parse CLI args (support both positional and named)
let WS_PORT = 8080;
let TELNET_HOST = 'localhost';
let TELNET_PORT = 23;
let RTP_PORT = 35210;
let PAYLOAD_TYPE = 101;
let RTP_ENABLED = false;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--rtp-port') {
    RTP_PORT = parseInt(args[++i]) || 35210;
    RTP_ENABLED = true;
  } else if (args[i] === '--payload-type') {
    PAYLOAD_TYPE = parseInt(args[++i]) || 101;
  } else if (!RTP_ENABLED && args.length <= 3) {
    // Positional mode: wsPort telnetHost telnetPort
    if (i === 0) WS_PORT = parseInt(args[i]) || 8080;
    else if (i === 1) TELNET_HOST = args[i];
    else if (i === 2) TELNET_PORT = parseInt(args[i]) || 23;
  }
}

console.log(`WebSocket-to-Telnet Proxy with RTP Relay`);
console.log(`========================================`);
console.log(`WebSocket Server: ws://localhost:${WS_PORT}`);
console.log(`Telnet Target:    ${TELNET_HOST}:${TELNET_PORT}`);
if (RTP_ENABLED) {
  console.log(`RTP UDP Listener: :${RTP_PORT} (payload type ${PAYLOAD_TYPE})`);
}
console.log(``);

const wss = new WebSocketServer({ port: WS_PORT });

// Track all connected WebSocket clients for image broadcasting
const imageSubscribers = new Set();

// ──────────────────────────────────────────────────
// RTP/UDP Listener
// ──────────────────────────────────────────────────
// Parses RTP header (RFC 3550):
//   0-1:   V(2) P(1) X(1) CC(4) M(1) PT(7)
//   2-3:   sequence number (16)
//   4-7:   timestamp (32)
//   8-11:  SSRC (32)
//   After fixed header: CSRC list (CC * 4 bytes) if CC > 0
//   After CSRC: Extension header if X=1
//   Remainder: payload
function parseRTPHeader(buf) {
  if (buf.length < 12) return null;

  const first = buf[0];
  const padding = (first >> 5) & 0x01;
  const extension = (first >> 4) & 0x01;
  const csrcCount = first & 0x0f;

  // Validate payload type
  const pt = buf[1] & 0x7f;
  if (pt !== PAYLOAD_TYPE) return null;

  let offset = 12;
  // Skip CSRC identifiers
  offset += csrcCount * 4;
  // Skip extension header + data
  if (extension) {
    if (buf.length < offset + 4) return null;
    const extLen = (buf[offset + 2] << 8) | buf[offset + 3];
    offset += 4 + extLen * 4;
  }

  const payload = buf.slice(offset);

  // Remove padding if P=1 (last byte indicates padding count)
  if (padding && payload.length > 0) {
    const padLen = payload[payload.length - 1];
    return payload.slice(0, payload.length - padLen);
  }

  return payload;
}

if (RTP_ENABLED) {
  const udp = createSocket('udp4');

  udp.on('message', (msg, rinfo) => {
    const payload = parseRTPHeader(msg);
    if (!payload) return;

    // Forward JPEG payload as binary to all image subscribers
    if (imageSubscribers.size > 0) {
      const buffer = Buffer.from(payload);
      for (const ws of imageSubscribers) {
        if (ws.readyState === 1) {
          ws.send(buffer);
        }
      }
    }
  });

  udp.on('error', (err) => {
    console.error(`[RTP] UDP error: ${err.message}`);
  });

  udp.bind(RTP_PORT, () => {
    console.log(`[RTP] Listening for RTP packets on port ${RTP_PORT}`);
  });

  udp.on('close', () => {
    console.log(`[RTP] UDP socket closed`);
  });
}

// ──────────────────────────────────────────────────
// WebSocket Server (Telnet + RTP subscribe)
// ──────────────────────────────────────────────────

wss.on('connection', (ws, req) => {
  const clientIP = req.socket.remoteAddress;
  console.log(`[${new Date().toISOString()}] Client connected: ${clientIP}`);

  let telnetSocket = null;
  let telnetOpen = false;
  let subscribed = false;

  // Handle WebSocket messages from browser
  ws.on('message', (data) => {
    // Check if it's a text message (subscribe/unsubscribe)
    if (typeof data === 'string') {
      if (data === 'subscribe:image') {
        subscribed = true;
        imageSubscribers.add(ws);
        console.log(`[${clientIP}] subscribed to image stream`);
        ws.send('ack:subscribed');
        return;
      }
      if (data === 'unsubscribe:image') {
        subscribed = false;
        imageSubscribers.delete(ws);
        console.log(`[${clientIP}] unsubscribed from image stream`);
        ws.send('ack:unsubscribed');
        return;
      }
      // Otherwise forward to telnet
      if (telnetSocket && telnetOpen) {
        telnetSocket.write(data);
        process.stdout.write(`[WS→TELNET] ${data.length} bytes`);
      }
    } else if (telnetSocket && telnetOpen) {
      telnetSocket.write(data);
      process.stdout.write(`[WS→TELNET] ${data.length} bytes`);
    }
  });

  ws.on('close', () => {
    console.log(`[${new Date().toISOString()}] Client disconnected`);
    if (subscribed) {
      imageSubscribers.delete(ws);
    }
    if (telnetSocket) {
      telnetSocket.end();
      telnetSocket = null;
    }
  });

  ws.on('error', (err) => {
    console.error(`WebSocket error: ${err.message}`);
  });

  // Connect to actual telnet server
  console.log(`Connecting to telnet server ${TELNET_HOST}:${TELNET_PORT}...`);

  telnetSocket = createConnection(TELNET_PORT, TELNET_HOST, () => {
    console.log(`Connected to telnet server`);
    telnetOpen = true;

    // Send welcome message through WebSocket
    ws.send('Connected to telnet proxy\nTarget: ' + TELNET_HOST + ':' + TELNET_PORT + '\n\n');
  });

  // Handle data from telnet server
  telnetSocket.on('data', (data) => {
    if (ws.readyState === 1) {
      ws.send(data);
      process.stdout.write(`[TELNET→WS] ${data.length} bytes`);
    }
  });

  telnetSocket.on('close', () => {
    console.log(`Telnet connection closed`);
    telnetOpen = false;
    if (ws.readyState === 1) {
      ws.close();
    }
  });

  telnetSocket.on('error', (err) => {
    console.error(`Telnet connection error: ${err.message}`);
    if (ws.readyState === 1) {
      ws.send(`\nError: Cannot connect to ${TELNET_HOST}:${TELNET_PORT}\r\n`);
    }
    ws.close();
  });
});

wss.on('error', (err) => {
  console.error(`WebSocket server error: ${err.message}`);
});

console.log(`Proxy server running. Press Ctrl+C to stop.`);
console.log(``);
