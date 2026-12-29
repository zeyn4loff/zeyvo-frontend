import { useNavigate } from "react-router";
import { useCustomer } from "./useCustomer";
import { useCustomerText } from "@/features/locale/customerText";
export default function CatalogButton() {
  const navigate = useNavigate(),
    { closeModal } = useCustomer(),
    ct = useCustomerText();
  return (
    <button
      type="button"
      className="mx-auto block min-h-11 rounded-xl bg-brand-primary px-4 text-sm font-bold"
      onClick={() => {
        closeModal();
        navigate("/catalog");
      }}
    >
      {ct("visits.catalog")}
    </button>
  );
}
