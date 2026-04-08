"use client";

export function Waveform({
  bars = 18,
  className,
}: {
  bars?: number;
  className?: string;
}) {
  return (
    <div className={`inline-flex h-6 items-center ${className ?? ""}`}>
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className="waveform-bar h-full"
          style={{ animationDelay: `${(i * 70) % 800}ms` }}
        />
      ))}
    </div>
  );
}
