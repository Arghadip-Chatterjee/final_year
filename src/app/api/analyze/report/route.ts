import { NextResponse } from "next/server";
import { modelFlash } from "@/lib/gemini";

export async function POST(request: Request) {
    try {
        const { repoName, fileAnalyses } = await request.json();

        if (!fileAnalyses || !Array.isArray(fileAnalyses)) {
            return NextResponse.json({ error: "Invalid file analyses data" }, { status: 400 });
        }

        const aggregatedContext = fileAnalyses.map((item: any) => `
### File: ${item.path}
${item.analysis}
`).join("\n\n");

        const prompt = `
You are a technical writer creating a comprehensive documentation report for a software project.
Repository Name: ${repoName}

Based on the following file-by-file analysis, generate a High-Level Technical Report for the entire repository.
The report should include:
1. **Executive Summary**: Overview of what the project is.
2. **Architecture**: How the code is structure.
3. **Key Features**: Inferred from the code components.
4. **Tech Stack**: Languages and libraries detected (inferred).
5. **Conclusion**: Overall assessment.

File Analyses Context:
${aggregatedContext} 
`;

        const result = await modelFlash.generateContent(prompt);
        const report = result.response.text();

        return NextResponse.json({ report });

    } catch (error: any) {
        console.error("Report Generation Error:", error);
        return NextResponse.json(
            { error: error.message || "Failed to generate report" },
            { status: 500 }
        );
    }
}
