import express from "express";
import Transaction from "../models/Transaction.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const now = new Date();

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    // Calculate all-time income and expenses
    const totals = await Transaction.aggregate([
      {
        $group: {
          _id: "$type",
          total: { $sum: "$amount" },
        },
      },
    ]);

    const income = totals.find((item) => item._id === "Income")?.total || 0;
    const expenses = totals.find((item) => item._id === "Expense")?.total || 0;

    // Calculate current month's expenses
    const monthlyExpenses = await Transaction.aggregate([
      {
        $match: {
          type: "Expense",
          date: {
            $gte: startOfMonth,
            $lt: startOfNextMonth,
          },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" },
        },
      },
    ]);

    // Retrieve recent transactions
    const recentTransactions = await Transaction.find()
      .sort({ date: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      data: {
        income,
        expenses,
        balance: income - expenses,
        monthlyExpenses: monthlyExpenses[0]?.total || 0,
        recentTransactions,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve dashboard statistics",
    });
  }
});

export default router;
