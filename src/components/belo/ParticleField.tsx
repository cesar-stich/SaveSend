import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

const PARTICLES = [
  { x: 9, y: 22, size: 4, delay: -1.2, duration: 8 },
  { x: 22, y: 74, size: 3, delay: -4.6, duration: 10 },
  { x: 39, y: 15, size: 2, delay: -2.8, duration: 9 },
  { x: 58, y: 82, size: 4, delay: -6.2, duration: 11 },
  { x: 73, y: 27, size: 3, delay: -3.4, duration: 8.5 },
  { x: 88, y: 66, size: 5, delay: -7.1, duration: 12 },
  { x: 94, y: 16, size: 2, delay: -5.2, duration: 9.5 },
] as const;

type ParticleStyle = CSSProperties & {
  "--particle-x": string;
  "--particle-y": string;
  "--particle-size": string;
  "--particle-delay": string;
  "--particle-duration": string;
};

export function ParticleField({ className }: { className?: string }) {
  return (
    <span className={cn("particle-field", className)} aria-hidden="true">
      {PARTICLES.map((particle, index) => (
        <span
          key={index}
          className="particle-dot"
          style={{
            "--particle-x": `${particle.x}%`,
            "--particle-y": `${particle.y}%`,
            "--particle-size": `${particle.size}px`,
            "--particle-delay": `${particle.delay}s`,
            "--particle-duration": `${particle.duration}s`,
          } as ParticleStyle}
        />
      ))}
    </span>
  );
}
