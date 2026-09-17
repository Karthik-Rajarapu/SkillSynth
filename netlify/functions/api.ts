import serverless from "serverless-http";
import express from "express";
import cors from "cors";
import { apiRouter } from "../../apiRouter";
import { corsOptions } from "./_lib/cors";

const app = express();

app.use(cors(corsOptions));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use("/api", apiRouter);
app.use("/.netlify/functions/api", apiRouter);

export const handler = serverless(app);
