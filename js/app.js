const dialog = document.getElementById("expense-dialog");
const form = document.getElementById("expense-form");

let toastTimeout;

// Prevent HTML injection when displaying user input
function escapeHTML(value) {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[character],
  );
}

// Format dates
function formatDate(dateString) {
  return new Date(`${dateString}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Display notification
function showToast(message) {
  const toast = document.getElementById("toast");

  toast.textContent = message;

  toast.classList.add("show");

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

// Navigate between pages
function navigateTo(page) {
  document.querySelectorAll(".page").forEach((section) => {
    section.classList.remove("active");
  });

  document.getElementById(`${page}-page`).classList.add("active");

  document.querySelectorAll(".nav-link").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  document.getElementById("page-label").textContent =
    page === "dashboard" ? "Dashboard" : "Expenses";

  if (page === "dashboard") {
    renderDashboard();
  }

  if (page === "expenses") {
    renderExpenses();
  }
}

// Open add/edit expense modal
function openExpenseDialog(expense = null) {
  form.reset();

  document.getElementById("form-error").textContent = "";

  document.getElementById("expense-id").value = expense?.id || "";

  document.getElementById("dialog-title").textContent = expense
    ? "Edit expense"
    : "Add expense";

  document.getElementById("title-input").value = expense?.title || "";

  document.getElementById("amount-input").value = expense?.amount ?? "";

  document.getElementById("category-input").value = expense?.category || "";

  document.getElementById("date-input").value =
    expense?.date || new Date().toISOString().slice(0, 10);

  document.getElementById("description-input").value =
    expense?.description || "";

  dialog.showModal();
}

// Render expense management table
function renderExpenses() {
  const query = document
    .getElementById("search-input")
    .value.trim()
    .toLowerCase();

  const category = document.getElementById("category-filter").value;

  const sort = document.getElementById("sort-filter").value;

  // Search and filter expenses
  const filtered = getSortedExpenses(
    expenses.filter((expense) => {
      const matchesQuery =
        expense.title.toLowerCase().includes(query) ||
        (expense.description || "").toLowerCase().includes(query);

      const matchesCategory =
        category === "all" || expense.category === category;

      return matchesQuery && matchesCategory;
    }),

    sort,
  );

  const tbody = document.getElementById("expenses-table-body");

  const empty = document.getElementById("expenses-empty");

  // Display expense rows
  tbody.innerHTML = filtered
    .map(
      (expense) => `

    <tr>

      <td>
        <div class="expense-name">

          <span class="category-icon">
            ${CATEGORY_ICONS[expense.category] || "📌"}
          </span>

          ${escapeHTML(expense.title)}

        </div>
      </td>

      <td>
        <span class="category-pill">
          ${escapeHTML(expense.category)}
        </span>
      </td>

      <td>${formatDate(expense.date)}</td>

      <td class="amount">
        ${formatCurrency(expense.amount)}
      </td>

      <td>

        <div class="row-actions">

          <button
            class="icon-button"
            data-action="edit"
            data-id="${expense.id}"
            aria-label="Edit ${escapeHTML(expense.title)}"
          >
            ✎
          </button>

          <button
            class="icon-button delete-button"
            data-action="delete"
            data-id="${expense.id}"
            aria-label="Delete ${escapeHTML(expense.title)}"
          >
            ×
          </button>

        </div>

      </td>

    </tr>

  `,
    )
    .join("");

  // Show empty state
  empty.style.display = filtered.length === 0 ? "block" : "none";

  document.getElementById("table-footer").textContent = `${filtered.length} ${
    filtered.length === 1 ? "expense" : "expenses"
  } shown`;
}

// Update category filter options
function updateCategoryFilter() {
  const select = document.getElementById("category-filter");

  const currentValue = select.value;

  const categories = [
    ...new Set(expenses.map((expense) => expense.category)),
  ].sort();

  select.innerHTML =
    '<option value="all">All categories</option>' +
    categories
      .map(
        (category) => `
      <option value="${escapeHTML(category)}">
        ${escapeHTML(category)}
      </option>
    `,
      )
      .join("");

  select.value = categories.includes(currentValue) ? currentValue : "all";
}

// NAVIGATION EVENTS

document.querySelectorAll(".nav-link").forEach((button) => {
  button.addEventListener("click", () => {
    navigateTo(button.dataset.page);
  });
});

// OPEN EXPENSE MODAL

["dashboard-add-button", "add-expense-button", "empty-add-button"].forEach(
  (id) => {
    document.getElementById(id).addEventListener("click", () => {
      openExpenseDialog();
    });
  },
);

// VIEW ALL TRANSACTIONS

document.getElementById("view-all-button").addEventListener("click", () => {
  navigateTo("expenses");
});

// CLOSE MODAL

document
  .getElementById("close-dialog")
  .addEventListener("click", () => dialog.close());

document
  .getElementById("cancel-dialog")
  .addEventListener("click", () => dialog.close());

// ADD OR UPDATE EXPENSE

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const id = document.getElementById("expense-id").value;

  const amount = Number(document.getElementById("amount-input").value);

  const data = {
    title: document.getElementById("title-input").value.trim(),

    amount,

    category: document.getElementById("category-input").value,

    date: document.getElementById("date-input").value,

    description: document.getElementById("description-input").value.trim(),
  };

  // Validate form
  if (
    !data.title ||
    !data.category ||
    !data.date ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    document.getElementById("form-error").textContent =
      "Please complete all required fields and enter an amount greater than zero.";

    return;
  }

  // Save or update expense
  const saved = id ? updateExpense(id, data) : addExpense(data);

  if (!saved) {
    document.getElementById("form-error").textContent =
      "Could not save. Your browser storage may be full or unavailable.";

    return;
  }

  dialog.close();

  updateCategoryFilter();

  renderExpenses();

  renderDashboard();

  showToast(id ? "Expense updated." : "Expense added.");
});

// EDIT AND DELETE BUTTONS

document
  .getElementById("expenses-table-body")
  .addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const expense = expenses.find((item) => item.id === button.dataset.id);

    if (!expense) return;

    // Edit expense
    if (button.dataset.action === "edit") {
      openExpenseDialog(expense);
    }

    // Delete expense
    if (button.dataset.action === "delete") {
      if (confirm(`Delete "${expense.title}"? This cannot be undone.`)) {
        deleteExpense(expense.id);

        updateCategoryFilter();

        renderExpenses();

        renderDashboard();

        showToast("Expense deleted.");
      }
    }
  });

// SEARCH AND FILTER EVENTS

["search-input", "category-filter", "sort-filter"].forEach((id) => {
  document
    .getElementById(id)
    .addEventListener(
      id === "search-input" ? "input" : "change",
      renderExpenses,
    );
});

// INITIALIZE APPLICATION

document.addEventListener("DOMContentLoaded", () => {
  updateCategoryFilter();

  renderDashboard();

  renderExpenses();
});
