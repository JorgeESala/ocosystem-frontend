import type { AccountsPayableResponse } from "../../live-chicken/accounting/accounts-payable/types";
import { AccountDetailDrawer } from "./AccountDetailDrawer";

interface Props {
  open: boolean;
  onClose: () => void;
  account?: AccountsPayableResponse | null;
  allowCrossCreditor?: boolean;
  onOpenClientReport?: (account: AccountsPayableResponse) => void;
  clientReportLabel?: string;
}

export const AccountsPayableHistoryDrawer = ({
  open,
  onClose,
  account,
  allowCrossCreditor,
  onOpenClientReport,
  clientReportLabel,
}: Props) => {
  return (
    <AccountDetailDrawer
      open={open}
      onClose={onClose}
      account={account}
      allowCrossCreditor={allowCrossCreditor}
      onOpenClientReport={onOpenClientReport}
      clientReportLabel={clientReportLabel}
    />
  );
};
