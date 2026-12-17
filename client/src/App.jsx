
import { useEffect, useState, useRef } from "react";

import {
  Mic,
  MicOff,
  Plus,
  Sparkles,
  Trash2,
  Wallet,
  LoaderCircle
} from "lucide-react";

import "./style.css";

const API_URL = "http://localhost:5000";

function App() {

  // Expense states
  const [expenses, setExpenses] = useState(function () {
    try {
      const saved = localStorage.getItem("ai-expenses");
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      return [];
    }
  });

  // Manual expense states
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  // AI states
  const [aiInput, setAiInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Voice states
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  // Message states
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Save expenses in LocalStorage
  useEffect(function () {
    localStorage.setItem(
      "ai-expenses",
      JSON.stringify(expenses)
    );
  }, [expenses]);

  // Add expense function
  function addExpense(expense) {

    const newExpense = {
      id: Date.now(),
      title: String(expense.title || "").trim(),
      description: expense.description || "",
      amount: Number(expense.amount),
      category: expense.category || "Other",
      date: expense.date || new Date().toISOString().slice(0, 10)
    };

    if (
      !newExpense.title ||
      !Number.isFinite(newExpense.amount) ||
      newExpense.amount <= 0
    ) {
      setError("Please enter a valid title and amount.");
      return false;
    }

    setExpenses(function (previousExpenses) {
      return [newExpense, ...previousExpenses];
    });

    setError("");
    setSuccess("Expense added successfully!");

    return true;
  }

  // Manual expense submit
  function handleManualSubmit(event) {

    event.preventDefault();

    const saved = addExpense({
      title: title,
      description: description,
      amount: amount,
      date: date,
      category: "Other"
    });

    if (saved) {
      setTitle("");
      setDescription("");
      setAmount("");
      setDate(new Date().toISOString().slice(0, 10));
    }
  }

  // Gemini AI expense extraction
  async function extractWithAI(inputText) {

    const textToProcess =
      typeof inputText === "string"
        ? inputText
        : aiInput;

    if (!textToProcess.trim()) {
      setError("Please enter or speak an expense.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {

      const response = await fetch(
        API_URL + "/api/expenses/extract",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            text: textToProcess.trim()
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Gemini AI extraction failed."
        );
      }

      // Automatically add extracted expense
      const saved = addExpense(data);

      if (saved) {
        setAiInput("");
        setSuccess(
          "AI expense added successfully: " +
          data.title +
          " - ₹" +
          data.amount
        );
      }

    } catch (error) {

      console.error("Gemini AI Error:", error);

      setError(
        error.message ||
        "Unable to connect to the backend."
      );

    } finally {

      setLoading(false);

    }
  }

  // Voice input using Speech Web API
  function startVoiceInput() {

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {

      setError(
        "Speech recognition is not supported. Please use Google Chrome."
      );

      return;
    }

    setError("");
    setSuccess("");

    const speech = new SpeechRecognition();

    recognitionRef.current = speech;

    speech.lang = "en-IN";
    speech.continuous = false;
    speech.interimResults = false;

    speech.onstart = function () {

      setListening(true);

    };

    speech.onresult = function (event) {

      const spokenText =
        event.results[0][0].transcript;

      console.log("Recognized Text:", spokenText);

      setAiInput(spokenText);

      // Send recognized speech directly to Gemini
      extractWithAI(spokenText);

    };

    speech.onerror = function (event) {

      console.error("Voice Error:", event.error);

      setError(
        "Voice input error: " + event.error
      );

      setListening(false);

    };

    speech.onend = function () {

      setListening(false);

      recognitionRef.current = null;

    };

    try {

      speech.start();

    } catch (error) {

      setListening(false);

      setError("Unable to start microphone. Please try again.");

    }
  }

  // Stop voice input
  function stopVoiceInput() {

    if (recognitionRef.current) {

      recognitionRef.current.stop();

      recognitionRef.current = null;

    }

    setListening(false);

  }

  // Delete expense
  function deleteExpense(id) {

    setExpenses(function (previousExpenses) {

      return previousExpenses.filter(function (expense) {
        return expense.id !== id;
      });

    });

    setSuccess("Expense deleted successfully!");
    setError("");

  }

  // Calculate total expenses
  const total = expenses.reduce(function (sum, expense) {

    return sum + Number(expense.amount);

  }, 0);

  return (

    <main className="page">

      {/* Header */}

      <header className="topbar">

        <div className="brand">

          <div className="brand-icon">
            <Wallet size={22} />
          </div>

          <div>
            <h1>AI Expense Tracker</h1>
            <p>Track spending with a little help from AI</p>
          </div>

        </div>

        <div className="total-box">

          <span>Total expenses</span>

          <strong>
            ₹{total.toLocaleString("en-IN", {
              maximumFractionDigits: 2
            })}
          </strong>

        </div>

      </header>

      {/* Error Message */}

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {/* Success Message */}

      {success && (
        <div className="success-message">
          {success}
        </div>
      )}

      <section className="content-grid">

        <div className="left-column">

          {/* Manual Expense Form */}

          <section className="panel">

            <div className="section-heading">

              <div>
                <h2>Add Expense Manually</h2>
                <p>Enter your expense details below.</p>
              </div>

              <span className="step-number">01</span>

            </div>

            <form
              onSubmit={handleManualSubmit}
              className="manual-form"
            >

              <label>
                Title

                <input
                  value={title}
                  onChange={function (event) {
                    setTitle(event.target.value);
                  }}
                  placeholder="e.g. Grocery shopping"
                  required
                />

              </label>

              <label>
                Description

                <input
                  value={description}
                  onChange={function (event) {
                    setDescription(event.target.value);
                  }}
                  placeholder="Add a short note"
                />

              </label>

              <div className="form-row">

                <label>
                  Amount (₹)

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={amount}
                    onChange={function (event) {
                      setAmount(event.target.value);
                    }}
                    placeholder="e.g. 250"
                    required
                  />

                </label>

                <label>
                  Date

                  <input
                    type="date"
                    value={date}
                    onChange={function (event) {
                      setDate(event.target.value);
                    }}
                    required
                  />

                </label>

              </div>

              <button
                className="primary-button"
                type="submit"
              >
                <Plus size={17} />
                Add Expense
              </button>

            </form>

          </section>

          {/* AI Expense Section */}

          <section className="panel ai-panel">

            <div className="section-heading">

              <div>

                <h2>
                  <Sparkles size={19} />
                  Add Expense with AI
                </h2>

                <p>
                  Type naturally or use your voice.
                </p>

              </div>

              <span className="step-number">02</span>

            </div>

            <textarea
              value={aiInput}
              onChange={function (event) {
                setAiInput(event.target.value);
              }}
              placeholder='Example: "I spent 300 rupees on lunch today"'
              rows="3"
            />

            <div className="ai-actions">

              {/* Voice Button */}

              <button
                className="voice-button"
                type="button"
                onClick={
                  listening
                    ? stopVoiceInput
                    : startVoiceInput
                }
                disabled={loading}
              >

                {listening ? (
                  <MicOff size={17} />
                ) : (
                  <Mic size={17} />
                )}

                {listening
                  ? "Stop listening"
                  : "Voice Input"}

              </button>

              {/* AI Button */}

              <button
                className="ai-button"
                type="button"
                onClick={function () {
                  extractWithAI();
                }}
                disabled={loading || listening}
              >

                {loading ? (
                  <LoaderCircle
                    className="spin"
                    size={17}
                  />
                ) : (
                  <Sparkles size={17} />
                )}

                {loading
                  ? "Processing..."
                  : "Add with AI"}

              </button>

            </div>

            {listening && (

              <p className="listening-note">
                Listening... Speak your expense clearly.
              </p>

            )}

          </section>

        </div>

        {/* Expense List */}

        <section className="panel expense-panel">

          <div className="section-heading">

            <div>
              <h2>Expense List</h2>

              <p>
                {expenses.length}{" "}
                {expenses.length === 1
                  ? "expense"
                  : "expenses"} recorded
              </p>
            </div>

            <span className="step-number">03</span>

          </div>

          {expenses.length === 0 ? (

            <div className="empty-state">

              <div className="empty-icon">
                <Wallet size={28} />
              </div>

              <h3>No expenses yet</h3>

              <p>
                Your added expenses will appear here.
              </p>

            </div>

          ) : (

            <div className="expense-list">

              {expenses.map(function (expense) {

                return (

                  <article
                    className="expense-item"
                    key={expense.id}
                  >

                    <div className="expense-symbol">
                      {expense.title.charAt(0).toUpperCase()}
                    </div>

                    <div className="expense-info">

                      <h3>{expense.title}</h3>

                      <p>
                        {expense.description ||
                          expense.category}
                        {" · "}
                        {expense.date}
                      </p>

                      <span className="category-tag">
                        {expense.category}
                      </span>

                    </div>

                    <div className="expense-right">

                      <strong>
                        ₹{Number(expense.amount).toLocaleString("en-IN")}
                      </strong>

                      <button
                        className="delete-button"
                        type="button"
                        onClick={function () {
                          deleteExpense(expense.id);
                        }}
                        aria-label="Delete expense"
                      >
                        <Trash2 size={16} />
                      </button>

                    </div>

                  </article>

                );

              })}

            </div>

          )}

        </section>

      </section>

      <footer>
        AI Expense Tracker · React + Gemini
      </footer>

    </main>

  );

}

export default App;
