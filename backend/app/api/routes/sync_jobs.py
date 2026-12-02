from uuid import UUID

from fastapi import APIRouter, HTTPException, status

from app.db.repositories import sync_jobs as sync_job_store
from app.db.repositories.repositories import get_repository

from app.schema.sync_jobs import SyncJobResponse


router = APIRouter(
    tags=["Sync Jobs"],
)

@router.post(
    "/repositories/{repository_id}/sync",
    response_model=SyncJobResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_sync_job(
    repository_id: UUID,
):
    repository = get_repository(repository_id)

    if not repository:
        raise HTTPException(
            status_code=404,
            detail="Repository not found",
        )

    if not repository.get("is_active", True):
        raise HTTPException(
            status_code=409,
            detail="Reactivate the repository before syncing it",
        )

    latest_job = repository.get("latest_sync_job")

    if latest_job and latest_job["status"] in ("pending", "running"):
        raise HTTPException(
            status_code=409,
            detail="A sync is already queued or running",
        )

    try:
        return sync_job_store.create_sync_job(
            repository_id
        )

    except RuntimeError as exc:
        raise HTTPException(
            status_code=500,
            detail=str(exc),
        )

@router.get(
    "/repositories/{repository_id}/sync-jobs",
    response_model=list[SyncJobResponse],
)
def list_sync_jobs(
    repository_id: UUID,
):
    return sync_job_store.get_sync_jobs_for_repository(
        repository_id
    )

@router.get(
    "/sync-jobs/{job_id}",
    response_model=SyncJobResponse,
)
def get_sync_job(
    job_id: UUID,
):
    job = sync_job_store.get_sync_job(job_id)

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Sync job not found",
        )

    return job
