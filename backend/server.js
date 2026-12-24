
const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const db = require("./database");

// 1. Create Express application
const app = express();

// 2. Create HTTP server
const server = http.createServer(app);

// 3. Attach Socket.IO to HTTP server
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

// 4. Configure Express middleware
app.use(cors());
app.use(express.json());

app.use(cors({
  origin: "http://localhost:5173"
}));

app.use(express.json());
const PORT = 5000;
const JWT_SECRET = process.env.JWT_SECRET || "equipment-tracker-dev-secret";

app.use(cors({
  origin: [
    "http://localhost:3000",
    "http://localhost:5173"
  ]
}));app.use(express.json());

// Database


db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS equipment (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    status TEXT NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
  )`);
});

// Homepage
app.get("/", (req, res) => {
  res.send("Equipment Tracker Backend is running!");
});

// Health
app.get("/api/health", (req, res) => {
  res.json({ status: "success", message: "Backend connected successfully" });
});

// Register
app.post("/register", async (req, res) => {
  const { username, password } = req.body;

  if (typeof username !== "string" ||
      typeof password !== "string" ||
      username.trim().length < 3 ||
      password.length < 8) {
    return res.status(400).json({ error: "Invalid username or password" });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 12);

    db.run(
      "INSERT INTO users (username, password) VALUES (?, ?)",
      [username.trim(), hashedPassword],
      function (err) {
        if (err) {
          return res.status(err.code === "SQLITE_CONSTRAINT" ? 409 : 500)
            .json({ error: err.message });
        }
        res.status(201).json({ message: "User registered successfully" });
      }
    );
  } catch (err) {
    res.status(500).json({ error: "Registration failed" });
  }
});

// Login
app.post("/login", (req, res) => {
  const { username, password } = req.body;

  if (typeof username !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Username and password required" });
  }

  db.get(
    "SELECT * FROM users WHERE username = ?",
    [username.trim()],
    async (err, user) => {
      if (err) return res.status(500).json({ error: "Database error" });
      if (!user) return res.status(401).json({ error: "Invalid credentials" });

      try {
        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return res.status(401).json({ error: "Invalid credentials" });

        const token = jwt.sign(
          { id: user.id, username: user.username },
          JWT_SECRET,
          { expiresIn: "2h" }
        );

        res.json({ message: "Login successful", token, username: user.username });
      } catch (err) {
        res.status(500).json({ error: "Login failed" });
      }
    }
  );
});

// Equipment list
app.get("/equipment", (req, res) => {
  db.all("SELECT * FROM equipment", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Add equipment
app.post("/equipment", (req, res) => {
  const { name, type, status } = req.body;

  if (!name || !type || !status) {
    return res.status(400).json({ error: "All fields are required" });
  }

  db.run(
    "INSERT INTO equipment (name, type, status) VALUES (?, ?, ?)",
    [name, type, status],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });

      const equipment = { id: this.lastID, name, type, status };
      io.emit("equipmentAdded", equipment);
      res.status(201).json({ message: "Equipment added successfully", equipment });
    }
  );
});

// Update equipment
app.put("/equipment/:id", (req, res) => {
  const { name, type, status } = req.body;
  const { id } = req.params;

  if (!name || !type || !status) {
    return res.status(400).json({ error: "All fields are required" });
  }

  db.run(
    "UPDATE equipment SET name = ?, type = ?, status = ? WHERE id = ?",
    [name, type, status, id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (!this.changes) return res.status(404).json({ error: "Equipment not found" });

      io.emit("equipmentUpdated", { id: Number(id), name, type, status });
      res.json({ message: "Equipment updated successfully" });
    }
  );
});

// Delete equipment
app.delete("/equipment/:id", (req, res) => {
  db.run("DELETE FROM equipment WHERE id = ?", [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (!this.changes) return res.status(404).json({ error: "Equipment not found" });

    io.emit("equipmentDeleted", { id: Number(req.params.id) });
    res.json({ message: "Equipment deleted successfully" });
  });
});

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});

io.on("connection", (socket) => {
  console.log("Socket.IO client connected:", socket.id);

  socket.on("disconnect", (reason) => {
    console.log(
      "Socket.IO client disconnected:",
      socket.id,
      reason
    );
  });
});
// Start server
server.listen(5000, () => {
  console.log("Server running on port 5000");
});