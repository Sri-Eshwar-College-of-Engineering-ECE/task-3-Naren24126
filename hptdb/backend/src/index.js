require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const { doubleCsrf } = require("csrf-csrf");
const connectDB = require("./config/db");
const errorHandler = require("./middleware/errorHandler");
const transactionRoutes = require("./routes/transactions");
const accountRoutes = require("./routes/accounts");
const analyticsRoutes = require("./routes/analytics");

const app = express();
(async () => { await connectDB(); })();

// Security headers — disable crossOriginResourcePolicy to allow frontend cross-origin API calls
app.use(helmet({
  crossOriginResourcePolicy: false,
  crossOriginOpenerPolicy: false,
}));

// Restrict CORS to trusted frontend origin only
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "http://localhost:5173").split(",");
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error("Not allowed by CORS"));
  },
  credentials: true,
  allowedHeaders: ["Content-Type", "x-csrf-token"],
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
}));

app.use(compression());
app.use(cookieParser(process.env.COOKIE_SECRET || "hptdb_cookie_secret"));
app.use(express.json({ limit: "10mb" }));
app.use(morgan("dev"));

// Sanitize MongoDB query operators from user input (NoSQL injection prevention)
app.use(mongoSanitize());

app.use(rateLimit({ windowMs: 60 * 1000, max: 500, message: "Rate limit exceeded" }));

// CSRF protection (double-submit cookie pattern)
const { generateCsrfToken, doubleCsrfProtection } = doubleCsrf({
  getSecret: () => process.env.CSRF_SECRET || "hptdb_csrf_secret_key",
  cookieName: "x-csrf-token",
  cookieOptions: { sameSite: "lax", secure: process.env.NODE_ENV === "production", httpOnly: false },
  size: 64,
  getTokenFromRequest: (req) => req.headers["x-csrf-token"],
});

// Expose CSRF token endpoint (frontend fetches this first)
app.get("/api/csrf-token", (req, res) => {
  const token = generateCsrfToken(req, res);
  res.json({ csrfToken: token });
});

app.use("/api/transactions", doubleCsrfProtection, transactionRoutes);
app.use("/api/accounts", doubleCsrfProtection, accountRoutes);
app.use("/api/analytics", analyticsRoutes);

app.get("/api/health", (req, res) => res.json({ status: "OK", uptime: process.uptime() }));

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`HPTDB Server running on port ${PORT}`));
