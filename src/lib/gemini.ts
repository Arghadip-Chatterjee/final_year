import { GoogleGenerativeAI } from "@google/generative-ai";

if (!process.env.GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY is not set.");
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export const gemini = genAI;

export const modelFlash = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
export const modelPro = genAI.getGenerativeModel({ model: "gemini-2.5-pro" });
