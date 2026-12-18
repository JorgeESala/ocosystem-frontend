import BusinessDashboard from "@/components/BussinesDashboard";
import BranchesDashboardPage from "@/features/branches/dashboard/pages/BranchesDashboardPage";
import ComparisonsGraphs from "@/components/ComparisonGraphs";
import SalesAndBatches from "@/components/SalesAndBatches";
import BranchReportsHubPage from "@/features/branches/reports/pages/BranchReportsHubPage";
import { UploadSalesReportPage } from "@/features/branches/report-reader/pages/UploadSalesReportPage";
import { AccountsPage } from "@/features/live-chicken/accounting/pages/AccountsPage";
import {
  Routes,
  Route,
  useParams,
  Navigate,
  useLocation,
} from "react-router-dom";
import { BranchAccountsPage } from "@/features/branches/accounting/pages/BranchAccountsPage";
import ForbiddenPage from "@/pages/ForbiddenPage";
import ComingSoonPage from "@/pages/ComingSoonPage";
import { EggAccountsPage } from "@/features/egg/accounting/pages/EggAccountsPage";
import { EggAccountingHelpPage } from "@/features/egg/accounting/pages/EggAccountingHelpPage";
import EggCashFlowPage from "@/features/egg-cash-flow/pages/EggCashFlowPage";
import EggCashFlowHelpPage from "@/features/egg-cash-flow/pages/EggCashFlowHelpPage";
import ExpensesPage from "@/features/expenses/pages/ExpensesPage";
import { BatchPage } from "@/features/batch/pages/BatchPage";
import BranchExpensesPage from "@/features/branches/expenses/pages/BranchExpensesPage";
import BranchProfitReportPage from "@/features/branches/profit/pages/BranchProfitReportPage";
import BranchProfitHelpPage from "@/features/branches/profit/pages/BranchProfitHelpPage";
import BranchCashReceiptsPage from "@/features/branches/cash-receipts/pages/BranchCashReceiptsPage";
import BranchCashReceiptsHelpPage from "@/features/branches/cash-receipts/pages/BranchCashReceiptsHelpPage";
import BranchReportsHelpPage from "@/features/branches/reports/pages/BranchReportsHelpPage";
import GeneralCashPage from "@/features/general-cash/pages/GeneralCashPage";
import GeneralCashHelpPage from "@/features/general-cash/pages/GeneralCashHelpPage";
import UnitGeneralCashPage from "@/features/general-cash/pages/UnitGeneralCashPage";
import UnitGeneralCashHelpPage from "@/features/general-cash/pages/UnitGeneralCashHelpPage";
import DeliverySchedulePage from "@/features/order-prediction/pages/DeliverySchedulePage";
import ChecklistPage from "@/features/branches/checklist/pages/ChecklistPage";
import ExpectedEventCalendarPage from "@/features/branches/checklist/pages/ExpectedEventCalendarPage";
import AdminConfigPage from "@/features/branches/checklist/pages/AdminConfigPage";
import HelpPage from "@/features/branches/checklist/pages/HelpPage";
import MyTasksPage from "@/features/branches/checklist/pages/MyTasksPage";
import { ProfitReportPage } from "@/features/batch/profit/pages/ProfitReportPage";
import { IncomeStatementPage } from "@/features/income-statement/pages/IncomeStatementPage";
import { ClientsRoutesPage } from "@/features/clients-routes/pages/ClientsRoutesPage";
import { ClientsRoutesHelpPage } from "@/features/clients-routes/pages/ClientsRoutesHelpPage";
import RouteOrdersPage from "@/features/route-orders/pages/RouteOrdersPage";
import RouteGuard from "./RouteGuard";
import ProductApprovalsPage from "@/features/branches/product-approvals/pages/ProductApprovalsPage";
import ProductReceiptsPage from "@/features/branches/product-receipts/pages/ProductReceiptsPage";
import InventoryPage from "@/features/branches/inventory/pages/InventoryPage";
import InventoryHelpPage from "@/features/branches/inventory/pages/InventoryHelpPage";
import ProductsPage from "@/features/branches/product-catalog/pages/ProductsPage";
import DiagnosticsPage from "@/features/branches/diagnostics/pages/DiagnosticsPage";

function UploadReportsRedirect() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  params.set("tab", "importar");
  return (
    <Navigate
      replace
      to={{ pathname: "reports", search: `?${params.toString()}` }}
    />
  );
}

export function EggCollectionsRedirect() {
  const { slug } = useParams();
  return <Navigate replace to={`/business/${slug}/accounting?mode=COBRAR`} />;
}

export function ConciliacionRedirect({ help = false }: { help?: boolean }) {
  const { slug } = useParams();
  return (
    <Navigate
      replace
      to={`/business/${slug}/conciliacion${help ? "/help" : ""}`}
    />
  );
}

export default function BusinessRoutes() {
  const { slug } = useParams();

  // 1. Centralizamos la lógica de qué rutas mostrar
  // En lugar de múltiples bloques, usamos un switch o un objeto de configuración

  if (slug === "pollo-vivo") {
    return (
      <Routes>
        <Route index element={<BusinessDashboard />} />
        <Route path="mis-tareas" element={<MyTasksPage />} />
        <Route
          path="salesAndBatches"
          element={<BatchPage unitType={"LIVE_CHICKEN"} />}
        />
        <Route
          path="expenses"
          element={<ExpensesPage unitType="LIVE_CHICKEN" />}
        />
        <Route
          path="reports"
          element={
            <ComingSoonPage
              title="Reportes de pollo vivo"
              description="Estamos trabajando en los reportes de esta unidad de negocio."
            />
          }
        />
        <Route
          path="clients-routes"
          element={<ClientsRoutesPage unitType="LIVE_CHICKEN" />}
        />
        <Route path="clients-routes/help" element={<ClientsRoutesHelpPage />} />
        <Route
          path="orders"
          element={<RouteOrdersPage unitType="LIVE_CHICKEN" />}
        />
        <Route path="accounting" element={<AccountsPage />} />
        <Route
          path="income-statement"
          element={<IncomeStatementPage unitType="LIVE_CHICKEN" />}
        />
        <Route
          path="general-cash"
          element={<UnitGeneralCashPage unitType="LIVE_CHICKEN" />}
        />
        <Route
          path="general-cash/help"
          element={<UnitGeneralCashHelpPage unitType="LIVE_CHICKEN" />}
        />
        {/* Rutas compartidas que también quieres en Pollo Vivo */}
        <Route path="graphs" element={<ComparisonsGraphs />} />
        <Route
          path="profit"
          element={<ProfitReportPage unitType="LIVE_CHICKEN" />}
        />
      </Routes>
    );
  }

  if (slug === "sucursales") {
    return (
      <Routes>
        <Route index element={<BranchesDashboardPage />} />
        <Route path="mis-tareas" element={<MyTasksPage />} />
        <Route path="upload-reports" element={<UploadReportsRedirect />} />
        <Route path="reports" element={<BranchReportsHubPage />} />
        <Route path="reports/help" element={<BranchReportsHelpPage />} />
        <Route path="accounting" element={<BranchAccountsPage />} />
        <Route path="salesAndBatches" element={<SalesAndBatches />} />
        <Route path="recepciones" element={<ProductReceiptsPage />} />
        <Route path="existencias" element={<InventoryPage />} />
        <Route path="existencias/help" element={<InventoryHelpPage />} />
        <Route path="productos" element={<ProductsPage />} />
        <Route path="expenses" element={<BranchExpensesPage />} />
        <Route path="checklist" element={<ChecklistPage />} />
        <Route
          path="checklist/admin"
          element={
            <RouteGuard>
              <AdminConfigPage />
            </RouteGuard>
          }
        />
        <Route
          path="checklist/calendar"
          element={<ExpectedEventCalendarPage />}
        />
        <Route path="checklist/help" element={<HelpPage />} />

        <Route path="general-cash" element={<GeneralCashPage />} />
        <Route path="general-cash/help" element={<GeneralCashHelpPage />} />
        <Route path="delivery-schedule" element={<DeliverySchedulePage />} />

        {/* Rutas compartidas */}
        <Route
          path="graphs"
          element={<Navigate replace to="reports?tab=comparativas" />}
        />
        <Route path="profit" element={<BranchProfitReportPage />} />
        <Route path="profit/help" element={<BranchProfitHelpPage />} />
        <Route path="conciliacion" element={<BranchCashReceiptsPage />} />
        <Route
          path="conciliacion/help"
          element={<BranchCashReceiptsHelpPage />}
        />
        <Route path="cobranza" element={<ConciliacionRedirect />} />
        <Route path="cobranza/help" element={<ConciliacionRedirect help />} />
        <Route
          path="aprobaciones"
          element={
            <RouteGuard>
              <ProductApprovalsPage />
            </RouteGuard>
          }
        />
        <Route
          path="diagnostico"
          element={
            <RouteGuard>
              <DiagnosticsPage />
            </RouteGuard>
          }
        />
      </Routes>
    );
  }
  if (slug === "huevo") {
    return (
      <Routes>
        <Route index element={<BusinessDashboard />} />
        <Route path="mis-tareas" element={<MyTasksPage />} />
        <Route path="upload-reports" element={<UploadSalesReportPage />} />
        <Route
          path="reports"
          element={
            <ComingSoonPage
              title="Reportes de huevo"
              description="Estamos trabajando en los reportes de esta unidad de negocio."
            />
          }
        />
        <Route path="accounting" element={<EggAccountsPage />} />
        <Route path="accounting/help" element={<EggAccountingHelpPage />} />
        <Route path="collections" element={<EggCollectionsRedirect />} />
        <Route
          path="income-statement"
          element={<IncomeStatementPage unitType="EGG" />}
        />
        <Route
          path="salesAndBatches"
          element={<BatchPage unitType={"EGG"} />}
        />
        <Route path="expenses" element={<ExpensesPage unitType="EGG" />} />
        <Route
          path="clients-routes"
          element={<ClientsRoutesPage unitType="EGG" />}
        />
        <Route path="clients-routes/help" element={<ClientsRoutesHelpPage />} />
        <Route path="orders" element={<RouteOrdersPage unitType="EGG" />} />
        <Route
          path="general-cash"
          element={<UnitGeneralCashPage unitType="EGG" />}
        />
        <Route
          path="general-cash/help"
          element={<UnitGeneralCashHelpPage unitType="EGG" />}
        />
        <Route path="cash-flow" element={<EggCashFlowPage unitType="EGG" />} />
        <Route path="cash-flow/help" element={<EggCashFlowHelpPage />} />

        {/* Rutas compartidas */}
        <Route path="graphs" element={<ComparisonsGraphs />} />
        <Route path="profit" element={<ProfitReportPage unitType="EGG" />} />
      </Routes>
    );
  }

  // Fallback para otros negocios genéricos
  return (
    <Routes>
      <Route index element={<BusinessDashboard />} />
      <Route path="mis-tareas" element={<MyTasksPage />} />
      <Route
        path="reports"
        element={
          <ComingSoonPage
            title="Reportes"
            description="Estamos trabajando en los reportes de esta unidad de negocio."
          />
        }
      />
      <Route path="salesAndBatches" element={<SalesAndBatches />} />
      <Route path="expenses" element={<BranchExpensesPage />} />
      <Route path="*" element={<ForbiddenPage />} />
    </Routes>
  );
}
