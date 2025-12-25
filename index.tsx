import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  // StrictMode removed intentionally for this complex 3D init to prevent double-initialization issues in dev
  // In production, StrictMode is fine, but for heavy WebGL init in dev, it can be annoying.
  <>
    <App />
  </>
);