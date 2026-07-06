const STORAGE_KEY = "vocat.wordbooks.v1";

const homeView = document.getElementById("homeView");
const booksView = document.getElementById("booksView");
const addView = document.getElementById("addView");
const settingsView = document.getElementById("settingsView");
const detailView = document.getElementById("detailView");
const bookList = document.getElementById("bookList");
const booksEmptyState = document.getElementById("booksEmptyState");
const bookTemplate = document.getElementById("bookTemplate");
const bookForm = document.getElementById("bookForm");
const bookNameInput = document.getElementById("bookNameInput");
const bookLanguageInput = document.getElementById("bookLanguageInput");
const detailTitle = document.getElementById("detailTitle");
const detailMeta = document.getElementById("detailMeta");
const detailCount = document.getElementById("detailCount");
const bookMenu = document.getElementById("bookMenu");

const viewMap = {
  home: homeView,
  books: booksView,
  add: addView,
  settings: settingsView,
  detail: detailView,
};

let books = loadBooks();
let activeView = "home";
let selectedBookId = null;
let menuTargetId = null;
let menuTargetButton = null;
let editingBookId = null;

function loadBooks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveBooks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
}

function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
}

function setActiveView(viewName) {
  activeView = viewName;
  for (const [name, node] of Object.entries(viewMap)) {
    node.classList.toggle("hidden", name !== viewName);
  }
  closeBookMenu();
}

function openHome() {
  selectedBookId = null;
  setActiveView("home");
}

function openBooks() {
  renderBooks();
  setActiveView("books");
}

function openAdd() {
  editingBookId = null;
  bookForm.reset();
  bookForm.querySelector("button[type='submit']").textContent = "저장";
  setActiveView("add");
  bookNameInput.focus();
}

function openSettings() {
  setActiveView("settings");
}

function openBookDetail(id) {
  const book = books.find((item) => item.id === id);
  if (!book) return;
  selectedBookId = id;
  detailTitle.textContent = book.name;
  detailMeta.textContent = book.language;
  detailCount.textContent = String(book.words?.length ?? 0);
  setActiveView("detail");
}

function renderBooks() {
  bookList.innerHTML = "";

  if (books.length === 0) {
    booksEmptyState.classList.remove("hidden");
    return;
  }

  booksEmptyState.classList.add("hidden");

  for (const book of books) {
    const item = bookTemplate.content.firstElementChild.cloneNode(true);
    item.dataset.id = book.id;
    item.querySelector(".book-name").textContent = book.name;
    item.querySelector(".book-language").textContent = book.language;
    item.querySelector(".book-count").textContent = `${book.words?.length ?? 0}개`;

    item.querySelector(".book-main").addEventListener("click", () => openBookDetail(book.id));
    item.querySelector(".more-button").addEventListener("click", (event) => {
      event.stopPropagation();
      toggleBookMenu(book.id, event.currentTarget);
    });

    bookList.appendChild(item);
  }
}

function toggleBookMenu(bookId, button) {
  const isOpen = !bookMenu.classList.contains("hidden") && menuTargetId === bookId;

  if (isOpen) {
    closeBookMenu();
    return;
  }

  menuTargetId = bookId;
  menuTargetButton = button;
  bookMenu.classList.remove("hidden");

  requestAnimationFrame(() => {
    if (!menuTargetButton) return;
    const rect = menuTargetButton.getBoundingClientRect();
    const menuWidth = bookMenu.offsetWidth;
    const left = Math.max(12, Math.min(window.innerWidth - menuWidth - 12, rect.right - menuWidth));
    const top = Math.min(window.innerHeight - 12, rect.bottom + 8);
    bookMenu.style.left = `${left}px`;
    bookMenu.style.top = `${top}px`;
  });
}

function closeBookMenu() {
  bookMenu.classList.add("hidden");
  menuTargetId = null;
  menuTargetButton = null;
}

function createBook(name, language) {
  books.unshift({
    id: uid(),
    name,
    language,
    words: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  saveBooks();
}

function updateBook(id, nextName, nextLanguage) {
  books = books.map((book) =>
    book.id === id
      ? {
          ...book,
          name: nextName,
          language: nextLanguage,
          updatedAt: Date.now(),
        }
      : book,
  );
  saveBooks();
}

function removeBook(id) {
  const target = books.find((book) => book.id === id);
  if (!target) return;
  if (!confirm(`"${target.name}" 단어장을 삭제할까요?`)) return;
  books = books.filter((book) => book.id !== id);
  saveBooks();
  renderBooks();
  openBooks();
}

document.querySelectorAll("[data-open-view]").forEach((button) => {
  button.addEventListener("click", () => {
    const view = button.dataset.openView;
    if (view === "books") openBooks();
    if (view === "add") openAdd();
    if (view === "settings") openSettings();
  });
});

document.querySelectorAll("[data-go-home]").forEach((button) => {
  button.addEventListener("click", openHome);
});

document.querySelector("[data-back-to-books]").addEventListener("click", openBooks);

bookForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = bookNameInput.value.trim();
  const language = bookLanguageInput.value.trim();
  if (!name || !language) return;

  if (editingBookId) {
    updateBook(editingBookId, name, language);
    editingBookId = null;
  } else {
    createBook(name, language);
  }

  bookForm.reset();
  renderBooks();
  openBooks();
});

bookMenu.addEventListener("click", (event) => {
  const action = event.target?.dataset?.menuAction;
  if (!action || !menuTargetId) return;

  const targetId = menuTargetId;
  const targetBook = books.find((book) => book.id === targetId);
  if (!targetBook) return;

  if (action === "edit") {
    editingBookId = targetId;
    bookNameInput.value = targetBook.name;
    bookLanguageInput.value = targetBook.language;
    bookForm.querySelector("button[type='submit']").textContent = "수정 저장";
    closeBookMenu();
    setActiveView("add");
    return;
  }

  if (action === "delete") {
    closeBookMenu();
    removeBook(targetId);
  }
});

document.addEventListener("click", (event) => {
  if (!bookMenu.contains(event.target) && !event.target.closest(".more-button")) {
    closeBookMenu();
  }
});

window.addEventListener("scroll", closeBookMenu, { passive: true });
window.addEventListener("resize", closeBookMenu);
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeBookMenu();
    openHome();
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

renderBooks();
