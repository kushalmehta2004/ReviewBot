require("dotenv").config();

const express = require("express");
const webhookRouter = require("./webhook");

const app = express();
const port = process.env.PORT || 3000;

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

app.use("/webhook", webhookRouter);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date() });
});

app.listen(port, () => {
  console.log(`ReviewBot listening on port ${port}`);
});
