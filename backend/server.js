const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST", "PUT", "DELETE"]
    }
});

app.get("/", (req, res) => {
    res.send("Equipment Tracker Backend is running!");
});

app.get("/api/health", (req, res) => {
    res.json({
        status: "success",
        message: "Backend connected successfully"
    });
});

io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    socket.on("disconnect", () => {
        console.log("Client disconnected:", socket.id);
    });
});

const PORT = 5000;

server.listen(PORT, () => {
    console.log(`Backend running at http://localhost:${PORT}`);
});
