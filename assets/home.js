// The home page's things to try: the words of the first screen, the shelf's books, the trail and the phone.
// The page already shows its texts, its first page and its steps without this file.
{
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const wait = (time) => new Promise((resolve) => setTimeout(resolve, time));
  const middle = (box) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 });

  /** Runs `action` once, when `element` is this near the screen ("0px", "60%"). */
  const whenNear = (element, margin, action) => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        action();
      },
      { rootMargin: margin },
    );
    observer.observe(element);
  };
  /** The language to read in, for the first screen and the shelf's books. */
  let language = document.querySelector(".page.is-on").dataset.language;
  /** The pictures that wait for their part of the page. */
  const loadPictures = (box) => {
    for (const picture of box.querySelectorAll("[data-src]")) {
      picture.src = picture.dataset.src;
      picture.removeAttribute("data-src");
    }
  };

  const HOP = [
    { transform: "none" },
    { transform: "scale(1.04, .95)", offset: 0.22 },
    { transform: "translateY(-3.5%) scale(.98, 1.03)", offset: 0.58 },
    { transform: "none" },
  ];
  /** Puts the Chama of `box` in another pose, with a hop. */
  const poser = (box) => {
    // Each pose has two: the drawing, and the line over it in the light theme.
    const pictures = [...box.querySelectorAll("[data-pose]")];
    let wanted = pictures[0].dataset.pose;
    return async (pose, { hop = true } = {}) => {
      if (pose === wanted) return;
      wanted = pose;
      const next = pictures.find((picture) => picture.dataset.pose === pose && picture.matches(".pose"));
      if (next.dataset.src) loadPictures(box);
      await next.decode().catch(() => {});
      // Another pose may have been asked for while this one loaded.
      if (wanted !== pose) return;
      for (const picture of pictures) picture.classList.toggle("is-on", picture.dataset.pose === pose);
      if (hop && !still.matches) box.animate(HOP, { duration: 520, easing: "cubic-bezier(.3, .7, .3, 1)" });
    };
  };

  /** The first screen: a tap opens a word's balloon, and the word goes up to the flame in the sky as a star. */
  const startHero = () => {
    const hero = document.querySelector(".hero");
    const sentences = JSON.parse(hero.dataset.sentences);
    const hints = JSON.parse(hero.dataset.hints);
    const reading = hero.querySelector(".reading");
    const pages = [...hero.querySelectorAll(".page")];
    const languages = [...hero.querySelectorAll(".languages button")];
    const balloon = hero.querySelector(".balloon");
    const flame = hero.querySelector(".flame");
    const stars = [...flame.querySelectorAll(".lit")];
    const slots = [...hero.querySelectorAll(".slots svg")];
    const part = (name) => hero.querySelector(`[data-part="${name}"]`);
    const pose = poser(hero.querySelector(".chama"));
    /** What the balloon says of a word. */
    const PARTS = ["meaning", "kind", "note"];
    let open = null;
    /** The open word was only passed over by the mouse: its balloon closes when the mouse leaves. */
    let hovered = false;
    let calm;

    const react = (name) => {
      clearTimeout(calm);
      pose(name);
      calm = setTimeout(() => pose("book"), name === "cheering" ? 5200 : 3200);
    };

    const close = () => {
      if (!open) return;
      open.setAttribute("aria-pressed", "false");
      open = null;
      hovered = false;
      balloon.classList.remove("is-open");
      for (const name of PARTS) part(name).textContent = "";
    };

    const show = (word) => {
      close();
      open = word;
      word.setAttribute("aria-pressed", "true");
      for (const name of PARTS) part(name).textContent = word.dataset[name] ?? "";
      part("sentence").textContent = sentences[Number(word.dataset.sentence)];
      balloon.classList.add("is-open");
      // Under its word, inside the page's width; over it on the last lines, to leave the translation in sight.
      const area = reading.getBoundingClientRect();
      const box = word.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = balloon;
      const center = middle(box).x - area.left;
      const left = Math.max(0, Math.min(center - width / 2, area.width - width));
      const above = box.bottom + 11 + height > area.bottom + 32;
      balloon.classList.toggle("above", above);
      balloon.style.left = `${left}px`;
      balloon.style.top = `${above ? box.top - area.top - height - 11 : box.bottom - area.top + 11}px`;
      balloon.style.setProperty("--tail", `${Math.max(18, Math.min(center - left, width - 18))}px`);
      if (!still.matches) {
        const from = `translateY(${above ? 8 : -8}px) scale(.96)`;
        balloon.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: "none" }], { duration: 240, easing: "cubic-bezier(.3, .7, .2, 1)" });
      }
    };

    /** Lights as many stars as the page has known words. */
    const light = (count) => {
      stars.forEach((star, index) => star.classList.toggle("is-on", index < count));
      slots.forEach((slot, index) => slot.classList.toggle("is-on", index < count));
      flame.classList.toggle("is-lit", count >= slots.length);
      hero.querySelector(".hint").textContent = hints[Math.min(count, hints.length - 1)];
    };
    const knownIn = (page) => page.querySelectorAll(".is-known").length;

    const fly = async (word, star) => {
      if (still.matches || !star) return;
      const origin = hero.getBoundingClientRect();
      const from = middle(word.getBoundingClientRect());
      const to = middle(star.getBoundingClientRect());
      const comet = slots[0].cloneNode(true);
      comet.setAttribute("class", "comet");
      hero.append(comet);
      const at = (point, scale) => `translate(${point.x - origin.left}px, ${point.y - origin.top}px) scale(${scale})`;
      const lift = { x: (from.x * 2 + to.x) / 3, y: Math.min(from.y, to.y) - 30 };
      await comet.animate(
        [
          { opacity: 0, transform: at(from, 0.6) },
          { opacity: 1, transform: at(from, 1.15), offset: 0.16 },
          { transform: at(lift, 1), offset: 0.58 },
          { opacity: 1, transform: at(to, 0.85) },
        ],
        { duration: 1050, easing: "cubic-bezier(.35, .05, .2, 1)" },
      ).finished;
      comet.remove();
    };

    const learn = async (word) => {
      const page = word.closest(".page");
      if (word.classList.contains("is-known")) return react("happy");
      word.classList.add("is-known");
      const count = knownIn(page);
      react(count === slots.length ? "cheering" : count % 2 ? "surprised" : "happy");
      // Without room for the flame, the star goes to the count, by the button.
      await fly(word, (flame.getClientRects().length ? stars : slots)[count - 1]);
      if (page.classList.contains("is-on")) light(knownIn(page));
    };

    reading.addEventListener("click", (event) => {
      const word = event.target.closest(".page button");
      if (!word) return;
      clearTimeout(example);
      if (word === open && !hovered && word.classList.contains("is-known")) return close();
      if (word !== open) show(word);
      hovered = false;
      learn(word);
    });

    // The mouse opens the word it rests on, and closes it on the way out; a tapped one stays. The short waits keep the balloon
    // from blinking while the mouse only crosses the text, or goes from a word to the next.
    let under = null;
    let passing;
    const rest = (word) => {
      if (word === under) return;
      under = word;
      clearTimeout(passing);
      passing = setTimeout(() => {
        if (!word) return hovered && close();
        clearTimeout(example);
        if (word === open && word.classList.contains("is-known")) return;
        if (word !== open) show(word);
        hovered = true;
      }, word ? 70 : 160);
    };
    reading.addEventListener("pointerover", (event) => {
      if (event.pointerType === "mouse") rest(event.target.closest(".page button"));
    });
    reading.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") rest(null);
    });
    document.addEventListener("click", (event) => {
      if (!event.target.closest(".page button")) close();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") close();
    });
    addEventListener("resize", close);

    for (const button of languages) {
      button.addEventListener("click", () => {
        clearTimeout(example);
        close();
        language = button.dataset.language;
        const page = pages.find((each) => each.dataset.language === language);
        for (const each of languages) each.setAttribute("aria-pressed", String(each === button));
        for (const each of pages) each.classList.toggle("is-on", each === page);
        part("sentence").textContent = sentences[Number(page.querySelector("[data-example]").dataset.sentence)];
        light(knownIn(page));
        react("happy");
      });
    }

    // Shows how: one word opens by itself, and only counts when it's tapped.
    const example = setTimeout(() => {
      if (open || scrollY > 200) return;
      show(hero.querySelector(".page.is-on [data-example]"));
      react("surprised");
    }, 1600);
    addEventListener("load", () => loadPictures(hero));
  };

  /** The shelf: its books land on the boards, and a level's button lights that level's books. */
  const startShelf = () => {
    const shelf = document.querySelector(".shelf");
    const books = [...shelf.children];
    const levels = [...document.querySelectorAll(".levels button")];

    // Not if it's already in sight: what was there would go away to come back.
    if (!still.matches && shelf.getBoundingClientRect().top > innerHeight) {
      for (const book of books) book.classList.add("is-before");
      // Each board when it comes into sight; on a phone, where they are all on one, the first brings every book.
      for (const book of books) {
        whenNear(book, "0px 0px -10%", () => {
          for (const each of books) if (each.offsetTop === book.offsetTop) each.classList.replace("is-before", "is-landing");
        });
      }
    }

    const light = (button) => {
      const level = button.getAttribute("aria-pressed") === "true" ? null : button.parentElement.dataset.level;
      for (const each of levels) each.setAttribute("aria-pressed", String(level !== null && each === button));
      for (const book of books) book.classList.toggle("is-dim", level !== null && book.dataset.level !== level);
      const first = books.find((book) => book.dataset.level === level);
      if (!first) return;
      // Where the shelf slides, it goes to the level's first book.
      const from = shelf.getBoundingClientRect();
      const to = first.getBoundingClientRect();
      const room = parseFloat(getComputedStyle(shelf).paddingInlineStart);
      const left = document.dir === "rtl" ? to.right - from.right + room : to.left - from.left - room;
      shelf.scrollBy({ left, behavior: still.matches ? "auto" : "smooth" });
    };
    for (const button of levels) button.addEventListener("click", () => light(button));
  };

  /** A book of the shelf: its cover opens, and the story starts on the right page. */
  const startBook = () => {
    const dialog = document.querySelector(".opened");
    const book = dialog.querySelector(".book");
    const leaf = book.querySelector(".leaf");
    const opening = leaf.querySelector(".opening");
    const kicker = opening.querySelector(".kicker");
    const chosen = leaf.querySelector(".chosen");
    const languages = [...leaf.querySelectorAll(".languages button")];
    const pictures = [...book.querySelectorAll("img.front, img.back")];
    const lid = book.querySelector(".turn");
    const sheet = book.querySelector(".sheet");
    const FLIGHT = { duration: 560, easing: "cubic-bezier(.3, .7, .2, 1)" };
    const TURN = { duration: 900, easing: "cubic-bezier(.45, .05, .25, 1)" };
    let story = null;
    let cover = null;
    let busy = false;

    const read = (button) => {
      language = button.dataset.language;
      const page = document.querySelector(`.page[data-language="${language}"]`);
      const [title, text] = window.chamaBooks[story][language];
      for (const each of languages) each.setAttribute("aria-pressed", String(each === button));
      opening.lang = page.lang;
      opening.dir = page.dir;
      opening.querySelector("h3").textContent = title;
      opening.querySelector(".passage").textContent = text;
      opening.scrollTop = 0;
      chosen.lang = page.lang;
      chosen.textContent = button.textContent;
    };

    const settle = () => {
      for (const turning of sheet.getAnimations()) turning.cancel();
    };
    /** The page that was there turns, and the same story in another language is under it. */
    const turnTo = (button) => {
      if (button.dataset.language === language) return;
      settle();
      const turned = leaf.cloneNode(true);
      turned.querySelector("h3").removeAttribute("id");
      sheet.querySelector(".leaf").replaceWith(turned);
      turned.querySelector(".opening").scrollTop = opening.scrollTop;
      read(button);
      if (still.matches) return;
      const shown = { visibility: "visible" };
      sheet.animate([{ ...shown, transform: "none" }, { ...shown, transform: "rotateY(-180deg)" }], TURN);
    };

    /** From the book's place on the screen to the cover's on the shelf. */
    const shelved = () => {
      const from = book.getBoundingClientRect();
      const to = cover.querySelector(".tome").getBoundingClientRect();
      return { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})` };
    };

    const open = async (button) => {
      if (busy) return;
      busy = true;
      cover = button;
      story = button.dataset.story;
      const small = button.querySelector("img").src;
      const show = (source) => {
        for (const picture of pictures) picture.src = source;
      };
      show(small);
      // The larger picture takes the small one's place once it's here.
      const large = new Image();
      large.src = small.replace("/covers/", "/covers/open/");
      large.decode().then(() => {
        if (cover === button) show(large.src);
      }, () => {});
      book.dataset.level = button.parentElement.dataset.level;
      kicker.querySelector("b").textContent = button.querySelector("small").textContent;
      kicker.querySelector("span").textContent = button.querySelector("b").textContent;
      const last = languages.find((each) => each.dataset.language === language);
      read(last);
      dialog.classList.remove("is-closing", "is-leaving");
      dialog.showModal();
      last.focus();
      button.classList.add("is-out");
      if (!still.matches) {
        // Its cover may be a little open already, under the mouse.
        lid.animate([{ transform: getComputedStyle(button.querySelector(".lid")).transform }, { transform: "none" }], FLIGHT);
        await book.animate([shelved(), { transform: "none" }], FLIGHT).finished;
      }
      book.classList.add("is-open");
      busy = false;
    };

    const close = async () => {
      if (busy) return;
      busy = true;
      settle();
      book.classList.remove("is-open");
      dialog.classList.add("is-closing");
      if (!still.matches) {
        await wait(520);
        await book.animate([{ transform: "none" }, shelved()], { ...FLIGHT, duration: 420 }).finished;
      }
      dialog.close();
      cover.classList.remove("is-out");
      busy = false;
    };

    for (const button of document.querySelectorAll(".shelf button")) button.addEventListener("click", () => open(button));
    for (const button of languages) button.addEventListener("click", () => turnTo(button));
    // To the invitation: the page goes there by itself, with the book out of its way.
    leaf.querySelector(".button").addEventListener("click", () => {
      dialog.classList.add("is-leaving");
      dialog.close();
      book.classList.remove("is-open");
      cover.classList.remove("is-out");
    });
    dialog.querySelector(".close").addEventListener("click", close);
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) close();
    });
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      close();
    });
  };

  /** The trail: the page's scroll takes the Chama from one step to the next. */
  const startTrail = () => {
    const trail = document.querySelector(".trail");
    const map = trail.querySelector(".map");
    const world = trail.querySelector(".world");
    const walker = trail.querySelector(".chama");
    const steps = [...trail.querySelectorAll(".steps li")];
    const notes = [...trail.querySelectorAll(".note")];
    const nodes = [...trail.querySelectorAll(".node")];
    const lit = trail.querySelector(".done");
    const pose = poser(walker);
    const POSES = ["reading", "surprised", "happy", "cheering"];
    const last = steps.length - 1;
    // The path's own points, one for every `gap` of the way up.
    const points = [...trail.querySelector("#path").getAttribute("d").matchAll(/[ML]([\d.-]+) ([\d.-]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);
    const tall = points[0][1];
    const gap = tall - points[1][1];
    const wide = trail.querySelector("svg").viewBox.baseVal.width;
    const stops = nodes.map((node) => Number(node.dataset.up));
    const between = (from, to, part) => from + (to - from) * part;

    let place = 0;
    let goal = 0;
    let frame = 0;
    let time = 0;
    let idle;

    const draw = () => {
      const from = Math.min(last - 1, Math.floor(place));
      const up = between(stops[from], stops[from + 1], place - from);
      const point = Math.floor(up / gap);
      const x = between(points[point][0], points[point + 1][0], up / gap - point);
      const scale = map.clientWidth / wide;
      const height = map.clientHeight;
      const live = trail.classList.contains("is-live");
      // The Chama stays where it is and the map goes by, until the map ends.
      const top = live ? Math.max(height - tall * scale, Math.min(0, height * 0.7 - (tall - up) * scale)) : height + 60 - tall * scale;
      const moving = Math.abs(place - Math.round(place)) > 0.02;
      const at = Math.round(place);
      if (live) world.style.transform = `translateY(${top}px)`;
      map.style.setProperty("--x", x * scale);
      map.style.setProperty("--y", top + (tall - up) * scale - (moving ? Math.abs(Math.sin(place * Math.PI * 7)) * 9 : 0));
      map.classList.add("is-placed");
      lit.style.setProperty("--done", up / tall);
      trail.style.setProperty("--way", live ? place / last : 1);
      walker.classList.toggle("is-back", moving && goal < place);
      steps.forEach((step, index) => {
        step.classList.toggle("is-on", !live || index === at);
        step.classList.toggle("is-past", !live || index <= at);
      });
      notes.forEach((note, index) => note.classList.toggle("is-on", !moving && index === at));
      nodes.forEach((node, index) => {
        node.classList.toggle("is-on", index <= at);
        // The Chama stands on the number.
        node.classList.toggle("is-here", index === at);
      });
      trail.querySelector(".chest").classList.toggle("is-open", !moving && at === last);
      pose(moving ? "running" : POSES[at], { hop: !moving });
    };

    const tick = (now) => {
      // The first frame can be from a little before `go`.
      const passed = Math.max(0, Math.min(100, now - time));
      time = now;
      place += (goal - place) * (1 - Math.exp(-passed / 130));
      if (Math.abs(goal - place) < 0.004) place = goal;
      draw();
      frame = place === goal ? 0 : requestAnimationFrame(tick);
    };
    const go = (to) => {
      goal = to;
      if (frame || goal === place) return;
      time = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const follow = () => {
      const box = trail.getBoundingClientRect();
      const way = Math.max(0, Math.min(last, (-box.top / (box.height - innerHeight)) * last));
      // The Chama rests a while at each step, before and after the page gets there.
      const step = Math.floor(way);
      const part = Math.max(0, Math.min(1, (way - step - 0.28) / 0.44));
      go(step + part * part * (3 - 2 * part));
      // It never stops halfway.
      clearTimeout(idle);
      idle = setTimeout(() => go(Math.round(goal)), 220);
    };

    /** The scene takes the whole screen, so it needs one tall enough, and who doesn't mind motion. */
    const fit = () => {
      const live = !still.matches && innerHeight >= 520;
      trail.classList.toggle("is-live", live);
      removeEventListener("scroll", follow);
      if (live) {
        addEventListener("scroll", follow, { passive: true });
        follow();
      } else {
        world.style.transform = "";
        place = goal = 0;
      }
      draw();
    };
    fit();
    addEventListener("resize", fit);
    still.addEventListener("change", fit);
    whenNear(trail, "120%", () => loadPictures(trail));
  };

  /** The phone: it plays once by itself, and stops for whoever touches it. */
  const startPhone = () => {
    const device = document.querySelector(".device");
    const phone = device.querySelector(".phone");
    const finger = phone.querySelector(".finger");
    const answer = phone.querySelector(".answer");
    const options = [...phone.querySelectorAll(".options button")];
    const right = options.find((option) => option.dataset.right !== undefined);
    const stages = [...document.querySelectorAll(".stages button")];
    const pose = poser(device.querySelector(".chama"));
    const STATES = ["is-word", "is-saved", "is-quiz", "is-right"];
    // Each new turn stops the one before.
    let turn = 0;

    const set = (...states) => {
      for (const state of STATES) phone.classList.toggle(state, states.includes(state));
      const stage = states.includes("is-quiz") ? 2 : states.includes("is-word") ? 1 : 0;
      stages.forEach((button, index) => (index === stage ? button.setAttribute("aria-current", "step") : button.removeAttribute("aria-current")));
    };
    const clear = () => {
      for (const option of options) option.classList.remove("is-right", "is-wrong");
      answer.textContent = "";
    };

    const read = () => {
      set();
      pose("reading");
    };
    const tap = () => {
      set("is-word");
      pose("surprised");
    };
    const save = async () => {
      const mine = turn;
      set("is-word", "is-saved");
      pose("happy");
      await wait(1100);
      if (mine === turn) ask();
    };
    const ask = () => {
      clear();
      set("is-saved", "is-quiz");
      pose("thinking");
    };
    const choose = (option) => {
      clear();
      const hit = option === right;
      option.classList.add(hit ? "is-right" : "is-wrong");
      answer.textContent = option.dataset.answer;
      set("is-saved", "is-quiz", ...(hit ? ["is-right"] : []));
      pose(hit ? "cheering" : "surprised");
    };

    /** The finger goes to `target` and presses it. */
    const press = async (target) => {
      const screens = phone.querySelector(".screens");
      const box = screens.getBoundingClientRect();
      const scale = box.width / screens.offsetWidth;
      const { x, y } = middle(target.getBoundingClientRect());
      const at = (size) => `translate(${(x - box.left) / scale}px, ${(y - box.top) / scale}px) scale(${size})`;
      await finger.animate(
        [{ opacity: 0, transform: at(1.5) }, { opacity: 1, transform: at(1), offset: 0.55 }, { opacity: 1, transform: at(0.8) }],
        { duration: 520, easing: "ease-out" },
      ).finished;
      finger.animate([{ opacity: 1, transform: at(0.8) }, { opacity: 0, transform: at(1.3) }], { duration: 300 });
    };

    const play = async () => {
      const mine = ++turn;
      const beats = [
        [900, phone.querySelector(".tap"), tap],
        [1700, phone.querySelector(".save"), save],
        [3000, right, () => choose(right)],
      ];
      for (const [pause, target, action] of beats) {
        await wait(pause);
        if (mine !== turn) return;
        await press(target);
        if (mine !== turn) return;
        action();
      }
    };

    phone.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      turn += 1;
      if (!button) return;
      const open = phone.classList.contains("is-word");
      if (button.matches(".tap")) (open ? read : tap)();
      else if (button.matches(".save")) save();
      else choose(button);
    });
    stages.forEach((button, index) => {
      button.addEventListener("click", () => {
        turn += 1;
        [read, tap, ask][index]();
      });
    });
    whenNear(phone, "60%", () => loadPictures(device));
    if (!still.matches) whenNear(phone, "-35% 0px", play);
  };

  /**
   * The invitation: the Chama jumps from behind its hill, and is happy when someone is about to accept it. Who writes to
   * us lights the star that was missing from the flame in the sky.
   */
  const startClosing = () => {
    const closing = document.querySelector(".closing");
    const chama = closing.querySelector(".chama");
    const button = closing.querySelector(".button");
    const flame = closing.querySelector(".flame");
    // One star is missing from the flame in the sky: the one at the top, which a letter to us lights.
    const [missing, ...stars] = flame.querySelectorAll(".lit");
    missing.classList.remove("is-on");
    flame.classList.replace("is-lit", "is-drawn");
    const pose = poser(chama);
    whenNear(closing, "60%", () => loadPictures(closing));

    // Not if it's already in sight: what was there would go away to come back.
    if (!still.matches && closing.getBoundingClientRect().top > innerHeight) {
      closing.classList.add("is-behind");
      flame.classList.remove("is-drawn");
      for (const star of stars) star.classList.remove("is-on");
      whenNear(flame, "0px 0px -10%", async () => {
        flame.classList.add("is-drawn");
        for (const star of stars) {
          await wait(170);
          star.classList.add("is-on");
        }
      });
      // On a low screen the hill stays under its edge, with most of the Chama in sight.
      const under = Math.round(chama.offsetHeight * 0.3);
      whenNear(closing.querySelector(".firelight"), `0px 0px ${under}px`, async () => {
        const picture = chama.querySelector(".pose");
        await Promise.race([picture.decode().catch(() => {}), wait(1500)]);
        closing.classList.replace("is-behind", "is-jumping");
      });
    }

    /** A letter goes from the button to the missing star, by the side of the text; on a phone the flame is under it. */
    const fly = async () => {
      const origin = closing.getBoundingClientRect();
      const from = middle(button.getBoundingClientRect());
      const to = middle(missing.getBoundingClientRect());
      const turn = to.y < from.y ? { x: from.x + (to.x - from.x) * 0.78, y: from.y + 10 } : { x: to.x, y: from.y - 10 };
      const at = (way, axis) => (1 - way) ** 2 * from[axis] + 2 * way * (1 - way) * turn[axis] + way ** 2 * to[axis];
      const steps = Array.from({ length: 25 }, (_, index) => index / 24);
      /** `look`: how clear, large and turned it is at each point of the way, from 0 to 1. */
      const send = async (drawing, name, delay, look) => {
        const thing = drawing.cloneNode(true);
        thing.setAttribute("class", name);
        closing.append(thing);
        const frames = steps.map((way) => {
          const { opacity, scale, angle } = look(way);
          const place = `translate(${at(way, "x") - origin.left}px, ${at(way, "y") - origin.top}px)`;
          return { opacity, transform: `${place} rotate(${angle}deg) scale(${scale})` };
        });
        await thing.animate(frames, { duration: 1250, delay, easing: "cubic-bezier(.3, .2, .6, .9)", fill: "backwards" }).finished;
        thing.remove();
      };
      const star = document.querySelector(".slots svg");
      for (let index = 1; index <= 6; index += 1) {
        const clear = 1 - index / 8;
        send(star, "wake", index * 65, (way) => ({ opacity: way > 0.06 && way < 0.92 ? clear : 0, scale: clear, angle: index * 24 }));
      }
      await send(button.querySelector("svg"), "letter", 0, (way) => ({
        opacity: Math.min(1, way * 12, (1 - way) * 16),
        scale: Math.min(1, 0.6 + way * 4, 1.9 - way * 1.6),
        angle: way * 6 - 10,
      }));
    };

    let flying = false;
    /** The button is under the mouse, or has the keyboard. */
    let pointed = false;
    const react = () => (pointed || flying ? pose("cheering") : pose("waving", { hop: false }));
    for (const [event, now] of [["pointerenter", true], ["focus", true], ["pointerleave", false], ["blur", false]]) {
      button.addEventListener(event, () => {
        pointed = now;
        react();
      });
    }
    button.addEventListener("click", async () => {
      if (flying) return;
      flying = true;
      // The e-mail may open over the page: the letter waits until the page is in sight again.
      await wait(400);
      while (document.hidden || !document.hasFocus()) await wait(300);
      react();
      if (!still.matches) await fly();
      missing.classList.add("is-on");
      flame.classList.add("is-lit");
      await wait(1400);
      flying = false;
      react();
    });

    const address = closing.querySelector(".address span");
    const copier = closing.querySelector(".address button");
    let copied;
    copier.hidden = false;
    copier.parentElement.ariaLive = "polite";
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
  };

  startHero();
  startShelf();
  startBook();
  startTrail();
  startPhone();
  startClosing();
}
