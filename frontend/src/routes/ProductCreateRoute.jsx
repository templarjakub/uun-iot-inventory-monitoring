import { Link, useNavigate } from "react-router-dom";
import ProductForm from "../components/forms/ProductForm.jsx";
import { PageHeader } from "../components/ui.jsx";

// Route /productCreate (BUC-01)
// Po úspěšném uložení přesměruje na /productDetail?productId=<nové productId>.
export default function ProductCreateRoute() {
  const navigate = useNavigate();

  return (
    <>
      <PageHeader
        title="Nový produkt"
        subtitle="Založení nového produktu / druhu materiálu."
        actions={<Link to="/configuration?tab=products">← Zpět na produkty</Link>}
      />
      <div className="card">
        <ProductForm
          mode="create"
          onSave={(dtoOut) =>
            navigate(`/productDetail?productId=${encodeURIComponent(dtoOut.productId)}`)
          }
        />
      </div>
    </>
  );
}
