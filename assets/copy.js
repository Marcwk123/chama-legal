// The button that copies the address users write to, on the home page and on the legal ones. Without this file the
// address is there without the button.
for (const box of document.querySelectorAll(".address")) {
  const address = box.querySelector("span");
  const copier = box.querySelector("button");
  let copied;
  copier.hidden = false;
  box.ariaLive = "polite";
  copier.addEventListener("click", async () => {
    const selection = getSelection();
    try {
      await navigator.clipboard.writeText(address.textContent);
    } catch {
      // Where the page may not do it by itself: the browser's own copy, of the selected address.
      selection.selectAllChildren(address);
      if (!document.execCommand("copy")) return;
      selection.removeAllRanges();
    }
    copier.classList.add("is-copied");
    clearTimeout(copied);
    copied = setTimeout(() => copier.classList.remove("is-copied"), 2000);
  });
}
