/*
 * ASCII Waves — a dependency-free canvas background.
 *
 *   <section class="hero" data-ascii-waves>
 *     <h1>Your existing hero content</h1>
 *   </section>
 *   <script src="./ascii-waves.js" defer></script>
 *
 * Put data-ascii-waves on your existing hero container. The script creates
 * the canvas and layers it behind the content. To customize the colors:
 *
 *   .hero {
 *     --ascii-wave-bg: #101010;
 *     --ascii-wave-ink: #fff;
 *     --ascii-wave-scrim: linear-gradient(90deg, #101010f5, #10101000);
 *   }
 *
 * Set --ascii-wave-scrim: none for the full pattern.
 *
 * For HONEST, save this file beside docs/index.html and put the attribute
 * on .hero-stage. Add this rule to docs/style.css to place the canvas over
 * the existing static image and under the site's existing gradient:
 *
 *   .hero-stage[data-ascii-waves] {
 *     --ascii-wave-bg: var(--bg);
 *     --ascii-wave-ink: #b0b0b0;
 *     --ascii-wave-scrim: none;
 *     --ascii-wave-z-index: 0;
 *   }
 *
 * For client-rendered pages, call AsciiWaves.mount(element) after rendering
 * and call the returned cleanup function before removing the element.
 */
(() => {
  "use strict";

  const mounted = new WeakMap();
  const glyphs = [".", "-", "+", "o", "O", "@"];

  function mount(hero) {
    if (mounted.has(hero)) return mounted.get(hero);

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return () => {};

    const previousPosition = hero.style.position;
    const previousIsolation = hero.style.isolation;
    const needsPosition = getComputedStyle(hero).position === "static";
    if (needsPosition) hero.style.position = "relative";
    hero.style.isolation = "isolate";

    const layer = document.createElement("div");
    layer.setAttribute("aria-hidden", "true");
    Object.assign(layer.style, {
      position: "absolute",
      inset: "0",
      zIndex: "var(--ascii-wave-z-index, -1)",
      overflow: "hidden",
      borderRadius: "inherit",
      pointerEvents: "none",
    });

    Object.assign(canvas.style, {
      display: "block",
      width: "100%",
      height: "100%",
    });

    const scrim = document.createElement("div");
    Object.assign(scrim.style, {
      position: "absolute",
      inset: "0",
      background: "var(--ascii-wave-scrim, radial-gradient(ellipse at 47% 46%, #101010dc 0%, #101010a8 33%, #10101000 81%))",
    });
    layer.append(canvas, scrim);
    hero.prepend(layer);

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const atlas = document.createElement("canvas");
    const ink = atlas.getContext("2d");
    let width = 0;
    let height = 0;
    let scale = 1;
    let gap = 6;
    let amplitude = 50;
    let tile = 0;
    let background = "#101010";
    let visible = true;
    let frame = 0;
    let previousTime = null;
    let phase = 0;

    function resize() {
      width = layer.clientWidth;
      height = layer.clientHeight;
      if (!width || !height) return;

      scale = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);

      // Keep roughly the same density on phones and cap drawing cost on wide screens.
      gap = Math.max(4.8, width / 245, Math.sqrt(width * height / 20500));
      amplitude = Math.min(height * 0.168, 94);
      const style = getComputedStyle(hero);
      background = style.getPropertyValue("--ascii-wave-bg").trim() || "#101010";
      const color = style.getPropertyValue("--ascii-wave-ink").trim() || "#ffffff";

      // Rasterize the ASCII characters once per resize, then stamp them each frame.
      tile = Math.ceil(gap * scale * 1.65);
      atlas.width = tile * glyphs.length;
      atlas.height = tile;
      ink.fillStyle = color;
      ink.textAlign = "center";
      ink.textBaseline = "alphabetic";
      glyphs.forEach((glyph, index) => {
        ink.font = `bold ${gap * scale * (index === 0 ? 1.32 : 1.15)}px monospace`;
        const metrics = ink.measureText(glyph);
        const baseline = (tile + metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
        ink.fillText(glyph, (index + 0.5) * tile, baseline);
      });

      paint();
      schedule();
    }

    function paint() {
      if (!width || !height) return;
      context.globalAlpha = 1;
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);

      const wavelength = Math.max(150, Math.min(width * 0.37, 480));
      const padding = amplitude * 1.65 + gap;
      const stamp = tile / scale;
      const halfStamp = stamp / 2;
      const horizontalStep = gap * 0.96;
      const depthStep = gap * 1.12;

      for (let depth = -padding; depth < height + padding; depth += depthStep) {
        const v = depth / Math.max(height, 200);
        const crossSwell = Math.sin(v * 8.8 + phase * 0.54);
        const swell = v * 10.2 - phase * 0.79;
        const ripple = v * 14.1 + phase * 1.06;

        for (let x = -gap * 3; x < width + gap * 3; x += horizontalStep) {
          const u = x / wavelength;
          const primary = Math.sin(u * 4.8 + swell + 1.42 * crossSwell);
          const secondary = Math.sin(u * 8.7 - ripple + 0.56 * primary);
          const lift = primary * 0.69 + secondary * 0.31;
          const y = depth + lift * amplitude;
          if (y < -stamp || y > height + stamp) continue;

          const drift = Math.sin(u * 4 + v * 10 - phase * 0.8) * gap * 2.1;
          const light = (lift + 1) * 0.5;
          const index = Math.min(glyphs.length - 1, Math.floor(light * glyphs.length));
          context.globalAlpha = 0.32 + light * 0.66;
          context.drawImage(
            atlas, index * tile, 0, tile, tile,
            x + drift - halfStamp, y - halfStamp, stamp, stamp,
          );
        }
      }
      context.globalAlpha = 1;
    }

    function schedule() {
      if (visible && !document.hidden && !reducedMotion.matches && width && height && !frame) {
        frame = requestAnimationFrame(tick);
      }
    }

    function tick(time) {
      frame = 0;
      if (previousTime !== null) phase += Math.min(time - previousTime, 50) * 0.00062;
      previousTime = time;
      paint();
      schedule();
    }

    function syncMotion() {
      if (!visible || document.hidden || reducedMotion.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
        previousTime = null;
      }
      schedule();
    }

    const sizeObserver = new ResizeObserver(resize);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncMotion();
    });
    sizeObserver.observe(layer);
    visibilityObserver.observe(layer);
    window.addEventListener("resize", resize);
    reducedMotion.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncMotion);

    function unmount() {
      if (mounted.get(hero) !== unmount) return;
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      visibilityObserver.disconnect();
      window.removeEventListener("resize", resize);
      reducedMotion.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncMotion);
      layer.remove();
      if (needsPosition) hero.style.position = previousPosition;
      hero.style.isolation = previousIsolation;
      mounted.delete(hero);
    }

    mounted.set(hero, unmount);
    resize();
    return unmount;
  }

  function mountAll() {
    document.querySelectorAll("[data-ascii-waves]").forEach(mount);
  }

  window.AsciiWaves = { mount };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAll, { once: true });
  } else {
    mountAll();
  }
})();
