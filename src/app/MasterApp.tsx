import { RouterProvider } from "react-router-dom";
import { TableProvider } from "../features/table/TableProvider";
import { AppProvider } from "./providers/AppProvider";
import { router } from "./router";

export default function MasterApp() {
  return (
    <AppProvider>
      <TableProvider><RouterProvider router={router} /></TableProvider>
    </AppProvider>
  );
}
