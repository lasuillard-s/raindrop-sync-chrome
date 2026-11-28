import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const workflow = readFileSync(".github/workflows/release.yaml", "utf8");
const script = workflow
  .split("      - name: Publish to Chrome Web Store\n")[1]
  .split("        run: |\n")[1]
  .split("\n")
  .map((line) => line.replace(/^ {10}/, ""))
  .join("\n");

/**
 * Runs the release step with mocked Chrome Web Store requests.
 * @param upload Upload response body.
 * @param statuses Status response bodies.
 * @returns The shell result and requested URLs.
 */
function runPublish(upload: string, statuses: string[] = []) {
  const dir = mkdtempSync(join(tmpdir(), "release-workflow-"));
  const calls = join(dir, "calls");
  try {
    const result = spawnSync(
      "bash",
      [
        "-c",
        `
          curl() {
            local url="" arg auth=false
            for arg in "$@"; do
              case "$arg" in
                https://chromewebstore.googleapis.com/*) url="$arg" ;;
                "Authorization: Bearer ""test") auth=true ;;
              esac
            done
            [[ "$auth" == true ]] || return 1
            echo "$url" >> "$CALLS"
            case "$url" in
              *:upload) printf '%s' "$UPLOAD" ;;
              *:fetchStatus)
                local count
                count=$(grep -c ':fetchStatus$' "$CALLS")
                local response
                response=$(printf '%s\\n' "$STATUSES" | sed -n "\${count}p")
                [[ "$response" != HTTP_ERROR ]] || return 22
                printf '%s' "$response"
                ;;
              *:publish) printf '%s' '{}' ;;
              *) return 1 ;;
            esac
          }
          sleep() { :; }
          ${script}
        `,
      ],
      {
        encoding: "utf8",
        env: {
          ...process.env,
          ACCESS_TOKEN: "test",
          PUBLISHER_ID: "publisher",
          EXTENSION_ID: "extension",
          CALLS: calls,
          UPLOAD: upload,
          STATUSES: statuses.join("\n"),
        },
      },
    );
    return {
      ...result,
      calls: readFileSync(calls, "utf8").trim().split("\n"),
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("Chrome Web Store release workflow", () => {
  it("publishes an immediately successful upload", () => {
    const result = runPublish('{"uploadState":"SUCCEEDED"}');
    expect(result.status).toBe(0);
    expect(result.calls.map((url) => url.split(":").pop())).toEqual([
      "upload",
      "publish",
    ]);
  });

  it("polls until an asynchronous upload succeeds before publishing", () => {
    const result = runPublish('{"uploadState":"IN_PROGRESS"}', [
      '{"lastAsyncUploadState":"IN_PROGRESS"}',
      '{"lastAsyncUploadState":"SUCCEEDED"}',
    ]);
    expect(result.status).toBe(0);
    expect(result.calls.map((url) => url.split(":").pop())).toEqual([
      "upload",
      "fetchStatus",
      "fetchStatus",
      "publish",
    ]);
  });

  it.each([
    ['{"uploadState":"FAILED"}', []],
    ['{"uploadState":"IN_PROGRESS"}', ['{"lastAsyncUploadState":"FAILED"}']],
    ['{"uploadState":"IN_PROGRESS"}', ['{"lastAsyncUploadState":"NOT_FOUND"}']],
    ['{"uploadState":"IN_PROGRESS"}', ["{}"]],
    ['{"uploadState":"IN_PROGRESS"}', ["HTTP_ERROR"]],
    ["{}", []],
    ["invalid json", []],
  ])(
    "does not publish an unsuccessful or invalid response",
    (upload, statuses) => {
      const result = runPublish(upload, statuses);
      expect(result.status).not.toBe(0);
      expect(result.calls.some((url) => url.endsWith(":publish"))).toBe(false);
    },
  );

  it("times out without publishing when processing does not finish", () => {
    const result = runPublish(
      '{"uploadState":"IN_PROGRESS"}',
      Array(30).fill('{"lastAsyncUploadState":"IN_PROGRESS"}'),
    );
    expect(result.status).not.toBe(0);
    expect(
      result.calls.filter((url) => url.endsWith(":fetchStatus")),
    ).toHaveLength(30);
    expect(result.calls.some((url) => url.endsWith(":publish"))).toBe(false);
  });
});
