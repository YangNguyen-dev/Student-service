import { useEffect, useState } from 'react';
import { roomService } from '../services/featureServices';

/** Khung giờ tiết học của trường: { [số tiết]: ['07:00', '07:45'] } (rỗng nếu chưa tải được). */
export default function useSchoolPeriods() {
  const [periods, setPeriods] = useState({});
  useEffect(() => {
    let alive = true;
    roomService.periods()
      .then((list) => {
        if (!alive) return;
        setPeriods(Object.fromEntries((list || []).map((p) => [
          p.periodNumber, [String(p.startTime).slice(0, 5), String(p.endTime).slice(0, 5)],
        ])));
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  return periods;
}
