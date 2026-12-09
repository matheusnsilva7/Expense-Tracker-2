
const API_URL = "/api/budgets";

let budgets = [];
let editingBudgetId = null;

const budgetsContainer = document.getElementById("budgetsContainer");
const budgetModal = document.getElementById("budgetModal");
const budgetForm = document.getElementById("budgetForm");
const budgetMonth = document.getElementById("budgetMonth");
const budgetFormMonth = document.getElementById("budgetFormMonth");
const budgetCategory = document.getElementById("budgetCategory");
const budgetLimit = document.getElementById("budgetLimit");
const budgetFormMessage = document.getElementById("budgetFormMessage");
const saveBudgetButton = document.getElementById("saveBudgetButton");

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
});

function formatCurrency(value) {
    return currencyFormatter.format(value || 0);
}

function getCurrentMonth() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");

    return `${year}-${month}`;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

// LOAD BUDGETS

async function loadBudgets() {
    try {
        const selectedMonth = budgetMonth.value;

        budgetsContainer.innerHTML =
            '<p class="empty-message">Loading budgets...</p>';

        const response = await fetch(
            `${API_URL}?month=${encodeURIComponent(selectedMonth)}`
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Could not load budgets.");
        }

        budgets = result.data;

        displayBudgets();
        displayBudgetSummary();

    } catch (error) {
        console.error("Error loading budgets:", error);

        budgetsContainer.innerHTML =
            '<p class="empty-message">Could not load budgets. Please try again.</p>';
    }
}

// DISPLAY SUMMARY

function displayBudgetSummary() {
    const totalBudget = budgets.reduce(
        (sum, budget) => sum + Number(budget.limit || 0),
        0
    );

    const totalSpent = budgets.reduce(
        (sum, budget) => sum + Number(budget.spent || 0),
        0
    );

    const totalRemaining = totalBudget - totalSpent;

    document.getElementById("totalBudget").textContent =
        formatCurrency(totalBudget);

    document.getElementById("totalSpent").textContent =
        formatCurrency(totalSpent);

    document.getElementById("totalRemaining").textContent =
        formatCurrency(totalRemaining);
}

// DISPLAY BUDGET CARDS

function displayBudgets() {
    if (budgets.length === 0) {
        budgetsContainer.innerHTML = `
            <p class="empty-message">
                No budgets found for this month. Add your first budget to get started.
            </p>
        `;
        return;
    }

    budgetsContainer.innerHTML = budgets.map(budget => {
        const limit = Number(budget.limit || 0);
        const spent = Number(budget.spent || 0);
        const remaining = Number(budget.remaining ?? limit - spent);
        const percentage = Number(budget.percentage || 0);

        const status = budget.status || "Normal";

        let statusClass = "normal";
        let progressClass = "";

        if (status === "Warning") {
            statusClass = "warning";
            progressClass = "warning";
        } else if (status === "Exceeded") {
            statusClass = "exceeded";
            progressClass = "exceeded";
        }

        const safePercentage = Math.max(0, Math.min(percentage, 100));

        return `
            <article class="budget-card">

                <div class="budget-card-header">
                    <div>
                        <h3>${escapeHTML(budget.category)}</h3>
                        <p>${percentage.toFixed(1)}% of budget used</p>
                    </div>

                    <span class="budget-status ${statusClass}">
                        ${escapeHTML(status)}
                    </span>
                </div>

                <div class="budget-amounts">
                    <span>Spent: <strong>${formatCurrency(spent)}</strong></span>
                    <span>Limit: <strong>${formatCurrency(limit)}</strong></span>
                </div>

                <div class="budget-progress-track">
                    <div
                        class="budget-progress-fill ${progressClass}"
                        style="width: ${safePercentage}%"
                    ></div>
                </div>

                <div class="budget-card-footer">

                    <div class="budget-remaining">
                        Remaining
                        <strong>${formatCurrency(remaining)}</strong>
                    </div>

                    <div class="budget-actions">
                        <button
                            class="action-button edit-button"
                            data-action="edit"
                            data-id="${budget._id}"
                        >
                            Edit
                        </button>

                        <button
                            class="action-button delete-button"
                            data-action="delete"
                            data-id="${budget._id}"
                        >
                            Delete
                        </button>
                    </div>

                </div>

            </article>
        `;
    }).join("");
}

// OPEN AND CLOSE MODAL

function openBudgetModal(budget = null) {
    budgetForm.reset();
    budgetFormMessage.textContent = "";
    budgetFormMessage.className = "form-message";

    editingBudgetId = budget ? budget._id : null;

    document.getElementById("budgetModalTitle").textContent =
        budget ? "Edit Budget" : "Add Budget";

    saveBudgetButton.textContent =
        budget ? "Update Budget" : "Save Budget";

    if (budget) {
        budgetCategory.value = budget.category;
        budgetCategory.disabled = true;
        budgetLimit.value = budget.limit;
        budgetFormMonth.value = budget.month;
    } else {
        budgetCategory.disabled = false;
        budgetFormMonth.value = budgetMonth.value;
    }

    budgetModal.classList.add("active");
}

function closeBudgetModal() {
    budgetModal.classList.remove("active");
    budgetForm.reset();
    budgetCategory.disabled = false;
    editingBudgetId = null;
}

// SAVE BUDGET

async function saveBudget(event) {
    event.preventDefault();

    const budgetData = {
        category: budgetCategory.value,
        limit: Number(budgetLimit.value),
        month: budgetFormMonth.value
    };

    if (!budgetData.category || !budgetData.month || budgetData.limit <= 0) {
        budgetFormMessage.textContent =
            "Please enter a category, month, and valid budget limit.";

        budgetFormMessage.className = "form-message error";
        return;
    }

    const isEditing = Boolean(editingBudgetId);

    const url = isEditing
        ? `${API_URL}/${editingBudgetId}`
        : API_URL;

    const method = isEditing ? "PUT" : "POST";

    try {
        saveBudgetButton.disabled = true;
        saveBudgetButton.textContent = "Saving...";

        const response = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(budgetData)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Could not save budget.");
        }

        const selectedMonth = budgetMonth.value;

        closeBudgetModal();

        if (selectedMonth !== budgetData.month) {
            budgetMonth.value = budgetData.month;
        }

        await loadBudgets();

    } catch (error) {
        budgetFormMessage.textContent = error.message;
        budgetFormMessage.className = "form-message error";

    } finally {
        saveBudgetButton.disabled = false;
        saveBudgetButton.textContent = isEditing
            ? "Update Budget"
            : "Save Budget";
    }
}

// EDIT AND DELETE BUDGETS

async function deleteBudget(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this budget?"
    );

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Could not delete budget.");
        }

        await loadBudgets();

    } catch (error) {
        alert(error.message);
    }
}

budgetsContainer.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const id = button.dataset.id;
    const action = button.dataset.action;

    const budget = budgets.find(item => item._id === id);

    if (action === "edit" && budget) {
        openBudgetModal(budget);
    }

    if (action === "delete") {
        deleteBudget(id);
    }
});

// EVENT LISTENERS

document.getElementById("addBudgetButton").addEventListener("click", () => {
    openBudgetModal();
});

document.getElementById("closeBudgetModal").addEventListener("click", closeBudgetModal);

document.getElementById("cancelBudgetButton").addEventListener("click", closeBudgetModal);

budgetForm.addEventListener("submit", saveBudget);

budgetMonth.addEventListener("change", loadBudgets);

budgetModal.addEventListener("click", event => {
    if (event.target === budgetModal) {
        closeBudgetModal();
    }
});

// INITIALIZE PAGE

budgetMonth.value = getCurrentMonth();
loadBudgets();
