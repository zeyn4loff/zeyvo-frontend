export type BusinessNotification = {
  id: string;
  bookingId?: string | null;
  branchId?: string | null;
  title: string;
  message: string;
  date: string;
  kind: "booking" | "review" | "schedule";
  read: boolean;
};
