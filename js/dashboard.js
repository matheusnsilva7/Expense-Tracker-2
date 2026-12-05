let categoryChart = null;

const chartColors = [
  "#8fe0b2",
  "#b9a5ff",
  "#f4bd79",
  "#78b8e8",
  "#f08fa4",
  "#e5d978",
  "#7ed3d0",
  "#9ba9bd"
];

// Format numbers as USD currency
function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(Number(value) || 0);
}

// Update dashboard information
function renderDashboard() {

  // Calculate total expenses
  const total = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount),
    0
  );

  // Get current month and year
  const now = new Date();

  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  // Calculate current month expenses
  const monthlyTotal = expenses
    .filter(expense => {
      const date = new Date(`${expense.date}T00:00:00`);

      return (
        date.getMonth() === currentMonth &&
        date.getFullYear() === currentYear
      );
    })
    .reduce(
      (sum, expense) => sum + Number(expense.amount),
      0
    );

  // Update dashboard values
  document.getElementById("total-expenses").textContent =
    formatCurrency(total);

  document.getElementById("monthly-expenses").textContent =
    formatCurrency(monthlyTotal);

  document.getElementById("transaction-count").textContent =
    expenses.length;

  // Update chart and recent transactions
  renderCategoryChart();
  renderRecentTransactions();
}


// Create category spending chart
function renderCategoryChart() {

  const totals = {};

  // Group expenses by category
  expenses.forEach(expense => {

    totals[expense.category] =
      (totals[expense.category] || 0) +
      Number(expense.amount);

  });

  const labels = Object.keys(totals);
  const values = Object.values(totals);

  const canvas = document.getElementById("category-chart");
  const emptyMessage = document.getElementById("chart-empty");
  const legend = document.getElementById("category-legend");

  // Remove previous chart
  if (categoryChart) {
    categoryChart.destroy();
    categoryChart = null;
  }

  // Show empty message if no expenses exist
  if (labels.length === 0) {

    canvas.style.display = "none";
    emptyMessage.style.display = "flex";
    legend.innerHTML = "";

    return;
  }

  canvas.style.display = "block";
  emptyMessage.style.display = "none";

  // Create doughnut chart
  categoryChart = new Chart(canvas, {

    type: "doughnut",

    data: {
      labels,

      datasets: [{
        data: values,

        backgroundColor: labels.map(
          (_, index) =>
            chartColors[index % chartColors.length]
        ),

        borderColor: "#151d2c",
        borderWidth: 4,
        hoverOffset: 5
      }]
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      cutout: "69%",

      plugins: {

        legend: {
          display: false
        },

        tooltip: {
          callbacks: {
            label: context =>
              ` ${context.label}: ${formatCurrency(context.raw)}`
          }
        }

      }
    }

  });

  // Create category legend
  legend.innerHTML = labels.map((label, index) => `
    <span class="legend-item">
      <span
        class="legend-dot"
        style="background:${chartColors[index % chartColors.length]}"
      ></span>
      ${label}
    </span>
  `).join("");

}


// Display recent transactions
function renderRecentTransactions() {

  const container = document.getElementById("recent-transactions");

  const recent = getSortedExpenses().slice(0, 5);

  if (recent.length === 0) {

    container.innerHTML = `
      <div class="empty-inline">
        Your recent expenses will appear here.
      </div>
    `;

    return;
  }

  container.innerHTML = recent.map(expense => `

    <div class="recent-item">

      <div class="category-icon">
        ${CATEGORY_ICONS[expense.category] || "📌"}
      </div>

      <div class="recent-info">

        <strong>${escapeHTML(expense.title)}</strong>

        <span>
          ${expense.category} · ${formatDate(expense.date)}
        </span>

      </div>

      <div class="recent-amount">
        ${formatCurrency(expense.amount)}
      </div>

    </div>

  `).join("");

}
