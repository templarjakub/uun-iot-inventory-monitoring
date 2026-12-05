import { useSearchParams } from "react-router-dom";
import StockOverview from "../components/stock/StockOverview.jsx";
import { PageHeader } from "../components/ui.jsx";

// Route /stockOverview?productId={productId}
// Vybraný produkt držíme v URL, takže jde odkaz sdílet i obnovit stránku.
export default function StockOverviewRoute() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedProductId = searchParams.get("productId");

  const handleSelectProduct = (productId) => {
    const next = new URLSearchParams(searchParams);
    // druhé kliknutí na stejný produkt detail zavře
    if (productId === selectedProductId) next.delete("productId");
    else next.set("productId", productId);
    setSearchParams(next, { replace: true });
  };

  return (
    <>
      <PageHeader
        title="Přehled zásob"
        subtitle="Souhrnné odhady zásob, aktuálnost měření a podlimitní stavy."
      />
      <StockOverview selectedProductId={selectedProductId} onSelectProduct={handleSelectProduct} />
    </>
  );
}
