import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { router } from './App.tsx'
import { RouterProvider } from 'react-router-dom';

import { Toaster } from 'react-hot-toast';
import { CartProvider } from './contexts/CartContext.tsx';
import { restoreSession } from './services/auth.ts';

restoreSession();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CartProvider>
      <Toaster
        position="top-center"
        reverseOrder={false}
        toastOptions={{
          style: {
            borderRadius: '10px',
            background: '#333',
            color: '#fff',
          },
        }}
      />
      <RouterProvider router={router} />
    </CartProvider>
  </StrictMode>,
)
