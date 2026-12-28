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

  function animateImage(element) {
    if (prefersReducedMotion.matches || typeof element.animate !== "function") return;
    element.animate(
      [
        { opacity: 0.15, transform: "scale(1.08)", filter: "blur(7px) brightness(1.4)" },
        { opacity: 1, transform: "scale(1)", filter: "blur(0px) brightness(1)" },
      ],
      { duration: 460, easing: "cubic-bezier(0.22, 0.8, 0.3, 1)" },
    );
  }

  // value 是滑块的连续位置（0 ~ maxIndex），滑片连续移动；
  // 当最接近的节点发生变化时，才切换绰号与图片。
  function renderValue(rawValue, animate) {
    var value = clampValue(rawValue);
    var index = Math.round(value);
    var indexChanged = index !== currentIndex;
    currentIndex = index;

    var node = nodes[index];
    var progress = maxIndex > 0 ? value / maxIndex : 0;
    var stage = Math.min(5, Math.floor(progress * 5.999));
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

    experience.dataset.stage = String(stage);
    experience.style.setProperty("--strength", String(progress));
    if (window.SlipEffects) window.SlipEffects.setStrength(progress);

    Array.prototype.forEach.call(tickTrack.children, function (tick, tickIndex) {
      tick.classList.toggle("is-active", tickIndex <= value);
    });

    if (animate && indexChanged) {
      animateSwap(nicknameEl);
      if (imageChanged) {
        animateImage(imageEl);
        if (window.SlipEffects) window.SlipEffects.swapImage(imageSrc, previousSrc);
      }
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
