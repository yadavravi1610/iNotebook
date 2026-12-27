require("dotenv").config();

const mongoose = require("mongoose");
const dbToConnect = require("./db/db");

const express = require("express");
const app = express();
// Proxies to trust, so that req.ip is the real client IP (rate limits need it).
// NGINX on this machine is "loopback". Behind an AWS load balancer as well, set
// TRUST_PROXY="loopback, uniquelocal" in .env
app.set("trust proxy", process.env.TRUST_PROXY || "loopback");
const cors = require('cors')
const helmet = require("helmet")
const UserRoute = require("./routes/UserRoute")
const NoteRoute = require("./routes/NoteRoute")
const ErrorHandler = require("./middleware/ErrorHandler")
// Sites that may call this API. For local work set CORS_ORIGINS=http://localhost:5173 in .env
// (several: separate them with commas)
const allowedOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(",").map((origin) => origin.trim())
    : [
        "https://inotebook.ravidevstudio.com",
        "https://www.inotebook.ravidevstudio.com"
      ];
app.use(helmet())
app.use(cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "token"],
    credentials: true
  }));
app.use(express.json())

// A load balancer sends traffic here only while this answers 200
app.get("/api/health", (req, res) => {
    const healthy = mongoose.connection.readyState === 1;
    res.status(healthy ? 200 : 503).json({ success: healthy });
})

app.use("/api/user", UserRoute)
app.use("/api/notes", NoteRoute)

// Must stay after all the routes
app.use(ErrorHandler)

// Take requests only after the database is connected
dbToConnect().then(() => {
    app.listen(process.env.PORT, ()=>{
        console.log(`Server running on port ${process.env.PORT}`);
    })
})

