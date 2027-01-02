// The legal pages' index, which follows the reading: beside the text on a computer, and on a phone in the bar that
// stays at the top. Without this file both still lead to each section.
{
  const bar = document.querySelector(".jump");

  const start = () => {
    const index = document.querySelector(".index");
    const list = bar.querySelector("details");
    const summary = list.querySelector("summary");
    const [number, name] = [summary.querySelector("b"), summary.querySelector("span")];
    const title = name.textContent;
    const heads = [...document.querySelectorAll(".clauses h2")];
    const entries = [index, bar].map((each) => [...each.querySelectorAll("li")]);
    /** The section picked in the index, until the page is scrolled by hand: near the end it can't come up to the top. */
    let picked = -1;
    let shown;

    const show = (place) => {
      if (place === shown) return;
      shown = place;
      // Before the first section, the computer's index has the first one lit, and the phone's bar says what it is.
      const lit = Math.max(0, place);
      for (const items of entries) {
        items.forEach((item, at) => {
          item.classList.toggle("is-past", at < lit);
          const link = item.querySelector("a");
          if (at === lit) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      }
      index.scrollTop = entries[0][lit].offsetTop - index.clientHeight / 2;
      const now = entries[1][place];
      number.textContent = now ? now.querySelector("b").textContent : "";
      name.textContent = now ? now.querySelector("span").textContent : title;
      summary.ariaLabel = now ? `${title}: ${name.textContent}` : null;
    };

    let waiting = false;
    const follow = () => {
      waiting = false;
      const page = document.documentElement;
      const atEnd = scrollY > 0 && scrollY + innerHeight >= page.scrollHeight - 2;
      if (atEnd && picked >= 0 && heads[picked].getBoundingClientRect().bottom > 0) return show(picked);
      if (atEnd) return show(heads.length - 1);
      // A little under where a section stops when the index leads to it.
      const line = parseFloat(getComputedStyle(heads[0]).scrollMarginTop) + 64;
      show(heads.findLastIndex((head) => head.getBoundingClientRect().top <= line));
    };
    const ask = () => {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(follow);
    };
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    for (const byHand of ["wheel", "touchmove", "keydown"]) addEventListener(byHand, () => (picked = -1), { passive: true });
    follow();

    for (const items of entries) {
      items.forEach((item, place) => {
        item.querySelector("a").addEventListener("click", () => {
          picked = place;
          list.open = false;
        });
      });
    }
    // The list goes away as a menu does: with a tap outside it, or Esc.
    addEventListener("click", ({ target }) => {
      if (!list.contains(target)) list.open = false;
    });
    addEventListener("keydown", ({ key }) => {
      if (key !== "Escape" || !list.open) return;
      list.open = false;
      summary.focus();
    });
    list.addEventListener("toggle", () => {
      if (!list.open) return;
      const now = entries[1][Math.max(0, shown)];
      const names = now.parentElement;
      names.scrollTop = now.offsetTop - names.clientHeight / 2;
      // Opened with the bar halfway down the screen: the page goes up until the whole list is in view.
      if (names.getBoundingClientRect().bottom > innerHeight) bar.scrollIntoView();
    });
  };

  // The licenses have no index.
  if (bar) start();
}
