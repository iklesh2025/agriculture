import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import NotFound from "@/pages/not-found";

import Dashboard from "@/pages/dashboard";
import CropRecommendation from "@/pages/crop";
import YieldPrediction from "@/pages/yield";
import SoilAnalysis from "@/pages/soil";
import IrrigationAdvisory from "@/pages/irrigation";
import WeatherAlerts from "@/pages/weather";
import MarketPrice from "@/pages/market";
import DiseaseDetection from "@/pages/disease";

const queryClient = new QueryClient();

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/crop" component={CropRecommendation} />
        <Route path="/yield" component={YieldPrediction} />
        <Route path="/soil" component={SoilAnalysis} />
        <Route path="/irrigation" component={IrrigationAdvisory} />
        <Route path="/weather" component={WeatherAlerts} />
        <Route path="/market" component={MarketPrice} />
        <Route path="/disease" component={DiseaseDetection} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
