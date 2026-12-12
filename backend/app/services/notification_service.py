"""
In-App Notifications & Email Reminders Service — CampusForge
Creates persistent in-app notifications and optionally dispatches SMTP email reminders
when SMTP_HOST and SMTP_USER are configured.
"""
import smtplib
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from typing import Optional
from sqlmodel import Session, select

from app.config import settings
from app.models import User, Notification, Opportunity, SavedOpportunity, Application
from app.services.status_engine import normalize_utc


def send_email_reminder(to_email: str, subject: str, body: str) -> bool:
    """Send an email reminder via SMTP when configured; fails safely without raising."""
    if not settings.SMTP_HOST or not settings.SMTP_USER or not to_email:
        return False
    try:
        msg = EmailMessage()
        msg["Subject"] = f"[CampusForge] {subject}"
        msg["From"] = settings.SMTP_FROM or settings.SMTP_USER
        msg["To"] = to_email
        msg.set_content(f"{body}\n\n— CampusForge")

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=5) as server:
            server.starttls()
            if settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
        return True
    except Exception:
        return False


def create_notification(
    session: Session,
    user: User,
    notif_type: str,
    title: str,
    message: str,
    link: Optional[str] = None,
    send_email: bool = True,
    email_body: Optional[str] = None,
) -> Notification:
    """Persist an in-app notification and optionally send an email reminder."""
    email_sent = False
    if send_email and user.email:
        email_sent = send_email_reminder(user.email, title, email_body or message)

    notif = Notification(
        user_id=user.id,
        type=notif_type,
        title=title,
        message=message,
        link=link,
        is_read=False,
        email_sent=email_sent,
    )
    session.add(notif)
    session.commit()
    session.refresh(notif)
    return notif


def sync_upcoming_deadline_notifications(session: Session, user: User) -> int:
    """
    Generate deadline_reminder notifications for saved or applied opportunities
    closing within the next 3 days, avoiding duplicates within 48 hours.
    """
    if user.role != "student":
        return 0

    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(hours=48)

    saved = session.exec(
        select(SavedOpportunity).where(SavedOpportunity.user_id == user.id)
    ).all()
    apps = session.exec(
        select(Application).where(Application.user_id == user.id)
    ).all()

    opp_ids = {s.opportunity_id for s in saved} | {a.opportunity_id for a in apps}
    if not opp_ids:
        return 0

    recent_notifs = session.exec(
        select(Notification).where(
            Notification.user_id == user.id,
            Notification.type == "deadline_reminder",
            Notification.created_at >= cutoff,
        )
    ).all()
    already_notified_links = {n.link for n in recent_notifs if n.link}

    created_count = 0
    for opp_id in opp_ids:
        opp = session.get(Opportunity, opp_id)
        if not opp or opp.is_closed or not opp.deadline_at:
            continue

        norm_dl = normalize_utc(opp.deadline_at)
        delta = norm_dl - now
        if timedelta(0) <= delta <= timedelta(days=3):
            link = f"/opportunities/{opp.id}"
            if link in already_notified_links:
                continue

            hours_left = int(delta.total_seconds() // 3600)
            time_label = f"{delta.days} day(s)" if delta.days >= 1 else f"{max(1, hours_left)} hour(s)"
            create_notification(
                session=session,
                user=user,
                notif_type="deadline_reminder",
                title=f"Deadline approaching: {opp.title}",
                message=f"Registration closes in {time_label} ({norm_dl.strftime('%b %d, %H:%M UTC')}).",
                link=link,
                send_email=True,
            )
            already_notified_links.add(link)
            created_count += 1

    return created_count
