"use client";

import { useEffect, useRef } from "react";
import styles from "./IcePaperWake.module.css";

export default function IcePaperWake({
  imageUrl,
  className = "",
  ariaLabel = "Interactive Ice Paper Wake image",
  onReady,
}) {
  const canvasRef = useRef(null);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    let dispose;
    let cancelled = false;

    import("../gl/standalone.js").then(({ createIcePaperWake }) => {
      if (cancelled || !canvasRef.current) return;
      dispose = createIcePaperWake(canvasRef.current, {
        imageUrl,
        onReady: () => onReadyRef.current?.(),
      });
    });

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [imageUrl]);

  const rootClassName = `${styles.root} ${className}`.trim();

  return (
    <div className={rootClassName}>
      <canvas ref={canvasRef} className={styles.canvas} aria-label={ariaLabel} />
    </div>
  );
}
