import requests
import sys
from datetime import datetime, timezone
import json

class FinFlowAPITester:
    def __init__(self, base_url="https://finflow-152.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.categories = []
        self.accounts = []
        self.created_transactions = []

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}" if endpoint else self.base_url
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            print(f"   Status: {response.status_code}")
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, list):
                        print(f"   Response: List with {len(response_data)} items")
                    elif isinstance(response_data, dict):
                        print(f"   Response keys: {list(response_data.keys())}")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error text: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_categories(self):
        """Test categories endpoint"""
        success, response = self.run_test(
            "Get Categories",
            "GET",
            "categories",
            200
        )
        if success:
            self.categories = response
            print(f"   Found {len(self.categories)} categories")
            # Print some category details
            for cat in self.categories[:3]:
                print(f"   - {cat.get('name')} ({cat.get('type')}) {cat.get('icon')}")
        return success

    def test_accounts(self):
        """Test accounts endpoint"""
        success, response = self.run_test(
            "Get Accounts",
            "GET",
            "accounts",
            200
        )
        if success:
            self.accounts = response
            print(f"   Found {len(self.accounts)} accounts")
            # Print account details
            for acc in self.accounts:
                print(f"   - {acc.get('name')}: {acc.get('balance')} {acc.get('currency')}")
        return success

    def test_create_transaction(self, amount, transaction_type, category_name, account_name, description):
        """Create a transaction"""
        # Find category by name and type
        category = None
        for cat in self.categories:
            if cat['name'] == category_name and cat['type'] == transaction_type:
                category = cat
                break
        
        if not category:
            print(f"❌ Category '{category_name}' of type '{transaction_type}' not found")
            return False

        # Find account by name
        account = None
        for acc in self.accounts:
            if acc['name'] == account_name:
                account = acc
                break
        
        if not account:
            print(f"❌ Account '{account_name}' not found")
            return False

        transaction_data = {
            "amount": amount,
            "type": transaction_type,
            "category_id": category['id'],
            "account_id": account['id'],
            "description": description,
            "date": datetime.now(timezone.utc).isoformat()
        }

        success, response = self.run_test(
            f"Create Transaction: {description}",
            "POST",
            "transactions",
            201,
            data=transaction_data
        )
        
        if success:
            self.created_transactions.append(response)
            print(f"   Created transaction ID: {response.get('id')}")
        
        return success

    def test_get_transactions(self):
        """Test getting transactions"""
        success, response = self.run_test(
            "Get Transactions",
            "GET",
            "transactions",
            200,
            params={"limit": 20}
        )
        if success:
            print(f"   Found {len(response)} transactions")
            for trans in response[:3]:
                print(f"   - {trans.get('type')}: {trans.get('amount')} ({trans.get('description', 'No description')})")
        return success

    def test_monthly_analytics(self):
        """Test monthly analytics"""
        success, response = self.run_test(
            "Get Monthly Analytics",
            "GET",
            "analytics/monthly",
            200
        )
        if success:
            print(f"   Total Income: {response.get('total_income')}")
            print(f"   Total Expenses: {response.get('total_expenses')}")
            print(f"   Balance: {response.get('balance')}")
            print(f"   Daily Average: {response.get('daily_average')}")
            print(f"   Transactions Count: {response.get('transactions_count')}")
        return success

    def test_category_analytics(self):
        """Test category analytics"""
        success, response = self.run_test(
            "Get Category Analytics",
            "GET",
            "analytics/categories",
            200
        )
        if success:
            print(f"   Found {len(response)} category stats")
            for cat_stat in response[:3]:
                print(f"   - {cat_stat.get('category_name')}: {cat_stat.get('total')} ({cat_stat.get('percentage')}%)")
        return success

    def test_api_root(self):
        """Test API root endpoint"""
        success, response = self.run_test(
            "API Root",
            "GET",
            "",
            200
        )
        return success

def main():
    print("🚀 Starting FinFlow API Tests")
    print("=" * 50)
    
    tester = FinFlowAPITester()
    
    # Test basic endpoints
    print("\n📋 Testing Basic Endpoints")
    tester.test_api_root()
    
    # Test data retrieval
    print("\n📊 Testing Data Retrieval")
    if not tester.test_categories():
        print("❌ Categories test failed, stopping")
        return 1
    
    if not tester.test_accounts():
        print("❌ Accounts test failed, stopping")
        return 1
    
    # Test transaction creation with the specified test data
    print("\n💰 Testing Transaction Creation")
    test_transactions = [
        (500, "expense", "Продукты", "Основная карта", "Покупка продуктов в магазине"),
        (50000, "income", "Зарплата", "Основная карта", "Месячная зарплата"),
        (1200, "expense", "Транспорт", "Основная карта", "Проезд на общественном транспорте"),
        (300, "expense", "Развлечения", "Наличные", "Кафе с друзьями")
    ]
    
    for amount, trans_type, category, account, description in test_transactions:
        if not tester.test_create_transaction(amount, trans_type, category, account, description):
            print(f"❌ Failed to create transaction: {description}")
    
    # Test transaction retrieval
    print("\n📝 Testing Transaction Retrieval")
    tester.test_get_transactions()
    
    # Test analytics
    print("\n📈 Testing Analytics")
    tester.test_monthly_analytics()
    tester.test_category_analytics()
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())