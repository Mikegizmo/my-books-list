/* ============================================================
   API WRAPPER (Modify base URL if needed)
============================================================ */
const API_BASE = "/api/books";

async function apiGet(path = "") {
  const res = await fetch(API_BASE + path);
  return res.json();
}

async function apiPost(body) {
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  return res.json();
}

async function apiPut(id, body) {
  const res = await fetch(`${API_BASE}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  return res.json();
}

async function apiDelete(id) {
  const res = await fetch(`${API_BASE}/${id}`, { method: "DELETE" });
  return res.json();
}

/* ============================================================
   DOM ELEMENTS
============================================================ */
const bookList = document.getElementById("bookList");
const searchInput = document.getElementById("searchInput");
const yearSelect = document.getElementById("yearSelect");

const addBookBtn = document.getElementById("addBookBtn");
const bookModal = document.getElementById("bookModal");
const deleteModal = document.getElementById("deleteModal");

const modalTitle = document.getElementById("modalTitle");
const saveBookBtn = document.getElementById("saveBookBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");

const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");

const titleInput = document.getElementById("bookTitle");
const authorInput = document.getElementById("bookAuthor");
const monthInput = document.getElementById("bookMonth");
const ratingInput = document.getElementById("bookRating");
const notesInput = document.getElementById("bookNotes");

const darkModeToggle = document.getElementById("darkModeToggle");

/* ============================================================
   STATE
============================================================ */
let books = [];          // all books for year
let filteredBooks = [];  // search results
let editingBookId = null;
let deleteBookId = null;

/* ============================================================
   INITIAL LOAD
============================================================ */
loadDarkMode();
initialize();

async function initialize() {
  await loadYears();
  await loadBooksForSelectedYear();
}

/* ============================================================
   LOAD YEARS DROPDOWN
============================================================ */
async function loadYears() {
  const allBooks = await apiGet();
  const years = [...new Set(allBooks.map(b => b.year_read))].sort((a,b) => b - a);

  const thisYear = new Date().getFullYear();

  yearSelect.innerHTML = years
    .map(y => `<option value="${y}" ${y === thisYear ? "selected" : ""}>${y}</option>`)
    .join("");
}

/* ============================================================
   LOAD BOOKS FOR CURRENT YEAR
============================================================ */
async function loadBooksForSelectedYear() {
  const year = yearSelect.value;
  books = await apiGet(`?year=${year}`);
  filteredBooks = books;
  renderBooks();
}

/* ============================================================
   RENDER BOOK CARDS
============================================================ */
function renderBooks() {
  bookList.innerHTML = "";

  if (filteredBooks.length === 0) {
    bookList.innerHTML = `<p style="opacity:.6;padding-top:20px;">No books found.</p>`;
    return;
  }

  filteredBooks.forEach(book => {
    const card = document.createElement("div");
    card.className = "book-card";

    card.innerHTML = `
      <div class="book-title">${book.title}</div>
      <div class="book-author">by ${book.author}</div>
      <div class="book-meta">
        ${monthName(book.month_read)} 
        ${book.rating ? " • " + "★".repeat(book.rating) : ""}
      </div>

      ${book.notes ? `
        <div class="book-notes" style="margin-top:10px; opacity:.7;">
          ${book.notes}
        </div>
      ` : ""}

      <div class="card-actions">
        <span class="card-icon edit-btn" data-id="${book.id}">✏️</span>
        <span class="card-icon delete-btn" data-id="${book.id}">🗑️</span>
      </div>
    `;

    bookList.appendChild(card);
  });

  hookCardActionButtons();
}

/* Month helper */
function monthName(m) {
  return [
    "", "January","February","March","April","May","June",
    "July","August","September","October","November","December"
  ][m];
}

/* ============================================================
   HOOK CARD BUTTONS
============================================================ */
function hookCardActionButtons() {
  document.querySelectorAll(".edit-btn").forEach(btn => {
    btn.addEventListener("click", () => openEditModal(btn.dataset.id));
  });

  document.querySelectorAll(".delete-btn").forEach(btn => {
    btn.addEventListener("click", () => openDeleteModal(btn.dataset.id));
  });
}

/* ============================================================
   SEARCH (LIVE)
============================================================ */
searchInput.addEventListener("input", () => {
  const q = searchInput.value.toLowerCase().trim();
  filteredBooks = books.filter(b =>
    b.title.toLowerCase().includes(q) ||
    b.author.toLowerCase().includes(q)
  );
  renderBooks();
});

/* ============================================================
   YEAR FILTER
============================================================ */
yearSelect.addEventListener("change", loadBooksForSelectedYear);

/* ============================================================
   MODAL HANDLING
============================================================ */
addBookBtn.addEventListener("click", openAddModal);
cancelModalBtn.addEventListener("click", closeBookModal);

function openAddModal() {
  editingBookId = null;
  modalTitle.textContent = "Add Book";
  clearModalInputs();
  bookModal.classList.remove("hidden");
}

function openEditModal(id) {
  editingBookId = id;
  modalTitle.textContent = "Edit Book";

  const book = books.find(b => b.id === id);

  titleInput.value = book.title;
  authorInput.value = book.author;
  monthInput.value = book.month_read;
  ratingInput.value = book.rating || "";
  notesInput.value = book.notes || "";

  bookModal.classList.remove("hidden");
}

function closeBookModal() {
  bookModal.classList.add("hidden");
}

function clearModalInputs() {
  titleInput.value = "";
  authorInput.value = "";
  monthInput.value = "";
  ratingInput.value = "";
  notesInput.value = "";
}

/* ============================================================
   SAVE BOOK (ADD OR EDIT)
============================================================ */
saveBookBtn.addEventListener("click", async () => {
  const title = titleInput.value.trim();
  const author = authorInput.value.trim();
  const month = parseInt(monthInput.value);
  const rating = ratingInput.value ? parseInt(ratingInput.value) : null;
  const notes = notesInput.value.trim();

  if (!title || !author || !month) {
    alert("Title, author, and month are required.");
    return;
  }

  const payload = {
    title,
    author,
    month_read: month,
    year_read: yearSelect.value,
    rating,
    notes
  };

  if (editingBookId) {
    await apiPut(editingBookId, payload);
  } else {
    await apiPost(payload);
  }

  closeBookModal();
  await loadBooksForSelectedYear();
});

/* ============================================================
   DELETE BOOK
============================================================ */
function openDeleteModal(id) {
  deleteBookId = id;
  deleteModal.classList.remove("hidden");
}

cancelDeleteBtn.addEventListener("click", () => {
  deleteModal.classList.add("hidden");
});

confirmDeleteBtn.addEventListener("click", async () => {
  if (deleteBookId) {
    await apiDelete(deleteBookId);
  }
  deleteModal.classList.add("hidden");
  await loadBooksForSelectedYear();
});

/* ============================================================
   DARK MODE
============================================================ */
darkModeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("darkMode", document.body.classList.contains("dark"));
});

function loadDarkMode() {
  if (localStorage.getItem("darkMode") === "true") {
    document.body.classList.add("dark");
  }
}
