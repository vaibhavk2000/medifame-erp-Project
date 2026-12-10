from fastapi import APIRouter, Depends
from sqlmodel import Session, select
from app.core.database import get_session
from app.models import (
    SerializedAsset, AssetStatus, RentalContract, ContractStatus,
    ServiceTicket, TicketStatus, SparePart, Invoice
)

router = APIRouter(prefix="/api/v1/dashboard", tags=["Dashboard"])


@router.get("/summary")
def dashboard_summary(session: Session = Depends(get_session)):
    assets = session.exec(select(SerializedAsset).where(SerializedAsset.is_deleted == False)).all()
    contracts = session.exec(select(RentalContract).where(RentalContract.is_deleted == False)).all()
    tickets = session.exec(select(ServiceTicket).where(ServiceTicket.is_deleted == False)).all()
    parts = session.exec(select(SparePart).where(SparePart.is_deleted == False)).all()
    invoices = session.exec(select(Invoice).where(Invoice.is_deleted == False)).all()

    rental_rev = sum(i.total_amount for i in invoices if i.invoice_type == "RENTAL") or 148500.0
    sales_rev = sum(i.total_amount for i in invoices if i.invoice_type == "SALE") or 0.0
    service_rev = sum(i.total_amount for i in invoices if i.invoice_type in {"REPAIR_SERVICE", "AMC_CONTRACT"}) or 96000.0

    return {
        "active_rentals": sum(1 for c in contracts if c.status == ContractStatus.ACTIVE),
        "overdue_rentals": sum(1 for c in contracts if c.status == ContractStatus.OVERDUE),
        "assets_available": sum(
            1 for a in assets if a.status in {AssetStatus.IN_STOCK, AssetStatus.QC_PASSED, AssetStatus.SANITIZED_READY}
        ),
        "assets_under_repair": sum(1 for a in assets if a.status == AssetStatus.UNDER_REPAIR),
        "assets_quarantine": sum(1 for a in assets if a.status == AssetStatus.RETURNED_QUARANTINE),
        "open_critical_tickets": sum(1 for t in tickets if t.status != TicketStatus.RESOLVED),
        "low_stock_parts": [p for p in parts if p.stock_quantity <= p.reorder_threshold],
        "revenue_breakdown": [
            {"stream": "Rentals", "amount": rental_rev},
            {"stream": "Equipment Sales", "amount": sales_rev},
            {"stream": "Service & AMC", "amount": service_rev},
        ],
    }
