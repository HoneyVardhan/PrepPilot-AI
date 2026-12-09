import { getJudge0Env } from "@/lib/env";
import type { CodingTestCase, CodingTestResult, SubmissionStatus } from "@/types/database";

export class Judge0ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "Judge0ConfigError";
  }
}

interface Judge0SubmissionResponse {
  stdout: string | null;
  stderr: string | null;
  compile_output: string | null;
  message: string | null;
  time: string | null;
  memory: number | null;
  status: {
    id: number;
    description: string;
  };
}

function encodeBase64(text: string): string {
  return Buffer.from(text, "utf-8").toString("base64");
}

function decodeBase64(value: string | null | undefined): string {
  if (!value) return "";
  try {
    return Buffer.from(value, "base64").toString("utf-8");
  } catch {
    return value;
  }
}

function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
}

function mapJudge0Status(statusId: number): SubmissionStatus {
  // Judge0 Status IDs:
  // 3: Accepted, 4: Wrong Answer, 5: Time Limit Exceeded, 6: Compilation Error, 7..12: Runtime Error
  if (statusId === 3) return "accepted";
  if (statusId === 4) return "wrong_answer";
  if (statusId === 5) return "time_limit_exceeded";
  if (statusId === 6) return "compilation_error";
  if (statusId >= 7 && statusId <= 12) return "runtime_error";
  return "error";
}

async function runSingleTestCase(
  sourceCode: string,
  stdin: string,
  expectedOutput: string
): Promise<Judge0SubmissionResponse> {
  const { apiUrl, rapidApiKey, rapidApiHost, authToken, pythonLanguageId, isConfigured } =
    getJudge0Env();

  if (!isConfigured || !apiUrl) {
    throw new Judge0ConfigError(
      "Judge0 code execution is not configured. Set JUDGE0_API_URL (and JUDGE0_RAPIDAPI_KEY if using RapidAPI)."
    );
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (rapidApiKey) {
    headers["X-RapidAPI-Key"] = rapidApiKey;
    if (rapidApiHost) {
      headers["X-RapidAPI-Host"] = rapidApiHost;
    } else {
      try {
        headers["X-RapidAPI-Host"] = new URL(apiUrl).host;
      } catch {
        // ignore invalid URL parse
      }
    }
  }
  if (authToken) {
    headers["X-Auth-Token"] = authToken;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(
      `${apiUrl}/submissions?base64_encoded=true&wait=true`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          language_id: pythonLanguageId,
          source_code: encodeBase64(sourceCode),
          stdin: encodeBase64(stdin),
          expected_output: encodeBase64(expectedOutput),
          cpu_time_limit: 2,
          wall_time_limit: 5,
          memory_limit: 128000,
        }),
        signal: controller.signal,
      }
    );

    if (!res.ok) {
      const errorText = await res.text().catch(() => "");
      throw new Error(
        `Judge0 returned HTTP ${res.status}${errorText ? `: ${errorText.slice(0, 200)}` : ""}`
      );
    }

    return (await res.json()) as Judge0SubmissionResponse;
  } finally {
    clearTimeout(timeout);
  }
}

export async function executePythonAgainstTestCases(input: {
  sourceCode: string;
  testCases: CodingTestCase[];
  mode: "run" | "submit";
}): Promise<{
  status: SubmissionStatus;
  passedCount: number;
  totalCount: number;
  executionTimeMs: number | null;
  memoryKb: number | null;
  stdout: string;
  stderr: string;
  testResults: CodingTestResult[];
}> {
  const { isConfigured } = getJudge0Env();
  if (!isConfigured) {
    throw new Judge0ConfigError(
      "Judge0 execution provider is not configured. Add JUDGE0_API_URL and credentials to .env.local to run Python code."
    );
  }

  const casesToRun =
    input.mode === "run"
      ? input.testCases.filter((tc) => !tc.is_hidden)
      : input.testCases;

  const selectedCases = casesToRun.length > 0 ? casesToRun : input.testCases.slice(0, 2);

  const testResults: CodingTestResult[] = [];
  let passedCount = 0;
  let maxTimeMs = 0;
  let maxMemoryKb = 0;
  let overallStatus: SubmissionStatus = "accepted";
  let firstStdout = "";
  let firstStderr = "";

  for (let i = 0; i < selectedCases.length; i++) {
    const tc = selectedCases[i];
    const res = await runSingleTestCase(
      input.sourceCode,
      tc.input,
      tc.expected_output
    );

    const stdout = decodeBase64(res.stdout);
    const stderr = decodeBase64(res.stderr);
    const compileOut = decodeBase64(res.compile_output);
    const message = decodeBase64(res.message);

    if (i === 0) {
      firstStdout = stdout;
      firstStderr = stderr || compileOut || message;
    }

    const timeMs = res.time ? Math.round(parseFloat(res.time) * 1000) : null;
    const memoryKb = res.memory ?? null;
    if (timeMs !== null && timeMs > maxTimeMs) maxTimeMs = timeMs;
    if (memoryKb !== null && memoryKb > maxMemoryKb) maxMemoryKb = memoryKb;

    const mapped = mapJudge0Status(res.status.id);
    const outputMatched =
      mapped === "accepted" ||
      (res.status.id === 3 ||
        (res.status.id !== 5 &&
          res.status.id !== 6 &&
          !(res.status.id >= 7 && res.status.id <= 12) &&
          normalizeOutput(stdout) === normalizeOutput(tc.expected_output)));

    const passed = outputMatched && res.status.id === 3;
    if (passed) {
      passedCount += 1;
    } else if (overallStatus === "accepted") {
      overallStatus = mapped === "accepted" ? "wrong_answer" : mapped;
    }

    testResults.push({
      index: i + 1,
      is_hidden: tc.is_hidden,
      passed,
      status: res.status.description,
      time_ms: timeMs,
      memory_kb: memoryKb,
      actual_output: tc.is_hidden ? undefined : stdout.trim(),
      expected_output: tc.is_hidden ? undefined : tc.expected_output.trim(),
      error_message: stderr || compileOut || message || undefined,
    });

    // Stop early on compilation error or timeout
    if (overallStatus === "compilation_error") {
      break;
    }
  }

  return {
    status: overallStatus,
    passedCount,
    totalCount: selectedCases.length,
    executionTimeMs: maxTimeMs > 0 ? maxTimeMs : null,
    memoryKb: maxMemoryKb > 0 ? maxMemoryKb : null,
    stdout: firstStdout,
    stderr: firstStderr,
    testResults,
  };
}
