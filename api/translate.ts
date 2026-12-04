import { portfolioResponse } from "../server/portfolio-ai.js";

export async function POST(request: Request) {
  try {
    return await portfolioResponse("translate", await request.json());
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
}
