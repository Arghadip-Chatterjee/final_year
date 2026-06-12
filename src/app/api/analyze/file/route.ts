import { NextResponse } from "next/server";
import { modelFlash } from "@/lib/gemini";

export async function POST(request: Request) {
    try {
        const { content, path, language } = await request.json();

        if (!content || !path) {
            return NextResponse.json({ error: "Missing content or path" }, { status: 400 });
        }

        const prompt = `
You are an expert code reviewer and documentation writer.
Analyze the following code file from a GitHub repository.
File Path: ${path}
Language: ${language || "Unknown"}

Please provide a concise analysis in markdown format including:
1. **Purpose**: What does this file do?
2. **Key Components**: Important functions, classes, or logic.
3. **Observations**: Any notable patterns, best practices, or potential issues.

Code Content:
\`\`\`${language || ""}
${content.slice(0, 30000)} // Gemini has larger context window, we can send more
\`\`\`
`;

        const result = await modelFlash.generateContent(prompt);
        const analysis = result.response.text();

        return NextResponse.json({ analysis });

    } catch (error: any) {
        console.error("Gemini Analysis Error:", error);
        return NextResponse.json(
            { error: error.message || "Failed to analyze file" },
            { status: 500 }
        );
    }
}
