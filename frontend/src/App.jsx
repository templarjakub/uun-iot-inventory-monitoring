import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import RequireAuthority from "./components/RequireAuthority.jsx";
import StockOverviewRoute from "./routes/StockOverviewRoute.jsx";
import ConfigurationRoute from "./routes/ConfigurationRoute.jsx";
import ProductCreateRoute from "./routes/ProductCreateRoute.jsx";
import ProductDetailRoute from "./routes/ProductDetailRoute.jsx";
import ProductCalibrationRoute from "./routes/ProductCalibrationRoute.jsx";
import WeighingPointDetailRoute from "./routes/WeighingPointDetailRoute.jsx";
import WeighingPointProductRoute from "./routes/WeighingPointProductRoute.jsx";
import WeighingPointTareRoute from "./routes/WeighingPointTareRoute.jsx";
import GatewayRegisterRoute from "./routes/GatewayRegisterRoute.jsx";
import IotNodeConnectRoute from "./routes/IotNodeConnectRoute.jsx";
import NotFoundRoute from "./routes/NotFoundRoute.jsx";

// Routes podle Routes.md / User_View_Entry_Points.md
// stockApp:  stockOverview (Authorities, Readers)
// adminApp:  configuration + detailní formuláře (jen Authorities)
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/stockOverview" replace />} />

        {/* ── stockApp ── */}
        <Route path="stockOverview" element={<StockOverviewRoute />} />

        {/* ── adminApp ── */}
        <Route element={<RequireAuthority />}>
          <Route path="configuration" element={<ConfigurationRoute />} />
          <Route path="productCreate" element={<ProductCreateRoute />} />
          <Route path="productDetail" element={<ProductDetailRoute />} />
          <Route path="productCalibration" element={<ProductCalibrationRoute />} />
          <Route path="weighingPointDetail" element={<WeighingPointDetailRoute />} />
          <Route path="weighingPointProduct" element={<WeighingPointProductRoute />} />
          <Route path="weighingPointTare" element={<WeighingPointTareRoute />} />
          <Route path="gatewayRegister" element={<GatewayRegisterRoute />} />
          <Route path="iotNodeConnect" element={<IotNodeConnectRoute />} />
        </Route>

        <Route path="*" element={<NotFoundRoute />} />
      </Route>
    </Routes>
  );
}
