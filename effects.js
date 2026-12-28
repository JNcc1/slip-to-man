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
  var sparks = [];
  var strength = 0;
  var targetStrength = 0;
  var lastProgress = 0;
  var driftX = 0;
  var rafId = null;
  var lastTime = 0;
  var resizeTimer = null;

  var ghostEl = null;
  var ghostTimer = null;
  var shockRings = [];
  var ringTimers = [];
  var flashEl = null;
  var flashTimer = null;
  var raysEl = null;
  var raysTimer = null;
  var shakeTimer = null;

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

  function drawSparks(dt) {
    if (sparks.length === 0) return;
    for (var i = sparks.length - 1; i >= 0; i -= 1) {
      var s = sparks[i];
      s.age += dt;
      if (s.age >= s.life) {
        sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= Math.exp(-dt * 1.8);
      s.vy = s.vy * Math.exp(-dt * 1.8) + 140 * dt;
      var fade = 1 - s.age / s.life;
      var alpha = fade * fade;

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * 3.4, 0, TAU);
      ctx.fillStyle = "hsla(" + s.hue + ", 95%, 68%, " + (alpha * 0.34).toFixed(3) + ")";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, TAU);
      ctx.fillStyle = "hsla(" + s.hue + ", 100%, 82%, " + alpha.toFixed(3) + ")";
      ctx.fill();
    }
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

    // 陆祖专属金色爆裂火花
    drawSparks(dt);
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
    if (shockRings.length === 0) {
      for (var i = 0; i < 3; i += 1) {
        var ring = document.createElement("span");
        ring.className = "fx-shockwave fx-ring-" + i;
        ring.setAttribute("aria-hidden", "true");
        shell.appendChild(ring);
        shockRings.push(ring);
      }
    }
    if (!flashEl) {
      flashEl = document.createElement("div");
      flashEl.className = "fx-flash";
      flashEl.setAttribute("aria-hidden", "true");
      experience.appendChild(flashEl);
    }
    if (!raysEl) {
      raysEl = document.createElement("div");
      raysEl.className = "fx-rays";
      raysEl.setAttribute("aria-hidden", "true");
      shell.appendChild(raysEl);
    }
  }

  function restartAnimation(element) {
    element.classList.remove("is-active");
    void element.offsetWidth;
    element.classList.add("is-active");
  }

  function stopRing(ring, index) {
    ring.classList.remove("is-active", "is-final");
    if (ringTimers[index] !== undefined) {
      clearTimeout(ringTimers[index]);
      ringTimers[index] = undefined;
    }
  }

  function triggerRing(index, final) {
    var ring = shockRings[index];
    if (!ring) return;
    if (ringTimers[index] !== undefined) {
      clearTimeout(ringTimers[index]);
      ringTimers[index] = undefined;
    }
    ring.classList.toggle("is-final", Boolean(final));
    restartAnimation(ring);
    var duration = final ? (index === 0 ? 700 : 1500) : 660;
    ringTimers[index] = setTimeout(function () {
      ring.classList.remove("is-active", "is-final");
      ringTimers[index] = undefined;
    }, duration);
  }

  function spawnSparks(count) {
    if (!ctx) return;
    var expRect = experience.getBoundingClientRect();
    var shellRect = shell.getBoundingClientRect();
    if (shellRect.width === 0 || shellRect.height === 0) return;
    var cx = shellRect.left - expRect.left + shellRect.width / 2;
    var cy = shellRect.top - expRect.top + shellRect.height / 2;
    for (var i = 0; i < count; i += 1) {
      var angle = (i / count) * TAU + rand(-0.18, 0.18);
      var speed = rand(180, 520);
      sparks.push({
        x: cx + Math.cos(angle) * rand(0, 26),
        y: cy + Math.sin(angle) * rand(0, 26),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(20, 120),
        size: rand(1.2, 3.4),
        hue: 42 + rand(-12, 12),
        life: rand(0.65, 1.35),
        age: 0,
      });
    }
  }

  function playFinalEffects() {
    // 冲击波：保留原有第一圈，再追加两圈更慢更大的
    triggerRing(0, true);
    triggerRing(1, true);
    triggerRing(2, true);

    // 更强的金色闪光
    if (flashEl) {
      flashEl.classList.add("is-final");
      restartAnimation(flashEl);
      if (flashTimer !== null) clearTimeout(flashTimer);
      flashTimer = setTimeout(function () {
        flashEl.classList.remove("is-active", "is-final");
        flashTimer = null;
      }, 980);
    }

    // 旋转金色光芒
    if (raysEl) {
      restartAnimation(raysEl);
      if (raysTimer !== null) clearTimeout(raysTimer);
      raysTimer = setTimeout(function () {
        raysEl.classList.remove("is-active");
        raysTimer = null;
      }, 1500);
    }

    // 冲击震动
    shell.classList.remove("is-shaking");
    void shell.offsetWidth;
    shell.classList.add("is-shaking");
    if (shakeTimer !== null) clearTimeout(shakeTimer);
    shakeTimer = setTimeout(function () {
      shell.classList.remove("is-shaking");
      shakeTimer = null;
    }, 720);

    // 金色爆裂火花
    spawnSparks(72);
  }

  function swapImage(newSrc, oldSrc, options) {
    if (prefersReducedMotion.matches) return;
    ensureOverlay();
    var isFinal = Boolean(options && options.final);

    if (oldSrc && ghostEl) {
      ghostEl.style.backgroundImage = 'url("' + oldSrc.replace(/["\\]/g, "\\$&") + '")';
      restartAnimation(ghostEl);
      if (ghostTimer !== null) clearTimeout(ghostTimer);
      ghostTimer = setTimeout(function () {
        ghostEl.classList.remove("is-active");
        ghostTimer = null;
      }, 520);
    }

    triggerRing(0, isFinal);

    if (isFinal) {
      playFinalEffects();
    } else {
      if (flashEl) {
        flashEl.classList.remove("is-final");
        restartAnimation(flashEl);
        if (flashTimer !== null) clearTimeout(flashTimer);
        flashTimer = setTimeout(function () {
          flashEl.classList.remove("is-active", "is-final");
          flashTimer = null;
        }, 560);
      }
      stopRing(shockRings[1], 1);
      stopRing(shockRings[2], 2);
      if (raysEl) raysEl.classList.remove("is-active");
      if (raysTimer !== null) {
        clearTimeout(raysTimer);
        raysTimer = null;
      }
      shell.classList.remove("is-shaking");
    }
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
