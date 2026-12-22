import { Toast } from "@/components/common/Feedback";
import { Footer, ScrollPosition } from "@/components/layout/header";
import { BrowserRouter } from "react-router-dom";
import { AppRouter } from "./routes/AppRouter";

function App() {
  return (
    <BrowserRouter>
      <ScrollPosition />
      <AppRouter />
      <Footer />
      <Toast />
    </BrowserRouter>
  );
}

export default App;
