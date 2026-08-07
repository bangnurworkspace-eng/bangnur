import { JSDOM } from 'jsdom';
import fs from 'fs';

const dom = new JSDOM(`<!DOCTYPE html><body></body>`, {
  url: "http://localhost:3000/",
  runScripts: "dangerously"
});

const window = dom.window;
global.window = window;
global.localStorage = {
  getItem: (key) => global[key] || null,
  setItem: (key, val) => { global[key] = val; }
};
global.localStorage.getItem = global.localStorage.getItem.bind(global.localStorage);
global.localStorage.setItem = global.localStorage.setItem.bind(global.localStorage);
window.localStorage = global.localStorage;

// Mock window.fetch
window.fetch = async () => {};

// We will transpile mockApi.ts to JS first
