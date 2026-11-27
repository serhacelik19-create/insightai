# Module: `tests`

Generated index of public symbols. Only edit or fill the one-line purpose notes.

### `tests/test_api.py`
<!-- file-hash:tests/test_api.py=3cfc06ab84b1a792 -->

- `class TestAPI` ([test_api.py#L16-L418](../../../tests/test_api.py#L16-L418))
  <!-- note:tests/test_api.py#TestAPI --> Integration test suite for simplified bilingual InsightAI FastAPI endpoints.
- `TestAPI.setUpClass(cls)` ([test_api.py#L18-L20](../../../tests/test_api.py#L18-L20))
  <!-- note:tests/test_api.py#TestAPI.setUpClass --> Initialize PostgreSQL schema and FastAPI TestClient once per test class.
- `TestAPI.setUp(self)` ([test_api.py#L22-L35](../../../tests/test_api.py#L22-L35))
  <!-- note:tests/test_api.py#TestAPI.setUp --> Truncate test tables cleanly before each test case.
- `TestAPI.test_register_login_and_profile_language_currency_cash(self)` ([test_api.py#L65-L121](../../../tests/test_api.py#L65-L121))
  <!-- note:tests/test_api.py#TestAPI.test_register_login_and_profile_language_currency_cash --> Verify registration, login cookie, and profile currency/cash/language updates.
- `TestAPI.test_me_logout_and_removed_routes(self)` ([test_api.py#L123-L137](../../../tests/test_api.py#L123-L137))
  <!-- note:tests/test_api.py#TestAPI.test_me_logout_and_removed_routes --> Verify /api/auth/me, logout cookie clearing, and 404 on removed bloat routes.
- `TestAPI.test_zero_fabrication_and_crud_isolation(self)` ([test_api.py#L139-L219](../../../tests/test_api.py#L139-L219))
  <!-- note:tests/test_api.py#TestAPI.test_zero_fabrication_and_crud_isolation --> Verify zero synthetic expense/cost fabrication, full CRUD, and multi-tenant isolation.
- `TestAPI.test_upload_preview_mapping_and_merge_replace(self)` ([test_api.py#L221-L281](../../../tests/test_api.py#L221-L281))
  <!-- note:tests/test_api.py#TestAPI.test_upload_preview_mapping_and_merge_replace --> Verify CSV preview, column mapping, merge upsert, replace mode, and CSV export.
- `TestAPI.test_demo_endpoint_and_bilingual_analytics_summary(self)` ([test_api.py#L283-L321](../../../tests/test_api.py#L283-L321))
  <!-- note:tests/test_api.py#TestAPI.test_demo_endpoint_and_bilingual_analytics_summary --> Verify /api/demo seeding and EN/TR /api/analytics/summary outputs.
- `TestAPI.test_simplified_3_scenarios_and_bilingual_ai_fallbacks(self)` ([test_api.py#L323-L370](../../../tests/test_api.py#L323-L370))
  <!-- note:tests/test_api.py#TestAPI.test_simplified_3_scenarios_and_bilingual_ai_fallbacks --> Verify 3-lever scenarios and EN/TR deterministic AI/chat fallbacks without API keys.
- `TestAPI.test_analysis_cache_invalidation_on_mutations(self, mock_call_gemini)` ([test_api.py#L373-L418](../../../tests/test_api.py#L373-L418))
  <!-- note:tests/test_api.py#TestAPI.test_analysis_cache_invalidation_on_mutations --> Verify analysis_cache is invalidated whenever records or profile change.
