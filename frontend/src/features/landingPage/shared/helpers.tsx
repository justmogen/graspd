import { useState, useEffect } from 'react';
import { animate } from 'framer-motion';
import { ease } from './animations';

export function AnimatedNumber({
  value,
  suffix,
  isVisible,
}: {
  value: number;
  suffix: string;
  isVisible: boolean;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!isVisible) return;

    const c = animate(0, value, {
      duration: 1.8,
      ease,
      onUpdate: (v) => setDisplay(Math.round(v)),
    });

    return () => c.stop();
  }, [isVisible, value]);

  return (
    <span className="tabular-nums">
      {display}
      {suffix}
    </span>
  );
}
