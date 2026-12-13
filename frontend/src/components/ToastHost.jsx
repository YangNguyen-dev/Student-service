import { useEffect, useState } from 'react';
import { Alert, Snackbar } from '@mui/material';

/** Snackbar tự giữ state; useToast trả về object ổn định nên dùng được trong deps của hook. */
export default function ToastHost({ channel }) {
  const [toast, setToast] = useState(null);
  useEffect(() => channel.subscribe(setToast), [channel]);
  return (
    <Snackbar open={!!toast} autoHideDuration={3500} onClose={() => setToast(null)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
      {toast ? <Alert severity={toast.severity} variant="filled" onClose={() => setToast(null)}>{toast.message}</Alert> : <span />}
    </Snackbar>
  );
}
