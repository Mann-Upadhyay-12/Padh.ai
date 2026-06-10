import React from 'react';
import ReactDOM from 'react-dom/client';
import './assets/styles/index.css';
import App from './App';
import { AuthProvider } from './hooks/use-auth';


window.onerror = function(message, source, lineno, colno, error) {
  console.error("Caught a global error:", { message, source, lineno, colno, error });
  
  return true; 
};
const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);