import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDebounce';

export const NotFound = () => {
  useDocumentTitle('Page not found');
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        textAlign: 'center',
        gap: '1rem',
        background: 'var(--bg-app)',
      }}
    >
      <div className="empty-state-icon" style={{ width: 64, height: 64 }}>
        <Compass size={32} />
      </div>
      <h1 style={{ fontSize: '2.5rem', fontWeight: 800 }}>404</h1>
      <p style={{ color: 'var(--text-muted)', maxWidth: 400 }}>
        This route drifted out of orbit. Let's get you back to your workspace.
      </p>
      <Link to="/" className="btn btn-primary">
        <ArrowLeft size={16} /> Back to OrbitDesk
      </Link>
    </div>
  );
};

export default NotFound;
