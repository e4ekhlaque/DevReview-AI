import re
from typing import Any
from urllib.parse import quote

import httpx

from app.core.config import settings


_GITHUB_SEGMENT = re.compile(r"^[A-Za-z0-9_.-]{1,100}$")


class GitHubServiceError(Exception):
    def __init__(self, status_code: int, detail: str):
        self.status_code = status_code
        self.detail = detail
        super().__init__(detail)


def validate_repository_name(owner: str, name: str) -> None:
    if (
        not _GITHUB_SEGMENT.fullmatch(owner)
        or not _GITHUB_SEGMENT.fullmatch(name)
        or owner in {".", ".."}
        or name in {".", ".."}
    ):
        raise GitHubServiceError(422, "Invalid GitHub repository owner or name.")


async def _get_json(path: str) -> tuple[Any, httpx.Headers]:
    url = f"{settings.github_api_url.rstrip('/')}/{path.lstrip('/')}"
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "DevReview-AI-Code-Reviewer",
    }
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            response = await client.get(url, headers=headers)
    except httpx.TimeoutException as exc:
        raise GitHubServiceError(504, "GitHub did not respond in time.") from exc
    except httpx.RequestError as exc:
        raise GitHubServiceError(502, "Could not connect to GitHub.") from exc

    if response.status_code == 404:
        raise GitHubServiceError(404, "Public GitHub repository or pull request not found.")
    if response.status_code in {403, 429}:
        raise GitHubServiceError(503, "GitHub API rate limit reached. Try again later.")
    if response.status_code >= 500:
        raise GitHubServiceError(502, "GitHub is temporarily unavailable.")
    if response.status_code != 200:
        raise GitHubServiceError(502, "GitHub rejected the request.")
    try:
        return response.json(), response.headers
    except ValueError as exc:
        raise GitHubServiceError(502, "GitHub returned an invalid response.") from exc


async def get_public_repository(owner: str, name: str) -> dict[str, Any]:
    validate_repository_name(owner, name)
    path = f"repos/{quote(owner, safe='')}/{quote(name, safe='')}"
    data, _ = await _get_json(path)
    if data.get("private") is True:
        raise GitHubServiceError(404, "Only public GitHub repositories are supported.")
    return data


async def list_open_pull_requests(owner: str, name: str) -> list[dict[str, Any]]:
    validate_repository_name(owner, name)
    path = (
        f"repos/{quote(owner, safe='')}/{quote(name, safe='')}"
        "/pulls?state=open&per_page=30"
    )
    data, _ = await _get_json(path)
    if not isinstance(data, list):
        raise GitHubServiceError(502, "GitHub returned an invalid pull request list.")
    return [
        {
            "number": item.get("number"),
            "title": str(item.get("title", ""))[:500],
            "author": str((item.get("user") or {}).get("login", "unknown"))[:255],
            "branch": str((item.get("head") or {}).get("ref", ""))[:500],
            "url": item.get("html_url"),
        }
        for item in data
    ]


async def get_pull_request(owner: str, name: str, pull_number: int) -> dict[str, Any]:
    validate_repository_name(owner, name)
    pull_path = f"repos/{quote(owner, safe='')}/{quote(name, safe='')}/pulls/{pull_number}"
    pull, _ = await _get_json(pull_path)
    files, _ = await _get_json(f"{pull_path}/files?per_page=100")
    if not isinstance(files, list):
        raise GitHubServiceError(502, "GitHub returned an invalid pull request file list.")

    patch_limit = settings.max_review_patch_characters
    patch_parts: list[str] = []
    current_size = 0
    for changed_file in files[: settings.max_review_files]:
        patch = changed_file.get("patch")
        filename = changed_file.get("filename")
        if not isinstance(patch, str) or not isinstance(filename, str):
            continue
        remaining = patch_limit - current_size
        if remaining <= 0:
            break
        section = f"\n--- {filename} ---\n{patch[:remaining]}"
        patch_parts.append(section)
        current_size += len(section)

    return {
        "title": str(pull.get("title", ""))[:500],
        "author": str((pull.get("user") or {}).get("login", "unknown"))[:255],
        "branch": str((pull.get("head") or {}).get("ref", ""))[:500],
        "patch": "\n".join(patch_parts),
        "html_url": pull.get("html_url"),
    }
