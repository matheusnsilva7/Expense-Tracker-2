import express from "express";
import Transaction from "../models/Transaction.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const now = new Date();

    // Start from January of the current year
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    // Expenses grouped by category
    const expensesByCategory = await Transaction.aggregate([
      {
        $match: {
          type: "Expense",
        },
      },
      {
        $group: {
          _id: "$category",
          total: { $sum: "$amount" },
        },
      },
      {
        $sort: { total: -1 },
      },
    ]);

    // Monthly income and expenses
    const monthlySummary = await Transaction.aggregate([
      {
        $match: {
          date: { $gte: startOfYear },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$date" },
            month: { $month: "$date" },
            type: "$type",
          },
          total: { $sum: "$amount" },
        },
      },
      {
        $sort: {
          "_id.year": 1,
          "_id.month": 1,
        },
      },
    ]);

    // Total income and expenses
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

    res.status(200).json({
      success: true,
      data: {
        expensesByCategory,
        monthlySummary,
        income,
        expenses,
        balance: income - expenses,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve reports",
    });
  }
});

export default router;
