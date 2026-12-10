from datetime import datetime, date
from enum import Enum
from typing import Optional, List, Dict, Any
from sqlmodel import SQLModel, Field, Relationship, Column, JSON


class UserRole(str, Enum):
    ADMIN = "ADMIN"
    OPERATIONS_MANAGER = "OPERATIONS_MANAGER"
    BIOMEDICAL_ENGINEER = "BIOMEDICAL_ENGINEER"


class CustomerType(str, Enum):
    B2B_HOSPITAL = "B2B_HOSPITAL"
    B2C_PATIENT = "B2C_PATIENT"


class AssetStatus(str, Enum):
    IN_STOCK = "IN_STOCK"
    QC_PASSED = "QC_PASSED"
    OUT_ON_RENT = "OUT_ON_RENT"
    RETURNED_QUARANTINE = "RETURNED_QUARANTINE"
    SANITIZED_READY = "SANITIZED_READY"
    UNDER_REPAIR = "UNDER_REPAIR"
    SOLD = "SOLD"
    SCRAPPED = "SCRAPPED"


class BillingCycle(str, Enum):
    DAILY = "DAILY"
    WEEKLY = "WEEKLY"
    MONTHLY = "MONTHLY"


class ContractStatus(str, Enum):
    ACTIVE = "ACTIVE"
    OVERDUE = "OVERDUE"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


class IssueType(str, Enum):
    BREAKDOWN_REPAIR = "BREAKDOWN_REPAIR"
    PREVENTIVE_MAINTENANCE = "PREVENTIVE_MAINTENANCE"
    CALIBRATION = "CALIBRATION"


class TicketPriority(str, Enum):
    CRITICAL_ICU = "CRITICAL_ICU"
    HIGH = "HIGH"
    NORMAL = "NORMAL"


class TicketStatus(str, Enum):
    OPEN = "OPEN"
    ASSIGNED = "ASSIGNED"
    IN_PROGRESS = "IN_PROGRESS"
    WAITING_FOR_PARTS = "WAITING_FOR_PARTS"
    RESOLVED = "RESOLVED"


class InvoiceType(str, Enum):
    RENTAL = "RENTAL"
    SALE = "SALE"
    REPAIR_SERVICE = "REPAIR_SERVICE"
    AMC_CONTRACT = "AMC_CONTRACT"


class PaymentMode(str, Enum):
    UPI = "UPI"
    CASH = "CASH"
    BANK_TRANSFER = "BANK_TRANSFER"
    CARD = "CARD"


class PaymentStatus(str, Enum):
    PAID = "PAID"
    PARTIAL = "PARTIAL"
    UNPAID = "UNPAID"


class TimestampSoftDeleteMixin(SQLModel):
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    is_deleted: bool = Field(default=False, index=True)


class User(TimestampSoftDeleteMixin, table=True):
    __tablename__ = "users"
    id: Optional[int] = Field(default=None, primary_key=True)
    full_name: str
    email: str = Field(unique=True, index=True)
    phone: str
    hashed_password: str
    role: UserRole = Field(default=UserRole.BIOMEDICAL_ENGINEER)
    is_active: bool = Field(default=True)


class Customer(TimestampSoftDeleteMixin, table=True):
    __tablename__ = "customers"
    id: Optional[int] = Field(default=None, primary_key=True)
    customer_type: CustomerType
    name: str = Field(index=True)
    contact_phone: str = Field(index=True)  # WhatsApp enabled
    email: Optional[str] = None
    address: str
    state_code: str = Field(default="27")  # 27 = Maharashtra (for CGST/SGST vs IGST)
    gstin: Optional[str] = Field(default=None, index=True)
    kyc_doc_type: Optional[str] = None  # e.g., Aadhaar, Passport, Hospital Reg
    kyc_doc_url: Optional[str] = None
    credit_deposit_balance: float = Field(default=0.0)


class EquipmentModel(TimestampSoftDeleteMixin, table=True):
    __tablename__ = "equipment_models"
    id: Optional[int] = Field(default=None, primary_key=True)
    category: str = Field(index=True)  # Oxygen Concentrator, BiPAP, CPAP, ICU Monitor, Cot/Bed
    brand: str
    model_name: str = Field(index=True)
    hsn_code: str = Field(default="90192090")
    gst_rate: float = Field(default=12.0)  # 5%, 12%, or 18%
    daily_rate: float
    weekly_rate: float
    monthly_rate: float
    security_deposit: float
    sale_price: float

    assets: List["SerializedAsset"] = Relationship(back_populates="model")


class SerializedAsset(TimestampSoftDeleteMixin, table=True):
    __tablename__ = "serialized_assets"
    id: Optional[int] = Field(default=None, primary_key=True)
    asset_tag: str = Field(unique=True, index=True)  # e.g., MF-OXY-001
    qr_code_payload: str
    serial_number: str = Field(unique=True, index=True)
    model_id: int = Field(foreign_key="equipment_models.id")
    purchase_date: date
    warranty_expiry: Optional[date] = None
    calibration_due_date: Optional[date] = None
    status: AssetStatus = Field(default=AssetStatus.IN_STOCK, index=True)
    lifecycle_logs: List[Dict[str, Any]] = Field(default_factory=list, sa_column=Column(JSON))

    model: Optional[EquipmentModel] = Relationship(back_populates="assets")


class SparePart(TimestampSoftDeleteMixin, table=True):
    __tablename__ = "spare_parts"
    id: Optional[int] = Field(default=None, primary_key=True)
    part_name: str = Field(index=True)
    sku: str = Field(unique=True, index=True)
    compatible_models: str
    stock_quantity: int = Field(default=0)
    reorder_threshold: int = Field(default=5)
    unit_cost: float


class RentalContract(TimestampSoftDeleteMixin, table=True):
    __tablename__ = "rental_contracts"
    id: Optional[int] = Field(default=None, primary_key=True)
    contract_number: str = Field(unique=True, index=True)
    customer_id: int = Field(foreign_key="customers.id")
    asset_id: int = Field(foreign_key="serialized_assets.id")
    start_date: date
    expected_end_date: date
    actual_return_date: Optional[date] = None
    billing_cycle: BillingCycle
    rate_applied: float
    security_deposit_collected: float
    delivery_pickup_charges: float = Field(default=0.0)
    damage_or_late_fee: float = Field(default=0.0)
    handover_checklist: Dict[str, Any] = Field(default_factory=dict, sa_column=Column(JSON))
    customer_signature_url: Optional[str] = None
    status: ContractStatus = Field(default=ContractStatus.ACTIVE, index=True)


class AMCContract(TimestampSoftDeleteMixin, table=True):
    __tablename__ = "amc_contracts"
    id: Optional[int] = Field(default=None, primary_key=True)
    amc_number: str = Field(unique=True, index=True)
    customer_id: int = Field(foreign_key="customers.id")
    covered_equipment_summary: str
    start_date: date
    end_date: date
    annual_value: float
    pm_visits_per_year: int = Field(default=4)
    next_pm_due_date: date
    is_active: bool = Field(default=True)


class ServiceTicket(TimestampSoftDeleteMixin, table=True):
    __tablename__ = "service_tickets"
    id: Optional[int] = Field(default=None, primary_key=True)
    ticket_number: str = Field(unique=True, index=True)
    customer_id: int = Field(foreign_key="customers.id")
    asset_id: Optional[int] = Field(default=None, foreign_key="serialized_assets.id")
    external_serial_number: Optional[str] = None
    issue_type: IssueType
    priority: TicketPriority = Field(default=TicketPriority.NORMAL)
    assigned_engineer_id: Optional[int] = Field(default=None, foreign_key="users.id")
    sla_deadline: datetime
    spare_parts_consumed: List[Dict[str, Any]] = Field(default_factory=list, sa_column=Column(JSON))
    calibration_readings: Dict[str, Any] = Field(default_factory=dict, sa_column=Column(JSON))
    labor_charge: float = Field(default=0.0)
    engineer_notes: Optional[str] = None
    status: TicketStatus = Field(default=TicketStatus.OPEN, index=True)


class Invoice(TimestampSoftDeleteMixin, table=True):
    __tablename__ = "invoices"
    id: Optional[int] = Field(default=None, primary_key=True)
    invoice_number: str = Field(unique=True, index=True)
    customer_id: int = Field(foreign_key="customers.id")
    invoice_type: InvoiceType
    line_items: List[Dict[str, Any]] = Field(default_factory=list, sa_column=Column(JSON))
    subtotal: float
    cgst_amount: float = Field(default=0.0)
    sgst_amount: float = Field(default=0.0)
    igst_amount: float = Field(default=0.0)
    deposit_adjustment: float = Field(default=0.0)
    total_amount: float
    payment_mode: PaymentMode = Field(default=PaymentMode.UPI)
    payment_status: PaymentStatus = Field(default=PaymentStatus.UNPAID)
