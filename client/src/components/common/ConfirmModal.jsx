import { Loader2 } from 'lucide-react';
import Modal from './Modal';

export const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm action',
  message = 'Are you sure you want to continue?',
  confirmLabel = 'Delete',
  danger = true,
  loading = false,
}) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    title={title}
    size="sm"
    footer={
      <>
        <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
          Cancel
        </button>
        <button
          type="button"
          className={`btn ${danger ? 'btn-danger' : 'btn-solid'}`}
          onClick={onConfirm}
          disabled={loading}
        >
          {loading && <Loader2 size={15} className="spin" />}
          {confirmLabel}
        </button>
      </>
    }
  >
    <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem' }}>{message}</p>
  </Modal>
);

export default ConfirmModal;
