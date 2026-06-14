import React from 'react';
import type { ViewKey } from './shared/Primitives';
import { MemberDashboard, MakePaymentView, ProfileView, NotificationsView, ContributionsView, MemberLedgerView } from './member/MemberViews';
import { KYCQueueView, PaymentQueueView, EqubsView, MembersView, DrawsView, SelemeView, LedgerView, CapitalFundView, DisputesView, SettingsView, AdaptersView, ManualOpsView, AuditView } from './admin/AdminViews';
import { ChapaTransactionsView, WebhookEventsQueue } from './admin/ChapaAdminViews';
import { SavingsView, LoansView, LoanOriginationQueue } from './member/MicrofinanceViews';
import { ReportsView, RisksView } from './executive/ExecutiveViews';

export function Dashboard({ onNav }: { onNav: (k: ViewKey) => void }) {
  // Pass onNav down to MemberDashboard which needs it
  return <MemberDashboard onNav={onNav} />;
}

export {
  MakePaymentView, ProfileView, NotificationsView, ContributionsView, MemberLedgerView,
  KYCQueueView, PaymentQueueView, EqubsView, MembersView, DrawsView, SelemeView,
  LedgerView, CapitalFundView, DisputesView, SettingsView, AdaptersView, ManualOpsView, AuditView,
  ReportsView, RisksView, ChapaTransactionsView, WebhookEventsQueue,
  SavingsView, LoansView, LoanOriginationQueue
};
