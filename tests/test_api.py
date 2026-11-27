import io
import json
import os
import sys
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient

sys.path.append(os.path.dirname(os.path.dirname(__file__)))

from backend.main import app, login_rate_limit_store
from backend.database import init_db, get_db_connection
from backend.config import settings


class TestAPI(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        init_db()
        cls.client = TestClient(app)

    def setUp(self):
        login_rate_limit_store.clear()
        conn = get_db_connection()
        for table in [
            "analysis_cache",
            "scenario_results",
            "actions",
            "restaurant_menu",
            "personnel",
            "chat_history",
            "products",
            "financial_records",
            "users",
        ]:
            conn.execute(f"DELETE FROM {table}")
        conn.commit()
        conn.close()

    def _register_and_login(
        self,
        email: str,
        password: str = "password123",
        business_name: str = "Test Biz",
        business_type: str = "restaurant",
        currency: str = "USD",
        cash_balance: float = 0.0,
    ) -> TestClient:
        c = TestClient(app)
        res = c.post(
            "/api/auth/register",
            json={
                "email": email,
                "password": password,
                "business_name": business_name,
                "business_type": business_type,
                "currency": currency,
                "cash_balance": cash_balance,
            },
        )
        self.assertEqual(res.status_code, 200, res.text)
        res_login = c.post("/api/auth/login", json={"email": email, "password": password})
        self.assertEqual(res_login.status_code, 200, res_login.text)
        return c

    def test_register_login_and_profile_currency_cash(self):
        reg_payload = {
            "email": "test@company.com",
            "password": "testpassword123",
            "business_name": "Test Coffee Co",
            "business_type": "restaurant",
            "currency": "TRY",
            "cash_balance": 25000.0,
        }
        res = self.client.post("/api/auth/register", json=reg_payload)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "success")

        # Duplicate registration rejected
        res_dup = self.client.post("/api/auth/register", json=reg_payload)
        self.assertEqual(res_dup.status_code, 400)

        # Login
        res_login = self.client.post(
            "/api/auth/login",
            json={"email": "test@company.com", "password": "testpassword123"},
        )
        self.assertEqual(res_login.status_code, 200)
        self.assertIn("access_token", res_login.cookies)
        user_info = res_login.json()["user"]
        self.assertEqual(user_info["currency"], "TRY")
        self.assertEqual(user_info["cash_balance"], 25000.0)
        cookie = {"access_token": res_login.cookies.get("access_token")}

        # Profile get & update
        res_prof = self.client.get("/api/profile", cookies=cookie)
        self.assertEqual(res_prof.status_code, 200)
        self.assertEqual(res_prof.json()["currency"], "TRY")
        self.assertEqual(res_prof.json()["cash_balance"], 25000.0)

        res_upd = self.client.post(
            "/api/profile",
            json={
                "business_name": "Updated Coffee Co",
                "business_type": "general",
                "currency": "EUR",
                "cash_balance": 42000.5,
            },
            cookies=cookie,
        )
        self.assertEqual(res_upd.status_code, 200)

        res_prof2 = self.client.get("/api/profile", cookies=cookie)
        self.assertEqual(res_prof2.json()["business_name"], "Updated Coffee Co")
        self.assertEqual(res_prof2.json()["currency"], "EUR")
        self.assertEqual(res_prof2.json()["cash_balance"], 42000.5)

    def test_me_and_logout(self):
        c = self._register_and_login("me@company.com")
        res_me = c.get("/api/auth/me")
        self.assertEqual(res_me.status_code, 200)
        self.assertEqual(res_me.json()["email"], "me@company.com")

        res_logout = c.post("/api/auth/logout")
        self.assertEqual(res_logout.status_code, 200)
        self.assertIsNone(res_logout.cookies.get("access_token"))

    def test_zero_fabrication_and_crud_isolation(self):
        client_a = self._register_and_login("usera@company.com", business_type="ecommerce")
        client_b = self._register_and_login("userb@company.com", business_type="restaurant")

        # Create record with NO sub-expenses: must NOT fabricate 15/30/10/35 splits
        res_rec = client_a.post(
            "/api/data/record",
            json={"date": "Temmuz 2025", "revenue": 10000.0, "expenses": 6000.0},
        )
        self.assertEqual(res_rec.status_code, 200, res_rec.text)
        rec = res_rec.json()["record"]
        self.assertEqual(rec["date"], "2025-07")
        self.assertEqual(rec["rent_expense"], 0.0)
        self.assertEqual(rec["personnel_expense"], 0.0)
        self.assertEqual(rec["marketing_expense"], 0.0)
        self.assertEqual(rec["material_expense"], 0.0)
        self.assertEqual(rec["other_expense"], 0.0)
        self.assertEqual(rec["uncategorized_expense"], 6000.0)
        rec_id = rec["id"]

        # Add an earlier date in English text format to verify chronological sorting
        res_rec2 = client_a.post(
            "/api/data/record",
            json={"date": "April 2025", "revenue": 8000.0, "expenses": 5000.0, "rent_expense": 1000.0},
        )
        self.assertEqual(res_rec2.status_code, 200)
        self.assertEqual(res_rec2.json()["record"]["date"], "2025-04")

        # Create product WITHOUT cost_per_unit: must stay None (no 40% fabrication)
        res_prod = client_a.post(
            "/api/data/product",
            json={"name": "Consulting Package", "revenue": 5000.0, "units": 10},
        )
        self.assertEqual(res_prod.status_code, 200, res_prod.text)
        prod = res_prod.json()["product"]
        self.assertIsNone(prod["cost_per_unit"])
        self.assertFalse(prod["is_costed"])
        prod_id = prod["id"]

        # GET /api/data returns IDs and chronological order (2025-04 before 2025-07)
        data_a = client_a.get("/api/data").json()
        self.assertEqual([r["date"] for r in data_a["records"]], ["2025-04", "2025-07"])
        self.assertTrue(all("id" in r for r in data_a["records"]))
        self.assertTrue(all("id" in p for p in data_a["products"]))

        # Isolation check: User B cannot see or mutate User A's records/products
        self.assertEqual(len(client_b.get("/api/data").json()["records"]), 0)
        self.assertEqual(
            client_b.put(
                f"/api/data/record/{rec_id}",
                json={"date": "2025-07", "revenue": 1.0, "expenses": 1.0},
            ).status_code,
            404,
        )
        self.assertEqual(client_b.delete(f"/api/data/record/{rec_id}").status_code, 404)

        # User A can update and delete record & product
        res_upd = client_a.put(
            f"/api/data/record/{rec_id}",
            json={"date": "2025-07", "revenue": 12000.0, "expenses": 6000.0, "rent_expense": 2000.0},
        )
        self.assertEqual(res_upd.status_code, 200)
        self.assertEqual(res_upd.json()["record"]["profit"], 6000.0)
        self.assertEqual(res_upd.json()["record"]["uncategorized_expense"], 4000.0)

        res_upd_p = client_a.put(
            f"/api/data/product/{prod_id}",
            json={"name": "Consulting Package", "revenue": 5000.0, "units": 10, "cost_per_unit": 150.0},
        )
        self.assertEqual(res_upd_p.status_code, 200)
        self.assertEqual(res_upd_p.json()["product"]["cost_per_unit"], 150.0)
        self.assertTrue(res_upd_p.json()["product"]["is_costed"])

        self.assertEqual(client_a.delete(f"/api/data/product/{prod_id}").status_code, 200)
        self.assertEqual(client_a.delete(f"/api/data/record/{rec_id}").status_code, 200)

    def test_upload_preview_mapping_and_merge_replace(self):
        c = self._register_and_login("upload@company.com")

        csv_content = (
            "Donem,Toplam Ciro,Toplam Gider,Extra Note\n"
            "Ocak 2026,20000,14000,Winter\n"
            "Nisan 2026,25000,15000,Spring\n"
        ).encode("utf-8")

        # Preview endpoint
        res_prev = c.post(
            "/api/upload/preview",
            files={"file": ("finance.csv", io.BytesIO(csv_content), "text/csv")},
        )
        self.assertEqual(res_prev.status_code, 200, res_prev.text)
        prev_data = res_prev.json()
        self.assertEqual(prev_data["columns"], ["Donem", "Toplam Ciro", "Toplam Gider", "Extra Note"])
        self.assertIn("Extra Note", prev_data["unmatched_columns"])
        self.assertEqual(prev_data["total_rows"], 2)

        # Upload with explicit column_mapping and merge mode
        mapping = {"date": "Donem", "revenue": "Toplam Ciro", "expenses": "Toplam Gider"}
        res_up = c.post(
            "/api/upload",
            files={"file": ("finance.csv", io.BytesIO(csv_content), "text/csv")},
            data={"column_mapping": json.dumps(mapping), "import_mode": "merge"},
        )
        self.assertEqual(res_up.status_code, 200, res_up.text)
        up_data = res_up.json()
        self.assertEqual(up_data["records_count"], 2)
        self.assertEqual(up_data["unmatched_columns"], ["Extra Note"])

        # Verify normalized dates and zero fabrication
        records = c.get("/api/data").json()["records"]
        self.assertEqual([r["date"] for r in records], ["2026-01", "2026-04"])
        self.assertEqual(records[0]["rent_expense"], 0.0)
        self.assertEqual(records[0]["uncategorized_expense"], 14000.0)

        # Merge upsert updates 2026-01 and adds 2026-05
        csv_merge = (
            "Donem,Toplam Ciro,Toplam Gider\n"
            "2026-01,22000,14000\n"
            "Mayıs 2026,28000,16000\n"
        ).encode("utf-8")
        res_merge = c.post(
            "/api/upload",
            files={"file": ("merge.csv", io.BytesIO(csv_merge), "text/csv")},
            data={"column_mapping": json.dumps(mapping), "import_mode": "merge"},
        )
        self.assertEqual(res_merge.status_code, 200)
        records_merged = c.get("/api/data").json()["records"]
        self.assertEqual([r["date"] for r in records_merged], ["2026-01", "2026-04", "2026-05"])
        self.assertEqual(records_merged[0]["revenue"], 22000.0)

        # Product CSV without cost_per_unit stays uncosted
        prod_csv = "product,revenue,units\nWidget A,5000,100\nWidget B,3000,50\n".encode("utf-8")
        res_prod_up = c.post(
            "/api/upload",
            files={"file": ("products.csv", io.BytesIO(prod_csv), "text/csv")},
            data={"import_mode": "replace"},
        )
        self.assertEqual(res_prod_up.status_code, 200)
        products = c.get("/api/data").json()["products"]
        self.assertEqual(len(products), 2)
        self.assertIsNone(products[0]["cost_per_unit"])
        self.assertFalse(products[0]["is_costed"])

    def test_demo_endpoint_and_analytics_summary(self):
        c = self._register_and_login("demo_user@company.com", business_type="restaurant", cash_balance=30000.0)

        res_demo = c.post("/api/demo")
        self.assertEqual(res_demo.status_code, 200, res_demo.text)
        self.assertEqual(res_demo.json()["seeded"]["records"], 12)

        # Summary on profitable demo data
        res_sum = c.get("/api/analytics/summary")
        self.assertEqual(res_sum.status_code, 200, res_sum.text)
        summary = res_sum.json()
        self.assertEqual(summary["periods_count"], 12)
        self.assertEqual(summary["cash_runway"]["status"], "profitable")
        self.assertIsNotNone(summary["break_even"]["break_even_revenue"])
        self.assertTrue(summary["forecast"]["is_projection"])
        self.assertEqual(len(summary["forecast"]["periods"]), 3)
        self.assertEqual(summary["forecast"]["periods"][0]["date"], "2026-07")
        self.assertEqual(summary["benchmark_comparison"]["business_type"], "restaurant")

        # Now test burn-rate runway on a cash-burning user
        burn_client = self._register_and_login("burn@company.com", cash_balance=12000.0)
        burn_client.post("/api/data/record", json={"date": "2026-01", "revenue": 4000.0, "expenses": 7000.0, "rent_expense": 2000.0, "personnel_expense": 3000.0, "material_expense": 2000.0})
        burn_client.post("/api/data/record", json={"date": "2026-02", "revenue": 4000.0, "expenses": 7000.0, "rent_expense": 2000.0, "personnel_expense": 3000.0, "material_expense": 2000.0})

        burn_sum = burn_client.get("/api/analytics/summary").json()
        self.assertEqual(burn_sum["cash_runway"]["avg_monthly_net_burn"], 3000.0)
        self.assertEqual(burn_sum["cash_runway"]["runway_months"], 4.0)
        self.assertEqual(burn_sum["cash_runway"]["status"], "warning")

    def test_personnel_menu_actions_crud_and_no_silent_overwrite(self):
        c = self._register_and_login("ops@company.com")
        # Create a financial record with personnel_expense=1000
        rec = c.post(
            "/api/data/record",
            json={"date": "2026-06", "revenue": 20000.0, "expenses": 10000.0, "personnel_expense": 1000.0},
        ).json()["record"]

        # Add staff WITHOUT sync_date -> must NOT overwrite the 2026-06 record
        res_p = c.post(
            "/api/personnel",
            json={
                "name": "Jane",
                "surname": "Doe",
                "role": "Manager",
                "monthly_salary": 4000.0,
                "overtime_hours": 10.0,
                "overtime_rate": 25.0,
            },
        )
        self.assertEqual(res_p.status_code, 200, res_p.text)
        p_id = res_p.json()["id"]
        self.assertEqual(res_p.json()["total_monthly_payroll"], 4250.0)

        rec_after = c.get("/api/data").json()["records"][0]
        self.assertEqual(rec_after["personnel_expense"], 1000.0)

        # Explicit sync to 2026-06 updates personnel_expense cleanly
        res_sync = c.post("/api/personnel/sync", json={"date": "2026-06"})
        self.assertEqual(res_sync.status_code, 200)
        self.assertEqual(res_sync.json()["synced_record"]["personnel_expense"], 4250.0)

        # Update & delete personnel
        self.assertEqual(
            c.put(
                f"/api/personnel/{p_id}",
                json={"name": "Jane", "surname": "Doe", "role": "Director", "monthly_salary": 5000.0, "overtime_hours": 0, "overtime_rate": 0},
            ).status_code,
            200,
        )
        self.assertEqual(c.get("/api/personnel/summary").json()["total_monthly_payroll"], 5000.0)
        self.assertEqual(c.delete(f"/api/personnel/{p_id}").status_code, 200)

        # Menu CRUD
        m_res = c.post("/api/menu", json={"item_name": "Espresso", "category": "Drink", "sale_price": 4.0, "portion_cost": 0.8})
        self.assertEqual(m_res.status_code, 200)
        m_id = m_res.json()["id"]
        self.assertEqual(
            c.put(f"/api/menu/{m_id}", json={"item_name": "Double Espresso", "category": "Drink", "sale_price": 5.0, "portion_cost": 1.0}).status_code,
            200,
        )
        self.assertEqual(c.delete(f"/api/menu/{m_id}").status_code, 200)

        # Actions CRUD including DELETE
        a_res = c.post("/api/actions", json={"title": "Cut waste", "impact": "+$300/mo", "financial_impact_value": 300.0})
        self.assertEqual(a_res.status_code, 200)
        a_id = a_res.json()["id"]
        self.assertEqual(c.put(f"/api/actions/{a_id}", json={"status": "DONE"}).status_code, 200)
        self.assertEqual(c.delete(f"/api/actions/{a_id}").status_code, 200)
        self.assertEqual(len(c.get("/api/actions").json()), 0)

    def test_scenario_and_ai_fallbacks_without_api_key(self):
        c = self._register_and_login("scen@company.com")
        c.post("/api/data/record", json={"date": "2026-05", "revenue": 10000.0, "expenses": 7000.0, "rent_expense": 2000.0, "personnel_expense": 2000.0, "material_expense": 3000.0})
        c.post("/api/data/record", json={"date": "2026-06", "revenue": 12000.0, "expenses": 8000.0, "rent_expense": 2000.0, "personnel_expense": 2000.0, "material_expense": 4000.0})
        c.post("/api/data/product", json={"name": "Latte", "revenue": 4000.0, "units": 800})  # uncosted

        orig_gemini = settings.GEMINI_API_KEY
        orig_openrouter = settings.OPENROUTER_API_KEY
        settings.GEMINI_API_KEY = None
        settings.OPENROUTER_API_KEY = None
        try:
            for payload in [
                {"scenario_type": "expense_reduction", "params": {"category": "material", "reduction_percent": 10}},
                {"scenario_type": "revenue_increase", "params": {"increase_percent": 15}},
                {"scenario_type": "price_change", "params": {"price_change_percent": 10, "demand_elasticity": 0.4, "product_name": "Latte"}},
                {"scenario_type": "product_removal", "params": {"product_name": "Latte"}},
                {"scenario_type": "hire_personnel", "params": {"monthly_salary": 2500, "headcount": 1, "role": "Barista", "expected_revenue_lift_percent": 5}},
                {"scenario_type": "target_profit", "params": {"target_monthly_profit": 6000}},
            ]:
                res = c.post("/api/scenario", json=payload)
                self.assertEqual(res.status_code, 200, f"Failed {payload}: {res.text}")
                body = res.json()
                self.assertFalse(body["ai_powered"])
                self.assertTrue(len(body["ai_commentary"]) > 10)

            # Deterministic /api/analyze fallback without API key
            res_an = c.post("/api/analyze")
            self.assertEqual(res_an.status_code, 200, res_an.text)
            self.assertFalse(res_an.json()["ai_powered"])
            self.assertIn("summary", res_an.json())

            # Deterministic /api/chat fallback without API key
            res_chat = c.post("/api/chat", json={"message": "How is my profit margin?"})
            self.assertEqual(res_chat.status_code, 200, res_chat.text)
            self.assertIn("net profit", res_chat.json()["reply"].lower())
        finally:
            settings.GEMINI_API_KEY = orig_gemini
            settings.OPENROUTER_API_KEY = orig_openrouter

    @patch("backend.services.analytics.call_gemini")
    def test_analysis_cache_invalidation_on_mutations(self, mock_call_gemini):
        mock_call_gemini.return_value = json.dumps({
            "summary": "Cached financial summary.",
            "insights": [
                {
                    "title": "Healthy margins",
                    "description": "Maintain pricing.",
                    "type": "success",
                    "impact": "+$1,000",
                    "difficulty": "Easy",
                    "timeframe": "This month",
                    "confidence": 90,
                    "basis": "Revenue",
                }
            ],
        })

        c = self._register_and_login("cache@company.com")
        rec_res = c.post("/api/data/record", json={"date": "2026-06", "revenue": 10000.0, "expenses": 6000.0})
        rec_id = rec_res.json()["id"]

        orig_gemini = settings.GEMINI_API_KEY
        orig_openrouter = settings.OPENROUTER_API_KEY
        settings.GEMINI_API_KEY = "dummy_key_for_testing"
        settings.OPENROUTER_API_KEY = None
        try:
            # First call populates cache
            r1 = c.post("/api/analyze")
            self.assertEqual(r1.status_code, 200)
            self.assertEqual(mock_call_gemini.call_count, 1)

            # Second call hits cache
            r2 = c.post("/api/analyze")
            self.assertEqual(r2.status_code, 200)
            self.assertEqual(mock_call_gemini.call_count, 1)

            # Mutating record invalidates cache
            c.put(f"/api/data/record/{rec_id}", json={"date": "2026-06", "revenue": 12000.0, "expenses": 6000.0})
            r3 = c.post("/api/analyze")
            self.assertEqual(r3.status_code, 200)
            self.assertEqual(mock_call_gemini.call_count, 2)

            # Updating profile invalidates cache
            c.post("/api/profile", json={"business_name": "New Name", "business_type": "general", "currency": "USD", "cash_balance": 5000})
            r4 = c.post("/api/analyze")
            self.assertEqual(r4.status_code, 200)
            self.assertEqual(mock_call_gemini.call_count, 3)
        finally:
            settings.GEMINI_API_KEY = orig_gemini
            settings.OPENROUTER_API_KEY = orig_openrouter


if __name__ == "__main__":
    unittest.main()
