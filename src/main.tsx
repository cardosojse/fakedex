import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CatalogPage } from './pages/CatalogPage';
import { DetailPage } from './pages/DetailPage';
import { ManagementAccess } from './components/ManagementAccess';
import { LoginPage } from './pages/LoginPage';
import './tailwind.css';

const page = location.pathname.endsWith('/manage.html') ? <ManagementAccess />
  : location.pathname.endsWith('/login.html') ? <LoginPage />
  : location.pathname.endsWith('/fakedex.html') ? <CatalogPage /> : <DetailPage />;

createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>);
