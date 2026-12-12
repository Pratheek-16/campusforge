"""
Event Registration Router
Handles native in-app registration with dual-mode checkout:
  - Free events: instant 1-click registration + digital ticket
  - Paid events: UPI QR code checkout + UTR verification OR demo instant pay
  - External link: track Google Form / external portal registrations
"""
import json
import re
import uuid
import random
import string
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select

from app.config import settings
from app.database import get_session
from app.models import User, Opportunity, EventRegistration
from app.schemas import EventRegistrationCreate, EventRegistrationRead
from app.dependencies import require_role, get_current_user
from app.services.status_engine import compute_opportunity_status, normalize_utc
from app.services.notification_service import create_notification

router = APIRouter(prefix="/events", tags=["Event Registration"])


def _gen_ticket_code(opp_id: int) -> str:
    """Generate a unique CF-PASS ticket code."""
    rand = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return f"CF-{opp_id:04d}-{rand}"


def _format_registration(reg: EventRegistration, opp: Opportunity) -> EventRegistrationRead:
    return EventRegistrationRead(
        id=reg.id,
        ticket_code=reg.ticket_code,
        opportunity_id=reg.opportunity_id,
        opportunity_title=opp.title,
        category=opp.category,
        status=reg.status,
        payment_status=reg.payment_status,
        amount_paid=reg.amount_paid,
        payment_reference=reg.payment_reference,
        payment_method=reg.payment_method,
        attendee_name=reg.attendee_name,
        attendee_email=reg.attendee_email,
        attendee_college=reg.attendee_college,
        attendee_phone=reg.attendee_phone,
        event_start_at=opp.start_at,
        event_venue=opp.venue,
        college=opp.college,
        created_at=reg.created_at,
    )


@router.post("/{opp_id}/register", response_model=EventRegistrationRead, status_code=status.HTTP_201_CREATED)
def register_for_event(
    opp_id: int,
    data: EventRegistrationCreate,
    current_user: User = Depends(require_role("student")),
    session: Session = Depends(get_session),
):
    """Register a student for a non-internship event via native in-app checkout."""
    opp = session.get(Opportunity, opp_id)
    if not opp:
        raise HTTPException(status_code=404, detail="Event not found")

    # Non-internship events only
    if opp.category == "internship":
        raise HTTPException(status_code=400, detail="Use the standard application flow for internships")

    # Check event is not expired / closed
    comp_status = compute_opportunity_status(opp.start_at, opp.end_at, opp.deadline_at, opp.is_closed)
    if comp_status in ("expired", "closed", "completed"):
        raise HTTPException(status_code=400, detail="Registrations for this event are closed")
    if comp_status == "invalid_deadline":
        raise HTTPException(status_code=400, detail="Event has no deadline specified; registration is blocked")

    # Duplicate prevention (allow re-registering if previous registration was cancelled)
    existing = session.exec(
        select(EventRegistration).where(
            EventRegistration.user_id == current_user.id,
            EventRegistration.opportunity_id == opp_id
        )
    ).first()
    if existing and existing.status != "cancelled":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You are already registered for this event",
            headers={"X-Ticket-Code": existing.ticket_code}
        )

    # Payment validation for paid events
    is_paid = bool(getattr(opp, "is_paid", False))
    fee = float(getattr(opp, "fee_amount", 0.0) or 0.0)
    reg_type = getattr(opp, "registration_type", "both") or "both"
    has_external_link = bool(opp.registration_link and opp.registration_link.strip())

    reg_status = "confirmed"
    payment_status = "free"
    amount_paid = 0.0
    payment_ref = None
    chosen_method = data.payment_method or "free"

    if is_paid and fee > 0:
        if chosen_method == "upi_utr":
            raw_utr = (data.payment_reference or "").strip().upper()
            if not re.fullmatch(r"[A-Z0-9]{12,22}", raw_utr):
                raise HTTPException(
                    status_code=400,
                    detail="Please enter a valid 12 to 22 character alphanumeric UPI UTR reference number"
                )
            if data.amount_paid is not None and float(data.amount_paid) < fee:
                raise HTTPException(
                    status_code=400,
                    detail=f"Paid amount cannot be less than the event fee (₹{fee})"
                )
            # Prevent UTR replay across users or events
            duplicate_utr = session.exec(
                select(EventRegistration).where(
                    EventRegistration.payment_reference == raw_utr,
                    EventRegistration.status != "cancelled",
                    EventRegistration.status != "rejected",
                )
            ).first()
            if duplicate_utr:
                raise HTTPException(
                    status_code=409,
                    detail="This UPI UTR reference has already been used for another registration"
                )
            reg_status = "confirmed"
            payment_status = "paid_upi"
            amount_paid = fee
            payment_ref = raw_utr

        elif chosen_method == "demo_instant":
            if not settings.ALLOW_DEMO_PAYMENTS:
                raise HTTPException(
                    status_code=403,
                    detail="Demo payments are disabled; please complete UPI payment with a valid UTR"
                )
            payment_status = "paid_demo"
            amount_paid = fee
            payment_ref = f"DEMO-TXN-{uuid.uuid4().hex[:10].upper()}"

        elif chosen_method == "google_form":
            if reg_type not in ("external_link", "both") or not has_external_link:
                raise HTTPException(
                    status_code=400,
                    detail="External form registration is not enabled for this event"
                )
            reg_status = "pending_verification"
            payment_status = "external_form_pending"
            amount_paid = 0.0
            payment_ref = "via_external_form"
        else:
            raise HTTPException(status_code=400, detail="Invalid payment method for paid event")
    else:
        # Free event — also accept google_form tracking only when configured
        if chosen_method == "google_form":
            if reg_type not in ("external_link", "both") or not has_external_link:
                raise HTTPException(
                    status_code=400,
                    detail="External form registration is not enabled for this event"
                )
            payment_status = "external_form"
        elif chosen_method == "free":
            payment_status = "free"
        else:
            raise HTTPException(status_code=400, detail="Invalid registration method for free event")

    # Generate unique ticket
    ticket_code = _gen_ticket_code(opp_id)
    while session.exec(select(EventRegistration).where(EventRegistration.ticket_code == ticket_code)).first():
        ticket_code = _gen_ticket_code(opp_id)

    if existing and existing.status == "cancelled":
        existing.ticket_code = ticket_code
        existing.status = reg_status
        existing.payment_status = payment_status
        existing.amount_paid = amount_paid
        existing.payment_reference = payment_ref
        existing.payment_method = chosen_method
        existing.attendee_name = data.attendee_name or current_user.name
        existing.attendee_email = data.attendee_email or current_user.email
        existing.attendee_college = data.attendee_college or current_user.college
        existing.attendee_phone = data.attendee_phone
        reg = existing
    else:
        reg = EventRegistration(
            user_id=current_user.id,
            opportunity_id=opp_id,
            ticket_code=ticket_code,
            status=reg_status,
            payment_status=payment_status,
            amount_paid=amount_paid,
            payment_reference=payment_ref,
            payment_method=chosen_method,
            attendee_name=data.attendee_name or current_user.name,
            attendee_email=data.attendee_email or current_user.email,
            attendee_college=data.attendee_college or current_user.college,
            attendee_phone=data.attendee_phone,
        )
    session.add(reg)
    session.commit()
    session.refresh(reg)

    # Notify student (in-app + email ticket confirmation)
    payment_summary = (
        f"Paid ₹{reg.amount_paid} (UTR: {reg.payment_reference})"
        if reg.payment_status == "paid_upi"
        else ("Free entry" if reg.payment_status == "free" else reg.payment_status.replace("_", " "))
    )
    event_time = opp.start_at.strftime("%b %d, %Y %I:%M %p UTC") if opp.start_at else "TBA"
    ticket_email_body = (
        f"Hi {current_user.name},\n\n"
        f"Your registration for '{opp.title}' is confirmed!\n\n"
        f"Ticket Code: {reg.ticket_code}\n"
        f"Event: {opp.title}\n"
        f"Date & Time: {event_time}\n"
        f"Venue: {opp.venue or 'Online / TBA'}\n"
        f"Payment: {payment_summary}\n"
        f"Status: {reg.status.title()}\n\n"
        f"Keep your ticket code {reg.ticket_code} ready for check-in."
    )
    create_notification(
        session=session,
        user=current_user,
        notif_type="registration_confirmed",
        title=f"Registered: {opp.title}",
        message=f"Ticket {reg.ticket_code} confirmed ({payment_summary}).",
        link=f"/opportunities/{opp.id}",
        send_email=True,
        email_body=ticket_email_body,
    )

    # Notify event host / ambassador / coordinator
    if opp.posted_by and opp.posted_by != current_user.id:
        host_user = session.get(User, opp.posted_by)
        if host_user:
            host_link = "/staff" if host_user.role in ("ambassador", "coordinator") else "/organizer"
            create_notification(
                session=session,
                user=host_user,
                notif_type="new_registration",
                title=f"New registration: {opp.title}",
                message=f"{current_user.name} registered for '{opp.title}' (Ticket: {reg.ticket_code} · {payment_summary}).",
                link=host_link,
                send_email=False,
            )

    return _format_registration(reg, opp)


@router.get("/{opp_id}/my-ticket", response_model=EventRegistrationRead)
def get_my_ticket(
    opp_id: int,
    current_user: User = Depends(require_role("student")),
    session: Session = Depends(get_session),
):
    """Retrieve a student's own ticket for a specific event."""
    reg = session.exec(
        select(EventRegistration).where(
            EventRegistration.user_id == current_user.id,
            EventRegistration.opportunity_id == opp_id,
        )
    ).first()
    if not reg:
        raise HTTPException(status_code=404, detail="No registration found for this event")
    opp = session.get(Opportunity, opp_id)
    return _format_registration(reg, opp)


@router.get("/my-tickets", response_model=List[EventRegistrationRead])
def get_my_tickets(
    current_user: User = Depends(require_role("student")),
    session: Session = Depends(get_session),
):
    """Get all event tickets for the logged-in student."""
    regs = session.exec(
        select(EventRegistration).where(EventRegistration.user_id == current_user.id)
        .order_by(EventRegistration.created_at.desc())
    ).all()
    result = []
    for reg in regs:
        opp = session.get(Opportunity, reg.opportunity_id)
        if opp:
            result.append(_format_registration(reg, opp))
    return result


@router.get("/{opp_id}/attendees", response_model=List[EventRegistrationRead])
def get_attendees(
    opp_id: int,
    current_user: User = Depends(require_role("ambassador", "coordinator", "organizer")),
    session: Session = Depends(get_session),
):
    """Get all registered attendees for an event (staff/organizer only)."""
    opp = session.get(Opportunity, opp_id)
    if not opp:
        raise HTTPException(status_code=404, detail="Event not found")

    # Scope check: ambassador can only see their college's events
    if current_user.role == "ambassador" and opp.college and opp.college != current_user.college and opp.posted_by != current_user.id:
        raise HTTPException(status_code=403, detail="You can only view attendees for your college events")
    if current_user.role == "coordinator" and opp.section and opp.section != current_user.section and opp.posted_by != current_user.id:
        raise HTTPException(status_code=403, detail="You can only view attendees for your section events")

    regs = session.exec(
        select(EventRegistration).where(EventRegistration.opportunity_id == opp_id)
        .order_by(EventRegistration.created_at.desc())
    ).all()
    return [_format_registration(reg, opp) for reg in regs]


@router.delete("/{opp_id}/cancel", status_code=status.HTTP_204_NO_CONTENT)
def cancel_registration(
    opp_id: int,
    current_user: User = Depends(require_role("student")),
    session: Session = Depends(get_session),
):
    """Cancel a student's own event registration."""
    reg = session.exec(
        select(EventRegistration).where(
            EventRegistration.user_id == current_user.id,
            EventRegistration.opportunity_id == opp_id,
        )
    ).first()
    if not reg:
        raise HTTPException(status_code=404, detail="No registration found to cancel")

    # Only allow cancellation before event start
    opp = session.get(Opportunity, opp_id)
    if opp and normalize_utc(opp.start_at) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Cannot cancel registration after the event has started")

    reg.status = "cancelled"
    session.add(reg)
    session.commit()
    return None


@router.patch("/{opp_id}/registrations/{reg_id}/verify", response_model=EventRegistrationRead)
def verify_registration_payment(
    opp_id: int,
    reg_id: int,
    decision: str = Query(..., description="'approve' or 'reject'"),
    current_user: User = Depends(require_role("ambassador", "coordinator", "organizer")),
    session: Session = Depends(get_session),
):
    """Verify or reject a pending UPI/external payment registration (staff/organizer only)."""
    opp = session.get(Opportunity, opp_id)
    if not opp:
        raise HTTPException(status_code=404, detail="Event not found")

    if current_user.role == "organizer" and opp.posted_by != current_user.id:
        raise HTTPException(status_code=403, detail="You can only verify registrations for your own events")
    if current_user.role == "ambassador" and opp.posted_by != current_user.id and (
        not current_user.college or opp.college != current_user.college
    ):
        raise HTTPException(status_code=403, detail="You can only verify registrations for your college events")
    if current_user.role == "coordinator" and opp.posted_by != current_user.id and (
        not current_user.section or opp.section != current_user.section
    ):
        raise HTTPException(status_code=403, detail="You can only verify registrations for your section events")

    reg = session.get(EventRegistration, reg_id)
    if not reg or reg.opportunity_id != opp_id:
        raise HTTPException(status_code=404, detail="Registration not found for this event")

    action = decision.strip().lower()
    if action == "approve":
        reg.status = "confirmed"
        reg.payment_status = "paid_upi" if reg.payment_method == "upi_utr" else "external_form"
        if reg.payment_method == "upi_utr":
            reg.amount_paid = float(getattr(opp, "fee_amount", 0.0) or 0.0)
    elif action == "reject":
        reg.status = "rejected"
        reg.payment_status = "payment_rejected"
        reg.amount_paid = 0.0
    else:
        raise HTTPException(status_code=422, detail="decision must be 'approve' or 'reject'")

    session.add(reg)
    session.commit()
    session.refresh(reg)

    student = session.get(User, reg.user_id)
    if student:
        if action == "approve":
            create_notification(
                session=session,
                user=student,
                notif_type="payment_verification",
                title=f"Payment verified: {opp.title}",
                message=f"Your payment for '{opp.title}' is verified. Ticket {reg.ticket_code} is confirmed.",
                link=f"/opportunities/{opp.id}",
                send_email=True,
            )
        else:
            create_notification(
                session=session,
                user=student,
                notif_type="payment_verification",
                title=f"Payment verification failed: {opp.title}",
                message=f"Your payment reference for '{opp.title}' could not be verified. Please re-submit a valid UTR.",
                link=f"/opportunities/{opp.id}",
                send_email=True,
            )

    return _format_registration(reg, opp)
