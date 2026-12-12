from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from app.database import get_session
from app.models import User, Notification
from app.schemas import NotificationRead, NotificationListResponse
from app.dependencies import get_current_user
from app.services.notification_service import sync_upcoming_deadline_notifications

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("", response_model=NotificationListResponse)
def list_notifications(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    """Fetch user's notifications (syncing upcoming deadline reminders for students)."""
    if current_user.role == "student":
        sync_upcoming_deadline_notifications(session, current_user)

    items = session.exec(
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
    ).all()

    unread = sum(1 for n in items if not n.is_read)
    return NotificationListResponse(
        unread_count=unread,
        notifications=[NotificationRead.model_validate(n) for n in items[:30]],
    )


@router.patch("/{notif_id}/read", response_model=NotificationRead)
def mark_notification_read(
    notif_id: int,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    notif = session.get(Notification, notif_id)
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")
    if notif.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to modify this notification")

    notif.is_read = True
    session.add(notif)
    session.commit()
    session.refresh(notif)
    return NotificationRead.model_validate(notif)


@router.post("/read-all", status_code=status.HTTP_200_OK)
def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    items = session.exec(
        select(Notification).where(
            Notification.user_id == current_user.id,
            Notification.is_read == False,
        )
    ).all()
    for n in items:
        n.is_read = True
        session.add(n)
    session.commit()
    return {"marked_read": len(items)}
