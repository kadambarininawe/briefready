require("dotenv").config();

const cors = require("cors");
const express = require("express");
const { rateLimit } = require("express-rate-limit");
const analyseRouter = require("./routes/analyse");

const app = express();

const allowedOrigin = process.env.FRONTEND_URL || "http://localhost:4200";

app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, origin === allowedOrigin);
    },
  }),
);
app.use(express.json({ limit: "20kb" }));
app.use(
  "/api",
  rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many requests. Please try again later." },
  }),
);

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/analyse", analyseRouter);

app.use((err, _req, res, _next) => {
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body must be 20kb or smaller." });
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Request body must contain valid JSON." });
  }

  return res.status(500).json({ error: "Internal server error." });
});

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    process.stdout.write(`Server listening on port ${port}\n`);
  });
}

module.exports = app;
