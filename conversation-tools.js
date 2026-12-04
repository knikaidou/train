(() => {
  const find = id => document.getElementById(id);
  const isAge = new URLSearchParams(location.search).get("mode") === "age";
  const entry = find("entry");
  const result = find("result");
  const form = find(isAge ? "ageForm" : "memoForm");
  const input = find(isAge ? "age" : "memoText");
  const resultBack = find("resultBack");
  document.title = isAge ? "年齢話題｜ヘルメイト" : "大画面メモ｜ヘルメイト";
  form.hidden = false;

  function displayResult() {
    entry.hidden = true;
    result.hidden = false;
    document.body.classList.add("presenting");
    resultBack.focus();
    window.scrollTo(0, 0);
  }

  resultBack.addEventListener("click", () => {
    result.hidden = true;
    entry.hidden = false;
    document.body.classList.remove("presenting");
    form.querySelector('button[type="submit"]').focus();
    window.scrollTo(0, 0);
  });

  if (!isAge) {
    input.addEventListener("input", () => input.setCustomValidity(""));
    form.addEventListener("submit", event => {
      event.preventDefault();
      const message = input.value.trim();
      if (!message) {
        input.setCustomValidity("伝えたいことを入力してください。");
        input.reportValidity();
        return;
      }
      const memo = find("memoResult");
      memo.textContent = message;
      memo.hidden = false;
      find("rotateHint").hidden = false;
      displayResult();
    });
    return;
  }

  function makeTable(container, title, rows, grouped) {
    if (rows.length === 0) return;
    const heading = document.createElement("h2");
    heading.textContent = title;
    const table = document.createElement("table");
    table.setAttribute("aria-label", title);
    const header = table.createTHead().insertRow();
    const labels = grouped ? ["年", "種類", "話題"] : ["年", "出来事"];
    for (const label of labels) {
      const cell = document.createElement("th");
      cell.scope = "col";
      cell.textContent = label;
      header.append(cell);
    }
    const body = table.createTBody();
    for (const [year, category, topic] of rows) {
      const row = body.insertRow();
      for (const value of grouped ? [year + "年", category, topic] : [year + "年", topic]) {
        row.insertCell().textContent = value;
      }
    }
    container.append(heading, table);
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const age = input.valueAsNumber;
    if (!Number.isInteger(age) || age < 0 || age > 130) return;
    const year = Number(new Intl.DateTimeFormat("ja-JP", {year:"numeric", timeZone:"Asia/Tokyo"}).formatToParts(new Date()).find(part => part.type === "year").value);
    const start = year - age + 18;
    const end = Math.min(year, year - age + 30);
    const filter = find("topicFilter").value;
    const rows = AGE_TOPICS.filter(([date, , , only]) => date >= start && date <= end && (!only || only === filter));
    const container = find("topicTables");
    container.replaceChildren();
    find("ageSummary").textContent = age < 18
      ? "18歳からの話題を表示するため、対象の年がまだありません。"
      : start + "〜" + end + "年ごろ" + (rows.length ? "の主な話題" : "の登録済みの話題はありません。");
    makeTable(container, "歌手・映画・流行", rows.filter(row => row[1] !== "主な出来事"), true);
    makeTable(container, "主な出来事", rows.filter(row => row[1] === "主な出来事"), false);
    find("ageResult").hidden = false;
    displayResult();
  });
})();
