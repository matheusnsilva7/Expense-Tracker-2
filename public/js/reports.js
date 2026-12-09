const API_URL = "/api/reports";

let categoryChart = null;
let monthlyChart = null;

// Format numbers as Brazilian currency (R$).
const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

// Convert a number into Brazilian currency format.
function formatCurrency(value) {
  return currencyFormatter.format(value || 0);
}

// Fetch report data from the backend API.
async function loadReports() {
  try {
    const response = await fetch(API_URL);
    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Could not load reports.");
    }

    const data = result.data;

    displaySummary(data);
    createCategoryChart(data.expensesByCategory);
    createMonthlyChart(data.monthlySummary);
  } catch (error) {
    console.error("Error loading reports:", error);

    document
      .querySelector(".main-content")
      .insertAdjacentHTML(
        "beforeend",
        `<p class="report-error">Could not load reports. Please check your connection and try again.</p>`,
      );
  }
}

// Display the total income, expenses, and balance on the page.
function displaySummary(data) {
  document.getElementById("reportIncome").textContent = formatCurrency(
    data.income,
  );

  document.getElementById("reportExpenses").textContent = formatCurrency(
    data.expenses,
  );

  document.getElementById("reportBalance").textContent = formatCurrency(
    data.balance,
  );

  document.getElementById("yearIncome").textContent = formatCurrency(
    data.income,
  );

  document.getElementById("yearExpenses").textContent = formatCurrency(
    data.expenses,
  );

  document.getElementById("yearBalance").textContent = formatCurrency(
    data.balance,
  );

  data.balance > 0
    ? document.getElementById("yearBalance").classList.add("income-amount")
    : document.getElementById("yearBalance").classList.add("expense-amount");
}

// Create a doughnut chart showing expenses by category.
function createCategoryChart(categories) {
  const canvas = document.getElementById("categoryChart");

  if (categoryChart) {
    categoryChart.destroy();
  }

  const labels = categories.map((item) => item._id);
  const values = categories.map((item) => item.total);

  if (labels.length === 0) {
    canvas.parentElement.innerHTML =
      '<p class="empty-message">No expense data available yet.</p>';
    return;
  }

  categoryChart = new Chart(canvas, {
    type: "doughnut",
    data: {
      labels: labels,
      datasets: [
        {
          data: values,
          backgroundColor: [
            "#6558e8",
            "#35b7a1",
            "#f0a35e",
            "#e46c5e",
            "#6c9ce8",
            "#b17bd5",
            "#e5c45c",
            "#8992a5",
          ],
          borderWidth: 2,
          borderColor: "#ffffff",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              return context.label + ": " + formatCurrency(context.raw);
            },
          },
        },
      },
    },
  });
}

// Create a bar chart comparing monthly income and expenses.
function createMonthlyChart(monthlySummary) {
  const canvas = document.getElementById("monthlyChart");

  if (monthlyChart) {
    monthlyChart.destroy();
  }

  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const incomeByMonth = Array(12).fill(0);
  const expensesByMonth = Array(12).fill(0);

  monthlySummary.forEach((item) => {
    const monthIndex = item._id.month - 1;

    if (monthIndex < 0 || monthIndex > 11) {
      return;
    }

    if (item._id.type === "Income") {
      incomeByMonth[monthIndex] = item.total;
    }

    if (item._id.type === "Expense") {
      expensesByMonth[monthIndex] = item.total;
    }
  });

  monthlyChart = new Chart(canvas, {
    type: "bar",
    data: {
      labels: monthNames,
      datasets: [
        {
          label: "Income",
          data: incomeByMonth,
          backgroundColor: "#35b7a1",
          borderRadius: 5,
        },
        {
          label: "Expenses",
          data: expensesByMonth,
          backgroundColor: "#e46c5e",
          borderRadius: 5,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              return context.dataset.label + ": " + formatCurrency(context.raw);
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function (value) {
              return formatCurrency(value);
            },
          },
        },
      },
    },
  });
}

loadReports();
