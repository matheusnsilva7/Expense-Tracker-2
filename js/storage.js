const STORAGE_KEY = "spendly-expenses";

// Retrieve expenses from LocalStorage
function getExpenses() {
  try {
    const savedExpenses = localStorage.getItem(STORAGE_KEY);

    return savedExpenses
      ? JSON.parse(savedExpenses)
      : [];

  } catch (error) {
    console.error("Could not read saved expenses:", error);
    return [];
  }
}

// Save expenses to LocalStorage
function saveExpenses(expenses) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(expenses)
    );

    return true;

  } catch (error) {
    console.error("Could not save expenses:", error);
    return false;
  }
}
