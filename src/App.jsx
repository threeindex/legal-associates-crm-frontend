import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import AuthProvider from '@/app/providers/AuthProvider';
import AppRoutes from '@/app/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position='top-right'
          richColors
          closeButton
          offset={{ top: 'calc(var(--topbar-h) + var(--safe-top) + 0.5rem)', right: '1rem', left: '1rem' }}
          mobileOffset={{ top: 'calc(var(--topbar-h) + var(--safe-top) + 0.5rem)', right: '0.75rem', left: '0.75rem' }}
          toastOptions={{ style: { fontFamily: 'inherit' } }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}
