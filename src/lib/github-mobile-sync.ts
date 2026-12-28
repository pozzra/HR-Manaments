import { promises as fs } from "fs";
import path from "path";
import type { HRAdminState } from "./hr-defaults";
import { writeDatabase } from "./db";

const GITHUB_OWNER = "pozzra";
const GITHUB_REPO = "HR-Manaments";

let lastAutoSyncAt = 0;
const AUTO_SYNC_INTERVAL_MS = 300_000;

export interface GitHubMobileVersionInfo {
  version: string;
  versionCode: number | null;
  updateUrl: string;
  releaseNotes: string;
  source: "github-release" | "github-gradle" | "local-gradle" | "fallback";
  commitSha?: string;
  commitMessage?: string;
  checkedAt: string;
}

export function compareSemver(a: string, b: string): number {
  const pa = a
    .trim()
    .replace(/^v/i, "")
    .split(".")
    .map((n) => parseInt(n, 10) || 0);
  const pb = b
    .trim()
    .replace(/^v/i, "")
    .split(".")
    .map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va !== vb) return va - vb;
  }
  return 0;
}

function parseGradleVersion(content: string): {
  versionName: string | null;
  versionCode: number | null;
} {
  const nameMatch = content.match(/versionName\s*=\s*"([^"]+)"/);
  const codeMatch = content.match(/versionCode\s*=\s*(\d+)/);
  return {
    versionName: nameMatch ? nameMatch[1].trim() : null,
    versionCode: codeMatch ? parseInt(codeMatch[1], 10) : null,
  };
}

async function fetchWithTimeout(
  url: string,
  timeoutMs = 4500
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
      headers: {
        "User-Agent": "HR-Admin-Controller",
        Accept: "application/vnd.github+json",
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function detectLatestMobileAppFromGitHub(): Promise<GitHubMobileVersionInfo> {
  const checkedAt = new Date().toISOString();
  let gradleVersion: string | null = null;
  let gradleCode: number | null = null;
  let source: GitHubMobileVersionInfo["source"] = "fallback";

  // 1. Check raw build.gradle.kts from GitHub main branch
  try {
    const gradleRes = await fetchWithTimeout(
      `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/main/Mobile%20App%20Endpoint/app/build.gradle.kts`
    );
    if (gradleRes.ok) {
      const text = await gradleRes.text();
      const parsed = parseGradleVersion(text);
      if (parsed.versionName) {
        gradleVersion = parsed.versionName;
        gradleCode = parsed.versionCode;
        source = "github-gradle";
      }
    }
  } catch {
    // Fallback to local file below
  }

  // Fallback: read local build.gradle.kts if GitHub fetch failed
  if (!gradleVersion) {
    try {
      const localPath = path.join(
        process.cwd(),
        "Mobile App Endpoint",
        "app",
        "build.gradle.kts"
      );
      const localText = await fs.readFile(localPath, "utf8");
      const parsed = parseGradleVersion(localText);
      if (parsed.versionName) {
        gradleVersion = parsed.versionName;
        gradleCode = parsed.versionCode;
        source = "local-gradle";
      }
    } catch {
      // Ignore if not present in serverless bundle
    }
  }

  // 2. Check GitHub Latest Release (for APK download URL + release notes)
  let releaseVersion: string | null = null;
  let releaseApkUrl = "";
  let releaseNotes = "";

  try {
    const relRes = await fetchWithTimeout(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`
    );
    if (relRes.ok) {
      const rel = (await relRes.json()) as {
        tag_name?: string;
        body?: string;
        html_url?: string;
        assets?: { name?: string; browser_download_url?: string }[];
      };
      if (rel.tag_name) {
        releaseVersion = rel.tag_name.replace(/^v/i, "").trim();
      }
      const apkAsset = rel.assets?.find((a) =>
        (a.name || "").toLowerCase().endsWith(".apk")
      );
      releaseApkUrl = apkAsset?.browser_download_url || rel.html_url || "";
      releaseNotes = (rel.body || "").trim();
    }
  } catch {
    // No GitHub release or rate-limited
  }

  // 3. Check latest commit on Mobile App Endpoint for commit message/SHA
  let commitSha: string | undefined;
  let commitMessage: string | undefined;
  try {
    const commitRes = await fetchWithTimeout(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/commits?path=Mobile%20App%20Endpoint&per_page=1`
    );
    if (commitRes.ok) {
      const commits = (await commitRes.json()) as {
        sha?: string;
        commit?: { message?: string };
      }[];
      if (commits[0]) {
        commitSha = commits[0].sha?.slice(0, 7);
        commitMessage = commits[0].commit?.message?.split("\n")[0]?.trim();
      }
    }
  } catch {
    // Optional metadata
  }

  // Choose highest version between GitHub Release and Gradle
  let finalVersion = gradleVersion || releaseVersion || "1.0.0";
  if (
    releaseVersion &&
    (!gradleVersion || compareSemver(releaseVersion, gradleVersion) >= 0)
  ) {
    finalVersion = releaseVersion;
    source = "github-release";
  }

  const defaultNotes =
    releaseNotes ||
    (commitMessage
      ? `Latest update (${commitSha || "main"}): ${commitMessage}`
      : "Bug fixes, faster QR check-in, and UI improvements.");

  return {
    version: finalVersion,
    versionCode: gradleCode,
    updateUrl:
      releaseApkUrl ||
      `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`,
    releaseNotes: defaultNotes,
    source,
    commitSha,
    commitMessage,
    checkedAt,
  };
}

/**
 * Automatically checks GitHub Releases and updates db.settings when a newer
 * release (or its .apk asset URL) becomes available. Throttled to 30s.
 */
export async function autoSyncMobileVersionIfEnabled(
  db: HRAdminState,
  bypassThrottle = false
): Promise<{ changed: boolean; detected: GitHubMobileVersionInfo | null }> {
  if (db.settings.mobileAutoSyncGitHub === false) {
    return { changed: false, detected: null };
  }
  const now = Date.now();
  if (!bypassThrottle && now - lastAutoSyncAt < AUTO_SYNC_INTERVAL_MS) {
    return { changed: false, detected: null };
  }
  lastAutoSyncAt = now;

  try {
    const detected = await detectLatestMobileAppFromGitHub();
    const currentVersion = db.settings.mobileAppVersion || "1.0.0";
    const isNewer = compareSemver(detected.version, currentVersion) > 0;
    const isReleaseApkReady =
      detected.source === "github-release" &&
      detected.updateUrl.toLowerCase().endsWith(".apk") &&
      (isNewer ||
        (compareSemver(detected.version, currentVersion) === 0 &&
          db.settings.mobileUpdateUrl !== detected.updateUrl));

    if (isReleaseApkReady || (isNewer && detected.source === "github-release")) {
      db.settings = {
        ...db.settings,
        mobileAppVersion: detected.version,
        mobileUpdateUrl: detected.updateUrl || db.settings.mobileUpdateUrl || "",
        mobileReleaseNotes:
          detected.releaseNotes || db.settings.mobileReleaseNotes || "",
      };
      await writeDatabase(db);
      return { changed: true, detected };
    }
    return { changed: false, detected };
  } catch {
    return { changed: false, detected: null };
  }
}
