import mongoose from "mongoose";

// Define the structure and validation rules for budgets.
const budgetSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      required: true,
      enum: [
        "Food",
        "Transport",
        "Shopping",
        "Bills",
        "Entertainment",
        "Health",
        "Education",
        "Other",
      ],
    },

    limit: {
      type: Number,
      required: true,
      min: [0.01, "Budget must be greater than zero"],
    },

    month: {
      type: String,
      required: true,
      match: [/^\d{4}-(0[1-9]|1[0-2])$/, "Month must use YYYY-MM format"],
    },
  },
  {
    timestamps: true,
  },
);

// Prevent duplicate budgets for the same category and month
budgetSchema.index({ category: 1, month: 1 }, { unique: true });

const Budget = mongoose.model("Budget", budgetSchema);

export default Budget;
