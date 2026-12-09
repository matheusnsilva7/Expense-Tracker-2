import express from "express";
import Budget from "../models/Budget.js";
import Transaction from "../models/Transaction.js";

const router = express.Router();

// GET budgets for a specific month
router.get("/", async (req, res) => {
  try {
    const month = req.query.month || new Date().toISOString().slice(0, 7);

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return res.status(400).json({
        success: false,
        message: "Invalid month. Use YYYY-MM format.",
      });
    }

    const budgets = await Budget.find({ month }).sort({
      category: 1,
    });

    const [year, monthNumber] = month.split("-").map(Number);

    const startDate = new Date(Date.UTC(year, monthNumber - 1, 1));

    const endDate = new Date(Date.UTC(year, monthNumber, 1));

    const spending = await Transaction.aggregate([
      {
        $match: {
          type: "Expense",
          date: {
            $gte: startDate,
            $lt: endDate,
          },
        },
      },
      {
        $group: {
          _id: "$category",
          total: { $sum: "$amount" },
        },
      },
    ]);

    const spendingMap = new Map(spending.map((item) => [item._id, item.total]));

    const budgetData = budgets.map((budget) => {
      const spent = spendingMap.get(budget.category) || 0;
      const remaining = budget.limit - spent;
      const percentage = (spent / budget.limit) * 100;

      return {
        _id: budget._id,
        category: budget.category,
        limit: budget.limit,
        month: budget.month,
        spent,
        remaining,
        percentage: Math.round(percentage * 100) / 100,
        status:
          percentage >= 100
            ? "Exceeded"
            : percentage >= 80
              ? "Warning"
              : "On Track",
      };
    });

    res.status(200).json({
      success: true,
      count: budgetData.length,
      data: budgetData,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve budgets",
    });
  }
});

// CREATE a budget
router.post("/", async (req, res) => {
  try {
    const { category, limit, month } = req.body;

    const budget = await Budget.create({
      category,
      limit,
      month,
    });

    res.status(201).json({
      success: true,
      message: "Budget created successfully",
      data: budget,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A budget already exists for this category and month.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to create budget",
    });
  }
});

// UPDATE a budget
router.put("/:id", async (req, res) => {
  try {
    const budget = await Budget.findByIdAndUpdate(
      req.params.id,
      {
        category: req.body.category,
        limit: req.body.limit,
        month: req.body.month,
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!budget) {
      return res.status(404).json({
        success: false,
        message: "Budget not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Budget updated successfully",
      data: budget,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A budget already exists for this category and month.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to update budget",
    });
  }
});

// DELETE a budget
router.delete("/:id", async (req, res) => {
  try {
    const budget = await Budget.findByIdAndDelete(req.params.id);

    if (!budget) {
      return res.status(404).json({
        success: false,
        message: "Budget not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Budget deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete budget",
    });
  }
});

export default router;
