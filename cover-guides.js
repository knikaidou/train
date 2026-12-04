document.querySelectorAll("[data-guide]").forEach(button => {
  const guide = document.getElementById(button.dataset.guide);
  button.addEventListener("click", () => {
    guide.scrollTop = 0;
    guide.showModal();
    document.documentElement.classList.add("guide-open");
  });
  guide.addEventListener("close", () => {
    document.documentElement.classList.remove("guide-open");
    button.focus({preventScroll: true});
  });
});
