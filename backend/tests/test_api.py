import unittest
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.deps import get_db
from app.database.base import Base
import app.models  # noqa: F401
from app.main import app
from app.services.github import GitHubServiceError, validate_repository_name
from app.services.review_provider import (
    FindingResult,
    ReviewAnalysis,
    ReviewProviderError,
    _parse_analysis,
)


class BackendAPITests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.engine = create_engine(
            "sqlite+pysqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        cls.session_factory = sessionmaker(
            bind=cls.engine, autoflush=False, expire_on_commit=False
        )

        def override_get_db():
            db = cls.session_factory()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls) -> None:
        cls.client.close()
        app.dependency_overrides.clear()
        cls.engine.dispose()

    def setUp(self) -> None:
        Base.metadata.drop_all(bind=self.engine)
        Base.metadata.create_all(bind=self.engine)

    def register(self, email: str = "jordan@example.com") -> tuple[dict, str]:
        response = self.client.post(
            "/api/auth/register",
            json={"email": email, "password": "correct-horse-battery"},
        )
        self.assertEqual(response.status_code, 201, response.text)
        body = response.json()
        return body, f"Bearer {body['access_token']}"

    def test_registration_login_and_protected_identity(self) -> None:
        body, token = self.register()
        self.assertEqual(body["user"]["email"], "jordan@example.com")
        me = self.client.get("/api/auth/me", headers={"Authorization": token})
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["id"], body["user"]["id"])

        login = self.client.post(
            "/api/auth/login",
            json={"email": "JORDAN@example.com", "password": "correct-horse-battery"},
        )
        self.assertEqual(login.status_code, 200, login.text)
        invalid = self.client.get(
            "/api/auth/me", headers={"Authorization": "Bearer invalid"}
        )
        self.assertEqual(invalid.status_code, 401)

    def test_password_must_be_at_least_eight_characters(self) -> None:
        accepted = self.client.post(
            "/api/auth/register",
            json={"email": "eight@example.com", "password": "12345678"},
        )
        self.assertEqual(accepted.status_code, 201, accepted.text)

        rejected = self.client.post(
            "/api/auth/register",
            json={"email": "seven@example.com", "password": "1234567"},
        )
        self.assertEqual(rejected.status_code, 422, rejected.text)

    def test_repositories_are_user_scoped(self) -> None:
        _, owner_token = self.register()
        with patch(
            "app.api.routes.github.get_public_repository",
            new_callable=AsyncMock,
            return_value={
                "private": False,
                "full_name": "octocat/hello-world",
                "owner": {"login": "octocat"},
                "name": "hello-world",
                "default_branch": "main",
                "language": "Python",
            },
        ):
            created = self.client.post(
                "/api/repositories",
                json={"owner": "octocat", "name": "hello-world"},
                headers={"Authorization": owner_token},
            )
        self.assertEqual(created.status_code, 201, created.text)
        self.assertEqual(created.json()["full_name"], "octocat/hello-world")

        _, other_token = self.register("another@example.com")
        other_repositories = self.client.get(
            "/api/repositories", headers={"Authorization": other_token}
        )
        self.assertEqual(other_repositories.status_code, 200)
        self.assertEqual(other_repositories.json(), [])

    def test_workspace_settings_round_trip(self) -> None:
        _, token = self.register()
        headers = {"Authorization": token}
        initial = self.client.get("/api/settings", headers=headers)
        self.assertEqual(initial.status_code, 200)
        self.assertEqual(initial.json()["notification_email"], "jordan@example.com")

        updated = self.client.put(
            "/api/settings",
            headers=headers,
            json={
                "workspace_name": "Engineering",
                "review_model": "Deep analysis",
                "minimum_severity": "Medium",
                "notification_email": "reviews@example.com",
                "auto_review": True,
            },
        )
        self.assertEqual(updated.status_code, 200, updated.text)
        self.assertEqual(updated.json()["workspace_name"], "Engineering")
        self.assertTrue(updated.json()["auto_review"])

    def test_repository_name_rejects_path_segments(self) -> None:
        with self.assertRaises(GitHubServiceError):
            validate_repository_name("..", "secret")

    def test_provider_result_is_validated(self) -> None:
        analysis = _parse_analysis(
            '{"score": 90, "summary": "Looks good", "findings": []}'
        )
        self.assertEqual(analysis.score, 90)
        with self.assertRaises(ReviewProviderError):
            _parse_analysis("not json")

    def test_pull_request_review_and_feedback_are_persisted(self) -> None:
        _, token = self.register()
        headers = {"Authorization": token}
        with patch(
            "app.api.routes.github.get_public_repository",
            new_callable=AsyncMock,
            return_value={
                "private": False,
                "full_name": "octocat/hello-world",
                "owner": {"login": "octocat"},
                "name": "hello-world",
                "default_branch": "main",
                "language": "Python",
            },
        ):
            repository = self.client.post(
                "/api/repositories",
                json={"owner": "octocat", "name": "hello-world"},
                headers=headers,
            ).json()

        with (
            patch(
                "app.api.routes.reviews.get_pull_request",
                new_callable=AsyncMock,
                return_value={
                    "title": "Fix issue",
                    "author": "contributor",
                    "branch": "fix/issue",
                    "patch": "diff --git a/main.py b/main.py",
                    "html_url": "https://github.com/octocat/hello-world/pull/7",
                },
            ),
            patch(
                "app.api.routes.reviews.analyze_pull_request",
                new_callable=AsyncMock,
                return_value=ReviewAnalysis(
                    score=88,
                    summary="One actionable issue.",
                    findings=[
                        FindingResult(
                            severity="medium",
                            title="Validate input",
                            description="Input is used without validation.",
                            file_path="main.py",
                            line_start=12,
                            line_end=12,
                            suggestion="Validate the input before use.",
                        )
                    ],
                ),
            ),
        ):
            result = self.client.post(
                "/api/reviews",
                headers=headers,
                json={"repository_id": repository["id"], "pull_number": 7},
            )

        self.assertEqual(result.status_code, 201, result.text)
        review = result.json()
        self.assertEqual(review["score"], 88)
        self.assertEqual(len(review["findings"]), 1)

        updated = self.client.patch(
            f"/api/reviews/{review['id']}/findings/{review['findings'][0]['id']}",
            headers=headers,
            json={"resolved": True},
        )
        self.assertTrue(updated.json()["findings"][0]["resolved"])
        feedback = self.client.post(
            f"/api/reviews/{review['id']}/feedback",
            headers=headers,
            json={"rating": "helpful", "comment": "Accurate"},
        )
        self.assertEqual(feedback.status_code, 201, feedback.text)


if __name__ == "__main__":
    unittest.main()
