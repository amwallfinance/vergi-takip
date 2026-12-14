import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/layout/Layout';
import ComplianceBoard from '@/pages/ComplianceBoard';
import Reports from '@/pages/Reports';
import LateFilings from '@/pages/LateFilings';
import OpenFindings from '@/pages/OpenFindings';
import DeclarationsReport from '@/pages/DeclarationsReport';
import Mizan from '@/pages/Mizan';
import MizanView from '@/pages/MizanView';
import MizanRecon from '@/pages/MizanRecon';
import MizanRatios from '@/pages/MizanRatios';
import CompanyCost from '@/pages/CompanyCost';
import EffectiveTax from '@/pages/EffectiveTax';
import TaxForecast from '@/pages/TaxForecast';
import DevredenKdv from '@/pages/DevredenKdv';
import PurchaseRatio from '@/pages/PurchaseRatio';
import YearOverYear from '@/pages/YearOverYear';
import PayrollCost from '@/pages/PayrollCost';
import PayrollIndicators from '@/pages/PayrollIndicators';
import IncentiveGaps from '@/pages/IncentiveGaps';
import YearEndReconcile from '@/pages/YearEndReconcile';
import WithholdingParties from '@/pages/WithholdingParties';
import ReportSettingsPage from '@/pages/ReportSettingsPage';
import Companies from '@/pages/Companies';
import CompanyPanel from '@/pages/CompanyPanel';
import CompanyDocuments from '@/pages/CompanyDocuments';
import DeclarationInbox from '@/pages/DeclarationInbox';
import DeclarationReview from '@/pages/DeclarationReview';
import Obligations from '@/pages/Obligations';
import TrialBalance from '@/pages/TrialBalance';
import Forecast from '@/pages/Forecast';
import Tasks from '@/pages/Tasks';
import BulkQuery from '@/pages/BulkQuery';
import Employees from '@/pages/Employees';
import SettingsPage from '@/pages/SettingsPage';
import Plans from '@/pages/Plans';
import UsersPage from '@/pages/UsersPage';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import { Navigate } from 'react-router-dom';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route element={<Layout />}>
          <Route path="/" element={<ComplianceBoard />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/reports/late" element={<LateFilings />} />
          <Route path="/reports/findings" element={<OpenFindings />} />
          <Route path="/reports/declarations" element={<DeclarationsReport />} />
          <Route path="/mizan" element={<Mizan />} />
          <Route path="/reports/mizan" element={<MizanView />} />
          <Route path="/reports/mizan-recon" element={<MizanRecon />} />
          <Route path="/reports/mizan-ratios" element={<MizanRatios />} />
          <Route path="/reports/cost" element={<CompanyCost />} />
          <Route path="/reports/effective" element={<EffectiveTax />} />
          <Route path="/reports/forecast" element={<TaxForecast />} />
          <Route path="/reports/devreden" element={<DevredenKdv />} />
          <Route path="/reports/purchase-sales" element={<PurchaseRatio />} />
          <Route path="/reports/yoy" element={<YearOverYear />} />
          <Route path="/reports/payroll" element={<PayrollCost />} />
          <Route path="/reports/payroll-indicators" element={<PayrollIndicators />} />
          <Route path="/reports/incentives" element={<IncentiveGaps />} />
          <Route path="/reports/reconcile" element={<YearEndReconcile />} />
          <Route path="/reports/withholding" element={<WithholdingParties />} />
          <Route path="/reports/settings" element={<ReportSettingsPage />} />
          <Route path="/companies" element={<Companies />} />
          <Route path="/companies/:id" element={<CompanyPanel />} />
          <Route path="/company-documents" element={<CompanyDocuments />} />
          <Route path="/upload" element={<DeclarationInbox />} />
          <Route path="/declarations/:id" element={<DeclarationReview />} />
          <Route path="/obligations" element={<Obligations />} />
          <Route path="/trial-balance" element={<TrialBalance />} />
          <Route path="/forecast" element={<Forecast />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/bulk-query" element={<BulkQuery />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/plans" element={<Plans />} />
          <Route path="/users" element={<UsersPage />} />
        </Route>
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App