from datetime import datetime
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select
from app.core.database import get_session
from app.core.security import get_current_user
from app.models import (
    ServiceTicket, TicketStatus, IssueType, TicketPriority,
    SparePart, AMCContract, User
)

router = APIRouter(prefix="/api/v1/service", tags=["Service, Repairs & AMC"])


class SpareConsumptionItem(BaseModel):
    part_id: int
    quantity: int


class TicketUpdateRequest(BaseModel):
    status: Optional[TicketStatus] = None
    assigned_engineer_id: Optional[int] = None
    engineer_notes: Optional[str] = None
    calibration_readings: Optional[Dict[str, Any]] = None
    parts_used: List[SpareConsumptionItem] = []


@router.get("/tickets")
def list_tickets(session: Session = Depends(get_session)):
    return session.exec(select(ServiceTicket).where(ServiceTicket.is_deleted == False)).all()


@router.get("/spare-parts")
def list_spare_parts(session: Session = Depends(get_session)):
    return session.exec(select(SparePart).where(SparePart.is_deleted == False)).all()


@router.get("/amc")
def list_amc_contracts(session: Session = Depends(get_session)):
    return session.exec(select(AMCContract).where(AMCContract.is_deleted == False)).all()


@router.patch("/tickets/{ticket_id}")
def update_service_ticket(
    ticket_id: int,
    payload: TicketUpdateRequest,
    session: Session = Depends(get_session),
    user: User = Depends(get_current_user),
):
    ticket = session.get(ServiceTicket, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Service ticket not found")

    if payload.status:
        ticket.status = payload.status
    if payload.assigned_engineer_id:
        ticket.assigned_engineer_id = payload.assigned_engineer_id
    if payload.engineer_notes:
        ticket.engineer_notes = payload.engineer_notes
    if payload.calibration_readings:
        ticket.calibration_readings = payload.calibration_readings

    # Deduct consumed spare parts from inventory
    consumed_list = list(ticket.spare_parts_consumed or [])
    for item in payload.parts_used:
        part = session.get(SparePart, item.part_id)
        if not part:
            raise HTTPException(status_code=404, detail=f"Spare part ID {item.part_id} not found")
        if part.stock_quantity < item.quantity:
            raise HTTPException(status_code=400, detail=f"Insufficient stock for {part.part_name}")
        part.stock_quantity -= item.quantity
        consumed_list.append({
            "part_id": part.id,
            "sku": part.sku,
            "part_name": part.part_name,
            "qty": item.quantity,
            "unit_cost": part.unit_cost,
        })
        session.add(part)

    ticket.spare_parts_consumed = consumed_list
    ticket.updated_at = datetime.utcnow()
    session.add(ticket)
    session.commit()
    session.refresh(ticket)
    return ticket
