(function () {
  "use strict";

  var DEFAULT_NODES = [
    { nickname: "空白节点", image: "images/frame-00.webp" },
  ];
  var nodes = Array.isArray(window.SLIDER_NODES) && window.SLIDER_NODES.length > 0
    ? window.SLIDER_NODES
    : DEFAULT_NODES;

  var experience = document.querySelector(".experience");
  var slider = document.getElementById("strength-slider");
  var tickTrack = document.querySelector(".tick-track");
  var nicknameEl = document.querySelector(".stage-name");
  var ghostEl = document.querySelector(".stage-ghost");
  var imageEl = document.querySelector(".portrait-image");
  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  var maxIndex = Math.max(0, nodes.length - 1);
  var currentIndex = Math.floor(maxIndex / 2);
  var lastImageSrc = "";
  var initialized = false;

  // 只有滑到节点附近（距离节点 14% 以内）才切换节点并弹出特效，
  // 拖动中途不切换，松手后自动吸附到最近的节点。
  var SNAP_THRESHOLD = 0.14;

  function clampValue(value) {
    return Math.min(maxIndex, Math.max(0, value));
  }

  function animateSwap(element) {
    if (prefersReducedMotion.matches || typeof element.animate !== "function") return;
    element.animate(
      [
        { opacity: 0, transform: "translateY(12px) scale(1.22)", filter: "blur(10px)" },
        { opacity: 1, transform: "translateY(0) scale(1)", filter: "blur(0px)" },
      ],
      { duration: 320, easing: "cubic-bezier(0.22, 0.8, 0.3, 1)" },
    );
  }

  function animateImage(element, isFinal) {
    if (prefersReducedMotion.matches || typeof element.animate !== "function") return;
    if (isFinal) {
      element.animate(
        [
          { opacity: 0, transform: "scale(1.32) rotate(-4deg)", filter: "blur(12px) brightness(2.4) saturate(1.4)" },
          { opacity: 1, transform: "scale(0.97) rotate(1.5deg)", filter: "blur(0px) brightness(1.35) saturate(1.15)", offset: 0.7 },
          { opacity: 1, transform: "scale(1) rotate(0deg)", filter: "blur(0px) brightness(1) saturate(1)" },
        ],
        { duration: 760, easing: "cubic-bezier(0.18, 0.85, 0.28, 1)" },
      );
      return;
    }
    element.animate(
      [
        { opacity: 0.15, transform: "scale(1.08)", filter: "blur(7px) brightness(1.4)" },
        { opacity: 1, transform: "scale(1)", filter: "blur(0px) brightness(1)" },
      ],
      { duration: 460, easing: "cubic-bezier(0.22, 0.8, 0.3, 1)" },
    );
  }

  function applyNode(animate) {
    var node = nodes[currentIndex];
    var imageSrc = node.image || "";
    var imageChanged = imageSrc !== lastImageSrc;
    var previousSrc = lastImageSrc;

    nicknameEl.textContent = node.nickname || "";
    ghostEl.textContent = node.nickname || "";
    if (imageChanged) {
      if (imageSrc) {
        imageEl.hidden = false;
        imageEl.src = imageSrc;
      } else {
        imageEl.hidden = true;
      }
      imageEl.alt = "当前形态：" + (node.nickname || "");
      lastImageSrc = imageSrc;
    }
    slider.setAttribute("aria-valuetext", node.nickname || "");

    if (animate) {
      animateSwap(nicknameEl);
      if (imageChanged) {
        var isFinal = currentIndex === maxIndex;
        animateImage(imageEl, isFinal);
        if (window.SlipEffects) {
          window.SlipEffects.swapImage(imageSrc, previousSrc, { final: isFinal });
        }
      }
    }
  }

  // value 是滑块的连续位置（0 ~ maxIndex）：背景明暗等环境效果连续变化，
  // 到达某个节点附近时才切换绰号、图片并触发特效。
  function renderValue(rawValue, animate) {
    var value = clampValue(rawValue);
    var nearest = Math.round(value);
    var changed = false;

    if (Math.abs(value - nearest) <= SNAP_THRESHOLD && nearest !== currentIndex) {
      currentIndex = nearest;
      changed = true;
    }

    var progress = maxIndex > 0 ? value / maxIndex : 0;
    var stage = Math.min(5, Math.floor(progress * 5.999));

    experience.dataset.stage = String(stage);
    experience.style.setProperty("--strength", String(progress));
    if (window.SlipEffects) window.SlipEffects.setStrength(progress);

    Array.prototype.forEach.call(tickTrack.children, function (tick, tickIndex) {
      tick.classList.toggle("is-active", tickIndex <= currentIndex);
    });

    if (changed || !initialized) {
      applyNode(animate && initialized && changed);
      initialized = true;
    }
  }

  function tickHtml() {
    var html = "";
    for (var i = 0; i < nodes.length; i += 1) {
      html += '<i class="tick"></i>';
    }
    return html;
  }

  tickTrack.innerHTML = tickHtml();
  slider.min = "0";
  slider.max = String(maxIndex);
  slider.step = "0.001";
  slider.value = String(currentIndex);

  slider.addEventListener("input", function () {
    var value = Number(slider.value);
    if (!Number.isFinite(value)) return;
    renderValue(value, true);
  });

  // 松手后吸附到当前已触发的节点
  slider.addEventListener("change", function () {
    slider.value = String(currentIndex);
    renderValue(currentIndex, true);
  });

  slider.addEventListener("keydown", function (event) {
    var target = null;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") target = currentIndex - 1;
    else if (event.key === "ArrowRight" || event.key === "ArrowUp") target = currentIndex + 1;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = maxIndex;
    if (target === null) return;
    event.preventDefault();
    target = clampValue(target);
    slider.value = String(target);
    renderValue(target, true);
  });

  renderValue(currentIndex, false);
})();
