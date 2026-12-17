
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

app.get("/", function (req, res) {
  res.json({ message: "AI Expense Tracker API is running" });
});

app.post("/api/expenses/extract", async function (req, res) {
  try {
    const text = req.body.text;

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        message: "Please enter an expense description."
      });
    }

    if (!ai) {
      return res.status(500).json({
        message: "Gemini API key is missing. Check server/.env."
      });
    }

    const today = new Date().toISOString().slice(0, 10);

    const prompt = `
Extract one expense from this sentence.
Return only valid JSON with these fields:
title, description, amount, category, date.

Rules:
- Amount must be a positive number.
- Do not invent an amount. Use 0 if missing.
- Date format must be YYYY-MM-DD.
- Use ${today} if no date is mentioned.
- Category must be one of Food, Travel, Shopping, Bills,
  Health, Entertainment, Education, Other.

User sentence: ${JSON.stringify(text.trim())}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            title: { type: "STRING" },
            description: { type: "STRING" },
            amount: { type: "NUMBER" },
            category: { type: "STRING" },
            date: { type: "STRING" }
          },
          required: [
            "title",
            "description",
            "amount",
            "category",
            "date"
          ]
        }
      }
    });

    const expense = JSON.parse(response.text);

    if (
      !expense ||
      typeof expense.title !== "string" ||
      typeof expense.amount !== "number" ||
      !Number.isFinite(expense.amount)
    ) {
      return res.status(502).json({
        message: "Gemini could not identify the expense details."
      });
    }

    if (expense.amount <= 0) {
      return res.status(400).json({
        message: "Please mention a valid expense amount."
      });
    }

    res.json({
      title: expense.title,
      description: expense.description || "",
      amount: expense.amount,
      category: expense.category || "Other",
      date: expense.date || today
    });

  } catch (error) {
    console.error("Gemini extraction error:", error);

    res.status(500).json({
      message: error.message || "Unable to extract expense."
    });
  }
});

app.listen(PORT, function () {
  console.log("Server running at http://localhost:" + PORT);
});
