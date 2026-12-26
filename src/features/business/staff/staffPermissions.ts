export const permissionGroups = [
  {
    title: "ui.calendarAndSchedule",
    items: [
      ["canViewAllCalendar", "ui.viewTheFullSalonCalendar"],
      ["canEditOthersBookings", "ui.editOthersAppointments"],
      ["canManageSchedule", "ui.changeWorkScheduleAndHours"],
    ],
  },
  {
    title: "ui.clientsAndContacts",
    items: [
      ["canViewClientContacts", "ui.viewClientPhoneNumbers"],
      ["canExportClients", "ui.exportClientDatabaseExcelCsv"],
    ],
  },
  {
    title: "ui.cashRegisterAndFinance",
    items: [
      ["canManageProfile", "online.manage"],
      ["canCollectPayment", "ui.acceptPaymentsAtCheckout"],
      ["canRefundSales", "checkout.permission"],
      ["canApplyDiscounts", "ui.applyDiscountsAndPromoCodes"],
      ["canViewRevenue", "ui.viewSalonRevenueAndCashReports"],
      ["canViewStaffSalaries", "ui.viewOtherSpecialistsSalaries"],
    ],
  },
  {
    title: "ui.catalogAndInventory",
    items: [
      ["canManageServices", "ui.manageTheServiceCatalog"],
      ["canManageInventory", "ui.manageInventoryAndMaterialStock"],
    ],
  },
] as const;

const all = permissionGroups.flatMap((group) => group.items.map(([id]) => id));
export const templates: Record<string, readonly string[]> = {
  specialist: [],
  senior: [
    "canViewAllCalendar",
    "canEditOthersBookings",
    "canManageSchedule",
    "canViewClientContacts",
    "canApplyDiscounts",
    "canManageInventory",
  ],
  manager: all.filter((id) => id !== "canViewStaffSalaries"),
  owner: all,
};
export const roles = [
  {
    id: "specialist",
    label: "booking.staff",
    badge: "Usta",
    description: "ui.managesOnlyTheirOwnCalendarScheduleAnd",
  },
  {
    id: "senior",
    label: "ui.seniorSpecialist",
    badge: "Baş Usta",
    description: "ui.managesTheirOwnAppointmentsAndTheTeam",
  },
  {
    id: "manager",
    label: "Administrator",
    badge: "Administrator",
    description: "ui.managesAllSalonAppointmentsPaymentsDiscountsAnd",
  },
  {
    id: "owner",
    label: "ui.fullAccess",
    badge: "Tam İcazə",
    description: "ui.fullAccessToAllSectionsFinancialReports",
  },
  {
    id: "custom",
    label: "ui.individual3",
    badge: "Fərdi Rol",
    description: "ui.permissionsAreSelectedIndividuallyFromTheList",
  },
] as const;

export function normalizePermissions(input?: Record<string, boolean>) {
  const legacy: Record<string, string> = {
    canViewClientContacts: "canViewClients",
    canApplyDiscounts: "canApplyDiscount",
    canViewStaffSalaries: "canViewSalaries",
  };
  return Object.fromEntries(all.map((id) => [id, Boolean(input?.[id] ?? input?.[legacy[id]])]));
}
