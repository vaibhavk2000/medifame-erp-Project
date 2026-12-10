# backend/app/main.py
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select
from app.core.database import init_db, get_session
from app.core.security import verify_password, create_access_token
from app.models import (
    User, Customer, SerializedAsset, AssetStatus,
    RentalContract, ContractStatus, ServiceTicket, TicketStatus,
    SparePart, Invoice
)
from app.routers import inventory, rentals, service_amc, billing
from seed import seed_database

app = FastAPI(title="Medifame Biomedical Services ERP API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()
    seed_database()


@app.post("/api/v1/auth/login")
def login(email: str, password: str, session: Session = Depends(get_session)):
    user = session.exec(select(User).where(User.email == email)).first()
    if not user or not verify_password(password, user.hashed_password):
        return {"error": "Invalid credentials"}
    token = create_access_token({"sub": user.email, "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": {"name": user.full_name, "role": user.role}}


@app.get("/api/v1/customers")
def get_customers(session: Session = Depends(get_session)):
    return session.exec(select(Customer).where(Customer.is_deleted == False)).all()


@app.get("/api/v1/dashboard/summary")
def get_dashboard_summary(session: Session = Depends(get_session)):
    assets = session.exec(select(SerializedAsset)).all()
    contracts = session.exec(select(RentalContract)).all()
    tickets = session.exec(select(ServiceTicket)).all()
    parts = session.exec(select(SparePart)).all()
    invoices = session.exec(select(Invoice)).all()

    return {
        "active_rentals": sum(1 for c in contracts if c.status == ContractStatus.ACTIVE),
        "overdue_rentals": sum(1 for c in contracts if c.status == ContractStatus.OVERDUE),
        "assets_available": sum(1 for a in assets if a.status in {AssetStatus.IN_STOCK, AssetStatus.QC_PASSED, AssetStatus.SANITIZED_READY}),
        "assets_under_repair": sum(1 for a in assets if a.status == AssetStatus.UNDER_REPAIR),
        "assets_quarantine": sum(1 for a in assets if a.status == AssetStatus.RETURNED_QUARANTINE),
        "open_critical_tickets": sum(1 for t in tickets if t.status != TicketStatus.RESOLVED),
        "low_stock_parts": [p for p in parts if p.stock_quantity <= p.reorder_threshold],
        "revenue_breakdown": [
            {"stream": "Rentals", "amount": 148500},
            {"stream": "Equipment Sales", "amount": sum(i.total_amount for i in invoices if i.invoice_type == "SALE")},
            {"stream": "Service & AMC", "amount": 96000},
        ],
    }


app.include_router(inventory.router)
app.include_router(rentals.router)
app.include_router(service_amc.router)
app.include_router(billing.router)
