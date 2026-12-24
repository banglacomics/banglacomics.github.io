async function initPublishers() {
  const grid = document.getElementById("publisher-grid");
  const search = document.getElementById("publisher-search");
  const empty = document.getElementById("publisher-empty");
  let publishers = [];
  try {
    publishers = await readCatalogue("publishers.json");
    document.getElementById("publisher-count").textContent = publishers.length.toLocaleString("bn-BD");
    function render() {
      const q = search.value.trim().toLocaleLowerCase();
      const filtered = publishers.filter(p => `${p.name} ${p.english} ${p.slug}`.toLocaleLowerCase().includes(q));
      grid.innerHTML = filtered.map((p, i) => `
        <a class="publisher-card" href="publisher.html?publisher=${encodeURIComponent(p.slug)}">
          <span class="publisher-index">${String(i + 1).padStart(2, "0")}</span>
          <span class="publisher-icon">${p.logo ? `<img src="${escapeHTML(p.logo)}" alt="${escapeHTML(p.name)}" loading="lazy" onerror="this.replaceWith(document.createTextNode('▤'))">` : "▤"}</span>
          <span class="publisher-card-copy"><strong>${escapeHTML(p.name)}</strong><small>${escapeHTML(p.english)}</small></span>
          <span class="publisher-arrow">↗</span>
        </a>`).join("");
      empty.hidden = filtered.length > 0;
    }
    function escapeHTML(value) {
      return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    }
    search.addEventListener("input", render);
    render();
  } catch (e) {
    grid.innerHTML = `<div class="error-message">${e.message}</div>`;
  }
}
initPublishers();