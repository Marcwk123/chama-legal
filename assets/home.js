// The home page's two things to try: tapping words in the reading, and the exercise. The page already
// shows its first language and word without this file.
{
  const reader = document.querySelector(".reader");
  const languages = [...document.querySelectorAll(".languages button")];
  const pages = [...reader.querySelectorAll(".page")];
  const sentences = JSON.parse(reader.dataset.sentences);
  const part = (name) => reader.querySelector(`[data-part="${name}"]`);

  const showWord = (word) => {
    const page = word.closest(".page");
    for (const other of page.querySelectorAll("button")) other.setAttribute("aria-pressed", String(other === word));
    const { text, reading, kind, meaning, lemma, note, sentence } = word.dataset;
    part("word").textContent = text;
    part("word").lang = page.lang;
    part("reading").textContent = reading ?? "";
    part("kind").textContent = [kind, lemma].filter(Boolean).join(" · ");
    part("meaning").textContent = meaning;
    part("note").textContent = note ?? "";
    part("sentence").textContent = sentences[Number(sentence)];
  };

  const showLanguage = (code) => {
    for (const button of languages) button.setAttribute("aria-pressed", String(button.dataset.language === code));
    for (const page of pages) page.hidden = page.dataset.language !== code;
    const page = pages.find((each) => each.dataset.language === code);
    part("title").textContent = page.dataset.title;
    part("title").lang = page.lang;
    showWord(page.querySelector('[aria-pressed="true"]'));
  };

  for (const button of languages) button.addEventListener("click", () => showLanguage(button.dataset.language));
  reader.addEventListener("click", (event) => {
    const word = event.target.closest(".page button");
    if (word) showWord(word);
  });

  const exercise = document.querySelector(".exercise");
  const options = [...exercise.querySelectorAll(".options button")];
  for (const option of options) {
    option.addEventListener("click", () => {
      const right = option.dataset.right !== undefined;
      for (const other of options) other.classList.remove("is-right", "is-wrong");
      option.classList.add(right ? "is-right" : "is-wrong");
      exercise.querySelector(".gap").textContent = right ? option.textContent : "\u00a0";
      exercise.querySelector(".answer").textContent = option.dataset.answer;
    });
  }
}
