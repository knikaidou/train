(() => {
  const screen = document.getElementById("introScreen");
  const video = document.getElementById("introVideo");
  const skip = document.getElementById("introSkip");
  let timeout;
  let playbackId = 0;
  function finish() {
    if (screen.hidden) return;
    ++playbackId;
    clearTimeout(timeout);
    screen.hidden = true;
    video.pause();
    video.removeAttribute("src");
    video.load();
    document.documentElement.style.overflow = "";
    document.querySelector(".outer-frame")?.removeAttribute("inert");
  }

  function allowTime(ms) {
    clearTimeout(timeout);
    timeout = setTimeout(finish, ms);
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (!screen.hidden) document.querySelector(".outer-frame")?.setAttribute("inert", "");
    document.getElementById("trainReplay")?.addEventListener("click", start);
  }, { once: true });
  skip.addEventListener("click", finish);
  video.addEventListener("error", finish);
  video.addEventListener("ended", finish);
  video.addEventListener("playing", () => allowTime(18000));
  video.addEventListener("waiting", () => allowTime(5000));
  window.addEventListener("pagehide", finish);
  async function start() {
    if (!screen.hidden) return;
    const request = ++playbackId;
    screen.hidden = false;
    document.documentElement.style.overflow = "hidden";
    document.querySelector(".outer-frame")?.setAttribute("inert", "");
    video.muted = false;
    allowTime(5000);
    try {
      video.src = "train-intro.mp4";
      await video.play();
    } catch (error) {
      if (request !== playbackId) return;
      if (error.name !== "NotAllowedError") {
        finish();
        return;
      }
      video.muted = true;
      try { await video.play(); } catch { if (request === playbackId) finish(); }
    }
  }
  if (new URLSearchParams(location.search).get("skipIntro") === "1") return;
  const navigation = performance.getEntriesByType("navigation")[0];
  const restoreReload = sessionStorage.getItem("helmate_skip_intro");
  if (restoreReload) sessionStorage.removeItem("helmate_skip_intro");

  // Ignore links back to the cover from another page of the app.
  if (document.referrer && navigation?.type === "navigate") {
    const from = new URL(document.referrer);
    const appDirectory = new URL(".", location.href);
    const subpage = /^(risu|syu|getu|game|kai_home)\.html$/;
    if (new URL(".", from).href === appDirectory.href &&
        subpage.test(from.pathname.split("/").pop())) return;
  }
  if (restoreReload || navigation?.type === "back_forward") return;

  start();
})();
