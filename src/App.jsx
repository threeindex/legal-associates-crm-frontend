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
          position='bottom-left'
          theme='dark'
          closeButton
          offset={{ bottom: '1rem', left: '1rem', right: '1rem' }}
          mobileOffset={{
            bottom: 'calc(var(--bottom-nav-h) + var(--safe-bottom) + 0.75rem)',
            left: '0.75rem',
            right: '0.75rem',
          }}
          toastOptions={{
            classNames: {
              toast: 'lacrm-toast',
              title: 'lacrm-toast__title',
              description: 'lacrm-toast__description',
              success: 'lacrm-toast--success',
              error: 'lacrm-toast--error',
              warning: 'lacrm-toast--warning',
              info: 'lacrm-toast--info',
              closeButton: 'lacrm-toast__close',
            },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}
