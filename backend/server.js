
const express = require("express");
const cors = require("cors");
const sqlite3 = require("sqlite3").verbose();
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");    
const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173"
  }
});
const http = require("http");
const { Server } = require("socket.io");
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});
app.use(cors());
app.use(express.json());

// Database connection
const db = new sqlite3.Database("./equipment.db", (err) => {
    if (err) {
        console.error("Database connection failed:", err.message);
    } else {
        console.log("SQLite database connected");
    }
});

// Create equipment table
db.run(`
    CREATE TABLE IF NOT EXISTS equipment (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        status TEXT NOT NULL
    )
`);
app.post("/register", async (req, res) => {
  const { username, password } = req.body;

  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    username.trim().length < 3 ||
    password.length < 8
  ) {
    return res.status(400).json({
      error: "Username must have at least 3 characters and password at least 8."
    });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 12);

    db.run(
      "INSERT INTO users (username, password) VALUES (?, ?)",
      [username.trim(), hashedPassword],
      function (err) {
        if (err) {
          if (err.code === "SQLITE_CONSTRAINT") {
            return res.status(409).json({
              error: "Username already exists"
            });
          }

          return res.status(500).json({
            error: "Could not create account"
          });
        }

        res.status(201).json({
          message: "User registered successfully"
        });
      }
    );
  } catch {
    res.status(500).json({
      error: "Registration failed"
    });
  }
});

app.post("/login", (req, res) => {
  const { username, password } = req.body;

  if (
    typeof username !== "string" ||
    typeof password !== "string"
  ) {
    return res.status(400).json({
      error: "Username and password are required"
    });
  }

  db.get(
    "SELECT * FROM users WHERE username = ?",
    [username.trim()],
    async (err, user) => {
      if (err) {
        return res.status(500).json({
          error: "Database error"
        });
      }

      if (!user) {
        return res.status(401).json({
          error: "Invalid username or password"
        });
      }

      try {
        const validPassword = await bcrypt.compare(
          password,
          user.password
        );

        if (!validPassword) {
          return res.status(401).json({
            error: "Invalid username or password"
          });
        }

        const token = jwt.sign(
          {
            id: user.id,
            username: user.username
          },
          process.env.JWT_SECRET,
          { expiresIn: "2h" }
        );

        res.json({
          message: "Login successful",
          token,
          username: user.username
        });
      } catch {
        res.status(500).json({
          error: "Login failed"
        });
      }
    }
  );
});

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});
// Authenticate Socket.IO connections
io.use((socket, next) => {
  const token = socket.handshake.auth.token;

  if (!token) {
    return next(new Error("Authentication required"));
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    socket.user = decoded;

    next();
  } catch (error) {
    return next(new Error("Invalid or expired token"));
  }
});

// Homepage
app.get("/", (req, res) => {
    res.send("Equipment Tracker Backend is running!");
});

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        status: "success",
        message: "Backend connected successfully"
    });
});

// GET all equipment
app.get("/equipment", (req, res) => {
    db.all("SELECT * FROM equipment", [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.json(rows);
    });
});

// POST - Add equipment
app.post("/equipment", (req, res) => {
    const { name, type, status } = req.body;

    if (!name || !type || !status) {
        return res.status(400).json({
            error: "Name, type and status are required"
        });
    }

    db.run(
        "INSERT INTO equipment (name, type, status) VALUES (?, ?, ?)",
        [name, type, status],
        function (err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            const equipment = {
                id: this.lastID,
                name,
                type,
                status
            };

            io.emit("equipmentAdded", equipment);

            res.status(201).json({
                message: "Equipment added successfully",
                equipment
            });
        }
    );
});

// PUT - Update equipment
// UPDATE equipment
app.put("/equipment/:id", (req, res) => {
  const { id } = req.params;
  const { name, type, status } = req.body;

  if (!name || !type || !status) {
    return res.status(400).json({
      error: "All fields are required"
    });
  }

  db.run(
    `UPDATE equipment
     SET name = ?, type = ?, status = ?
     WHERE id = ?`,
    [name, type, status, id],
    function (err) {
      if (err) {
        console.error("Update error:", err);

        return res.status(500).json({
          error: err.message
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          error: "Equipment not found"
        });
      }

      io.emit("equipmentUpdated", {
  id: Number(id),
  name,
  type,
  status
});

res.json({
  message: "Equipment updated successfully"
}); 
    }
  );
});

// DELETE equipment
app.delete("/equipment/:id", (req, res) => {
  const { id } = req.params;

  db.run(
    "DELETE FROM equipment WHERE id = ?",
    [id],
    function (err) {
      if (err) {
        console.error("Delete error:", err);

        return res.status(500).json({
          error: err.message
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          error: "Equipment not found"
        });
      }

      res.json({
        message: "Equipment deleted successfully"
      });
    }
  );
});

io.on("connection", (socket) => {
  console.log(
    "Authenticated Socket.IO user:",
    socket.user.username
  );

  socket.on("disconnect", (reason) => {
    console.log(
      "Socket disconnected:",
      socket.user.username,
      reason
    );
  });
});

// Start server
const PORT = 5000;

server.listen(PORT, () => {
    console.log(`Backend running at http://localhost:${PORT}`);
});
