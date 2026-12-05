import { useEffect, useState } from 'react';

/** Whether `active` has stayed true for `ms`: for a hint that a load is slower than usual */
export const useTakingLong = (active: boolean, ms: number) => {
  const [late, setLate] = useState(false);
  const [wasActive, setWasActive] = useState(active);
  if (active !== wasActive) {
    setWasActive(active);
    if (!active) setLate(false);
  }
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setLate(true), ms);
    return () => clearTimeout(timer);
  }, [active, ms]);
  return active && late;
};
