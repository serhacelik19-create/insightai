# Module: `frontend`

Generated index of public symbols. Only edit or fill the one-line purpose notes.

### `frontend/src/App.jsx`
<!-- file-hash:frontend/src/App.jsx=6016e819f4231af0 -->

- `function App()` ([App.jsx#L8-L20](../../../frontend/src/App.jsx#L8-L20))
  <!-- note:frontend/src/App.jsx#App --> Root application component wrapping Router, Theme, Language, and Auth providers.

### `frontend/src/AppContent.jsx`
<!-- file-hash:frontend/src/AppContent.jsx=6f9644dcffa1601d -->

- `function PageFallback({ title })` ([AppContent.jsx#L18-L18](../../../frontend/src/AppContent.jsx#L18-L18))
  <!-- note:frontend/src/AppContent.jsx#PageFallback --> Placeholder view shown if a lazy/glob-resolved page is not mounted yet.
- `function AppContent()` ([AppContent.jsx#L30-L106](../../../frontend/src/AppContent.jsx#L30-L106))
  <!-- note:frontend/src/AppContent.jsx#AppContent --> Define public landing route and authenticated routes (/app/overview, /ledger, /simulator, /settings).

### `frontend/src/components/AuthModal.jsx`
<!-- file-hash:frontend/src/components/AuthModal.jsx=b10714ccb18fa751 -->

- `function AuthModal({ isOpen, onClose, initialMode = 'login' })` ([AuthModal.jsx#L6-L6](../../../frontend/src/components/AuthModal.jsx#L6-L6))
  <!-- note:frontend/src/components/AuthModal.jsx#AuthModal --> Bilingual modal handling user sign-in and workspace registration.

### `frontend/src/components/ChatBot.jsx`
<!-- file-hash:frontend/src/components/ChatBot.jsx=1cd3bcb8c08a8182 -->

- `ChatBot.jsx` ([ChatBot.jsx](../../../frontend/src/components/ChatBot.jsx))
  <!-- note:frontend/src/components/ChatBot.jsx#file --> Slide-over AI financial advisor drawer synced with EN/TR language and history API.

### `frontend/src/components/ExpenseBreakdown.jsx`
<!-- file-hash:frontend/src/components/ExpenseBreakdown.jsx=a606afc560132d64 -->

- `function ExpenseBreakdown({ financialRecords, expenseBreakdown, currency = 'USD' })` ([ExpenseBreakdown.jsx#L14-L14](../../../frontend/src/components/ExpenseBreakdown.jsx#L14-L14))
  <!-- note:frontend/src/components/ExpenseBreakdown.jsx#ExpenseBreakdown --> Render categorized expense bars and uncategorized remainder without synthetic splits.

### `frontend/src/components/ManualDataEntry.jsx`
<!-- file-hash:frontend/src/components/ManualDataEntry.jsx=e620a2b72f44bf71 -->

- `function ManualDataEntry({ onSaveSuccess, currency: propCurrency })` ([ManualDataEntry.jsx#L41-L41](../../../frontend/src/components/ManualDataEntry.jsx#L41-L41))
  <!-- note:frontend/src/components/ManualDataEntry.jsx#ManualDataEntry --> Manage manual creation, inline editing, deletion, and CSV export of records and products.

### `frontend/src/components/ProductMatrix.jsx`
<!-- file-hash:frontend/src/components/ProductMatrix.jsx=e1f58e2597d2effa -->

- `function ProductMatrix({ topProducts = [], currency = 'USD' })` ([ProductMatrix.jsx#L5-L5](../../../frontend/src/components/ProductMatrix.jsx#L5-L5))
  <!-- note:frontend/src/components/ProductMatrix.jsx#ProductMatrix --> Display product revenue, units, and honest margin or Cost-not-set indicator.

### `frontend/src/components/ScenarioAnalysis.jsx`
<!-- file-hash:frontend/src/components/ScenarioAnalysis.jsx=7f5a87d457a8959f -->

- `function ScenarioAnalysis({ topProducts = [], currency = 'USD' })` ([ScenarioAnalysis.jsx#L17-L17](../../../frontend/src/components/ScenarioAnalysis.jsx#L17-L17))
  <!-- note:frontend/src/components/ScenarioAnalysis.jsx#ScenarioAnalysis --> 3-lever what-if calculator (price change, expense adjustment, sales volume) with EN/TR results.

### `frontend/src/components/SidebarLayout.jsx`
<!-- file-hash:frontend/src/components/SidebarLayout.jsx=f4c841115ead7ad8 -->

- `function SidebarLayout()` ([SidebarLayout.jsx#L22-L306](../../../frontend/src/components/SidebarLayout.jsx#L22-L306))
  <!-- note:frontend/src/components/SidebarLayout.jsx#SidebarLayout --> Paper & Ink shell providing 4-item nav, EN/TR switcher, theme toggle, data fetching, and AI drawer.

### `frontend/src/context/AuthContext.jsx`
<!-- file-hash:frontend/src/context/AuthContext.jsx=8231adf18cc867d5 -->

- `const AuthProvider({ children })` ([AuthContext.jsx#L60-L60](../../../frontend/src/context/AuthContext.jsx#L60-L60))
  <!-- note:frontend/src/context/AuthContext.jsx#AuthProvider --> Manage cookie-authenticated user session, business profile, currency, cash, and language state.
- `const useAuth()` ([AuthContext.jsx#L208-L214](../../../frontend/src/context/AuthContext.jsx#L208-L214))
  <!-- note:frontend/src/context/AuthContext.jsx#useAuth --> Hook exposing authentication state and session actions.

### `frontend/src/context/LanguageContext.jsx`
<!-- file-hash:frontend/src/context/LanguageContext.jsx=7d1a7310d94a77e6 -->

- `const LanguageProvider({ children })` ([LanguageContext.jsx#L15-L15](../../../frontend/src/context/LanguageContext.jsx#L15-L15))
  <!-- note:frontend/src/context/LanguageContext.jsx#LanguageProvider --> Manage active UI language (en default, tr supported) with localStorage persistence and t() lookup.
- `const useLanguage()` ([LanguageContext.jsx#L55-L61](../../../frontend/src/context/LanguageContext.jsx#L55-L61))
  <!-- note:frontend/src/context/LanguageContext.jsx#useLanguage --> Hook exposing lang, setLang, toggleLang, and translation helper t.

### `frontend/src/context/ThemeContext.jsx`
<!-- file-hash:frontend/src/context/ThemeContext.jsx=3016d835c1892a83 -->

- `const ThemeProvider({ children })` ([ThemeContext.jsx#L11-L11](../../../frontend/src/context/ThemeContext.jsx#L11-L11))
  <!-- note:frontend/src/context/ThemeContext.jsx#ThemeProvider --> Manage Light/Dark Paper & Ink theme attribute on document root.
- `const useTheme()` ([ThemeContext.jsx#L33-L39](../../../frontend/src/context/ThemeContext.jsx#L33-L39))
  <!-- note:frontend/src/context/ThemeContext.jsx#useTheme --> Hook exposing current theme and toggleTheme callback.

### `frontend/src/hooks/useDeferredRender.js`
<!-- file-hash:frontend/src/hooks/useDeferredRender.js=ba179e13d770e1d6 -->

- `function useDeferredRender(delay = 50)` ([useDeferredRender.js#L9-L22](../../../frontend/src/hooks/useDeferredRender.js#L9-L22))
  <!-- note:frontend/src/hooks/useDeferredRender.js#useDeferredRender --> Custom hook to defer rendering of heavy UI components (e.g., Recharts)

### `frontend/src/i18n/translations.js`
<!-- file-hash:frontend/src/i18n/translations.js=76fc20333de52428 -->

- `translations.js` ([translations.js](../../../frontend/src/i18n/translations.js))
  <!-- note:frontend/src/i18n/translations.js#file --> Complete English (default) and Turkish translation dictionary for all InsightAI screens.

### `frontend/src/main.jsx`
<!-- file-hash:frontend/src/main.jsx=e1b17fe2e872313e -->

- `main.jsx` ([main.jsx](../../../frontend/src/main.jsx))
  <!-- note:frontend/src/main.jsx#file --> Vite React entrypoint mounting App into DOM root.

### `frontend/src/pages/Dashboard.jsx`
<!-- file-hash:frontend/src/pages/Dashboard.jsx=8543375c424676aa -->

- `function Dashboard()` ([Dashboard.jsx#L124-L545](../../../frontend/src/pages/Dashboard.jsx#L124-L545))
  <!-- note:frontend/src/pages/Dashboard.jsx#Dashboard --> Overview cockpit showing 3 KPIs, cash flow chart with forecast toggle, expense bars, takeaways, and products.

### `frontend/src/pages/LandingPage.jsx`
<!-- file-hash:frontend/src/pages/LandingPage.jsx=6ae25b6166a787e4 -->

- `function LandingPage({ handleOpenAuth })` ([LandingPage.jsx#L6-L6](../../../frontend/src/pages/LandingPage.jsx#L6-L6))
  <!-- note:frontend/src/pages/LandingPage.jsx#LandingPage --> Minimalist Paper & Ink landing page with EN/TR toggle and workspace CTAs.

### `frontend/src/pages/ProfileSettings.jsx`
<!-- file-hash:frontend/src/pages/ProfileSettings.jsx=da8156e03f2da2bc -->

- `function ProfileSettings()` ([ProfileSettings.jsx#L9-L303](../../../frontend/src/pages/ProfileSettings.jsx#L9-L303))
  <!-- note:frontend/src/pages/ProfileSettings.jsx#ProfileSettings --> Workspace settings page for business profile, currency, cash balance, language, and credentials.

### `frontend/src/pages/ScenariosPage.jsx`
<!-- file-hash:frontend/src/pages/ScenariosPage.jsx=9edc5e9c6f7b8fcd -->

- `function ScenariosPage()` ([ScenariosPage.jsx#L8-L80](../../../frontend/src/pages/ScenariosPage.jsx#L8-L80))
  <!-- note:frontend/src/pages/ScenariosPage.jsx#ScenariosPage --> Page wrapper hosting the 3-lever ScenarioAnalysis simulator with empty-state demo loading.

### `frontend/src/pages/UploadCenter.jsx`
<!-- file-hash:frontend/src/pages/UploadCenter.jsx=2adccf0baed33c34 -->

- `function UploadCenter()` ([UploadCenter.jsx#L30-L352](../../../frontend/src/pages/UploadCenter.jsx#L30-L352))
  <!-- note:frontend/src/pages/UploadCenter.jsx#UploadCenter --> Ledger & Import page combining ManualDataEntry with 2-step CSV/Excel column mapping upload.

### `frontend/src/services/api.js`
<!-- file-hash:frontend/src/services/api.js=50afdbe5f4fc949f -->

- `api.js` ([api.js](../../../frontend/src/services/api.js))
  <!-- note:frontend/src/services/api.js#file --> Cookie-authenticated fetch client covering auth, profile, data/upload, analytics, scenarios, and chat.

### `frontend/src/utils/format.js`
<!-- file-hash:frontend/src/utils/format.js=71844e13039ecd82 -->

- `const getCurrencySymbol(currency = 'USD')` ([format.js#L12-L14](../../../frontend/src/utils/format.js#L12-L14))
  <!-- note:frontend/src/utils/format.js#getCurrencySymbol --> Return currency symbol ($, ₺, €) for configured currency code.
- `const formatCurrency(value, currency = 'USD', options = {})` ([format.js#L19-L19](../../../frontend/src/utils/format.js#L19-L19))
  <!-- note:frontend/src/utils/format.js#formatCurrency --> Format a numeric value as currency supporting USD, TRY, and EUR.
- `const formatCompactNumber(value, currency = null, options = {})` ([format.js#L47-L47](../../../frontend/src/utils/format.js#L47-L47))
  <!-- note:frontend/src/utils/format.js#formatCompactNumber --> Format large numbers compactly (e.g., 12.4K, 1.8M) with optional currency symbol.
- `const formatNumber(value, decimals = 0, lang = 'en')` ([format.js#L75-L84](../../../frontend/src/utils/format.js#L75-L84))
  <!-- note:frontend/src/utils/format.js#formatNumber --> Format a plain number with locale grouping.
- `const formatPercent(value, decimals = 1, options = {})` ([format.js#L89-L89](../../../frontend/src/utils/format.js#L89-L89))
  <!-- note:frontend/src/utils/format.js#formatPercent --> Format a percentage value (e.g., 24.5 -> "24.5%").
- `const formatPeriod(dateStr, style = 'short', lang = 'en')` ([format.js#L119-L133](../../../frontend/src/utils/format.js#L119-L133))
  <!-- note:frontend/src/utils/format.js#formatPeriod --> Format canonical YYYY-MM period strings for display.

### `frontend/vite.config.js`
<!-- file-hash:frontend/vite.config.js=4d36db3522a7b2dd -->

- `vite.config.js` ([vite.config.js](../../../frontend/vite.config.js))
  <!-- note:frontend/vite.config.js#file --> Vite configuration enabling React plugin for frontend dev server and build.
