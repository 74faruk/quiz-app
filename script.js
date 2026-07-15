const CATEGORIES_URL = "https://opentdb.com/api_category.php";
const QUESTIONS_COUNT = 10;

const categorySelect = document.getElementById("categorySelect");
const difficultySelect = document.getElementById("difficultySelect");
const startBtn = document.getElementById("startBtn");
const startStatus = document.getElementById("startStatus");

const startScreen = document.getElementById("startScreen");
const quizScreen = document.getElementById("quizScreen");
const resultScreen = document.getElementById("resultScreen");

const questionProgress = document.getElementById("questionProgress");
const scoreDisplay = document.getElementById("scoreDisplay");
const questionCategory = document.getElementById("questionCategory");
const questionText = document.getElementById("questionText");
const answersList = document.getElementById("answersList");
const nextBtn = document.getElementById("nextBtn");

const resultScore = document.getElementById("resultScore");
const restartBtn = document.getElementById("restartBtn");

let questions = [];
let currentIndex = 0;
let score = 0;
let answered = false;

function decodeHtml(str) {
  const el = document.createElement("textarea");
  el.innerHTML = str;
  return el.value;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function loadCategories() {
  try {
    const res = await fetch(CATEGORIES_URL);
    const data = await res.json();
    for (const cat of data.trivia_categories) {
      const opt = document.createElement("option");
      opt.value = cat.id;
      opt.textContent = cat.name;
      categorySelect.appendChild(opt);
    }
  } catch (err) {
    // Kategorien konnten nicht geladen werden — "Beliebig" bleibt als Option nutzbar.
  }
}

async function fetchQuestions() {
  const params = new URLSearchParams({ amount: QUESTIONS_COUNT, type: "multiple" });
  if (categorySelect.value) params.set("category", categorySelect.value);
  if (difficultySelect.value) params.set("difficulty", difficultySelect.value);

  const res = await fetch(`https://opentdb.com/api.php?${params}`);
  const data = await res.json();
  if (data.response_code !== 0 || !data.results.length) {
    throw new Error("Keine Fragen für diese Auswahl gefunden.");
  }
  return data.results.map((q) => ({
    category: decodeHtml(q.category),
    question: decodeHtml(q.question),
    correct: decodeHtml(q.correct_answer),
    answers: shuffle([...q.incorrect_answers.map(decodeHtml), decodeHtml(q.correct_answer)]),
  }));
}

async function startQuiz() {
  startBtn.disabled = true;
  startStatus.textContent = "Fragen werden geladen …";
  try {
    questions = await fetchQuestions();
    currentIndex = 0;
    score = 0;
    startStatus.textContent = "";
    startScreen.hidden = true;
    resultScreen.hidden = true;
    quizScreen.hidden = false;
    showQuestion();
  } catch (err) {
    startStatus.textContent = err.message || "Fragen konnten nicht geladen werden — bitte nochmal versuchen.";
  }
  startBtn.disabled = false;
}

function showQuestion() {
  answered = false;
  nextBtn.hidden = true;
  const q = questions[currentIndex];
  questionProgress.textContent = `Frage ${currentIndex + 1}/${questions.length}`;
  scoreDisplay.textContent = `Punkte: ${score}`;
  questionCategory.textContent = q.category;
  questionText.textContent = q.question;

  answersList.innerHTML = "";
  q.answers.forEach((answer) => {
    const btn = document.createElement("button");
    btn.className = "answer-btn";
    btn.textContent = answer;
    btn.addEventListener("click", () => handleAnswer(btn, answer, q.correct));
    answersList.appendChild(btn);
  });
}

function handleAnswer(btn, chosen, correct) {
  if (answered) return;
  answered = true;

  const allBtns = [...answersList.children];
  allBtns.forEach((b) => (b.disabled = true));

  if (chosen === correct) {
    btn.classList.add("correct");
    score += 1;
  } else {
    btn.classList.add("wrong");
    const correctBtn = allBtns.find((b) => b.textContent === correct);
    if (correctBtn) correctBtn.classList.add("correct");
  }

  scoreDisplay.textContent = `Punkte: ${score}`;
  nextBtn.hidden = false;
}

function nextQuestion() {
  currentIndex += 1;
  if (currentIndex >= questions.length) {
    showResult();
    return;
  }
  showQuestion();
}

function showResult() {
  quizScreen.hidden = true;
  resultScreen.hidden = false;
  resultScore.textContent = `${score} von ${questions.length} richtig`;
}

startBtn.addEventListener("click", startQuiz);
nextBtn.addEventListener("click", nextQuestion);
restartBtn.addEventListener("click", () => {
  resultScreen.hidden = true;
  startScreen.hidden = false;
});

loadCategories();
