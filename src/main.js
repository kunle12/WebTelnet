import './lib/styles.css';
import App from './App.svelte';
import { mount } from 'svelte';

// Get target IP from environment variable or use default
const targetIP = import.meta.env.VITE_TARGET_IP || 'localhost';
const targetPort = import.meta.env.VITE_TARGET_PORT || '8080';

const app = mount(App, {
  target: document.getElementById('app'),
  props: {
    host: targetIP,
    port: parseInt(targetPort)
  }
});

export default app;
