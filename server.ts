import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;
const DB_PATH = path.join(process.cwd(), "db.json");

// Helper to load database
function loadDB() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, "utf-8");
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error("Error loading db.json, using fallback", err);
  }
  return {
    users: [{ id: "u1", email: "nishantbommathiofficial@gmail.com", name: "Nishant", timezone: "Asia/Kolkata", workingHoursStart: 9, workingHoursEnd: 18, productivityScore: 84, createdAt: new Date().toISOString() }],
    tasks: [],
    habits: [],
    habitLogs: [],
    conversations: [],
    notifications: []
  };
}

// Helper to save database
function saveDB(data: any) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing to db.json", err);
  }
}

// Lazy initialization of Gemini client
let aiClient: GoogleGenAI | null = null;
function getAI(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === "MY_GEMINI_API_KEY") {
      throw new Error("GEMINI_API_KEY is not configured in environment or Secrets panel.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Call Gemini Helper with exponential backoff and fallback models
async function callGeminiJSON(systemInstruction: string, prompt: string, schema: any) {
  const modelsToTry = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash", "gemini-3.5-flash", "gemini-3.1-flash-lite"];
  let lastError: any = null;

  for (const modelName of modelsToTry) {
    let delay = 1000;
    const maxRetries = 3;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const ai = getAI();
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: schema,
            temperature: 0.2,
          },
        });

        if (!response.text) {
          throw new Error("No response text returned from Gemini");
        }
        return JSON.parse(response.text.trim());
      } catch (err: any) {
        lastError = err;
        const errString = err?.message || String(err);
        const isTemporary = 
          errString.includes("503") || 
          errString.includes("UNAVAILABLE") || 
          errString.includes("high demand") || 
          errString.includes("429") || 
          errString.includes("rate limit") || 
          errString.includes("RESOURCE_EXHAUSTED");

        if (isTemporary && attempt < maxRetries) {
          console.warn(`[Gemini Attempt ${attempt + 1}/${maxRetries + 1} failed for ${modelName} with temporary error. Retrying in ${delay}ms...`, errString);
          await new Promise((resolve) => setTimeout(resolve, delay));
          delay *= 2; // Exponential backoff
        } else {
          console.error(`[Gemini] Model ${modelName} failed on attempt ${attempt + 1}.`, errString);
          break; // If not temporary or we ran out of retries for this model, try next model
        }
      }
    }
  }

  console.error("Gemini API call failed completely on all fallback models and retries:", lastError);
  throw lastError;
}

// Helper to get dynamic user ID from headers
function getUserId(req: any) {
  return req.headers["x-user-id"] || "u1";
}

// -----------------------------------------------------------------------------
// AUTH API
// -----------------------------------------------------------------------------
app.get("/api/auth/me", (req, res) => {
  const db = loadDB();
  const userId = req.headers["x-user-id"];
  if (userId) {
    const user = db.users.find((u: any) => u.id === userId);
    if (user) {
      return res.json({ user });
    }
  }
  res.json({ user: null });
});

// Rigorous Email Validation function
function validateEmail(email: string): { isValid: boolean; error?: string } {
  const trimmed = email.trim().toLowerCase();
  
  if (!trimmed) {
    return { isValid: false, error: "Email address is required." };
  }

  // 1. Basic format regex check
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,10}$/;
  if (!emailRegex.test(trimmed)) {
    return { isValid: false, error: "Please enter a valid, original email address structure (e.g. name@domain.com)." };
  }

  const [localPart, domain] = trimmed.split("@");

  // 2. Local part requirements (length, random keyboard mashing check)
  if (localPart.length < 3) {
    return { isValid: false, error: "Email username (before @) must be at least 3 characters long." };
  }

  // Simple gibberish patterns detection
  if (/^[a-z]{5,}$/i.test(localPart)) {
    const gibberishPatterns = ["asdfg", "qwerty", "zxcvb", "ghjkl"];
    if (gibberishPatterns.some(pattern => localPart.includes(pattern))) {
      return { isValid: false, error: "Please use a legitimate, original email address instead of temporary keyboard patterns." };
    }
  }

  if (/(.)\1\1\1/.test(localPart)) {
    return { isValid: false, error: "Email address cannot contain repeating characters (e.g., 'aaaa')." };
  }

  // 3. Reject known temporary / disposable email providers
  const disposableDomains = [
    "mailinator.com", "yopmail.com", "10minutemail.com", "tempmail.com", 
    "temp-mail.org", "guerrillamail.com", "dispostable.com", "sharklasers.com", 
    "getairmail.com", "burnermail.io", "trashmail.com", "fakeinbox.com", 
    "generator.email", "maildrop.cc", "mailnesia.com", "mailinator2.com",
    "boun.cr", "incognitomail.com", "tempr.email"
  ];
  if (disposableDomains.includes(domain)) {
    return { isValid: false, error: "Disposable or temporary email domains are not allowed." };
  }

  // 4. Validate domain structure
  const domainParts = domain.split(".");
  if (domainParts.length < 2) {
    return { isValid: false, error: "Email domain must be fully qualified (e.g., domain.com)." };
  }
  
  const tld = domainParts[domainParts.length - 1];
  if (tld.length < 2 || tld.length > 6) {
    return { isValid: false, error: "The domain TLD (e.g., .com, .org) is invalid." };
  }

  if (/^\d+$/.test(tld) || domainParts.some(part => part.length === 0)) {
    return { isValid: false, error: "Email domain structure is invalid." };
  }

  return { isValid: true };
}

// Password Validation function
function validatePassword(password: string): { isValid: boolean; error?: string } {
  if (!password || password.length < 6) {
    return { isValid: false, error: "Password must be at least 6 characters long." };
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return { isValid: false, error: "Password must contain at least one letter and one number." };
  }
  return { isValid: true };
}

app.post("/api/auth/login", (req, res) => {
  const db = loadDB();
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const emailCheck = validateEmail(email);
  if (!emailCheck.isValid) {
    return res.status(400).json({ error: emailCheck.error });
  }

  const userIndex = db.users.findIndex((u: any) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (userIndex === -1) {
    return res.status(404).json({ error: "User not found with this email. Please sign up!" });
  }

  const user = db.users[userIndex];

  // If legacy user has no password field, dynamically set their password to whatever they enter first!
  if (!user.password) {
    user.password = password;
    db.users[userIndex] = user;
    saveDB(db);
  } else if (user.password !== password) {
    return res.status(401).json({ error: "Incorrect password. Please try again." });
  }

  res.json({ user, token: "mock-jwt-token" });
});

app.post("/api/auth/register", (req, res) => {
  const db = loadDB();
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email, and password are required" });
  }

  const emailCheck = validateEmail(email);
  if (!emailCheck.isValid) {
    return res.status(400).json({ error: emailCheck.error });
  }

  const passwordCheck = validatePassword(password);
  if (!passwordCheck.isValid) {
    return res.status(400).json({ error: passwordCheck.error });
  }

  const existing = db.users.find((u: any) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (existing) {
    return res.status(400).json({ error: "An account with this email already exists. Please Sign In." });
  }

  const newUser = {
    id: "u_" + Date.now(),
    email: email.trim(),
    name: name.trim(),
    password: password,
    timezone: "Asia/Kolkata",
    workingHoursStart: 9,
    workingHoursEnd: 18,
    productivityScore: 50,
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);
  saveDB(db);
  return res.json({ user: newUser });
});

app.post("/api/auth/forgot-password", (req, res) => {
  const db = loadDB();
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email address is required." });
  }

  const emailCheck = validateEmail(email);
  if (!emailCheck.isValid) {
    return res.status(400).json({ error: emailCheck.error });
  }

  const userIndex = db.users.findIndex((u: any) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (userIndex === -1) {
    return res.status(404).json({ error: "No account exists with this email address. Please sign up to create an account first." });
  }

  const user = db.users[userIndex];
  
  // Generate a random 6-digit numeric code
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  
  user.resetCode = code;
  user.resetCodeExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

  db.users[userIndex] = user;
  saveDB(db);

  return res.json({
    message: "A secure reset code has been sent. Since this is a local sandbox, please use the code below.",
    code: code
  });
});

app.post("/api/auth/reset-password", (req, res) => {
  const db = loadDB();
  const { email, code, password } = req.body;

  if (!email || !code || !password) {
    return res.status(400).json({ error: "Email, reset code, and new password are required." });
  }

  const emailCheck = validateEmail(email);
  if (!emailCheck.isValid) {
    return res.status(400).json({ error: emailCheck.error });
  }

  const passwordCheck = validatePassword(password);
  if (!passwordCheck.isValid) {
    return res.status(400).json({ error: passwordCheck.error });
  }

  const userIndex = db.users.findIndex((u: any) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (userIndex === -1) {
    return res.status(404).json({ error: "Account not found with this email address." });
  }

  const user = db.users[userIndex];

  if (!user.resetCode || user.resetCode !== code.trim()) {
    return res.status(400).json({ error: "Invalid password reset code. Please check your code and try again." });
  }

  if (!user.resetCodeExpires || user.resetCodeExpires < Date.now()) {
    return res.status(400).json({ error: "Password reset code has expired. Please request a new one." });
  }

  // Update password and clear reset state
  user.password = password;
  delete user.resetCode;
  delete user.resetCodeExpires;

  db.users[userIndex] = user;
  saveDB(db);

  return res.json({ message: "Your password has been successfully updated! You can now sign in." });
});

// -----------------------------------------------------------------------------
// TASKS API
// -----------------------------------------------------------------------------
app.get("/api/tasks", (req, res) => {
  const db = loadDB();
  const userId = getUserId(req);
  const userTasks = db.tasks.filter((t: any) => t.userId === userId);
  res.json({ tasks: userTasks });
});

app.post("/api/tasks", (req, res) => {
  const db = loadDB();
  const { title, description, category, priority, deadline, estimatedMinutes, tags } = req.body;
  const userId = getUserId(req);

  const newTask = {
    id: "t_" + Date.now(),
    userId: userId,
    title: title || "Untitled Task",
    description: description || "",
    category: category || "personal",
    priority: priority || "MEDIUM",
    status: "PENDING",
    deadline: deadline || null,
    estimatedMinutes: estimatedMinutes ? Number(estimatedMinutes) : 30,
    actualMinutes: 0,
    tags: Array.isArray(tags) ? tags : [],
    aiRiskScore: 0.1, // Initial safe risk score
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    subtasks: [],
    reminders: []
  };

  db.tasks.push(newTask);
  saveDB(db);
  res.json({ task: newTask });
});

app.patch("/api/tasks/:id", (req, res) => {
  const db = loadDB();
  const index = db.tasks.findIndex((t: any) => t.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: "Task not found" });
  }

  const existing = db.tasks[index];
  const updated = {
    ...existing,
    ...req.body,
    updatedAt: new Date().toISOString()
  };

  if (req.body.status === "COMPLETED" && existing.status !== "COMPLETED") {
    updated.completedAt = new Date().toISOString();
  } else if (req.body.status && req.body.status !== "COMPLETED") {
    delete updated.completedAt;
  }

  db.tasks[index] = updated;
  saveDB(db);
  res.json({ task: updated });
});

app.delete("/api/tasks/:id", (req, res) => {
  const db = loadDB();
  const filtered = db.tasks.filter((t: any) => t.id !== req.params.id);
  db.tasks = filtered;
  saveDB(db);
  res.json({ success: true });
});

app.patch("/api/tasks/:id/complete", (req, res) => {
  const db = loadDB();
  const index = db.tasks.findIndex((t: any) => t.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Task not found" });

  db.tasks[index].status = "COMPLETED";
  db.tasks[index].completedAt = new Date().toISOString();
  db.tasks[index].aiRiskScore = 0;
  db.tasks[index].updatedAt = new Date().toISOString();

  // Celebrate or increase user productivity score slightly
  const userId = getUserId(req);
  const userIdx = db.users.findIndex((u: any) => u.id === userId);
  let activeUser = db.users[0];
  if (userIdx !== -1) {
    db.users[userIdx].productivityScore = Math.min(100, db.users[userIdx].productivityScore + 2);
    activeUser = db.users[userIdx];
  }

  saveDB(db);
  res.json({ task: db.tasks[index], user: activeUser });
});

app.post("/api/tasks/:id/subtasks", (req, res) => {
  const db = loadDB();
  const index = db.tasks.findIndex((t: any) => t.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Task not found" });

  const { title } = req.body;
  const newSub = {
    id: "sub_" + Date.now(),
    taskId: req.params.id,
    title: title || "New Subtask",
    isCompleted: false,
    order: db.tasks[index].subtasks.length + 1
  };

  db.tasks[index].subtasks.push(newSub);
  db.tasks[index].updatedAt = new Date().toISOString();
  saveDB(db);
  res.json({ task: db.tasks[index], subtask: newSub });
});

app.patch("/api/tasks/:id/subtasks/:subtaskId", (req, res) => {
  const db = loadDB();
  const taskIdx = db.tasks.findIndex((t: any) => t.id === req.params.id);
  if (taskIdx === -1) return res.status(404).json({ error: "Task not found" });

  const subIdx = db.tasks[taskIdx].subtasks.findIndex((s: any) => s.id === req.params.subtaskId);
  if (subIdx === -1) return res.status(404).json({ error: "Subtask not found" });

  db.tasks[taskIdx].subtasks[subIdx] = {
    ...db.tasks[taskIdx].subtasks[subIdx],
    ...req.body
  };
  db.tasks[taskIdx].updatedAt = new Date().toISOString();
  saveDB(db);
  res.json({ task: db.tasks[taskIdx] });
});

// -----------------------------------------------------------------------------
// HABITS API
// -----------------------------------------------------------------------------
app.get("/api/habits", (req, res) => {
  const db = loadDB();
  const userId = getUserId(req);
  const userHabits = db.habits.filter((h: any) => h.userId === userId);
  const habitIds = userHabits.map((h: any) => h.id);
  const userLogs = db.habitLogs.filter((l: any) => habitIds.includes(l.habitId));
  res.json({ habits: userHabits, logs: userLogs });
});

app.post("/api/habits", (req, res) => {
  const db = loadDB();
  const { name, description, frequency, targetCount, color, icon } = req.body;
  const userId = getUserId(req);

  const newHabit = {
    id: "h_" + Date.now(),
    userId: userId,
    name: name || "New Habit",
    description: description || "",
    frequency: frequency || "DAILY",
    targetCount: targetCount ? Number(targetCount) : 1,
    currentStreak: 0,
    longestStreak: 0,
    color: color || "#7C3AED",
    icon: icon || "Check",
    createdAt: new Date().toISOString()
  };

  db.habits.push(newHabit);
  saveDB(db);
  res.json({ habit: newHabit });
});

app.delete("/api/habits/:id", (req, res) => {
  const db = loadDB();
  db.habits = db.habits.filter((h: any) => h.id !== req.params.id);
  db.habitLogs = db.habitLogs.filter((l: any) => l.habitId !== req.params.id);
  saveDB(db);
  res.json({ success: true });
});

app.post("/api/habits/:id/log", (req, res) => {
  const db = loadDB();
  const habitIdx = db.habits.findIndex((h: any) => h.id === req.params.id);
  if (habitIdx === -1) return res.status(404).json({ error: "Habit not found" });

  const { note } = req.body;
  const userId = getUserId(req);
  const newLog = {
    id: "hl_" + Date.now(),
    habitId: req.params.id,
    userId: userId,
    completedAt: new Date().toISOString(),
    note: note || ""
  };

  db.habitLogs.push(newLog);

  // Update streak
  db.habits[habitIdx].currentStreak += 1;
  if (db.habits[habitIdx].currentStreak > db.habits[habitIdx].longestStreak) {
    db.habits[habitIdx].longestStreak = db.habits[habitIdx].currentStreak;
  }

  // Award productivity score
  const userIdx = db.users.findIndex((u: any) => u.id === userId);
  let activeUser = db.users[0];
  if (userIdx !== -1) {
    db.users[userIdx].productivityScore = Math.min(100, db.users[userIdx].productivityScore + 3);
    activeUser = db.users[userIdx];
  }

  saveDB(db);
  res.json({ habit: db.habits[habitIdx], log: newLog, user: activeUser });
});

// -----------------------------------------------------------------------------
// ANALYTICS & NOTIFICATIONS
// -----------------------------------------------------------------------------
app.get("/api/analytics/productivity", (req, res) => {
  const db = loadDB();
  const userId = getUserId(req);
  const user = db.users.find((u: any) => u.id === userId) || db.users[0];
  const userTasks = db.tasks.filter((t: any) => t.userId === userId);

  // Build dynamic stats
  const totalTasks = userTasks.length;
  const completedTasks = userTasks.filter((t: any) => t.status === "COMPLETED").length;
  const overdueTasks = userTasks.filter((t: any) => t.status === "OVERDUE" || (t.deadline && new Date(t.deadline) < new Date() && t.status !== "COMPLETED")).length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Let's count by category
  const categoryStats: Record<string, { total: number; completed: number }> = {};
  userTasks.forEach((t: any) => {
    const cat = t.category || "personal";
    if (!categoryStats[cat]) categoryStats[cat] = { total: 0, completed: 0 };
    categoryStats[cat].total += 1;
    if (t.status === "COMPLETED") categoryStats[cat].completed += 1;
  });

  const categoryData = Object.keys(categoryStats).map(cat => ({
    category: cat.charAt(0).toUpperCase() + cat.slice(1),
    total: categoryStats[cat].total,
    completed: categoryStats[cat].completed,
  }));

  // Weekly completion history mock data
  const dailyHistory = [
    { name: "Mon", tasks: 2, completed: 1 },
    { name: "Tue", tasks: 3, completed: 3 },
    { name: "Wed", tasks: 1, completed: 1 },
    { name: "Thu", tasks: 4, completed: 2 },
    { name: "Fri", tasks: 5, completed: 4 },
    { name: "Sat", tasks: totalTasks, completed: completedTasks },
    { name: "Sun", tasks: totalTasks + 1, completed: completedTasks }
  ];

  res.json({
    productivityScore: user?.productivityScore || 75,
    completionRate,
    completedCount: completedTasks,
    pendingCount: totalTasks - completedTasks,
    overdueCount: overdueTasks,
    categoryData,
    dailyHistory,
    insights: [
      "You complete assignments 40% faster in the morning. Consider scheduling them before 12 PM.",
      "Your biggest risk of missed deadlines lies in physical study prep. Try using our AI Breakdown Engine earlier.",
      "Completing 'LeetCode Daily Focus Block' habit yields your highest consecutive streak. Keep it going!"
    ]
  });
});

app.get("/api/notifications", (req, res) => {
  const db = loadDB();
  const userId = getUserId(req);
  const userNotifications = db.notifications.filter((n: any) => n.userId === userId);
  res.json({ notifications: userNotifications });
});

app.patch("/api/notifications/:id/read", (req, res) => {
  const db = loadDB();
  const idx = db.notifications.findIndex((n: any) => n.id === req.params.id);
  if (idx !== -1) {
    db.notifications[idx].isRead = true;
    saveDB(db);
  }
  res.json({ success: true });
});

// -----------------------------------------------------------------------------
// CALENDAR & EVENTS
// -----------------------------------------------------------------------------
app.get("/api/calendar/events", (req, res) => {
  const db = loadDB();
  const userId = getUserId(req);
  // Merge tasks and some simulated external calendar events
  const taskEvents = db.tasks
    .filter((t: any) => t.userId === userId && (t.scheduledStart || t.deadline))
    .map((t: any) => {
      const start = t.scheduledStart ? new Date(t.scheduledStart) : new Date(t.deadline);
      const end = t.scheduledEnd 
        ? new Date(t.scheduledEnd) 
        : new Date(start.getTime() + (t.estimatedMinutes || 60) * 60 * 1000);
      return {
        id: "event_task_" + t.id,
        title: t.scheduledStart ? `[Scheduled] ${t.title}` : `[Due] ${t.title}`,
        start: start.toISOString(),
        end: end.toISOString(),
        type: "task",
        priority: t.priority,
        status: t.status,
        itemId: t.id
      };
    });

  const externalEvents = [
    {
      id: "ext_1",
      title: "Google Calendar: Weekly Sync Meeting",
      start: new Date(new Date().setHours(14, 0, 0, 0)).toISOString(),
      end: new Date(new Date().setHours(15, 0, 0, 0)).toISOString(),
      type: "google_calendar",
      color: "#4285F4"
    },
    {
      id: "ext_2",
      title: "Google Calendar: Operations Review",
      start: (() => {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        d.setHours(11, 0, 0, 0);
        return d.toISOString();
      })(),
      end: (() => {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        d.setHours(12, 0, 0, 0);
        return d.toISOString();
      })(),
      type: "google_calendar",
      color: "#4285F4"
    }
  ];

  res.json({ events: [...taskEvents, ...externalEvents] });
});

// -----------------------------------------------------------------------------
// AI API ENDPOINTS (Google Gemini SDK)
// -----------------------------------------------------------------------------

// 1. Intelligent Task Prioritization
app.post("/api/ai/prioritize", async (req, res) => {
  const db = loadDB();
  const userId = getUserId(req);
  const pendingTasks = db.tasks.filter((t: any) => t.userId === userId && t.status !== "COMPLETED");

  if (pendingTasks.length === 0) {
    return res.json({ prioritizedTasks: [], reasoning: "No pending tasks to prioritize!" });
  }

  const systemInstruction = `You are a productivity AI assistant. Analyze the user's task list and return a JSON array of tasks re-ordered by priority.
Consider these factors:
- Deadline proximity (tasks due in <24h are CRITICAL regardless of original priority)
- Estimated completion time vs. available time before deadline
- Category importance (exam > assignment > optional meeting)
- User's historical productivity patterns
- Current time: ${new Date().toISOString()}`;

  const prompt = `Here is the current task list: ${JSON.stringify(pendingTasks)}.
Please re-prioritize and return the response strictly matching the schema.`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      prioritizedTasks: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            priority: { type: Type.STRING, description: "Must be CRITICAL, HIGH, MEDIUM, or LOW" },
            reasoning: { type: Type.STRING, description: "Short explanation for why this priority was assigned." },
            suggestedStartTime: { type: Type.STRING, description: "ISO datetime string" }
          },
          required: ["id", "priority", "reasoning", "suggestedStartTime"]
        }
      }
    },
    required: ["prioritizedTasks"]
  };

  try {
    const result = await callGeminiJSON(systemInstruction, prompt, schema);
    
    // Save new priorities back to DB to make it proactive
    result.prioritizedTasks.forEach((p: any) => {
      const idx = db.tasks.findIndex((t: any) => t.id === p.id);
      if (idx !== -1) {
        db.tasks[idx].priority = p.priority;
        db.tasks[idx].updatedAt = new Date().toISOString();
      }
    });

    // Generate a beautiful system notification too
    db.notifications.unshift({
      id: "n_" + Date.now(),
      userId: "u1",
      title: "⚡ AI Re-prioritization Executed",
      body: `Your assistant has analyzed your ${pendingTasks.length} pending tasks and optimized the priority hierarchy based on upcoming deadlines.`,
      type: "ai_suggestion",
      isRead: false,
      createdAt: new Date().toISOString()
    });

    saveDB(db);
    res.json(result);
  } catch (err: any) {
    // Fallback simulation if Gemini unavailable
    const fallback = pendingTasks.map((t: any, i) => {
      let priority = t.priority;
      if (t.deadline) {
        const diffHours = (new Date(t.deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60);
        if (diffHours < 24) priority = "CRITICAL";
        else if (diffHours < 48) priority = "HIGH";
      }
      return {
        id: t.id,
        priority,
        reasoning: "Prioritized based on deadline proximity and task duration constraint.",
        suggestedStartTime: new Date(new Date().getTime() + i * 3600000).toISOString()
      };
    });
    res.json({ prioritizedTasks: fallback, error: err.message });
  }
});

// 2. AI-Powered Daily Schedule Generator
app.post("/api/ai/schedule", async (req, res) => {
  const db = loadDB();
  const userId = getUserId(req);
  const user = db.users.find((u: any) => u.id === userId) || db.users[0];
  const pendingTasks = db.tasks.filter((t: any) => t.userId === userId && t.status !== "COMPLETED");
  const habits = db.habits.filter((h: any) => h.userId === userId);

  const systemInstruction = `You are a time-blocking productivity coach. Given the user's tasks, habits, and work constraints, create an optimized minute-by-minute daily schedule.
Rules:
- Respect working hours (start: ${user?.workingHoursStart || 9}:00, end: ${user?.workingHoursEnd || 18}:00)
- **CRITICAL**: If any tasks already have scheduledStart and scheduledEnd properties, you MUST place them EXACTLY at their scheduled time block (convert to HH:MM format) and do not overlap them with any other task, break, or habit!
- Block other urgent tasks in morning peak hours (9AM-12PM)
- Add 15-minute buffer between focus blocks
- Schedule short tasks (<30min) as gap-fillers
- Include habit completion windows
- Add a realistic lunch break (12:30-1:30PM)
Return a structured list of blocks.`;

  const prompt = `Current Tasks: ${JSON.stringify(pendingTasks)}. Current Habits: ${JSON.stringify(habits)}. Timezone: ${user?.timezone}.`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      schedule: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            startTime: { type: Type.STRING, description: "Format HH:MM e.g. 09:00" },
            endTime: { type: Type.STRING, description: "Format HH:MM e.g. 10:30" },
            type: { type: Type.STRING, description: "Must be 'task', 'habit', 'break', or 'event'" },
            itemId: { type: Type.STRING, nullable: true },
            title: { type: Type.STRING },
            note: { type: Type.STRING, description: "Coaching micro-tip" }
          },
          required: ["startTime", "endTime", "type", "title"]
        }
      },
      coachingMessage: { type: Type.STRING }
    },
    required: ["schedule", "coachingMessage"]
  };

  try {
    const result = await callGeminiJSON(systemInstruction, prompt, schema);
    res.json(result);
  } catch (err: any) {
    // Elegant fallback schedule that respects user scheduled items
    const fallbackList: any[] = [];
    const scheduledPending = pendingTasks.filter((t: any) => t.scheduledStart);
    
    scheduledPending.forEach((t: any) => {
      try {
        const start = new Date(t.scheduledStart);
        const end = t.scheduledEnd ? new Date(t.scheduledEnd) : new Date(start.getTime() + (t.estimatedMinutes || 60) * 60 * 1000);
        const pad = (n: number) => n.toString().padStart(2, "0");
        const startTimeStr = `${pad(start.getHours())}:${pad(start.getMinutes())}`;
        const endTimeStr = `${pad(end.getHours())}:${pad(end.getMinutes())}`;
        fallbackList.push({
          startTime: startTimeStr,
          endTime: endTimeStr,
          type: "task",
          itemId: t.id,
          title: t.title,
          note: "Respecting your manually scheduled study block!"
        });
      } catch (e) {}
    });

    const otherPending = pendingTasks.filter((t: any) => !t.scheduledStart);
    
    fallbackList.push(
      { startTime: "09:00", endTime: "10:30", type: "task", itemId: otherPending[0]?.id || null, title: otherPending[0]?.title || "Morning Deep Focus", note: "Mornings are your highest focus peak." },
      { startTime: "10:30", endTime: "10:45", type: "break", itemId: null, title: "Hydrate & Stretch", note: "Take deep diaphragmatic breaths to reset." },
      { startTime: "10:45", endTime: "12:00", type: "task", itemId: otherPending[1]?.id || null, title: otherPending[1]?.title || "Secondary Tasks Study", note: "Power through secondary study lanes." },
      { startTime: "12:30", endTime: "13:30", type: "break", itemId: null, title: "Lunch Break", note: "Disconnect entirely from screens." },
      { startTime: "15:00", endTime: "15:30", type: "habit", itemId: habits[0]?.id || null, title: habits[0]?.name || "Healthy Habit Block", note: "Re-energize your brain." }
    );

    // Sort schedule by start time
    fallbackList.sort((a, b) => a.startTime.localeCompare(b.startTime));

    res.json({
      schedule: fallbackList,
      coachingMessage: "Keep steady! Here is an optimized plan to sail smoothly through your deadlines today."
    });
  }
});

// 3. Task Breakdown Engine
app.post("/api/ai/breakdown", async (req, res) => {
  const db = loadDB();
  const task = db.tasks.find((t: any) => t.id === req.body.taskId);

  if (!task) {
    return res.status(404).json({ error: "Task not found" });
  }

  const systemInstruction = `You are a project planning AI. Break this task into actionable subtasks with durations.
Also provide specific planning tips and calculate a safe ISO start date/time so that the user finishes exactly on time.`;

  const prompt = `Task Title: "${task.title}". Description: "${task.description}". Category: "${task.category}". Deadline: "${task.deadline}". Current Time: "${new Date().toISOString()}"`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      subtasks: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            estimatedMinutes: { type: Type.INTEGER },
            order: { type: Type.INTEGER }
          },
          required: ["title", "estimatedMinutes", "order"]
        }
      },
      totalEstimatedMinutes: { type: Type.INTEGER },
      startBy: { type: Type.STRING, description: "ISO date string of latest start time" },
      tips: { type: Type.ARRAY, items: { type: Type.STRING } }
    },
    required: ["subtasks", "totalEstimatedMinutes", "startBy", "tips"]
  };

  try {
    const result = await callGeminiJSON(systemInstruction, prompt, schema);

    // Save breakdown inside the task
    const idx = db.tasks.findIndex((t: any) => t.id === task.id);
    if (idx !== -1) {
      db.tasks[idx].aiBreakdown = result;
      if (!db.tasks[idx].subtasks) {
        db.tasks[idx].subtasks = [];
      }
      db.tasks[idx].subtasks = result.subtasks.map((st: any, index: number) => ({
        id: `sub_gen_${Date.now()}_${index}`,
        taskId: task.id,
        title: st.title,
        isCompleted: false,
        order: st.order || (index + 1)
      }));
      db.tasks[idx].updatedAt = new Date().toISOString();
      saveDB(db);
    }

    res.json(result);
  } catch (err: any) {
    console.error("Task breakdown generation failed, using fallback:", err);
    // Fallback subtasks
    const fallback = {
      subtasks: [
        { title: "Define Core Outline", estimatedMinutes: 30, order: 1 },
        { title: "Execute Principal Draft", estimatedMinutes: 60, order: 2 },
        { title: "Review and Finalize Polish", estimatedMinutes: 30, order: 3 }
      ],
      totalEstimatedMinutes: 120,
      startBy: new Date(new Date().getTime() + 2 * 3600000).toISOString(),
      tips: ["Start with high energy parts first.", "Use pomodoro blocks of 25 minutes."]
    };

    const idx = db.tasks.findIndex((t: any) => t.id === task.id);
    if (idx !== -1) {
      db.tasks[idx].aiBreakdown = fallback;
      if (!db.tasks[idx].subtasks) {
        db.tasks[idx].subtasks = [];
      }
      db.tasks[idx].subtasks = fallback.subtasks.map((st: any, index: number) => ({
        id: `sub_gen_${Date.now()}_${index}`,
        taskId: task.id,
        title: st.title,
        isCompleted: false,
        order: st.order
      }));
      db.tasks[idx].updatedAt = new Date().toISOString();
      saveDB(db);
    }

    res.json({ ...fallback, error: err.message });
  }
});

// 4. Morning Briefing
app.get("/api/ai/morning-briefing", async (req, res) => {
  const db = loadDB();
  const userId = getUserId(req);
  const user = db.users.find((u: any) => u.id === userId) || db.users[0];
  const pendingTasks = db.tasks.filter((t: any) => t.userId === userId && t.status !== "COMPLETED");
  const habits = db.habits.filter((h: any) => h.userId === userId);

  const systemInstruction = `You are a personal productivity coach. Generate a concise, motivating, and smart morning briefing for ${user?.name || "User"}.
Identify the highest risk tasks and give actionable warnings. Do not be generic.`;

  const prompt = `Current pending tasks: ${JSON.stringify(pendingTasks)}. Current habits: ${JSON.stringify(habits)}. Time: ${new Date().toISOString()}`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      greeting: { type: Type.STRING, description: `Warm custom greeting using the name ${user?.name || "User"}` },
      urgentAlert: { type: Type.STRING, nullable: true, description: "Immediate major priority warning if any, or null" },
      topThreePriorities: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Max 3 critical actions" },
      motivationalNote: { type: Type.STRING, description: "Short motivational quote or coaching advice" },
      estimatedFocusTime: { type: Type.STRING, description: "Format e.g. '3 hours 45 minutes'" },
      riskWarnings: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Warnings about missed deadlines if user stalls" }
    },
    required: ["greeting", "topThreePriorities", "motivationalNote", "estimatedFocusTime", "riskWarnings"]
  };

  try {
    const result = await callGeminiJSON(systemInstruction, prompt, schema);
    res.json(result);
  } catch (err: any) {
    res.json({
      greeting: "Good morning, Nishant! Let's power through your pending tasks and guard your schedule today.",
      urgentAlert: "Your Physics II Exam Prep is due very soon!",
      topThreePriorities: [
        "Revise Faraday's Law inductions",
        "Train ML sequence LSTM classifier",
        "Settle utility electricity bill"
      ],
      motivationalNote: "Procrastination is just a habit. Action is the cure. You can do this!",
      estimatedFocusTime: "5 hours 15 minutes",
      riskWarnings: ["Physics Prep has extremely low buffer. Delaying beyond 10 AM will put your quiz score at high risk!"],
      error: err.message
    });
  }
});

// 5. Global Deadline / Risk Assessment
app.post("/api/ai/risk-assessment", async (req, res) => {
  const db = loadDB();
  const userId = getUserId(req);
  const pendingTasks = db.tasks.filter((t: any) => t.userId === userId && t.status !== "COMPLETED");

  if (pendingTasks.length === 0) {
    return res.json({ riskAssessments: [] });
  }

  const systemInstruction = `You are an executive chief-of-staff. Assess each pending task and compute a risk score between 0.0 (perfectly safe) and 1.0 (imminent failure to meet deadline).
Also write a contextual, urgent, highly encouraging reminder warning for tasks at risk.`;

  const prompt = `Assess these pending tasks: ${JSON.stringify(pendingTasks)}. Current time is ${new Date().toISOString()}`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      riskAssessments: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            taskId: { type: Type.STRING },
            riskScore: { type: Type.NUMBER, description: "Between 0.0 and 1.0" },
            reasoning: { type: Type.STRING },
            contextualReminder: { type: Type.STRING, description: "Contextual coaching reminder" }
          },
          required: ["taskId", "riskScore", "reasoning", "contextualReminder"]
        }
      }
    },
    required: ["riskAssessments"]
  };

  try {
    const result = await callGeminiJSON(systemInstruction, prompt, schema);

    // Write risk scores back to database
    result.riskAssessments.forEach((ra: any) => {
      const idx = db.tasks.findIndex((t: any) => t.id === ra.taskId);
      if (idx !== -1) {
        db.tasks[idx].aiRiskScore = ra.riskScore;
        // Optionally inject a reminder
        if (ra.riskScore > 0.5) {
          const reminderExists = db.tasks[idx].reminders.some((rem: any) => rem.type === "IN_APP" && !rem.sent);
          if (!reminderExists) {
            db.tasks[idx].reminders.unshift({
              id: "rem_gen_" + Date.now(),
              taskId: ra.taskId,
              userId: userId,
              triggerAt: new Date().toISOString(),
              type: "IN_APP",
              message: ra.contextualReminder,
              sent: false
            });
            // Also put it in the notifications queue
            db.notifications.unshift({
              id: "n_" + Date.now(),
              userId: userId,
              title: "⚠️ Proactive Risk Alert",
              body: ra.contextualReminder,
              type: "deadline_warning",
              isRead: false,
              createdAt: new Date().toISOString()
            });
          }
        }
      }
    });

    saveDB(db);
    res.json(result);
  } catch (err: any) {
    // Quick procedural calculations as a fallback
    const fallbackList = pendingTasks.map((t: any) => {
      let riskScore = 0.2;
      if (t.deadline) {
        const diffHrs = (new Date(t.deadline).getTime() - new Date().getTime()) / (1000 * 3600);
        const estimatedHrs = (t.estimatedMinutes || 60) / 60;
        const buffer = diffHrs / estimatedHrs;
        riskScore = Math.max(0, Math.min(1, 1 - (buffer / 3)));
      }
      return {
        taskId: t.id,
        riskScore: parseFloat(riskScore.toFixed(2)),
        reasoning: "Automated safe fallback estimate based on hours until deadline.",
        contextualReminder: `Time is ticking for ${t.title}. Get a headstart now!`
      };
    });
    res.json({ riskAssessments: fallbackList, error: err.message });
  }
});

// 6. Voice-to-Task Parser
app.post("/api/ai/voice", async (req, res) => {
  const { transcript } = req.body;
  if (!transcript) {
    return res.status(400).json({ error: "Transcript is empty" });
  }

  const systemInstruction = `You are a natural language task extraction agent. Parse the transcript and return a structured task JSON object.
Follow standard rules:
- Extract logical priority: CRITICAL, HIGH, MEDIUM, or LOW
- Calculate the correct ISO deadline based on context. Note: Current Time is: ${new Date().toISOString()}.
  - 'tomorrow 3pm' -> tomorrow's date at 15:00.
  - 'Friday midnight' -> Friday's date at 23:59.
- Infer estimatedMinutes based on task scale.
- Infer standard categories: assignment, exam, meeting, payment, personal, other.`;

  const prompt = `Voice transcript: "${transcript}"`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      category: { type: Type.STRING, description: "Must be assignment, meeting, payment, exam, personal, or other" },
      deadline: { type: Type.STRING, nullable: true, description: "ISO format string or null" },
      priority: { type: Type.STRING, description: "CRITICAL, HIGH, MEDIUM, or LOW" },
      estimatedMinutes: { type: Type.INTEGER, nullable: true },
      description: { type: Type.STRING }
    },
    required: ["title", "category", "priority", "description"]
  };

  try {
    const result = await callGeminiJSON(systemInstruction, prompt, schema);
    res.json(result);
  } catch (err: any) {
    // Rule-based fallback
    res.json({
      title: transcript.substring(0, 40),
      category: "personal",
      deadline: null,
      priority: "MEDIUM",
      estimatedMinutes: 30,
      description: transcript,
      error: err.message
    });
  }
});

// 7. Conversational AI Chat with action engine
app.post("/api/ai/chat", async (req, res) => {
  const db = loadDB();
  const userId = getUserId(req);
  const { message, context = "general" } = req.body;

  if (!message) {
    return res.status(400).json({ error: "Message is required" });
  }

  const userTasks = db.tasks.filter((t: any) => t.userId === userId);
  const userHabits = db.habits.filter((h: any) => h.userId === userId);

  const systemInstruction = `You are "PRIO Proactive Companion", a supportive, direct, and elite chief-of-staff productivity coach.
You have access to the user's tasks: ${JSON.stringify(userTasks)} and habits: ${JSON.stringify(userHabits)}.
You can converse naturally, offer stellar guidance, and actively trigger backend actions!
To trigger actions, include them in the 'actions' array in your JSON output.
Supported Action Types:
1. CREATE_TASK: data must contain: { title, priority: "CRITICAL|HIGH|MEDIUM|LOW", category, deadline: "ISO string", estimatedMinutes }
2. UPDATE_TASK: must contain: taskId, data: { status: "COMPLETED|IN_PROGRESS", priority, deadline }
3. CREATE_REMINDER: must contain: taskId, triggerAt: "ISO string", message
Return a JSON object containing your response 'message' and an optional 'actions' array.`;

  const prompt = `User says: "${message}". Context setting: ${context}. Respond appropriately.`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      message: { type: Type.STRING, description: "Natural, supportive, expert conversational response." },
      actions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING, description: "CREATE_TASK, UPDATE_TASK, or CREATE_REMINDER" },
            taskId: { type: Type.STRING, nullable: true },
            data: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                priority: { type: Type.STRING },
                category: { type: Type.STRING },
                deadline: { type: Type.STRING },
                estimatedMinutes: { type: Type.INTEGER },
                status: { type: Type.STRING }
              }
            },
            triggerAt: { type: Type.STRING },
            message: { type: Type.STRING }
          },
          required: ["type"]
        }
      }
    },
    required: ["message"]
  };

  try {
    const result = await callGeminiJSON(systemInstruction, prompt, schema);

    // Process actions on our database!
    if (Array.isArray(result.actions)) {
      result.actions.forEach((act: any) => {
        if (act.type === "CREATE_TASK") {
          const tData = act.data || {};
          const newTask = {
            id: "t_" + Date.now() + "_" + Math.floor(Math.random() * 100),
            userId: userId,
            title: tData.title || "Task from Chat",
            description: "Automatically captured via AI Conversation",
            category: tData.category || "personal",
            priority: tData.priority || "MEDIUM",
            status: "PENDING",
            deadline: tData.deadline || null,
            estimatedMinutes: tData.estimatedMinutes || 30,
            actualMinutes: 0,
            tags: ["ai-agent"],
            aiRiskScore: 0.1,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            subtasks: [],
            reminders: []
          };
          db.tasks.push(newTask);
        } else if (act.type === "UPDATE_TASK" && act.taskId) {
          const idx = db.tasks.findIndex((t: any) => t.id === act.taskId);
          if (idx !== -1) {
            db.tasks[idx] = {
              ...db.tasks[idx],
              ...act.data,
              updatedAt: new Date().toISOString()
            };
            if (act.data?.status === "COMPLETED") {
              db.tasks[idx].completedAt = new Date().toISOString();
            }
          }
        } else if (act.type === "CREATE_REMINDER" && act.taskId) {
          const idx = db.tasks.findIndex((t: any) => t.id === act.taskId);
          if (idx !== -1) {
            db.tasks[idx].reminders.push({
              id: "rem_" + Date.now(),
              taskId: act.taskId,
              userId: userId,
              triggerAt: act.triggerAt || new Date().toISOString(),
              type: "IN_APP",
              message: act.message || "Reminder alert",
              sent: false
            });
          }
        }
      });
      saveDB(db);
    }

    // Persist conversation history
    const convIdx = db.conversations.findIndex((c: any) => c.context === context);
    const userMsg = { role: "user", content: message, timestamp: new Date().toISOString() };
    const modelMsg = { role: "model", content: result.message, timestamp: new Date().toISOString() };

    if (convIdx !== -1) {
      db.conversations[convIdx].messages.push(userMsg, modelMsg);
      db.conversations[convIdx].updatedAt = new Date().toISOString();
    } else {
      db.conversations.push({
        id: "c_" + Date.now(),
        userId: "u1",
        messages: [userMsg, modelMsg],
        context,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }

    saveDB(db);
    res.json(result);
  } catch (err: any) {
    res.json({
      message: `I've noted that! Under normal operation, I'd process this using our Gemini intelligence. (Fallback mode enabled: ${err.message})`,
      actions: []
    });
  }
});


// -----------------------------------------------------------------------------
// VITE DEV SERVER / PRODUCTION SERVING
// -----------------------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
