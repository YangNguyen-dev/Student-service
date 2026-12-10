import { createContext, useContext, useState, useCallback } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, DialogContentText,
  Button, CircularProgress,
} from '@mui/material';

const ConfirmContext = createContext(null);

/**
 * Hộp thoại xác nhận dùng chung cho toàn ứng dụng.
 *   const confirm = useConfirm();
 *   if (await confirm({ title: 'Xóa?', content: 'Chắc chưa?' })) { ... }
 * Trả về Promise<boolean>: true nếu người dùng bấm xác nhận.
 */
export function ConfirmProvider({ children }) {
  const [state, setState] = useState({
    open: false,
    title: '',
    content: '',
    confirmText: 'Xác nhận',
    cancelText: 'Hủy',
    severity: 'primary', // 'error' | 'warning' | 'primary'
    loading: false,
    resolve: null,
  });

  const confirm = useCallback((opts) => {
    return new Promise((resolve) => {
      setState({
        open: true,
        title: opts?.title ?? 'Xác nhận',
        content: opts?.content ?? 'Bạn có chắc chắn muốn thực hiện thao tác này?',
        confirmText: opts?.confirmText ?? 'Xác nhận',
        cancelText: opts?.cancelText ?? 'Hủy',
        severity: opts?.severity ?? 'primary',
        loading: false,
        resolve,
      });
    });
  }, []);

  const handleCancel = () => {
    state.resolve?.(false);
    setState((s) => ({ ...s, open: false, resolve: null }));
  };

  const handleConfirm = () => {
    state.resolve?.(true);
    setState((s) => ({ ...s, open: false, resolve: null }));
  };

  const confirmColor = state.severity === 'error' ? 'error' : state.severity === 'warning' ? 'warning' : 'primary';

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog open={state.open} onClose={handleCancel} maxWidth="xs" fullWidth>
        <DialogTitle>{state.title}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: 'text.primary', fontSize: '0.925rem', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
            {state.content}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancel} variant="outlined" sx={{ color: 'text.secondary' }}>
            {state.cancelText}
          </Button>
          <Button
            onClick={handleConfirm}
            variant="contained"
            color={confirmColor}
            autoFocus
            disabled={state.loading}
          >
            {state.loading ? <CircularProgress size={20} color="inherit" /> : state.confirmText}
          </Button>
        </DialogActions>
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm phải được dùng bên trong ConfirmProvider');
  return ctx;
}
