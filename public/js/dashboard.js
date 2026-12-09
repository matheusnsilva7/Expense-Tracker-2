const API_URL = "/api";

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

// Store chart instances
let monthlyChart = null;
let overviewChart = null;

// FORMAT FUNCTIONS

function formatCurrency(amount) {
  return currencyFormatter.format(amount || 0);
}

function formatDate(dateValue) {
  const date = new Date(dateValue);

  if (isNaN(date.getTime())) {
    return "Invalid date";
  }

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

// LOAD DASHBOARD DATA

async function loadDashboard() {
  try {
    const [dashboardResponse, transactionsResponse] = await Promise.all([
      fetch(`${API_URL}/dashboard`),
      fetch(`${API_URL}/transactions`),
    ]);

    if (!dashboardResponse.ok) {
      throw new Error("Failed to load dashboard statistics.");
    }

    if (!transactionsResponse.ok) {
      throw new Error("Failed to load transactions.");
    }

    const dashboardResult = await dashboardResponse.json();
    const transactionsResult = await transactionsResponse.json();

    const dashboardData = dashboardResult.data;
    const transactions = transactionsResult.data;

    // Update dashboard sections
    updateSummaryCards(dashboardData);

    displayRecentTransactions(dashboardData.recentTransactions);

    createMonthlyChart(transactions);

    createOverviewChart(dashboardData);
  } catch (error) {
    console.error("Dashboard error:", error);

    document.getElementById("recentTransactions").innerHTML = `
            <tr>
                <td colspan="5" class="table-message">
                    Unable to load dashboard data. Please try again.
                </td>
            </tr>
        `;
  }
}

// UPDATE SUMMARY CARDS

function updateSummaryCards(data) {
  document.getElementById("totalIncome").textContent = formatCurrency(
    data.income,
  );

  document.getElementById("totalExpenses").textContent = formatCurrency(
    data.expenses,
  );

  document.getElementById("currentBalance").textContent = formatCurrency(
    data.balance,
  );

  document.getElementById("monthlyExpenses").textContent = formatCurrency(
    data.monthlyExpenses,
  );
}

// DISPLAY RECENT TRANSACTIONS

function displayRecentTransactions(transactions) {
  const tableBody = document.getElementById("recentTransactions");

  if (!transactions || transactions.length === 0) {
    tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="table-message">
                    No transactions recorded yet.
                </td>
            </tr>
        `;

    return;
  }

  tableBody.innerHTML = transactions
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
            </tr>
        `;
    })
    .join("");
}

// CREATE MONTHLY SPENDING CHART

function createMonthlyChart(transactions) {
  const canvas = document.getElementById("monthlyChart");

  const labels = [];
  const monthlyTotals = [];

  const today = new Date();

  // Generate the last six months
  for (let i = 5; i >= 0; i--) {
    const monthDate = new Date(today.getFullYear(), today.getMonth() - i, 1);

    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();

    labels.push(
      monthDate.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      }),
    );

    const monthlyTotal = transactions
      .filter((transaction) => {
        const transactionDate = new Date(transaction.date);

        return (
          transaction.type === "Expense" &&
          transactionDate.getFullYear() === year &&
          transactionDate.getMonth() === month
        );
      })
      .reduce((total, transaction) => {
        return total + Number(transaction.amount);
      }, 0);

    monthlyTotals.push(monthlyTotal);
  }

  if (monthlyChart) {
    monthlyChart.destroy();
  }

  monthlyChart = new Chart(canvas, {
    type: "bar",

    data: {
      labels: labels,

      datasets: [
        {
          label: "Monthly Expenses",
          data: monthlyTotals,
          backgroundColor: "#6558e8",
          borderRadius: 6,
          maxBarThickness: 35,
        },
      ],
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      plugins: {
        legend: {
          display: false,
        },

        tooltip: {
          callbacks: {
            label: function (context) {
              return formatCurrency(context.raw);
            },
          },
        },
      },

      scales: {
        y: {
          beginAtZero: true,

          ticks: {
            callback: function (value) {
              return "R$ " + value;
            },
          },

          grid: {
            color: "#f0f0f4",
          },
        },

        x: {
          grid: {
            display: false,
          },
        },
      },
    },
  });
}

// CREATE FINANCIAL OVERVIEW CHART

function createOverviewChart(data) {
  const canvas = document.getElementById("overviewChart");

  if (overviewChart) {
    overviewChart.destroy();
  }

  overviewChart = new Chart(canvas, {
    type: "doughnut",

    data: {
      labels: ["Income", "Expenses"],

      datasets: [
        {
          data: [data.income, data.expenses],

          backgroundColor: ["#6558e8", "#f29a80"],

          borderWidth: 0,
          hoverOffset: 6,
        },
      ],
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      cutout: "72%",

      plugins: {
        legend: {
          display: false,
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

// INITIALIZE DASHBOARD

document.addEventListener("DOMContentLoaded", () => {
  loadDashboard();
});
