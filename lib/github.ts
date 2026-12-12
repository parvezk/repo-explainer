const MAX_KB = 2_000_000;

export function parseRepo(url: string) {
  const match = url.trim().match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w-]+)\/([\w.-]+)/i);
  if (!match) throw new Error("Enter a GitHub repository URL, like https://github.com/owner/name.");
  return `${match[1]}/${match[2].replace(/\.git$/, "")}`;
}

// Checks the limits and returns the latest commit, which is the cache key.
export async function checkRepo(repo: string) {
  // No token is sent, so private repos look exactly like missing ones.
  const res = await fetch(`https://api.github.com/repos/${repo}`, { cache: "no-store" });
  if (res.status === 404)
    throw new Error("That repository is private or doesn't exist. Only public repositories work.");
  if (!res.ok) throw new Error(`GitHub answered ${res.status}. Try again in a few minutes.`);
  const { full_name, size, default_branch } = await res.json();
  if (size > MAX_KB)
    throw new Error(`That repository is ${Math.round(size / 1000)} MB. The limit is 2 GB.`);

  const commit = await fetch(
    `https://api.github.com/repos/${full_name}/commits/${default_branch}`,
    {
      headers: { Accept: "application/vnd.github.sha" },
      cache: "no-store",
    },
  );
  if (!commit.ok) throw new Error("GitHub has no commits for that repository.");
  return { repo: full_name as string, sha: await commit.text() };
}
