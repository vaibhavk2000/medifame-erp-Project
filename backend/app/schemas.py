from datetime import date, datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel
from app.models import (
    UserRole, CustomerType, AssetStatus, BillingCycle,
    ContractStatus, IssueType, TicketPriority, TicketStatus,
    InvoiceType, PaymentMode, PaymentStatus
)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]


class CustomerCreate(BaseModel):
    customer_type: CustomerType
    name: str
    contact_phone: str
    email: Optional[str] = None
    address: str
    state_code: str = "27"
    gstin: Optional[str] = None
    kyc_doc_type: Optional[str] = None
    kyc_doc_url: Optional[str] = None


class SparePartCreate(BaseModel):
    part_name: str
    sku: str
    compatible_models: str
    stock_quantity: int
    reorder_threshold: int = 5
    unit_cost: float


class AMCContractCreate(BaseModel):
    amc_number: str
    customer_id: int
    covered_equipment_summary: str
    start_date: date
    end_date: date
    annual_value: float
    pm_visits_per_year: int = 4
    next_pm_due_date: date


class ServiceTicketCreate(BaseModel):
    customer_id: int
    asset_id: Optional[int] = None
    external_serial_number: Optional[str] = None
    issue_type: IssueType
    priority: TicketPriority = TicketPriority.NORMAL
    assigned_engineer_id: Optional[int] = None
    sla_deadline: datetime
    labor_charge: float = 0.0
    engineer_notes: Optional[str] = None
