import type { Express } from "express";
import { createServer, type Server } from "http";
import { portfolioResponse, type PortfolioAction } from "./portfolio-ai";

export async function registerRoutes(app: Express): Promise<Server> {
  const actions: PortfolioAction[] = ["chat", "translate", "optimize-pdf"];
  for (const action of actions) {
    app.post("/api/" + action, async (req, res) => {
      const result = await portfolioResponse(action, req.body);
      res.status(result.status).set("Cache-Control", "no-store").json(await result.json());
    });
  }
  return createServer(app);
}
