(function () {
  "use strict";

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var experience = document.querySelector(".experience");
  var shell = document.querySelector(".portrait-shell");
  if (!experience || !shell) return;

  var TAU = Math.PI * 2;
  var canvas = null;
  var ctx = null;
  var width = 0;
  var height = 0;
  var dpr = 1;
  var particles = [];
  var strength = 0;
  var targetStrength = 0;
  var lastProgress = 0;
  var driftX = 0;
  var rafId = null;
  var lastTime = 0;
  var resizeTimer = null;

  var ghostEl = null;
  var ghostTimer = null;
  var shockEl = null;
  var shockTimer = null;
  var flashEl = null;
  var flashTimer = null;

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function createParticles() {
    var count = Math.round((width * height) / 16000);
    count = Math.max(34, Math.min(80, count));
    particles.length = 0;
    for (var i = 0; i < count; i += 1) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: rand(-0.14, 0.14),
        vy: rand(-0.18, 0.18),
        r: rand(0.7, 2.4),
        drift: rand(0.4, 1.2),
        phase: rand(0, TAU),
        twinkle: rand(0.5, 1.6),
      });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = experience.clientWidth || window.innerWidth;
    height = experience.clientHeight || window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (particles.length === 0) createParticles();
  }

  function draw(now) {
    if (!ctx || width <= 0 || height <= 0) return;

    ctx.clearRect(0, 0, width, height);

    var hue = 212 - 168 * strength;
    var sat = 16 + 78 * strength;
    var light = 80 - 14 * strength;
    var alphaBase = 0.14 + 0.56 * strength;

    // 中心氛围光晕：越接近顶点越明显
    if (strength > 0.02) {
      var glow = ctx.createRadialGradient(
        width / 2,
        height * 0.42,
        0,
        width / 2,
        height * 0.42,
        Math.max(width, height) * 0.58,
      );
      glow.addColorStop(0, "hsla(" + hue + ", " + sat + "%, " + light + "%, " + (0.13 * strength) + ")");
      glow.addColorStop(1, "hsla(" + hue + ", " + sat + "%, " + light + "%, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    }

    var dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    for (var i = 0; i < particles.length; i += 1) {
      var p = particles[i];
      p.x += (p.vx * 60 + driftX * p.drift) * dt;
      p.y += p.vy * 60 * dt;
      if (p.x < -20) p.x = width + 20;
      if (p.x > width + 20) p.x = -20;
      if (p.y < -20) p.y = height + 20;
      if (p.y > height + 20) p.y = -20;
    }

    // 粒子连线
    ctx.lineWidth = 1;
    for (var a = 0; a < particles.length; a += 1) {
      var pa = particles[a];
      for (var b = a + 1; b < particles.length; b += 1) {
        var pb = particles[b];
        var dx = pa.x - pb.x;
        var dy = pa.y - pb.y;
        var d2 = dx * dx + dy * dy;
        if (d2 > 140 * 140) continue;
        var distance = Math.sqrt(d2);
        ctx.strokeStyle = "hsla(" + hue + ", " + sat + "%, " + light + "%, "
          + ((1 - distance / 140) * (0.05 + 0.2 * strength)).toFixed(3) + ")";
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }
    }

    // 粒子本体（外层光晕 + 内核）
    for (var c = 0; c < particles.length; c += 1) {
      var pc = particles[c];
      var twinkle = 0.55 + 0.45 * Math.sin((now / 1000) * pc.twinkle + pc.phase);
      var alpha = alphaBase * twinkle;

      ctx.beginPath();
      ctx.arc(pc.x, pc.y, pc.r * 3, 0, TAU);
      ctx.fillStyle = "hsla(" + hue + ", " + sat + "%, " + light + "%, " + (alpha * 0.14).toFixed(3) + ")";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(pc.x, pc.y, pc.r, 0, TAU);
      ctx.fillStyle = "hsla(" + hue + ", " + sat + "%, " + light + "%, " + alpha.toFixed(3) + ")";
      ctx.fill();
    }
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    if (prefersReducedMotion.matches || document.hidden) {
      lastTime = now;
      return;
    }
    if (lastTime === 0) lastTime = now;
    var dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    strength += (targetStrength - strength) * Math.min(1, dt * 7);
    driftX *= Math.exp(-dt * 3.2);
    draw(now);
  }

  function start() {
    if (prefersReducedMotion.matches) return;
    if (rafId !== null) return;
    rafId = requestAnimationFrame(frame);
  }

  function ensureCanvas() {
    if (canvas || prefersReducedMotion.matches) return;
    canvas = document.createElement("canvas");
    canvas.className = "fx-canvas";
    canvas.setAttribute("aria-hidden", "true");
    experience.insertBefore(canvas, experience.firstChild);
    ctx = canvas.getContext("2d");
    resize();
    lastTime = 0;
    start();
  }

  function ensureOverlay() {
    if (!ghostEl) {
      ghostEl = document.createElement("div");
      ghostEl.className = "fx-ghost";
      ghostEl.setAttribute("aria-hidden", "true");
      shell.appendChild(ghostEl);
    }
    if (!shockEl) {
      shockEl = document.createElement("span");
      shockEl.className = "fx-shockwave";
      shockEl.setAttribute("aria-hidden", "true");
      shell.appendChild(shockEl);
    }
    if (!flashEl) {
      flashEl = document.createElement("div");
      flashEl.className = "fx-flash";
      flashEl.setAttribute("aria-hidden", "true");
      experience.appendChild(flashEl);
    }
  }

  function restartAnimation(element) {
    element.classList.remove("is-active");
    void element.offsetWidth;
    element.classList.add("is-active");
  }

  function swapImage(newSrc, oldSrc) {
    if (prefersReducedMotion.matches) return;
    ensureOverlay();

    if (oldSrc && ghostEl) {
      ghostEl.style.backgroundImage = 'url("' + oldSrc.replace(/["\\]/g, "\\$&") + '")';
      restartAnimation(ghostEl);
      if (ghostTimer !== null) clearTimeout(ghostTimer);
      ghostTimer = setTimeout(function () {
        ghostEl.classList.remove("is-active");
        ghostTimer = null;
      }, 520);
    }

    restartAnimation(shockEl);
    if (shockTimer !== null) clearTimeout(shockTimer);
    shockTimer = setTimeout(function () {
      shockEl.classList.remove("is-active");
      shockTimer = null;
    }, 660);

    restartAnimation(flashEl);
    if (flashTimer !== null) clearTimeout(flashTimer);
    flashTimer = setTimeout(function () {
      flashEl.classList.remove("is-active");
      flashTimer = null;
    }, 560);
  }

  function setStrength(progress) {
    var next = Math.min(1, Math.max(0, progress));
    var delta = next - lastProgress;
    lastProgress = next;
    targetStrength = next;
    driftX += delta * 820;
  }

  window.SlipEffects = {
    setStrength: setStrength,
    swapImage: swapImage,
  };

  ensureCanvas();

  if (prefersReducedMotion.matches) {
    // 系统开启减少动态时保留静态效果，不跑动画。
    experience.classList.add("fx-reduced");
    return;
  }

  window.addEventListener("resize", function () {
    if (resizeTimer !== null) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      resizeTimer = null;
      if (ctx) resize();
    }, 150);
  });

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) start();
  });
})();
