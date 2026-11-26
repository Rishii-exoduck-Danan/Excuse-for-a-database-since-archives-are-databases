// Dropdowns open on mouse hover, and on click or tap for touch and keyboard users.
document.querySelectorAll(".drop").forEach(drop => {
  const button = drop.querySelector("button");
  let hovering = false;
  const set = open => {
    drop.classList.toggle("open", open);
    button.setAttribute("aria-expanded", open);
  };
  drop.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { hovering = true; set(true); } });
  drop.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { hovering = false; set(false); } });
  button.addEventListener("click", () => set(hovering || !drop.classList.contains("open")));
  drop.addEventListener("focusout", e => { if (!hovering && e.relatedTarget && !drop.contains(e.relatedTarget)) set(false); });
  drop.addEventListener("keydown", e => { if (e.key === "Escape") { set(false); button.focus(); } });
  drop.querySelectorAll(".sub a").forEach(a => a.addEventListener("click", () => set(false)));
  document.addEventListener("pointerdown", e => { if (!drop.contains(e.target)) set(false); });
});
