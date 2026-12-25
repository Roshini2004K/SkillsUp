import { useEffect, useRef } from 'react';

/**
 * Animated dark-blue neural network / constellation canvas background
 * featuring drifting luminous dots, distance-based connecting lines,
 * and subtle pulsing concentric circles.
 */
export default function HeroNetworkCanvas({ className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationFrameId = null;
    let width = 0;
    let height = 0;
    let nodes = [];

    const createNodes = (w, h) => {
      const area = w * h;
      const count = Math.max(36, Math.min(85, Math.floor(area / 14500)));
      const list = [];

      for (let i = 0; i < count; i += 1) {
        const isHub = i % 7 === 0;
        const angle = Math.random() * Math.PI * 2;
        const speed = (isHub ? 0.16 : 0.28) + Math.random() * 0.25;
        list.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: isHub ? 2.6 + Math.random() * 1.4 : 1.1 + Math.random() * 1.5,
          isHub,
          pulseOffset: Math.random() * Math.PI * 2,
          ringRadius: isHub ? 12 + Math.random() * 14 : 0,
        });
      }
      return list;
    };

    const resize = () => {
      const parent = canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : { width: window.innerWidth, height: 520 };
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      width = Math.max(320, rect.width);
      height = Math.max(320, rect.height);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      nodes = createNodes(width, height);
    };

    const drawFrame = (time) => {
      ctx.clearRect(0, 0, width, height);

      // Soft ambient light blooms in deep blue tones
      const glow1 = ctx.createRadialGradient(
        width * 0.78,
        height * 0.25,
        10,
        width * 0.78,
        height * 0.25,
        Math.max(width, height) * 0.55
      );
      glow1.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
      glow1.addColorStop(0.5, 'rgba(29, 78, 216, 0.08)');
      glow1.addColorStop(1, 'rgba(1, 30, 66, 0)');
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, width, height);

      const glow2 = ctx.createRadialGradient(
        width * 0.2,
        height * 0.8,
        10,
        width * 0.2,
        height * 0.8,
        Math.max(width, height) * 0.48
      );
      glow2.addColorStop(0, 'rgba(99, 102, 241, 0.16)');
      glow2.addColorStop(1, 'rgba(1, 30, 66, 0)');
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, width, height);

      const maxDist = Math.min(165, Math.max(115, width * 0.13));
      const maxDistSq = maxDist * maxDist;

      // Update positions
      if (!prefersReducedMotion) {
        for (let i = 0; i < nodes.length; i += 1) {
          const n = nodes[i];
          n.x += n.vx;
          n.y += n.vy;

          if (n.x < -20) n.x = width + 20;
          else if (n.x > width + 20) n.x = -20;

          if (n.y < -20) n.y = height + 20;
          else if (n.y > height + 20) n.y = -20;
        }
      }

      // Draw connecting lines
      ctx.lineWidth = 0.85;
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < maxDistSq) {
            const alpha = (1 - Math.sqrt(distSq) / maxDist) * 0.42;
            ctx.strokeStyle = `rgba(147, 197, 253, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw circles & glowing white/blue nodes
      const t = time * 0.0015;
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        const pulse = 0.65 + 0.35 * Math.sin(t + n.pulseOffset);

        if (n.isHub) {
          const ringScale = 0.85 + 0.25 * Math.sin(t * 0.8 + n.pulseOffset);
          const outerR = n.ringRadius * ringScale;

          ctx.strokeStyle = `rgba(186, 230, 253, ${(0.22 * pulse).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(n.x, n.y, outerR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.12 * pulse).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, outerR * 1.65, 0, Math.PI * 2);
          ctx.stroke();
        }

        // White light halo
        const haloRadius = n.radius * (n.isHub ? 5.5 : 3.8);
        const halo = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, haloRadius);
        halo.addColorStop(0, `rgba(255, 255, 255, ${(0.85 * pulse).toFixed(3)})`);
        halo.addColorStop(0.35, `rgba(147, 197, 253, ${(0.4 * pulse).toFixed(3)})`);
        halo.addColorStop(1, 'rgba(1, 30, 66, 0)');

        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(n.x, n.y, haloRadius, 0, Math.PI * 2);
        ctx.fill();

        // Crisp core dot
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.75 + 0.25 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    resize();

    if (prefersReducedMotion) {
      drawFrame(0);
    } else {
      const loop = (now) => {
        drawFrame(now);
        animationFrameId = window.requestAnimationFrame(loop);
      };
      animationFrameId = window.requestAnimationFrame(loop);
    }

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      resizeObserver = new ResizeObserver(() => {
        resize();
        if (prefersReducedMotion) {
          drawFrame(0);
        }
      });
      resizeObserver.observe(canvas.parentElement);
    } else {
      window.addEventListener('resize', resize);
    }

    return () => {
      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId);
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener('resize', resize);
      }
    };
  }, []);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
