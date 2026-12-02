from unittest.mock import patch

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

REPOSITORY_ID = "00000000-0000-0000-0000-000000000001"
URL = f"/repositories/{REPOSITORY_ID}/sync"

repository = {
    "id": REPOSITORY_ID,
    "is_active": True,
    "latest_sync_job": None,
}

sync_job = {
    "id": "00000000-0000-0000-0000-000000000002",
    "repository_id": REPOSITORY_ID,
    "status": "pending",
    "commit_sha": None,
    "files_discovered": 0,
    "files_processed": 0,
    "chunks_created": 0,
    "embeddings_created": 0,
    "error_message": None,
    "started_at": None,
    "completed_at": None,
    "created_at": "2026-01-01T00:00:00Z",
}


def post_sync(repo, created=sync_job):
    with (
        patch(
            "app.api.routes.sync_jobs.get_repository",
            return_value=repo,
        ),
        patch(
            "app.api.routes.sync_jobs.sync_job_store.create_sync_job",
            return_value=created,
        ) as create,
    ):
        return client.post(URL), create


def test_queues_a_sync_job():
    response, create = post_sync(
        {**repository, "latest_sync_job": {**sync_job, "status": "completed"}}
    )

    assert response.status_code == 201
    assert response.json()["status"] == "pending"
    create.assert_called_once()


def test_retries_after_a_failed_sync():
    response, _ = post_sync(
        {**repository, "latest_sync_job": {**sync_job, "status": "failed"}}
    )

    assert response.status_code == 201


def test_unknown_repository_is_404():
    response, create = post_sync(None)

    assert response.status_code == 404
    create.assert_not_called()


def test_inactive_repository_is_rejected():
    response, create = post_sync({**repository, "is_active": False})

    assert response.status_code == 409
    create.assert_not_called()


def test_does_not_queue_twice():
    for status in ("pending", "running"):
        response, create = post_sync(
            {**repository, "latest_sync_job": {**sync_job, "status": status}}
        )

        assert response.status_code == 409
        assert response.json()["detail"] == "A sync is already queued or running"
        create.assert_not_called()
