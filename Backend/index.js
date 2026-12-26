require("dotenv").config();

const dbToConnect = require("./db/db");
dbToConnect();


const express = require("express");
const app = express();
// NGINX runs on this machine: trust it so that req.ip is the real client IP (rate limits need it)
app.set("trust proxy", "loopback");
const cors = require('cors')
const helmet = require("helmet")
const UserRoute = require("./routes/UserRoute")
const NoteRoute = require("./routes/NoteRoute")
const ErrorHandler = require("./middleware/ErrorHandler")
// app.use(cors({ origin: ["http://localhost:5173", "http://localhost:5174"] }));
app.use(helmet())
app.use(cors({
    origin: [
      "https://inotebook.ravidevstudio.com",
      "https://www.inotebook.ravidevstudio.com"
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "token"],
    credentials: true
  }));
app.use(express.json())

app.use("/api/user", UserRoute)
app.use("/api/notes", NoteRoute)

// Must stay after all the routes
app.use(ErrorHandler)

app.listen(process.env.PORT, ()=>{
    console.log(`Server running on port ${process.env.PORT}`);
})

