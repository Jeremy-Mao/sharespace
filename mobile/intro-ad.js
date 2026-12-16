"use strict";

(() => {
  const dialog = document.getElementById("intro-ad");
  const video = dialog.querySelector("video");
  const skip = dialog.querySelector("[data-ad-skip]");
  const sound = dialog.querySelector("[data-ad-sound]");
  const play = dialog.querySelector("[data-ad-play]");
  const duration = 10;
  const skipAfter = 3;
  let frame;
  let stalled;
  let fallback;
  let countdown = skipAfter;

  function finish() {
    if (!dialog.open) return;
    clearTimeout(stalled);
    clearTimeout(fallback);
    if (frame !== undefined) video.cancelVideoFrameCallback(frame);
    video.pause();
    dialog.close();
    document.querySelector(".gate-header .brand").focus();
  }

  function update() {
    if (!dialog.open) return;
    if (video.currentTime >= duration) {
      finish();
      return;
    }
    const remaining = Math.max(0, Math.ceil(skipAfter - video.currentTime));
    if (remaining !== countdown) {
      countdown = remaining;
      skip.disabled = remaining > 0;
      skip.textContent = remaining ? `${remaining} 秒后可跳过` : "跳过广告";
    }
  }

  function nextFrame() {
    update();
    if (dialog.open) frame = video.requestVideoFrameCallback(nextFrame);
  }

  function watchForStall() {
    clearTimeout(stalled);
    stalled = setTimeout(finish, 8000);
  }

  async function start() {
    clearTimeout(fallback);
    watchForStall();
    try {
      await video.play();
      play.hidden = true;
    } catch (error) {
      if (!dialog.open) return;
      if (error.name !== "NotAllowedError") {
        finish();
        return;
      }
      clearTimeout(stalled);
      play.hidden = false;
      play.focus();
      fallback = setTimeout(finish, 10000);
    }
  }

  skip.addEventListener("click", () => {
    if (video.currentTime >= skipAfter) finish();
  });
  sound.addEventListener("click", () => {
    video.muted = !video.muted;
    sound.setAttribute("aria-pressed", String(!video.muted));
    sound.textContent = video.muted ? "开启声音" : "关闭声音";
  });
  play.addEventListener("click", start);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    if (video.currentTime >= skipAfter) finish();
  });
  video.addEventListener("timeupdate", () => {
    if (!dialog.open) return;
    watchForStall();
    update();
  });
  video.addEventListener("ended", finish);
  video.addEventListener("error", finish);

  dialog.showModal();
  if (video.error) finish();
  if (!dialog.open) return;
  if (video.requestVideoFrameCallback) frame = video.requestVideoFrameCallback(nextFrame);
  start();
})();
