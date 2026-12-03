(() => {
  const screen = document.getElementById("introScreen");
  const video = document.getElementById("introVideo");
  const skip = document.getElementById("introSkip");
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

  let timeout;
  function finish() {
    if (screen.hidden) return;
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

  screen.hidden = false;
  document.documentElement.style.overflow = "hidden";
  document.addEventListener("DOMContentLoaded", () => {
    if (!screen.hidden) document.querySelector(".outer-frame")?.setAttribute("inert", "");
  }, { once: true });
  skip.addEventListener("click", finish);
  video.addEventListener("error", finish);
  video.addEventListener("ended", finish);
  video.addEventListener("playing", () => allowTime(18000));
  video.addEventListener("waiting", () => allowTime(5000));
  window.addEventListener("pagehide", finish);
  allowTime(5000);

  async function start() {
    try {
      video.src = "train-intro.mp4";
      await video.play();
    } catch (error) {
      if (screen.hidden) return;
      if (error.name !== "NotAllowedError") {
        finish();
        return;
      }
      video.muted = true;
      try { await video.play(); } catch { finish(); }
    }
  }
  start();
})();
