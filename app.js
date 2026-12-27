"use strict";

const storageKeys = {
  favorites: "chytalnia-ai:favorites",
  theme: "chytalnia-ai:theme",
};

const root = document.documentElement;
const groups = [...document.querySelectorAll(".blog-group")];
const catalog = document.querySelector(".catalog");
const title = document.querySelector(".catalog-heading");
const count = document.querySelector(".catalog-count");
const filters = document.querySelector(".filters");
const filterButtons = [...filters.querySelectorAll("[data-filter]")];
const searchField = document.querySelector(".search-field");
const search = document.querySelector("#blog-search");
const favoritesButton = document.querySelector(".favorites-button");
const favoriteCount = document.querySelector(".favorite-count");
const themeButton = document.querySelector(".theme-button");
const themeIcon = themeButton.querySelector("use");
const themeColor = document.querySelector('meta[name="theme-color"]');
const themePreference = window.matchMedia("(prefers-color-scheme: dark)");
const status = document.querySelector("#result-status");
const emptyState = document.querySelector(".empty-state");
const emptyMessage = emptyState.querySelector("p");
const emptyButton = emptyState.querySelector("button");
const notice = document.querySelector(".notice");

function loadPreference(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function savePreference(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    notice.hidden = false;
    notice.textContent = "Браузер зараз не може запам’ятати зміни після закриття сторінки.";
  }
}

function normalizeSearch(text) {
  return text.toLocaleLowerCase("uk").normalize("NFKC").replace(/[’‘ʼ`]/g, "'");
}

const cards = [...catalog.querySelectorAll(".blog")].map((card) => ({
  element: card,
  group: card.closest(".blog-group"),
  id: card.dataset.blog,
  text: normalizeSearch(card.textContent),
  pin: card.querySelector(".pin-button"),
}));

const knownIds = new Set(cards.map((card) => card.id));
const storedFavorites = loadPreference(storageKeys.favorites, []);
const favoriteIds = new Set(
  Array.isArray(storedFavorites) ? storedFavorites.filter((id) => knownIds.has(id)) : [],
);

let showingFavorites = false;
let category = "all";

function renderCatalog() {
  const terms = normalizeSearch(search.value).trim().split(/\s+/).filter(Boolean);
  const visibleByGroup = new Map(groups.map((group) => [group, 0]));

  for (const card of cards) {
    const favorite = favoriteIds.has(card.id);
    const matchesCategory = category === "all" || card.group.dataset.category === category;
    const matchesSearch = terms.every((term) => card.text.includes(term));
    const visible = matchesCategory && matchesSearch && (!showingFavorites || favorite);
    card.element.hidden = !visible;
    card.pin.setAttribute("aria-pressed", String(favorite));
    if (visible) visibleByGroup.set(card.group, visibleByGroup.get(card.group) + 1);
  }

  let visibleCount = 0;
  for (const [group, groupCount] of visibleByGroup) {
    group.hidden = groupCount === 0;
    group.querySelector(".group-count").textContent = String(groupCount);
    visibleCount += groupCount;
  }

  for (const button of filterButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === category));
  }
  title.textContent = showingFavorites ? "Обрані блоги" : "Усі блоги";
  count.textContent = String(visibleCount);
  favoritesButton.setAttribute("aria-pressed", String(showingFavorites));
  favoriteCount.hidden = favoriteIds.size === 0;
  favoriteCount.textContent = String(favoriteIds.size);
  status.textContent = `Показано блогів: ${visibleCount}`;

  emptyState.hidden = visibleCount !== 0;
  const hasNoFavorites = showingFavorites && favoriteIds.size === 0;
  emptyMessage.textContent = hasNoFavorites
    ? "Збережи улюблені блоги кнопкою закладки на картці."
    : "За цим пошуком і фільтрами блогів немає.";
  emptyButton.textContent = hasNoFavorites ? "Відкрити каталог" : "Скинути фільтри";
}

function clearFilters() {
  search.value = "";
  category = "all";
}

let theme = loadPreference(storageKeys.theme, null);
if (theme !== "dark" && theme !== "light") theme = null;

function renderTheme() {
  const effectiveTheme = theme ?? (themePreference.matches ? "dark" : "light");
  const dark = effectiveTheme === "dark";
  root.dataset.theme = effectiveTheme;
  themeColor.content = dark ? "#171915" : "#f6f7f1";
  themeIcon.setAttribute("href", dark ? "#sun" : "#moon");
  themeButton.setAttribute("aria-label", dark ? "Увімкнути світлу тему" : "Увімкнути темну тему");
}

themeButton.addEventListener("click", () => {
  theme = root.dataset.theme === "dark" ? "light" : "dark";
  savePreference(storageKeys.theme, theme);
  renderTheme();
});
themePreference.addEventListener("change", renderTheme);

search.addEventListener("input", renderCatalog);
for (const button of filterButtons) {
  button.addEventListener("click", () => {
    category = button.dataset.filter;
    renderCatalog();
  });
}

favoritesButton.addEventListener("click", () => {
  showingFavorites = !showingFavorites;
  clearFilters();
  renderCatalog();
  document.querySelector("#catalog-title").focus();
});

emptyButton.addEventListener("click", () => {
  if (showingFavorites && favoriteIds.size === 0) showingFavorites = false;
  clearFilters();
  renderCatalog();
  search.focus();
});

for (const card of cards) {
  card.pin.addEventListener("click", () => {
    if (favoriteIds.has(card.id)) {
      favoriteIds.delete(card.id);
    } else {
      favoriteIds.add(card.id);
    }
    savePreference(storageKeys.favorites, [...favoriteIds]);
    renderCatalog();
    status.textContent = favoriteIds.has(card.id) ? "Додано в обране." : "Вилучено з обраного.";
    if (card.element.hidden) {
      const nextPin = cards.find((candidate) => !candidate.element.hidden)?.pin;
      (nextPin ?? emptyButton).focus();
    }
  });
  card.pin.hidden = false;
}

renderTheme();
renderCatalog();
for (const control of [filters, searchField, favoritesButton, themeButton]) control.hidden = false;
