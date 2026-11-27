# Module: `backend`

Generated index of public symbols. Only edit or fill the one-line purpose notes.

### `backend/config.py`
<!-- file-hash:backend/config.py=91f5e038e475f851 -->

- `class Settings` ([config.py#L6-L28](../../../backend/config.py#L6-L28))
  <!-- note:backend/config.py#Settings --> Centralized environment configuration for DB, JWT cookies, CORS, and AI providers.
- `Settings.has_openrouter(self) -> bool` ([config.py#L19-L20](../../../backend/config.py#L19-L20))
  <!-- note:backend/config.py#Settings.has_openrouter --> Return True when an OpenRouter API key is configured.
- `Settings.has_gemini(self) -> bool` ([config.py#L23-L24](../../../backend/config.py#L23-L24))
  <!-- note:backend/config.py#Settings.has_gemini --> Return True when a Gemini API key is configured.
- `Settings.has_ai_key(self) -> bool` ([config.py#L27-L28](../../../backend/config.py#L27-L28))
  <!-- note:backend/config.py#Settings.has_ai_key --> Return True when either OpenRouter or Gemini API key is configured.

### `backend/database.py`
<!-- file-hash:backend/database.py=38e970becd2b9904 -->

- `class PostgreSQLRowAdapter` ([database.py#L18-L26](../../../backend/database.py#L18-L26))
  <!-- note:backend/database.py#PostgreSQLRowAdapter --> Row adapter providing dict-like access and positional index access.
- `PostgreSQLRowAdapter.__init__(self, mapping)` ([database.py#L20-L21](../../../backend/database.py#L20-L21))
  <!-- note:backend/database.py#PostgreSQLRowAdapter.__init__ --> Initialize dict subclass from SQLAlchemy row mapping.
- `class PostgreSQLResultAdapter` ([database.py#L28-L43](../../../backend/database.py#L28-L43))
  <!-- note:backend/database.py#PostgreSQLResultAdapter --> Wraps SQLAlchemy CursorResult with fetchone/fetchall and lastrowid helpers.
- `PostgreSQLResultAdapter.__init__(self, result, lastrowid)` ([database.py#L29-L31](../../../backend/database.py#L29-L31))
  <!-- note:backend/database.py#PostgreSQLResultAdapter.__init__ --> Store underlying result object and optional inserted row ID.
- `PostgreSQLResultAdapter.fetchone(self)` ([database.py#L33-L37](../../../backend/database.py#L33-L37))
  <!-- note:backend/database.py#PostgreSQLResultAdapter.fetchone --> Fetch one row wrapped as PostgreSQLRowAdapter or None.
- `PostgreSQLResultAdapter.fetchall(self)` ([database.py#L39-L43](../../../backend/database.py#L39-L43))
  <!-- note:backend/database.py#PostgreSQLResultAdapter.fetchall --> Fetch all rows wrapped as PostgreSQLRowAdapter instances.
- `class DBCursorWrapper` ([database.py#L45-L59](../../../backend/database.py#L45-L59))
  <!-- note:backend/database.py#DBCursorWrapper --> Cursor-compatible facade delegating SQL execution to DBConnectionWrapper.
- `DBCursorWrapper.__init__(self, parent_conn)` ([database.py#L46-L48](../../../backend/database.py#L46-L48))
  <!-- note:backend/database.py#DBCursorWrapper.__init__ --> Bind cursor wrapper to parent DBConnectionWrapper instance.
- `DBCursorWrapper.execute(self, sql_str, params)` ([database.py#L50-L53](../../../backend/database.py#L50-L53))
  <!-- note:backend/database.py#DBCursorWrapper.execute --> Execute SQL statement via parent connection and record lastrowid.
- `DBCursorWrapper.fetchone(self)` ([database.py#L55-L56](../../../backend/database.py#L55-L56))
  <!-- note:backend/database.py#DBCursorWrapper.fetchone --> Return None placeholder for legacy cursor compatibility.
- `DBCursorWrapper.fetchall(self)` ([database.py#L58-L59](../../../backend/database.py#L58-L59))
  <!-- note:backend/database.py#DBCursorWrapper.fetchall --> Return empty list placeholder for legacy cursor compatibility.
- `class DBConnectionWrapper` ([database.py#L61-L117](../../../backend/database.py#L61-L117))
  <!-- note:backend/database.py#DBConnectionWrapper --> Manages SQLAlchemy connection, transaction lifecycle, and ?-to-named param binding.
- `DBConnectionWrapper.__init__(self)` ([database.py#L62-L64](../../../backend/database.py#L62-L64))
  <!-- note:backend/database.py#DBConnectionWrapper.__init__ --> Open pooled PostgreSQL connection and begin transaction.
- `DBConnectionWrapper.execute(self, sql_str, params)` ([database.py#L66-L99](../../../backend/database.py#L66-L99))
  <!-- note:backend/database.py#DBConnectionWrapper.execute --> Execute parameterized SQL query with RETURNING id handling on INSERT.
- `DBConnectionWrapper.cursor(self)` ([database.py#L101-L102](../../../backend/database.py#L101-L102))
  <!-- note:backend/database.py#DBConnectionWrapper.cursor --> Return a DBCursorWrapper bound to this connection.
- `DBConnectionWrapper.commit(self)` ([database.py#L104-L107](../../../backend/database.py#L104-L107))
  <!-- note:backend/database.py#DBConnectionWrapper.commit --> Commit active transaction and start a fresh transaction block.
- `DBConnectionWrapper.rollback(self)` ([database.py#L109-L112](../../../backend/database.py#L109-L112))
  <!-- note:backend/database.py#DBConnectionWrapper.rollback --> Roll back active transaction and start a fresh transaction block.
- `DBConnectionWrapper.close(self)` ([database.py#L114-L117](../../../backend/database.py#L114-L117))
  <!-- note:backend/database.py#DBConnectionWrapper.close --> Roll back uncommitted work and return connection to pool.
- `def get_db_connection()` ([database.py#L119-L120](../../../backend/database.py#L119-L120))
  <!-- note:backend/database.py#get_db_connection --> Factory returning a new DBConnectionWrapper instance.
- `def init_db()` ([database.py#L122-L228](../../../backend/database.py#L122-L228))
  <!-- note:backend/database.py#init_db --> Create PostgreSQL schema tables and apply safe column migrations.

### `backend/main.py`
<!-- file-hash:backend/main.py=a5dfd33e65e44f39 -->

- `class RateLimitMiddleware` ([main.py#L23-L41](../../../backend/main.py#L23-L41))
  <!-- note:backend/main.py#RateLimitMiddleware --> IP-based sliding-window rate limiter protecting /api/auth/login.
- `async RateLimitMiddleware.dispatch(self, request: Request, call_next)` ([main.py#L24-L41](../../../backend/main.py#L24-L41))
  <!-- note:backend/main.py#RateLimitMiddleware.dispatch --> Enforce max 10 login attempts per IP per 60 seconds.

### `backend/repositories/analytics.py`
<!-- file-hash:backend/repositories/analytics.py=fff77e3c6ea6980f -->

- `def get_cached_analysis(user_id: int, conn) -> Optional[Dict[str, Any]]` ([analytics.py#L5-L10](../../../backend/repositories/analytics.py#L5-L10))
  <!-- note:backend/repositories/analytics.py#get_cached_analysis --> Fetch cached AI analysis summary, insights, and language for user.
- `def save_analysis_to_cache(user_id: int, summary: str, insights: list, conn, language: str)` ([analytics.py#L13-L25](../../../backend/repositories/analytics.py#L13-L25))
  <!-- note:backend/repositories/analytics.py#save_analysis_to_cache --> Upsert AI analysis result and language in analysis_cache for user.
- `def invalidate_analysis_cache(user_id: int, conn)` ([analytics.py#L28-L29](../../../backend/repositories/analytics.py#L28-L29))
  <!-- note:backend/repositories/analytics.py#invalidate_analysis_cache --> Delete cached analysis row for user when underlying data mutates.

### `backend/repositories/chat.py`
<!-- file-hash:backend/repositories/chat.py=a4b4df609d4bbf4f -->

- `def get_chat_history(user_id: int, conn) -> List[Dict[str, Any]]` ([chat.py#L3-L8](../../../backend/repositories/chat.py#L3-L8))
  <!-- note:backend/repositories/chat.py#get_chat_history --> Retrieve chronological chat messages for the authenticated user.
- `def insert_chat_message(user_id: int, role: str, content: str, conn)` ([chat.py#L10-L14](../../../backend/repositories/chat.py#L10-L14))
  <!-- note:backend/repositories/chat.py#insert_chat_message --> Persist a user or model message in chat_history.
- `def clear_chat_history(user_id: int, conn)` ([chat.py#L16-L17](../../../backend/repositories/chat.py#L16-L17))
  <!-- note:backend/repositories/chat.py#clear_chat_history --> Delete all chat_history rows belonging to user.

### `backend/repositories/financials.py`
<!-- file-hash:backend/repositories/financials.py=00056a5cc2c58192 -->

- `def get_financial_records(user_id: int, conn) -> List[Dict[str, Any]]` ([financials.py#L5-L15](../../../backend/repositories/financials.py#L5-L15))
  <!-- note:backend/repositories/financials.py#get_financial_records --> Fetch all financial records for user sorted chronologically with uncategorized remainder.
- `def get_products(user_id: int, conn) -> List[Dict[str, Any]]` ([financials.py#L18-L23](../../../backend/repositories/financials.py#L18-L23))
  <!-- note:backend/repositories/financials.py#get_products --> Fetch all products for user with id and nullable cost_per_unit.
- `def delete_all_financial_records(user_id: int, conn)` ([financials.py#L26-L27](../../../backend/repositories/financials.py#L26-L27))
  <!-- note:backend/repositories/financials.py#delete_all_financial_records --> Delete every financial_records row for user.
- `def delete_all_products(user_id: int, conn)` ([financials.py#L30-L31](../../../backend/repositories/financials.py#L30-L31))
  <!-- note:backend/repositories/financials.py#delete_all_products --> Delete every products row for user.
- `def insert_financial_record(user_id: int, data: Dict[str, Any], conn) -> int` ([financials.py#L34-L56](../../../backend/repositories/financials.py#L34-L56))
  <!-- note:backend/repositories/financials.py#insert_financial_record --> Insert a monthly financial record and return its new id.
- `def update_financial_record(user_id: int, record_id: int, data: Dict[str, Any], conn)` ([financials.py#L59-L82](../../../backend/repositories/financials.py#L59-L82))
  <!-- note:backend/repositories/financials.py#update_financial_record --> Update an existing financial record owned by user.
- `def get_financial_record_by_date(user_id: int, date_str: str, conn) -> Optional[dict]` ([financials.py#L85-L90](../../../backend/repositories/financials.py#L85-L90))
  <!-- note:backend/repositories/financials.py#get_financial_record_by_date --> Look up a user's financial record by canonical YYYY-MM date.
- `def upsert_financial_record(user_id: int, data: Dict[str, Any], conn) -> int` ([financials.py#L93-L98](../../../backend/repositories/financials.py#L93-L98))
  <!-- note:backend/repositories/financials.py#upsert_financial_record --> Update matching YYYY-MM record if present or insert a new one.
- `def insert_product(user_id: int, data: Dict[str, Any], conn) -> int` ([financials.py#L101-L107](../../../backend/repositories/financials.py#L101-L107))
  <!-- note:backend/repositories/financials.py#insert_product --> Insert a product row and return its new id.
- `def update_product(user_id: int, product_id: int, data: Dict[str, Any], conn)` ([financials.py#L110-L118](../../../backend/repositories/financials.py#L110-L118))
  <!-- note:backend/repositories/financials.py#update_product --> Update an existing product row owned by user.
- `def get_product_by_name(user_id: int, name: str, conn) -> Optional[dict]` ([financials.py#L121-L126](../../../backend/repositories/financials.py#L121-L126))
  <!-- note:backend/repositories/financials.py#get_product_by_name --> Case-insensitive lookup of a user's product by name.
- `def upsert_product(user_id: int, data: Dict[str, Any], conn) -> int` ([financials.py#L129-L134](../../../backend/repositories/financials.py#L129-L134))
  <!-- note:backend/repositories/financials.py#upsert_product --> Update matching product by name or insert a new one.
- `def get_financial_record_by_id(user_id: int, record_id: int, conn) -> Optional[dict]` ([financials.py#L137-L142](../../../backend/repositories/financials.py#L137-L142))
  <!-- note:backend/repositories/financials.py#get_financial_record_by_id --> Verify record ownership by id and user_id.
- `def get_product_by_id(user_id: int, product_id: int, conn) -> Optional[dict]` ([financials.py#L145-L150](../../../backend/repositories/financials.py#L145-L150))
  <!-- note:backend/repositories/financials.py#get_product_by_id --> Verify product ownership by id and user_id.
- `def delete_financial_record(user_id: int, record_id: int, conn)` ([financials.py#L153-L154](../../../backend/repositories/financials.py#L153-L154))
  <!-- note:backend/repositories/financials.py#delete_financial_record --> Delete a single financial record scoped by user_id.
- `def delete_product(user_id: int, product_id: int, conn)` ([financials.py#L157-L158](../../../backend/repositories/financials.py#L157-L158))
  <!-- note:backend/repositories/financials.py#delete_product --> Delete a single product scoped by user_id.

### `backend/repositories/scenarios.py`
<!-- file-hash:backend/repositories/scenarios.py=6375ffd1edce1f3f -->

- `def insert_scenario_result(user_id: int, scenario_type: str, params: dict, result: dict, conn)` ([scenarios.py#L3-L7](../../../backend/repositories/scenarios.py#L3-L7))
  <!-- note:backend/repositories/scenarios.py#insert_scenario_result --> Save executed scenario parameters and output JSON to scenario_results.

### `backend/repositories/user.py`
<!-- file-hash:backend/repositories/user.py=1fe22c33beff4fe0 -->

- `def get_user_by_email(email: str, conn) -> Optional[dict]` ([user.py#L4-L6](../../../backend/repositories/user.py#L4-L6))
  <!-- note:backend/repositories/user.py#get_user_by_email --> Fetch user record by email address.
- `def get_user_by_id(user_id: int, conn) -> Optional[dict]` ([user.py#L9-L11](../../../backend/repositories/user.py#L9-L11))
  <!-- note:backend/repositories/user.py#get_user_by_id --> Fetch user record by primary key id.
- `def create_user(email: str, password_hash: str, business_name: str, business_type: str, conn, currency: str, cash_balance: float, language: str) -> int` ([user.py#L14-L32](../../../backend/repositories/user.py#L14-L32))
  <!-- note:backend/repositories/user.py#create_user --> Insert new user with business profile, currency, cash balance, and language.
- `def update_profile(user_id: int, business_name: str, business_type: str, conn, currency: Optional[str], cash_balance: Optional[float], language: Optional[str])` ([user.py#L35-L56](../../../backend/repositories/user.py#L35-L56))
  <!-- note:backend/repositories/user.py#update_profile --> Update business profile fields including currency, cash balance, and language.
- `def update_credentials(user_id: int, email: Optional[str], password_hash: Optional[str], conn)` ([user.py#L59-L65](../../../backend/repositories/user.py#L59-L65))
  <!-- note:backend/repositories/user.py#update_credentials --> Update user login email and/or hashed password.

### `backend/routers/analytics.py`
<!-- file-hash:backend/routers/analytics.py=c4865f13b8feed85 -->

- `def generate_analysis(force: bool, lang: Optional[str], current_user: dict)` ([analytics.py#L27-L40](../../../backend/routers/analytics.py#L27-L40))
  <!-- note:backend/routers/analytics.py#generate_analysis --> Generate or return cached AI/deterministic financial analysis in requested language.
- `def get_analytics_summary(lang: Optional[str], current_user: dict)` ([analytics.py#L44-L55](../../../backend/routers/analytics.py#L44-L55))
  <!-- note:backend/routers/analytics.py#get_analytics_summary --> Return SME summary metrics, runway, break-even, forecast, and EN/TR takeaways.
- `def get_chat_history_endpoint(current_user: dict)` ([analytics.py#L59-L64](../../../backend/routers/analytics.py#L59-L64))
  <!-- note:backend/routers/analytics.py#get_chat_history_endpoint --> Return saved chat history for the authenticated user.
- `async def chat_with_ai(request: ChatRequest, current_user: dict)` ([analytics.py#L68-L75](../../../backend/routers/analytics.py#L68-L75))
  <!-- note:backend/routers/analytics.py#chat_with_ai --> Process an AI financial advisor chat message in EN or TR.
- `def get_health_score(current_user: dict)` ([analytics.py#L79-L86](../../../backend/routers/analytics.py#L79-L86))
  <!-- note:backend/routers/analytics.py#get_health_score --> Compute numeric financial health metrics from user records and products.
- `def get_sector_benchmark(business_type: str, current_user: dict)` ([analytics.py#L90-L91](../../../backend/routers/analytics.py#L90-L91))
  <!-- note:backend/routers/analytics.py#get_sector_benchmark --> Return reference industry benchmark averages for business_type.
- `def clear_chat_history_endpoint(current_user: dict)` ([analytics.py#L95-L105](../../../backend/routers/analytics.py#L95-L105))
  <!-- note:backend/routers/analytics.py#clear_chat_history_endpoint --> Clear all saved chat messages for the authenticated user.

### `backend/routers/auth.py`
<!-- file-hash:backend/routers/auth.py=35ab5bb502783684 -->

- `def register(user_in: UserRegister)` ([auth.py#L23-L49](../../../backend/routers/auth.py#L23-L49))
  <!-- note:backend/routers/auth.py#register --> Register a new user account with default currency, cash balance, and language.
- `def login(user_in: UserLogin, response: Response)` ([auth.py#L53-L74](../../../backend/routers/auth.py#L53-L74))
  <!-- note:backend/routers/auth.py#login --> Authenticate credentials and issue HttpOnly JWT access_token cookie.
- `def logout(response: Response)` ([auth.py#L78-L80](../../../backend/routers/auth.py#L78-L80))
  <!-- note:backend/routers/auth.py#logout --> Clear the HttpOnly access_token cookie to sign out.
- `def get_me(current_user: dict)` ([auth.py#L84-L85](../../../backend/routers/auth.py#L84-L85))
  <!-- note:backend/routers/auth.py#get_me --> Return the authenticated user's profile and preferences.

### `backend/routers/financials.py`
<!-- file-hash:backend/routers/financials.py=e06d4a2135c10e6c -->

- `def get_financial_data(current_user: dict)` ([financials.py#L159-L170](../../../backend/routers/financials.py#L159-L170))
  <!-- note:backend/routers/financials.py#get_financial_data --> Return user's chronological financial records (with ids) and products.
- `def export_financial_data_csv(current_user: dict)` ([financials.py#L174-L214](../../../backend/routers/financials.py#L174-L214))
  <!-- note:backend/routers/financials.py#export_financial_data_csv --> Stream user's financial ledger as a downloadable CSV file.
- `def load_demo_data(current_user: dict)` ([financials.py#L218-L233](../../../backend/routers/financials.py#L218-L233))
  <!-- note:backend/routers/financials.py#load_demo_data --> Seed idempotent 12-month SME demo data for the current user.
- `async def preview_upload_file(file: UploadFile, current_user: dict)` ([financials.py#L237-L275](../../../backend/routers/financials.py#L237-L275))
  <!-- note:backend/routers/financials.py#preview_upload_file --> Inspect uploaded CSV/Excel columns, sample rows, and suggested mappings.
- `async def upload_file(file: UploadFile, column_mapping: Optional[str], import_mode: str, current_user: dict)` ([financials.py#L279-L467](../../../backend/routers/financials.py#L279-L467))
  <!-- note:backend/routers/financials.py#upload_file --> Parse and import CSV/Excel data with column mapping and merge/replace mode.
- `def create_financial_record_endpoint(record: FinancialRecordCreate, current_user: dict)` ([financials.py#L494-L516](../../../backend/routers/financials.py#L494-L516))
  <!-- note:backend/routers/financials.py#create_financial_record_endpoint --> Create a normalized YYYY-MM financial record without fabricating sub-expenses.
- `def update_financial_record_endpoint(record_id: int, record: FinancialRecordCreate, current_user: dict)` ([financials.py#L520-L543](../../../backend/routers/financials.py#L520-L543))
  <!-- note:backend/routers/financials.py#update_financial_record_endpoint --> Update an existing financial record and invalidate cached analysis.
- `def create_product_endpoint(product: ProductCreate, current_user: dict)` ([financials.py#L547-L571](../../../backend/routers/financials.py#L547-L571))
  <!-- note:backend/routers/financials.py#create_product_endpoint --> Create a product entry preserving nullable unit cost.
- `def update_product_endpoint(product_id: int, product: ProductCreate, current_user: dict)` ([financials.py#L575-L603](../../../backend/routers/financials.py#L575-L603))
  <!-- note:backend/routers/financials.py#update_product_endpoint --> Update an existing product entry and invalidate cached analysis.
- `def delete_financial_record_endpoint(record_id: int, current_user: dict)` ([financials.py#L607-L619](../../../backend/routers/financials.py#L607-L619))
  <!-- note:backend/routers/financials.py#delete_financial_record_endpoint --> Delete a financial record owned by the current user.
- `def delete_product_endpoint(product_id: int, current_user: dict)` ([financials.py#L623-L635](../../../backend/routers/financials.py#L623-L635))
  <!-- note:backend/routers/financials.py#delete_product_endpoint --> Delete a product owned by the current user.

### `backend/routers/profiles.py`
<!-- file-hash:backend/routers/profiles.py=5ca9451e6fcaa374 -->

- `def get_profile(current_user: dict)` ([profiles.py#L23-L24](../../../backend/routers/profiles.py#L23-L24))
  <!-- note:backend/routers/profiles.py#get_profile --> Return business profile, currency, cash balance, and language settings.
- `def update_profile_endpoint(profile: BusinessProfileUpdate, current_user: dict)` ([profiles.py#L29-L46](../../../backend/routers/profiles.py#L29-L46))
  <!-- note:backend/routers/profiles.py#update_profile_endpoint --> Update business profile, currency, cash balance, or language and invalidate cache.
- `def update_credentials_endpoint(creds: CredentialsUpdate, current_user: dict)` ([profiles.py#L50-L63](../../../backend/routers/profiles.py#L50-L63))
  <!-- note:backend/routers/profiles.py#update_credentials_endpoint --> Update user login email and/or password securely.

### `backend/routers/scenarios.py`
<!-- file-hash:backend/routers/scenarios.py=7c9e01e6daff4916 -->

- `def run_scenario_analysis(scenario: ScenarioRequest, current_user: dict)` ([scenarios.py#L15-L42](../../../backend/routers/scenarios.py#L15-L42))
  <!-- note:backend/routers/scenarios.py#run_scenario_analysis --> Execute a 3-lever what-if scenario simulation and store result history.

### `backend/schemas/__init__.py`
<!-- file-hash:backend/schemas/__init__.py=0d3fbb041c0d949d -->

- `__init__.py` ([__init__.py](../../../backend/schemas/__init__.py))
  <!-- note:backend/schemas/__init__.py#file --> Re-export Pydantic request schemas across auth, financials, scenarios, and chat.

### `backend/schemas/auth.py`
<!-- file-hash:backend/schemas/auth.py=96da1e969697d76c -->

- `class UserRegister` ([auth.py#L26-L43](../../../backend/schemas/auth.py#L26-L43))
  <!-- note:backend/schemas/auth.py#UserRegister --> Pydantic registration schema validating email, currency, cash, and language.
- `UserRegister.check_currency(cls, v: Optional[str]) -> str` ([auth.py#L37-L38](../../../backend/schemas/auth.py#L37-L38))
  <!-- note:backend/schemas/auth.py#UserRegister.check_currency --> Validate supported currency code (USD, TRY, EUR).
- `UserRegister.check_language(cls, v: Optional[str]) -> str` ([auth.py#L42-L43](../../../backend/schemas/auth.py#L42-L43))
  <!-- note:backend/schemas/auth.py#UserRegister.check_language --> Validate supported UI language code (en, tr).
- `class UserLogin` ([auth.py#L46-L48](../../../backend/schemas/auth.py#L46-L48))
  <!-- note:backend/schemas/auth.py#UserLogin --> Pydantic login credentials payload.
- `class BusinessProfileUpdate` ([auth.py#L51-L66](../../../backend/schemas/auth.py#L51-L66))
  <!-- note:backend/schemas/auth.py#BusinessProfileUpdate --> Pydantic schema for updating business name, type, currency, cash balance, and language.
- `BusinessProfileUpdate.check_currency(cls, v: Optional[str]) -> Optional[str]` ([auth.py#L60-L61](../../../backend/schemas/auth.py#L60-L61))
  <!-- note:backend/schemas/auth.py#BusinessProfileUpdate.check_currency --> Validate optional currency update value.
- `BusinessProfileUpdate.check_language(cls, v: Optional[str]) -> Optional[str]` ([auth.py#L65-L66](../../../backend/schemas/auth.py#L65-L66))
  <!-- note:backend/schemas/auth.py#BusinessProfileUpdate.check_language --> Validate optional language update value.
- `class CredentialsUpdate` ([auth.py#L69-L71](../../../backend/schemas/auth.py#L69-L71))
  <!-- note:backend/schemas/auth.py#CredentialsUpdate --> Pydantic schema for updating login email and/or password.

### `backend/schemas/chat.py`
<!-- file-hash:backend/schemas/chat.py=48427f7c340258fa -->

- `class ChatRequest` ([chat.py#L5-L7](../../../backend/schemas/chat.py#L5-L7))
  <!-- note:backend/schemas/chat.py#ChatRequest --> Pydantic schema for AI chat message and optional language override.

### `backend/schemas/financials.py`
<!-- file-hash:backend/schemas/financials.py=6b6171888b76eaa4 -->

- `class FinancialRecordCreate` ([financials.py#L5-L13](../../../backend/schemas/financials.py#L5-L13))
  <!-- note:backend/schemas/financials.py#FinancialRecordCreate --> Pydantic schema for creating/updating a monthly financial record.
- `class ProductCreate` ([financials.py#L16-L20](../../../backend/schemas/financials.py#L16-L20))
  <!-- note:backend/schemas/financials.py#ProductCreate --> Pydantic schema for creating/updating a product with optional unit cost.

### `backend/schemas/scenarios.py`
<!-- file-hash:backend/schemas/scenarios.py=fa0a67a7bacc5b55 -->

- `class ScenarioRequest` ([scenarios.py#L5-L8](../../../backend/schemas/scenarios.py#L5-L8))
  <!-- note:backend/schemas/scenarios.py#ScenarioRequest --> Pydantic schema for scenario_type, params dict, and optional lang.

### `backend/security.py`
<!-- file-hash:backend/security.py=4926f050a42206e5 -->

- `def hash_password(password: str) -> str` ([security.py#L9-L11](../../../backend/security.py#L9-L11))
  <!-- note:backend/security.py#hash_password --> Hash plaintext password using bcrypt salt.
- `def verify_password(password: str, hashed: str) -> bool` ([security.py#L13-L17](../../../backend/security.py#L13-L17))
  <!-- note:backend/security.py#verify_password --> Verify plaintext password against stored bcrypt hash.
- `def create_access_token(data: dict, expires_delta: Optional[timedelta])` ([security.py#L19-L26](../../../backend/security.py#L19-L26))
  <!-- note:backend/security.py#create_access_token --> Sign a short-lived HS256 JWT access token.
- `def decode_access_token(token: str) -> Optional[dict]` ([security.py#L28-L32](../../../backend/security.py#L28-L32))
  <!-- note:backend/security.py#decode_access_token --> Decode and validate an HS256 JWT token, returning None if invalid.
- `def get_current_user(request: Request) -> dict` ([security.py#L34-L56](../../../backend/security.py#L34-L56))
  <!-- note:backend/security.py#get_current_user --> FastAPI dependency extracting and authenticating user from HttpOnly cookie.

### `backend/seed_db.py`
<!-- file-hash:backend/seed_db.py=38ecab13449734f7 -->

- `def seed_demo_data_for_user(user_id: int, conn, set_default_cash_if_zero: bool) -> dict` ([seed_db.py#L6-L63](../../../backend/seed_db.py#L6-L63))
  <!-- note:backend/seed_db.py#seed_demo_data_for_user --> Seed realistic 12-month SME demo data for a given user_id (idempotent).
- `def seed()` ([seed_db.py#L66-L98](../../../backend/seed_db.py#L66-L98))
  <!-- note:backend/seed_db.py#seed --> CLI entrypoint initializing DB and seeding demo@insightai.com user.

### `backend/services/ai.py`
<!-- file-hash:backend/services/ai.py=7752928d6f98c1de -->

- `def call_openrouter(messages: list) -> str` ([ai.py#L12-L34](../../../backend/services/ai.py#L12-L34))
  <!-- note:backend/services/ai.py#call_openrouter --> Send chat completion request to OpenRouter API and return assistant text.
- `def call_gemini(contents: list) -> str` ([ai.py#L36-L39](../../../backend/services/ai.py#L36-L39))
  <!-- note:backend/services/ai.py#call_gemini --> Generate text completion using Google Gemini model.

### `backend/services/analytics.py`
<!-- file-hash:backend/services/analytics.py=b2e540c55d15d7b8 -->

- `def detect_anomalies(records: list, products: list, user_id: int, conn, lang: str) -> list` ([analytics.py#L43-L228](../../../backend/services/analytics.py#L43-L228))
  <!-- note:backend/services/analytics.py#detect_anomalies --> Detect expense spikes, margin shifts, and product margin anomalies in EN/TR.
- `def build_deterministic_analysis(current_user: dict, records: list, products: list, anomalies: list, lang: str) -> dict` ([analytics.py#L231-L303](../../../backend/services/analytics.py#L231-L303))
  <!-- note:backend/services/analytics.py#build_deterministic_analysis --> Create a deterministic, grounded executive summary and recommendation cards without requiring an LLM.
- `def generate_analysis_service(current_user: dict, force: bool, conn, lang: str) -> dict` ([analytics.py#L318-L428](../../../backend/services/analytics.py#L318-L428))
  <!-- note:backend/services/analytics.py#generate_analysis_service --> Orchestrate cached, LLM-powered, or deterministic financial insights generation.
- `def get_health_score_service(records: list, products: list) -> dict` ([analytics.py#L431-L489](../../../backend/services/analytics.py#L431-L489))
  <!-- note:backend/services/analytics.py#get_health_score_service --> Compute profitability, growth, cost control, diversity, and stability scores.
- `def get_financial_summary_service(current_user: dict, records: list, products: list, conn, lang: str) -> dict` ([analytics.py#L530-L896](../../../backend/services/analytics.py#L530-L896))
  <!-- note:backend/services/analytics.py#get_financial_summary_service --> Compute SME totals, runway, break-even, 3-month forecast, benchmarks, and EN/TR takeaways.

### `backend/services/chat.py`
<!-- file-hash:backend/services/chat.py=9d6580e636b13b72 -->

- `async def process_chat_message(user_id: int, current_user: dict, message: str, conn, lang: str) -> str` ([chat.py#L89-L152](../../../backend/services/chat.py#L89-L152))
  <!-- note:backend/services/chat.py#process_chat_message --> Handle AI financial chat turn with user data context, history, and deterministic fallback.

### `backend/services/scenario.py`
<!-- file-hash:backend/services/scenario.py=7f6fdb5c95eff635 -->

- `def run_scenario_analysis_service(stype: str, params: dict, records: list, products: list, business_type: str, lang: str) -> dict` ([scenario.py#L77-L261](../../../backend/services/scenario.py#L77-L261))
  <!-- note:backend/services/scenario.py#run_scenario_analysis_service --> Simulate price_change, expense_change, or revenue_change scenarios with EN/TR commentary.

### `backend/utils/__init__.py`
<!-- file-hash:backend/utils/__init__.py=cc4ae48a2cf6b00b -->

- `__init__.py` ([__init__.py](../../../backend/utils/__init__.py))
  <!-- note:backend/utils/__init__.py#file --> Export canonical date normalization and chronological sorting helpers.

### `backend/utils/dates.py`
<!-- file-hash:backend/utils/dates.py=af7468bf64a4e1f8 -->

- `def normalize_period_date(value: Any, fallback_year: Optional[int]) -> Optional[str]` ([dates.py#L35-L92](../../../backend/utils/dates.py#L35-L92))
  <!-- note:backend/utils/dates.py#normalize_period_date --> Normalize a date/period string or date object into canonical YYYY-MM format.
- `def extract_year_from_period(period: Optional[str]) -> Optional[int]` ([dates.py#L95-L100](../../../backend/utils/dates.py#L95-L100))
  <!-- note:backend/utils/dates.py#extract_year_from_period --> Extract integer year from a YYYY-MM string or free-form year string.
- `def add_months(period: str, offset: int) -> str` ([dates.py#L103-L115](../../../backend/utils/dates.py#L103-L115))
  <!-- note:backend/utils/dates.py#add_months --> Shift a YYYY-MM string by offset months.
- `def sort_records_chronologically(records: List[Dict[str, Any]]) -> List[Dict[str, Any]]` ([dates.py#L118-L125](../../../backend/utils/dates.py#L118-L125))
  <!-- note:backend/utils/dates.py#sort_records_chronologically --> Sort financial records chronologically using normalized YYYY-MM keys.
