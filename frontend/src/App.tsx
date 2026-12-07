import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./core/Layout";
import Dashboard from "./crm/Dashboard";
import Health from "./crm/Health";
import { ContactsList, DealsList, OrganizationsList } from "./crm/Lists";
import Pipeline from "./crm/Pipeline";
import { ContactPage, DealPage, OrganizationPage } from "./crm/RecordPages";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/pipeline" element={<Pipeline />} />
        <Route path="/health" element={<Health />} />
        <Route path="/deals" element={<DealsList />} />
        <Route path="/deals/:id" element={<DealPage />} />
        <Route path="/contacts" element={<ContactsList />} />
        <Route path="/contacts/:id" element={<ContactPage />} />
        <Route path="/organizations" element={<OrganizationsList />} />
        <Route path="/organizations/:id" element={<OrganizationPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
