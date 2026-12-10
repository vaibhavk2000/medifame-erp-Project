from datetime import datetime
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select
from app.core.database import get_session
from app.models import Invoice, InvoiceType, PaymentMode, PaymentStatus, Customer

router = APIRouter(prefix="/api/v1/billing", tags=["GST Billing"])
COMPANY_STATE_CODE = "27"  # Maharashtra


class InvoiceCreateRequest(BaseModel):
    customer_id: int
    invoice_type: InvoiceType
    line_items: List[Dict[str, Any]]  # [{description, hsn, qty, rate, gst_pct}]
    deposit_adjustment: float = 0.0
    payment_mode: PaymentMode = PaymentMode.UPI
    payment_status: PaymentStatus = PaymentStatus.UNPAID


@router.get("/invoices")
def list_invoices(session: Session = Depends(get_session)):
    return session.exec(select(Invoice).where(Invoice.is_deleted == False)).all()


@router.post("/invoices")
def create_gst_invoice(payload: InvoiceCreateRequest, session: Session = Depends(get_session)):
    customer = session.get(Customer, payload.customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    subtotal = 0.0
    total_tax = 0.0
    for item in payload.line_items:
        line_base = float(item["qty"]) * float(item["rate"])
        line_tax = line_base * (float(item.get("gst_pct", 12.0)) / 100.0)
        subtotal += line_base
        total_tax += line_tax

    is_intrastate = customer.state_code == COMPANY_STATE_CODE
    cgst = round(total_tax / 2, 2) if is_intrastate else 0.0
    sgst = round(total_tax / 2, 2) if is_intrastate else 0.0
    igst = 0.0 if is_intrastate else round(total_tax, 2)
    grand_total = round(subtotal + cgst + sgst + igst - payload.deposit_adjustment, 2)

    invoice = Invoice(
        invoice_number=f"INV-MF-{datetime.utcnow().strftime('%y%m%d%H%M')}",
        customer_id=customer.id,
        invoice_type=payload.invoice_type,
        line_items=payload.line_items,
        subtotal=round(subtotal, 2),
        cgst_amount=cgst,
        sgst_amount=sgst,
        igst_amount=igst,
        deposit_adjustment=payload.deposit_adjustment,
        total_amount=grand_total,
        payment_mode=payload.payment_mode,
        payment_status=payload.payment_status,
    )
    session.add(invoice)
    session.commit()
    session.refresh(invoice)
    return invoice
