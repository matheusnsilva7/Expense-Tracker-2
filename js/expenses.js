let expenses = getExpenses();

// Icons for each category
const CATEGORY_ICONS = {
  Food: "🍜",
  Transport: "🚗",
  Shopping: "🛍️",
  Bills: "🧾",
  Entertainment: "🎬",
  Health: "💊",
  Education: "📚",
  Other: "📌"
};

// Add a new expense
function addExpense(expenseData) {
  const expense = {
    id: crypto.randomUUID(),
    ...expenseData
  };

  expenses.push(expense);

  return saveExpenses(expenses);
}

// Update an existing expense
function updateExpense(id, updatedData) {
  expenses = expenses.map(expense =>
    expense.id === id
      ? { ...expense, ...updatedData }
      : expense
  );

  return saveExpenses(expenses);
}

// Delete an expense
function deleteExpense(id) {
  expenses = expenses.filter(
    expense => expense.id !== id
  );

  return saveExpenses(expenses);
}

// Sort expenses
function getSortedExpenses(list = expenses, sort = "newest") {
  const copy = [...list];

  if (sort === "newest") {
    return copy.sort((a, b) =>
      b.date.localeCompare(a.date)
    );
  }

  if (sort === "oldest") {
    return copy.sort((a, b) =>
      a.date.localeCompare(b.date)
    );
  }

  if (sort === "highest") {
    return copy.sort((a, b) =>
      Number(b.amount) - Number(a.amount)
    );
  }

  if (sort === "lowest") {
    return copy.sort((a, b) =>
      Number(a.amount) - Number(b.amount)
    );
  }

  return copy;
}
