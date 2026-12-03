// One-second editing gesture. A release, drag, or interrupted pointer cancels it.
function helmateHold(element, action, targetOf = () => element) {
  if (!element) return;
  let press = null;
  let handled = false;
  function cancel() {
    if (!press) return;
    clearTimeout(press.timer);
    press.target.classList.remove("hold-active");
    press = null;
  }
  element.addEventListener("pointerdown", event => {
    if (event.button !== 0 || press) return;
    const target = targetOf(event);
    if (!target) return;
    handled = false;
    press = {target, id:event.pointerId, x:event.clientX, y:event.clientY};
    target.classList.add("hold-active");
    press.timer = setTimeout(() => {
      const current = press;
      cancel();
      handled = true;
      action(current.target);
    }, 1000);
  });
  element.addEventListener("pointermove", event => {
    if (press?.id === event.pointerId &&
        Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) cancel();
  });
  for (const type of ["pointerup","pointerleave","pointercancel","lostpointercapture"]) {
    element.addEventListener(type, event => {
      if (press?.id === event.pointerId) cancel();
    });
  }
  element.addEventListener("contextmenu", event => {
    if (targetOf(event)) event.preventDefault();
  });
  element.addEventListener("click", event => {
    if (!handled) return;
    handled = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}
