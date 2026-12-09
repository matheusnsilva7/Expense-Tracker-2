const API_URL = "/api/transactions";

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

let transactions = [];
let editingTransactionId = null;

// DOM ELEMENTS

const transactionModal = document.getElementById("transactionModal");
const transactionForm = document.getElementById("transactionForm");

const tableBody = document.getElementById("transactionsTableBody");

const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");
const categoryFilter = document.getElementById("categoryFilter");
const startDateFilter = document.getElementById("startDateFilter");
const endDateFilter = document.getElementById("endDateFilter");

const formMessage = document.getElementById("formMessage");
const saveButton = document.getElementById("saveButton");

// HELPER FUNCTIONS

function formatCurrency(amount) {
  return currencyFormatter.format(amount || 0);
}

function formatDate(dateValue) {
  const date = new Date(dateValue);

  return date.toLocaleDateString("pt-BR");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

function getLocalDate() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// LOAD TRANSACTIONS

async function loadTransactions() {
  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error("Failed to load transactions.");
    }

    const result = await response.json();

    transactions = result.data;

    displayTransactions(transactions);
    updateSummary();
  } catch (error) {
    console.error(error);

    tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="table-message">
                    Unable to load transactions.
                </td>
            </tr>
        `;
  }
}

// DISPLAY TRANSACTIONS

function displayTransactions(data) {
  if (data.length === 0) {
    tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="table-message">
                    No transactions found.
                </td>
            </tr>
        `;

    return;
  }

  tableBody.innerHTML = data
    .map((transaction) => {
      const isIncome = transaction.type === "Income";

      const amountClass = isIncome ? "income-amount" : "expense-amount";

      const badgeClass = isIncome ? "income-badge" : "expense-badge";

      const sign = isIncome ? "+" : "-";

      return `
            <tr>
                <td>${escapeHTML(transaction.title)}</td>

                <td>${escapeHTML(transaction.category)}</td>

                <td>${formatDate(transaction.date)}</td>

                <td>
                    <span class="type-badge ${badgeClass}">
                        ${escapeHTML(transaction.type)}
                    </span>
                </td>

                <td class="amount-column ${amountClass}">
                    ${sign} ${formatCurrency(transaction.amount)}
                </td>

                <td>
                    <div class="action-buttons">

                        <button
                            class="action-button edit-button"
                            data-action="edit"
                            data-id="${escapeHTML(transaction._id)}"
                        >
                            Edit
                        </button>

                        <button
                            class="action-button delete-button"
                            data-action="delete"
                            data-id="${escapeHTML(transaction._id)}"
                        >
                            Delete
                        </button>

                    </div>
                </td>
            </tr>
        `;
    })
    .join("");
}

// UPDATE SUMMARY CARDS

function updateSummary() {
  const totalIncome = transactions
    .filter((transaction) => transaction.type === "Income")
    .reduce((total, transaction) => {
      return total + Number(transaction.amount);
    }, 0);

  const totalExpenses = transactions
    .filter((transaction) => transaction.type === "Expense")
    .reduce((total, transaction) => {
      return total + Number(transaction.amount);
    }, 0);

  document.getElementById("transactionCount").textContent = transactions.length;

  document.getElementById("transactionIncome").textContent =
    formatCurrency(totalIncome);

  document.getElementById("transactionExpenses").textContent =
    formatCurrency(totalExpenses);
}

// OPEN MODAL

function openModal(transaction = null) {
  transactionForm.reset();

  formMessage.textContent = "";
  formMessage.className = "form-message";

  if (transaction) {
    editingTransactionId = transaction._id;

    document.getElementById("modalTitle").textContent = "Edit Transaction";

    document.getElementById("title").value = transaction.title;

    document.getElementById("amount").value = transaction.amount;

    document.getElementById("type").value = transaction.type;

    document.getElementById("category").value = transaction.category;

    document.getElementById("date").value = new Date(transaction.date)
      .toISOString()
      .slice(0, 10);

    saveButton.textContent = "Update Transaction";
  } else {
    editingTransactionId = null;

    document.getElementById("modalTitle").textContent = "Add Transaction";

    document.getElementById("date").value = getLocalDate();

    saveButton.textContent = "Save Transaction";
  }

  transactionModal.classList.add("active");
}

// CLOSE MODAL

function closeModal() {
  transactionModal.classList.remove("active");

  editingTransactionId = null;

  transactionForm.reset();

  formMessage.textContent = "";
  formMessage.className = "form-message";
}

// SAVE TRANSACTION

async function saveTransaction(event) {
  event.preventDefault();

  const transactionData = {
    title: document.getElementById("title").value.trim(),

    amount: Number(document.getElementById("amount").value),

    type: document.getElementById("type").value,

    category: document.getElementById("category").value,

    date: document.getElementById("date").value,
  };

  if (
    !transactionData.title ||
    !Number.isFinite(transactionData.amount) ||
    transactionData.amount <= 0 ||
    !transactionData.category ||
    !transactionData.date ||
    isNaN(new Date(transactionData.date).getTime())
  ) {
    formMessage.textContent = "Please enter valid transaction information.";

    formMessage.className = "form-message error";

    return;
  }

  const url = editingTransactionId
    ? `${API_URL}/${editingTransactionId}`
    : API_URL;

  const method = editingTransactionId ? "PUT" : "POST";

  try {
    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    const response = await fetch(url, {
      method: method,

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(transactionData),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to save transaction.");
    }

    closeModal();

    await loadTransactions();
  } catch (error) {
    formMessage.textContent = error.message;
    formMessage.className = "form-message error";
  } finally {
    saveButton.disabled = false;

    saveButton.textContent = editingTransactionId
      ? "Update Transaction"
      : "Save Transaction";
  }
}

// EDIT TRANSACTION

function editTransaction(id) {
  const transaction = transactions.find((item) => item._id === id);

  if (!transaction) {
    alert("Transaction not found.");
    return;
  }

  openModal(transaction);
}

// DELETE TRANSACTION

async function deleteTransaction(id) {
  const confirmed = confirm(
    "Are you sure you want to delete this transaction?",
  );

  if (!confirmed) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: "DELETE",
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to delete transaction.");
    }

    await loadTransactions();
  } catch (error) {
    alert(error.message);
  }
}

// SEARCH AND FILTER TRANSACTIONS

function filterTransactions() {
  const search = searchInput.value.toLowerCase().trim();

  const selectedType = typeFilter.value;
  const selectedCategory = categoryFilter.value;

  const startDate = startDateFilter.value;
  const endDate = endDateFilter.value;

  if (startDate && endDate && startDate > endDate) {
    tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="table-message">
                    Start date cannot be after end date.
                </td>
            </tr>
        `;

    return;
  }

  const filteredTransactions = transactions.filter((transaction) => {
    const matchesSearch = transaction.title.toLowerCase().includes(search);

    const matchesType = !selectedType || transaction.type === selectedType;

    const matchesCategory =
      !selectedCategory || transaction.category === selectedCategory;

    const transactionDate = new Date(transaction.date)
      .toISOString()
      .slice(0, 10);

    const matchesStartDate = !startDate || transactionDate >= startDate;

    const matchesEndDate = !endDate || transactionDate <= endDate;

    return (
      matchesSearch &&
      matchesType &&
      matchesCategory &&
      matchesStartDate &&
      matchesEndDate
    );
  });

  displayTransactions(filteredTransactions);
}

// CLEAR FILTERS

function clearFilters() {
  searchInput.value = "";
  typeFilter.value = "";
  categoryFilter.value = "";
  startDateFilter.value = "";
  endDateFilter.value = "";

  displayTransactions(transactions);
}

// EVENT LISTENERS

document
  .getElementById("addTransactionButton")
  .addEventListener("click", () => openModal());

document
  .getElementById("closeModalButton")
  .addEventListener("click", closeModal);

document
  .getElementById("cancelModalButton")
  .addEventListener("click", closeModal);

transactionForm.addEventListener("submit", saveTransaction);

transactionModal.addEventListener("click", (event) => {
  if (event.target === transactionModal) {
    closeModal();
  }
});

tableBody.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");

  if (!button) {
    return;
  }

  const id = button.dataset.id;

  if (button.dataset.action === "edit") {
    editTransaction(id);
  }

  if (button.dataset.action === "delete") {
    deleteTransaction(id);
  }
});

searchInput.addEventListener("input", filterTransactions);

typeFilter.addEventListener("change", filterTransactions);

categoryFilter.addEventListener("change", filterTransactions);

startDateFilter.addEventListener("change", filterTransactions);

endDateFilter.addEventListener("change", filterTransactions);

document
  .getElementById("clearFiltersButton")
  .addEventListener("click", clearFilters);

// INITIALIZE PAGE

document.addEventListener("DOMContentLoaded", () => {
  loadTransactions();
});
