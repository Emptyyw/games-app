from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
from enum import Enum
from decimal import Decimal

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Enums
class TransactionType(str, Enum):
    EXPENSE = "expense"
    INCOME = "income"

class Currency(str, Enum):
    RUB = "RUB"
    USD = "USD"
    EUR = "EUR"

# Models
class Category(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: TransactionType
    color: str = "#6366f1"
    icon: str = "💰"
    parent_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CategoryCreate(BaseModel):
    name: str
    type: TransactionType
    color: str = "#6366f1"
    icon: str = "💰"
    parent_id: Optional[str] = None

class Account(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    currency: Currency
    balance: float = 0.0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AccountCreate(BaseModel):
    name: str
    currency: Currency
    balance: float = 0.0

class Transaction(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    amount: float
    type: TransactionType
    category_id: str
    account_id: str
    description: Optional[str] = None
    tags: List[str] = []
    date: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TransactionCreate(BaseModel):
    amount: float
    type: TransactionType
    category_id: str
    account_id: str
    description: Optional[str] = None
    tags: List[str] = []
    date: datetime

class MonthlyStats(BaseModel):
    total_income: float
    total_expenses: float
    balance: float
    daily_average: float
    transactions_count: int

class Goal(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    target_amount: float
    current_amount: float = 0.0
    currency: Currency = Currency.RUB
    deadline: Optional[datetime] = None
    description: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class GoalCreate(BaseModel):
    name: str
    target_amount: float
    currency: Currency = Currency.RUB
    deadline: Optional[datetime] = None
    description: Optional[str] = None

class GoalDeposit(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    goal_id: str
    amount: float
    account_id: str
    description: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class GoalDepositCreate(BaseModel):
    goal_id: str
    amount: float
    account_id: str
    description: Optional[str] = None

# Helper functions
def prepare_for_mongo(data: dict) -> dict:
    """Prepare data for MongoDB storage"""
    if isinstance(data.get('date'), datetime):
        data['date'] = data['date'].isoformat()
    if isinstance(data.get('created_at'), datetime):
        data['created_at'] = data['created_at'].isoformat()
    return data

def parse_from_mongo(item: dict) -> dict:
    """Parse data from MongoDB"""
    if isinstance(item.get('date'), str):
        item['date'] = datetime.fromisoformat(item['date'])
    if isinstance(item.get('created_at'), str):
        item['created_at'] = datetime.fromisoformat(item['created_at'])
    return item

# Initialize default categories and accounts
async def init_default_data():
    """Initialize default categories and accounts if they don't exist"""
    
    # Check if categories exist
    categories_count = await db.categories.count_documents({})
    if categories_count == 0:
        default_categories = [
            # Expense categories
            {"name": "Продукты", "type": "expense", "color": "#ef4444", "icon": "🛒"},
            {"name": "Транспорт", "type": "expense", "color": "#3b82f6", "icon": "🚗"},
            {"name": "Жилье", "type": "expense", "color": "#8b5cf6", "icon": "🏠"},
            {"name": "Развлечения", "type": "expense", "color": "#f59e0b", "icon": "🎬"},
            {"name": "Здоровье", "type": "expense", "color": "#10b981", "icon": "🏥"},
            {"name": "Одежда", "type": "expense", "color": "#ec4899", "icon": "👕"},
            {"name": "Образование", "type": "expense", "color": "#06b6d4", "icon": "📚"},
            {"name": "Прочее", "type": "expense", "color": "#6b7280", "icon": "📦"},
            
            # Income categories
            {"name": "Зарплата", "type": "income", "color": "#22c55e", "icon": "💼"},
            {"name": "Фриланс", "type": "income", "color": "#14b8a6", "icon": "💻"},
            {"name": "Инвестиции", "type": "income", "color": "#a855f7", "icon": "📈"},
            {"name": "Подарки", "type": "income", "color": "#f97316", "icon": "🎁"},
        ]
        
        for cat_data in default_categories:
            category = Category(**cat_data)
            await db.categories.insert_one(prepare_for_mongo(category.dict()))
    
    # Check if accounts exist
    accounts_count = await db.accounts.count_documents({})
    if accounts_count == 0:
        default_accounts = [
            {"name": "Основная карта", "currency": "RUB", "balance": 0.0},
            {"name": "Наличные", "currency": "RUB", "balance": 0.0},
        ]
        
        for acc_data in default_accounts:
            account = Account(**acc_data)
            await db.accounts.insert_one(prepare_for_mongo(account.dict()))

# Categories routes
@api_router.get("/categories", response_model=List[Category])
async def get_categories():
    categories = await db.categories.find().to_list(1000)
    return [Category(**parse_from_mongo(cat)) for cat in categories]

@api_router.post("/categories", response_model=Category)
async def create_category(category: CategoryCreate):
    category_obj = Category(**category.dict())
    await db.categories.insert_one(prepare_for_mongo(category_obj.dict()))
    return category_obj

# Accounts routes
@api_router.get("/accounts", response_model=List[Account])
async def get_accounts():
    accounts = await db.accounts.find().to_list(1000)
    return [Account(**parse_from_mongo(acc)) for acc in accounts]

@api_router.post("/accounts", response_model=Account)
async def create_account(account: AccountCreate):
    account_obj = Account(**account.dict())
    await db.accounts.insert_one(prepare_for_mongo(account_obj.dict()))
    return account_obj

# Transactions routes
@api_router.get("/transactions", response_model=List[Transaction])
async def get_transactions(limit: int = 100, offset: int = 0):
    transactions = await db.transactions.find().sort("created_at", -1).skip(offset).limit(limit).to_list(limit)
    return [Transaction(**parse_from_mongo(trans)) for trans in transactions]

@api_router.post("/transactions", response_model=Transaction)
async def create_transaction(transaction: TransactionCreate):
    # Verify category and account exist
    category = await db.categories.find_one({"id": transaction.category_id})
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    account = await db.accounts.find_one({"id": transaction.account_id})
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    transaction_obj = Transaction(**transaction.dict())
    await db.transactions.insert_one(prepare_for_mongo(transaction_obj.dict()))
    
    # Update account balance
    balance_change = transaction.amount if transaction.type == TransactionType.INCOME else -transaction.amount
    await db.accounts.update_one(
        {"id": transaction.account_id},
        {"$inc": {"balance": balance_change}}
    )
    
    return transaction_obj

@api_router.get("/transactions/{transaction_id}", response_model=Transaction)
async def get_transaction(transaction_id: str):
    transaction = await db.transactions.find_one({"id": transaction_id})
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return Transaction(**parse_from_mongo(transaction))

@api_router.delete("/transactions/{transaction_id}")
async def delete_transaction(transaction_id: str):
    transaction = await db.transactions.find_one({"id": transaction_id})
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    # Revert account balance
    balance_change = -transaction["amount"] if transaction["type"] == "income" else transaction["amount"]
    await db.accounts.update_one(
        {"id": transaction["account_id"]},
        {"$inc": {"balance": balance_change}}
    )
    
    await db.transactions.delete_one({"id": transaction_id})
    return {"message": "Transaction deleted"}

# Analytics routes
@api_router.get("/analytics/monthly", response_model=MonthlyStats)
async def get_monthly_stats(year: int = None, month: int = None):
    if not year:
        year = datetime.now().year
    if not month:
        month = datetime.now().month
    
    # Create date range for the month
    start_date = datetime(year, month, 1, tzinfo=timezone.utc).isoformat()
    if month == 12:
        end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc).isoformat()
    else:
        end_date = datetime(year, month + 1, 1, tzinfo=timezone.utc).isoformat()
    
    # Get all transactions for the month
    transactions = await db.transactions.find({
        "date": {"$gte": start_date, "$lt": end_date}
    }).to_list(1000)
    
    total_income = sum(t["amount"] for t in transactions if t["type"] == "income")
    total_expenses = sum(t["amount"] for t in transactions if t["type"] == "expense")
    balance = total_income - total_expenses
    
    # Calculate daily average (based on days passed in current month)
    current_date = datetime.now()
    if year == current_date.year and month == current_date.month:
        days_in_month = current_date.day
    else:
        import calendar
        days_in_month = calendar.monthrange(year, month)[1]
    
    daily_average = total_expenses / days_in_month if days_in_month > 0 else 0
    
    return MonthlyStats(
        total_income=total_income,
        total_expenses=total_expenses,
        balance=balance,
        daily_average=daily_average,
        transactions_count=len(transactions)
    )

@api_router.get("/analytics/categories")
async def get_category_stats(year: int = None, month: int = None):
    if not year:
        year = datetime.now().year
    if not month:
        month = datetime.now().month
    
    # Create date range for the month
    start_date = datetime(year, month, 1, tzinfo=timezone.utc).isoformat()
    if month == 12:
        end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc).isoformat()
    else:
        end_date = datetime(year, month + 1, 1, tzinfo=timezone.utc).isoformat()
    
    # Aggregate expenses by category
    pipeline = [
        {"$match": {
            "type": "expense",
            "date": {"$gte": start_date, "$lt": end_date}
        }},
        {"$group": {
            "_id": "$category_id",
            "total": {"$sum": "$amount"},
            "count": {"$sum": 1}
        }},
        {"$sort": {"total": -1}}
    ]
    
    category_stats = await db.transactions.aggregate(pipeline).to_list(100)
    
    # Get category names
    categories = await db.categories.find().to_list(1000)
    category_map = {cat["id"]: cat for cat in categories}
    
    result = []
    total_expenses = sum(stat["total"] for stat in category_stats)
    
    for stat in category_stats:
        category = category_map.get(stat["_id"])
        if category:
            percentage = (stat["total"] / total_expenses * 100) if total_expenses > 0 else 0
            result.append({
                "category_id": stat["_id"],
                "category_name": category["name"],
                "category_icon": category["icon"],
                "category_color": category["color"],
                "total": stat["total"],
                "count": stat["count"],
                "percentage": round(percentage, 1)
            })
    
    return result

# Goals routes
@api_router.get("/goals", response_model=List[Goal])
async def get_goals():
    goals = await db.goals.find().to_list(1000)
    return [Goal(**parse_from_mongo(goal)) for goal in goals]

@api_router.post("/goals", response_model=Goal)
async def create_goal(goal: GoalCreate):
    goal_obj = Goal(**goal.dict())
    await db.goals.insert_one(prepare_for_mongo(goal_obj.dict()))
    return goal_obj

@api_router.get("/goals/{goal_id}", response_model=Goal)
async def get_goal(goal_id: str):
    goal = await db.goals.find_one({"id": goal_id})
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    return Goal(**parse_from_mongo(goal))

@api_router.delete("/goals/{goal_id}")
async def delete_goal(goal_id: str):
    goal = await db.goals.find_one({"id": goal_id})
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    # Also delete all deposits for this goal
    await db.goal_deposits.delete_many({"goal_id": goal_id})
    await db.goals.delete_one({"id": goal_id})
    return {"message": "Goal deleted"}

# Goal deposits routes
@api_router.post("/goals/{goal_id}/deposits", response_model=GoalDeposit)
async def create_goal_deposit(goal_id: str, deposit: GoalDepositCreate):
    # Verify goal exists
    goal = await db.goals.find_one({"id": goal_id})
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    # Verify account exists
    account = await db.accounts.find_one({"id": deposit.account_id})
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    # Check if account has sufficient funds
    if account["balance"] < deposit.amount:
        raise HTTPException(status_code=400, detail="Insufficient funds in account")
    
    # Create deposit
    deposit_data = deposit.dict()
    deposit_data["goal_id"] = goal_id
    deposit_obj = GoalDeposit(**deposit_data)
    await db.goal_deposits.insert_one(prepare_for_mongo(deposit_obj.dict()))
    
    # Update goal current amount
    await db.goals.update_one(
        {"id": goal_id},
        {"$inc": {"current_amount": deposit.amount}}
    )
    
    # Update account balance
    await db.accounts.update_one(
        {"id": deposit.account_id},
        {"$inc": {"balance": -deposit.amount}}
    )
    
    return deposit_obj

@api_router.get("/goals/{goal_id}/deposits", response_model=List[GoalDeposit])
async def get_goal_deposits(goal_id: str):
    deposits = await db.goal_deposits.find({"goal_id": goal_id}).sort("created_at", -1).to_list(1000)
    return [GoalDeposit(**parse_from_mongo(deposit)) for deposit in deposits]

@api_router.get("/goals/{goal_id}/progress")
async def get_goal_progress(goal_id: str):
    goal = await db.goals.find_one({"id": goal_id})
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    deposits = await db.goal_deposits.find({"goal_id": goal_id}).to_list(1000)
    
    total_deposits = sum(d["amount"] for d in deposits)
    target_amount = goal["target_amount"]
    progress_percentage = min((total_deposits / target_amount) * 100, 100) if target_amount > 0 else 0
    
    # Calculate time-based progress if deadline exists
    time_progress = None
    days_remaining = None
    if goal.get("deadline"):
        deadline = datetime.fromisoformat(goal["deadline"]) if isinstance(goal["deadline"], str) else goal["deadline"]
        created_at = datetime.fromisoformat(goal["created_at"]) if isinstance(goal["created_at"], str) else goal["created_at"]
        
        # Ensure both datetimes are timezone-aware
        if deadline.tzinfo is None:
            deadline = deadline.replace(tzinfo=timezone.utc)
        if created_at.tzinfo is None:
            created_at = created_at.replace(tzinfo=timezone.utc)
            
        days_total = (deadline - created_at).days
        days_remaining = (deadline - datetime.now(timezone.utc)).days
        time_progress = ((days_total - days_remaining) / days_total) * 100 if days_total > 0 else 0
    
    # Calculate recommended weekly/monthly savings
    recommended_weekly = 0
    recommended_monthly = 0
    if days_remaining and days_remaining > 0:
        remaining_amount = target_amount - total_deposits
        if remaining_amount > 0:
            recommended_weekly = remaining_amount / (days_remaining / 7)
            recommended_monthly = remaining_amount / (days_remaining / 30)
    
    return {
        "goal_id": goal_id,
        "target_amount": target_amount,
        "current_amount": total_deposits,
        "remaining_amount": target_amount - total_deposits,
        "progress_percentage": round(progress_percentage, 1),
        "time_progress": round(time_progress, 1) if time_progress is not None else None,
        "days_remaining": days_remaining,
        "deposits_count": len(deposits),
        "recommended_weekly": round(recommended_weekly, 2),
        "recommended_monthly": round(recommended_monthly, 2),
        "status": "completed" if progress_percentage >= 100 else "on_track" if time_progress is None or progress_percentage >= time_progress else "behind"
    }

# Basic routes
@api_router.get("/")
async def root():
    return {"message": "FinFlow API"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    await init_default_data()
    logger.info("Application started and default data initialized")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()