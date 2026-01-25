#!/usr/bin/env node

/**
 * Simple WebSocket-to-Telnet Proxy
 * 
 * Browser WebSocket <--> Proxy Server <--> Telnet Server
 * 
 * Usage:
 *   node proxy.js [wsPort] [telnetHost] [telnetPort]
 *   
 * Defaults:
 *   wsPort: 8080
 *   telnetHost: localhost
 *   telnetPort: 23
 */

import { WebSocketServer } from 'ws';
import { createConnection } from 'net';

const args = process.argv.slice(2);
const WS_PORT = parseInt(args[0]) || 8080;
const TELNET_HOST = args[1] || 'localhost';
const TELNET_PORT = parseInt(args[2]) || 23;

console.log(`WebSocket-to-Telnet Proxy`);
console.log(`=========================`);
console.log(`WebSocket Server: ws://localhost:${WS_PORT}`);
console.log(`Telnet Target:    ${TELNET_HOST}:${TELNET_PORT}`);
console.log(``);

const wss = new WebSocketServer({ port: WS_PORT });

wss.on('connection', (ws, req) => {
  const clientIP = req.socket.remoteAddress;
  console.log(`[${new Date().toISOString()}] Client connected: ${clientIP}`);
  
  let telnetSocket = null;
  let wsOpen = false;
  let telnetOpen = false;
  
  // Handle WebSocket messages from browser
  ws.on('message', (data) => {
    if (telnetSocket && telnetOpen) {
      telnetSocket.write(data);
      process.stdout.write(`[WS→TELNET] ${data.length} bytes`);
    }
  });
  
  ws.on('close', () => {
    console.log(`[${new Date().toISOString()}] Client disconnected`);
    wsOpen = false;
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
    wsOpen = true;
    
    // Send welcome message through WebSocket
    ws.send('Connected to telnet proxy\nTarget: ' + TELNET_HOST + ':' + TELNET_PORT + '\n\n');
  });
  
  // Handle data from telnet server
  telnetSocket.on('data', (data) => {
    if (ws.readyState === 1) { // WebSocket.OPEN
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
    ws.send(`\nError: Cannot connect to ${TELNET_HOST}:${TELNET_PORT}\r\n`);
    ws.close();
  });
});

wss.on('error', (err) => {
  console.error(`WebSocket server error: ${err.message}`);
});

console.log(`Proxy server running. Press Ctrl+C to stop.`);
console.log(``);
