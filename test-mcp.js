#!/usr/bin/env node

/**
 * Test script to manually test the MCP STDIO server
 */

const { spawn } = require('child_process');

// Start the MCP server
const server = spawn('node', ['dist/mcpStdioServer.js'], {
  env: { ...process.env, CURSOR_API_KEY: 'test-key' },
  stdio: ['pipe', 'pipe', 'pipe']
});

let messageId = 1;

function sendMessage(method, params = {}) {
  const message = {
    jsonrpc: '2.0',
    id: messageId++,
    method,
    params
  };
  
  console.log('→ Sending:', JSON.stringify(message));
  server.stdin.write(JSON.stringify(message) + '\n');
}

// Handle server responses
server.stdout.on('data', (data) => {
  const messages = data.toString().trim().split('\n');
  messages.forEach(msg => {
    if (msg.trim()) {
      console.log('← Received:', msg);
    }
  });
});

server.stderr.on('data', (data) => {
  console.log('✗ Error:', data.toString());
});

server.on('close', (code) => {
  console.log(`Server closed with code ${code}`);
});

// Test sequence
setTimeout(() => {
  console.log('\n=== Testing MCP Protocol ===\n');
  
  // 1. Initialize
  sendMessage('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'test-client', version: '1.0.0' }
  });
  
  setTimeout(() => {
    // 2. Send initialized notification
    server.stdin.write(JSON.stringify({
      jsonrpc: '2.0',
      method: 'initialized'
    }) + '\n');
    
    setTimeout(() => {
      // 3. List tools
      sendMessage('tools/list');
      
      setTimeout(() => {
        // 4. Close
        server.kill();
      }, 1000);
    }, 500);
  }, 500);
}, 100);