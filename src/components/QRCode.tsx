"use client";

import { useEffect, useRef, useState } from "react";
import QRCodeLib from "qrcode";

interface QRCodeProps {
  value: string;
}

/**
 * Gera o QR Code inteiramente no navegador (biblioteca local, sem chamadas
 * a APIs externas). O QR Code contém o próprio link criptografado.
 */
export default function QRCode({ value }: QRCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    QRCodeLib.toCanvas(canvasRef.current, value, {
      width: 196,
      margin: 1,
      color: {
        dark: "#0f0f10",
        light: "#ffffff",
      },
    }).catch(() => {
      setError("Não foi possível gerar o QR Code.");
    });
  }, [value]);

  if (error) {
    return <p className="text-sm text-ramo-critical-text">{error}</p>;
  }

  return (
    <div className="mx-auto inline-flex justify-center rounded-xl border border-ramo-border bg-white p-3 shadow-sm">
      <canvas ref={canvasRef} />
    </div>
  );
}
