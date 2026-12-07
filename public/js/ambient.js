export function initEmbers() {
  const canvas = document.getElementById('embers');
  if (!canvas) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  const context = canvas.getContext('2d');
  if (!context) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];
  let raf = 0;
  let running = true;

  const random = (min, max) => min + Math.random() * (max - min);

  function makeParticle(initial = false) {
    return {
      x: random(0, width),
      y: initial ? random(0, height) : height + random(0, 40),
      r: random(0.5, 2.1),
      vx: random(-0.09, 0.14),
      vy: random(-0.28, -0.08),
      life: random(0.25, 1),
      drift: random(0, Math.PI * 2),
      driftSpeed: random(0.002, 0.008),
      warm: Math.random() > 0.72
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = width < 720 ? 26 : width < 1200 ? 40 : 56;
    particles = Array.from({ length: count }, () => makeParticle(true));
  }

  function draw() {
    if (!running) return;
    context.clearRect(0, 0, width, height);
    for (const particle of particles) {
      particle.drift += particle.driftSpeed;
      particle.x += particle.vx + Math.sin(particle.drift) * 0.14;
      particle.y += particle.vy;
      particle.life -= 0.0012;

      if (particle.y < -20 || particle.life <= 0) {
        Object.assign(particle, makeParticle(false));
        continue;
      }

      const alpha = Math.max(0, Math.min(0.55, particle.life * 0.55));
      const color = particle.warm ? '255, 158, 80' : '200, 169, 106';
      context.beginPath();
      context.fillStyle = `rgba(${color}, ${alpha.toFixed(3)})`;
      context.shadowBlur = 6;
      context.shadowColor = `rgba(${color}, ${Math.min(0.5, alpha + 0.1).toFixed(3)})`;
      context.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
      context.fill();
    }
    context.shadowBlur = 0;
    raf = requestAnimationFrame(draw);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(raf);
    } else if (!running) {
      running = true;
      draw();
    }
  });

  window.addEventListener('resize', resize, { passive: true });
  resize();
  draw();
}
