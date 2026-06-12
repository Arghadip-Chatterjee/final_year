"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Loader2, FileText, CheckCircle, AlertCircle } from "lucide-react";
import RepoInput from "./RepoInput";
import ReportViewer from "./ReportViewer";

export default function AnalysisDashboard() {
    const [status, setStatus] = useState<"idle" | "loading_repo" | "analyzing" | "generating_report" | "done" | "error">("idle");
    const [error, setError] = useState("");
    const [repoDetails, setRepoDetails] = useState<any>(null);
    const [progress, setProgress] = useState(0);
    const [currentFile, setCurrentFile] = useState("");
    const [report, setReport] = useState("");
    const [analyzedFilesCount, setAnalyzedFilesCount] = useState(0);

    const handleAnalyze = async (url: string) => {
        setStatus("loading_repo");
        setError("");
        setReport("");
        setProgress(0);
        setAnalyzedFilesCount(0);
        setRepoDetails(null);

        try {
            // 1. Fetch Repo Details
            const repoRes = await fetch(`/api/github/repo?url=${encodeURIComponent(url)}`);
            const repoData = await repoRes.json();

            if (!repoRes.ok) throw new Error(repoData.error || "Failed to fetch repo");

            setRepoDetails(repoData);
            setStatus("analyzing");

            const filesToAnalyze = repoData.files.filter((f: any) =>
                // Code files
                (f.path.endsWith('.ts') || f.path.endsWith('.tsx') || f.path.endsWith('.js') || f.path.endsWith('.jsx') ||
                    f.path.endsWith('.py') || f.path.endsWith('.java') || f.path.endsWith('.go') || f.path.endsWith('.rs') ||
                    f.path.endsWith('.md') || f.path.endsWith('.json') || f.path.endsWith('.css') || f.path.endsWith('.html')) ||
                // Config & Documentation
                (f.path.toLowerCase() === 'readme') ||
                (f.path.toLowerCase() === 'dockerfile') ||
                (f.path.toLowerCase() === 'package.json')
            ).filter((f: any) =>
                !f.path.includes('node_modules') &&
                !f.path.includes('package-lock.json') &&
                !f.path.includes('yarn.lock') &&
                !f.path.includes('dist/') &&
                !f.path.includes('.git/')
            ).slice(0, 10); // Limit to 10 files for demo/MVP to save tokens and time

            const analyses = [];

            for (let i = 0; i < filesToAnalyze.length; i++) {
                const file = filesToAnalyze[i];
                setCurrentFile(file.path);

                // Fetch Content
                const contentRes = await fetch(`/api/github/content?owner=${repoData.owner}&repo=${repoData.name}&path=${encodeURIComponent(file.path)}`);
                const contentData = await contentRes.json();

                if (contentRes.ok) {
                    // Analyze File
                    const analyzeRes = await fetch("/api/analyze/file", {
                        method: "POST",
                        body: JSON.stringify({
                            content: contentData.content,
                            path: file.path,
                            language: file.path.split('.').pop()
                        })
                    });
                    const analyzeData = await analyzeRes.json();
                    if (analyzeRes.ok) {
                        analyses.push({ path: file.path, analysis: analyzeData.analysis });
                    }
                }

                setAnalyzedFilesCount(prev => prev + 1);
                setProgress(((i + 1) / filesToAnalyze.length) * 100);
            }

            setStatus("generating_report");
            setCurrentFile("Generating Final Report...");

            // Generate Report
            const reportRes = await fetch("/api/analyze/report", {
                method: "POST",
                body: JSON.stringify({
                    repoName: repoData.repo,
                    fileAnalyses: analyses
                })
            });
            const reportData = await reportRes.json();

            if (!reportRes.ok) throw new Error(reportData.error || "Failed to generate report");

            setReport(reportData.report);
            setStatus("done");

        } catch (err: any) {
            console.error(err);
            setError(err.message || "Something went wrong");
            setStatus("error");
        }
    };

    return (
        <div className="w-full max-w-5xl mx-auto space-y-12">
            <div className="text-center space-y-6">
                <motion.h1
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-5xl font-extrabold tracking-tight sm:text-7xl bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400"
                >
                    GitHub Repo Analyzer
                </motion.h1>
                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-xl text-gray-300 max-w-3xl mx-auto"
                >
                    Generate comprehensive technical documentation and insights from your repositories in seconds using AI.
                </motion.p>
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-2xl"
            >
                <RepoInput onAnalyze={handleAnalyze} isLoading={status !== "idle" && status !== "done" && status !== "error"} />
            </motion.div>

            {error && (
                <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg flex items-center justify-center gap-2">
                    <AlertCircle className="w-5 h-5" />
                    {error}
                </div>
            )}

            {(status === "analyzing" || status === "loading_repo" || status === "generating_report") && (
                <div className="mt-8 max-w-2xl mx-auto">
                    <div className="mb-2 flex justify-between text-sm font-medium text-gray-700 dark:text-gray-300">
                        <span>{status === "loading_repo" ? "Fetching Repo..." : status === "generating_report" ? "Finalizing..." : `Analyzing: ${currentFile}`}</span>
                        <span>{Math.round(progress)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700 overflow-hidden">
                        <motion.div
                            className="bg-blue-600 h-2.5 rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 0.5 }}
                        />
                    </div>
                    <div className="mt-4 flex justify-center text-gray-500 text-sm gap-2 items-center">
                        <Loader2 className="w-4 h-4 animate-spin" /> Processing...
                    </div>
                </div>
            )}

            {status === "done" && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-8"
                >
                    <div className="flex items-center justify-center gap-2 text-green-600 mb-6">
                        <CheckCircle className="w-6 h-6" />
                        <span className="font-semibold text-lg">Analysis Complete</span>
                    </div>
                    <ReportViewer report={report} />
                </motion.div>
            )}
        </div>
    );
}
