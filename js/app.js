const PAGE_SIZE = 20;
let allBooks = [], filteredBooks = [], visibleCount = 0;
let activePublisher = null;
const $ = id => document.getElementById(id);
const grid = $("book-grid"), searchInput = $("search-input"), typeFilter = $("type-filter"),
  sortFilter = $("sort-filter"), resultsLabel = $("results-label"), totalCount = $("total-count"),
  emptyState = $("empty-state"), bookEnd = $("book-end"), dialog = $("book-dialog"),
  dialogContent = $("dialog-content");

function clean(v) { return String(v ?? "").trim(); }
function splitTypes(v) { return clean(v).split(",").map(x => x.trim()).filter(Boolean); }
function escapeHTML(v) { return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function numberFromInfo(v) { const m = clean(v).match(/(\d+)/); return m ? Number(m[1]) : Number.MAX_SAFE_INTEGER; }

function coverMarkup(book) {
  const original = clean(book.src);
  const title = escapeHTML(book.title || "কমিক্স");
  const info = escapeHTML(book.info || "বাংলা কমিক্স");
  const fallback = `<div class="cover-placeholder"><span class="placeholder-icon">▤</span><strong>${title}</strong><small>${info}</small></div>`;
  if (!original) return fallback;
  const src = original.replace(/^\.\.\/images\//, "images/");
  return `<img src="${escapeHTML(src)}" alt="${title}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">${fallback.replace('class="cover-placeholder"', 'class="cover-placeholder" style="display:none"')}`;
}
function renderCard(book) {
  const label = splitTypes(book.type)[0] || "অন্যান্য";
  return `<article class="book-card" tabindex="0" role="button" aria-label="${escapeHTML(book.title)} বিস্তারিত দেখুন" data-index="${allBooks.indexOf(book)}">
    <div class="cover-wrap">${coverMarkup(book)}${clean(book.info) ? `<span class="book-number">${escapeHTML(book.info)}</span>` : ""}</div>
    <div class="book-info"><h3 class="book-title">${escapeHTML(book.title)}</h3><div class="book-meta"><span class="series-tag">${escapeHTML(label)}</span><span>${escapeHTML(book.info || "—")}</span></div></div></article>`;
}
function update() {
  const term = clean(searchInput.value).toLocaleLowerCase(), selected = typeFilter.value;
  filteredBooks = allBooks.filter(book => {
    const text = [book.title, book.info, book.type, book.story].map(clean).join(" ").toLocaleLowerCase();
    return (!term || text.includes(term)) && (!selected || splitTypes(book.type).includes(selected));
  });
  if (sortFilter.value === "title") filteredBooks.sort((a,b) => clean(a.title).localeCompare(clean(b.title), "bn"));
  if (sortFilter.value === "number") filteredBooks.sort((a,b) => numberFromInfo(a.info) - numberFromInfo(b.info));
  visibleCount = 0;
  grid.replaceChildren();
  resultsLabel.textContent = `${filteredBooks.length.toLocaleString("bn-BD")}টি বই পাওয়া গেছে`;
  totalCount.textContent = allBooks.length.toLocaleString("bn-BD");
  emptyState.hidden = filteredBooks.length > 0;
  appendBooks();
}

let pendingCheck = false;
function checkBookEnd() {
  if (pendingCheck || visibleCount >= filteredBooks.length) return;
  pendingCheck = true;
  requestAnimationFrame(() => {
    pendingCheck = false;
    if (visibleCount < filteredBooks.length && bookEnd.getBoundingClientRect().top <= window.innerHeight + 160) {
      appendBooks();
    }
  });
}

function appendBooks() {
  const next = Math.min(visibleCount + PAGE_SIZE, filteredBooks.length);
  if (next > visibleCount) {
    grid.insertAdjacentHTML("beforeend", filteredBooks.slice(visibleCount, next).map(renderCard).join(""));
    visibleCount = next;
  }
  bookEnd.hidden = visibleCount >= filteredBooks.length;
  checkBookEnd();
}

window.addEventListener("scroll", checkBookEnd, { passive: true });
window.addEventListener("resize", checkBookEnd);
function openBook(index) {
  const book = allBooks[index]; if (!book) return;
  const stories = clean(book.story).split(",").map(x => x.trim()).filter(Boolean);
  dialogContent.innerHTML = `<div class="dialog-layout"><div class="dialog-cover">${coverMarkup(book)}</div><div class="dialog-details">
    <div class="dialog-kicker">বাংলা কমিক্স সংগ্রহ</div><h2>${escapeHTML(book.title)}</h2><div class="detail-number">${escapeHTML(book.info || "সংখ্যা উল্লেখ নেই")}</div>
    <div class="detail-label">সিরিজ / চরিত্র</div><div class="dialog-type">${escapeHTML(splitTypes(book.type).join(" · ") || "উল্লেখ নেই")}</div>
    <div class="detail-label">এই বইয়ের গল্প</div>${stories.length ? `<div class="story-list">${stories.map(s => `<span class="story-chip">${escapeHTML(s)}</span>`).join("")}</div>` : `<p class="no-story">এই বইয়ের গল্পের তালিকা এখনও যোগ করা হয়নি।</p>`}
    </div></div>`;
  dialog.showModal();
}
grid.addEventListener("click", e => { const card = e.target.closest(".book-card"); if (card) openBook(Number(card.dataset.index)); });
grid.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { const card=e.target.closest(".book-card"); if(card){e.preventDefault();openBook(Number(card.dataset.index));}}});
$("dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
searchInput.addEventListener("input", update); typeFilter.addEventListener("change", update); sortFilter.addEventListener("change", update);
$("clear-filters").addEventListener("click", () => { searchInput.value="";typeFilter.value="";sortFilter.value="original";update(); });


async function init() {
  try {
    const slug = new URLSearchParams(location.search).get("publisher") || "diamond-comics";
    const publishers = await readCatalogue("publishers.json");
    activePublisher = publishers.find(p => p.slug === slug);
    if (!activePublisher) throw new Error("এই প্রকাশক তালিকায় পাওয়া যায়নি।");
    document.title = `${activePublisher.name} | বাংলা কমিক্স লাইব্রেরি`;
    $("publisher-title").textContent = activePublisher.name;
    $("publisher-subtitle").textContent = `${activePublisher.english} — এই প্রকাশকের কমিক্স সংগ্রহ`;
    const publisherLogo = $("publisher-logo");
    const bannerMark = $("publisher-banner-mark");
    if (activePublisher.logo) {
      publisherLogo.src = activePublisher.logo;
      publisherLogo.alt = `${activePublisher.name} logo`;
      publisherLogo.hidden = false;
      publisherLogo.onerror = () => {
        // Missing logo assets should never leave an empty coloured tile.
        bannerMark.textContent = "▤";
        bannerMark.setAttribute("aria-label", `${activePublisher.name} logo unavailable`);
      };
    } else {
      bannerMark.textContent = "▤";
      bannerMark.setAttribute("aria-label", `${activePublisher.name} logo unavailable`);
    }
    const data = await readCatalogue(activePublisher.file);
    if (!Array.isArray(data)) throw new Error("JSON ফাইলের মূল কাঠামো একটি array হতে হবে।");
    allBooks = data;
    const types = [...new Set(data.flatMap(b => splitTypes(b.type)))].sort((a,b) => a.localeCompare(b, "bn"));
    types.forEach(type => { const option=document.createElement("option");option.value=type;option.textContent=type;typeFilter.appendChild(option); });
    if (!allBooks.length) {
      resultsLabel.textContent = "এই প্রকাশকের জন্য এখনও কোনও বই যোগ করা হয়নি";
      emptyState.hidden = false;
      emptyState.querySelector("h3").textContent = "সংগ্রহ শীঘ্রই আসছে";
      emptyState.querySelector("p").textContent = ``;
      totalCount.textContent = "০";
      bookEnd.hidden = true;
      return;
    }
    update();
  } catch (error) {
    $("load-error").hidden = false;
    $("load-error").textContent = error.message;
    resultsLabel.textContent = "ডেটা লোডে সমস্যা";
    emptyState.hidden = true;
    bookEnd.hidden = true;
  }
}
init();