import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePredictMarketPrice } from "@workspace/api-client-react";
import type { MarketPredictionResult } from "@workspace/api-client-react/src/generated/api.schemas";
import { Loader2, LineChart, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Line, LineChart as RechartsLineChart, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

const formSchema = z.object({
  crop: z.string().min(2, "Crop name required"),
  currentPrice: z.coerce.number().min(0),
  season: z.enum(["Kharif", "Rabi", "Zaid"]),
  region: z.string().min(2, "Region required"),
  m1: z.coerce.number().min(0),
  m2: z.coerce.number().min(0),
  m3: z.coerce.number().min(0),
  m4: z.coerce.number().min(0),
  m5: z.coerce.number().min(0),
  m6: z.coerce.number().min(0),
});

type FormValues = z.infer<typeof formSchema>;

export default function MarketPrice() {
  const [result, setResult] = useState<MarketPredictionResult | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      crop: "soybean",
      currentPrice: 4200,
      season: "Kharif",
      region: "Midwest",
      m1: 3950,
      m2: 4000,
      m3: 4050,
      m4: 4100,
      m5: 4150,
      m6: 4180,
    },
  });

  const predictMutation = usePredictMarketPrice();

  const onSubmit = (data: FormValues) => {
    const historicalPrices = [data.m1, data.m2, data.m3, data.m4, data.m5, data.m6];
    
    const payload = {
      crop: data.crop,
      currentPrice: data.currentPrice,
      season: data.season,
      region: data.region,
      historicalPrices
    };

    predictMutation.mutate({ data: payload }, {
      onSuccess: (res) => {
        setResult(res);
      }
    });
  };

  const TrendIcon = () => {
    if (!result) return null;
    if (result.trend === "Rising") return <TrendingUp className="w-6 h-6 text-emerald-500" />;
    if (result.trend === "Falling") return <TrendingDown className="w-6 h-6 text-destructive" />;
    return <Minus className="w-6 h-6 text-muted-foreground" />;
  };

  return (
    <div className="pb-12 animate-in fade-in duration-500">
      <PageHeader 
        title="Market Price Prediction" 
        description="Forecast future crop values based on historical trends and seasonality." 
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Commodity Details</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="crop"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Crop</FormLabel>
                        <FormControl><Input placeholder="e.g. soybean" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="currentPrice"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Current Price</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="season"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Season</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Season" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Kharif">Kharif</SelectItem>
                              <SelectItem value="Rabi">Rabi</SelectItem>
                              <SelectItem value="Zaid">Zaid</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="region"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Region</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="mt-4 pt-4 border-t">
                    <FormLabel className="mb-3 block">Historical Prices (Last 6 Months)</FormLabel>
                    <div className="grid grid-cols-3 gap-3">
                      {[1, 2, 3, 4, 5, 6].map((num) => (
                        <FormField
                          key={num}
                          control={form.control}
                          name={`m${num}` as any}
                          render={({ field }) => (
                            <FormItem>
                              <FormControl><Input type="number" placeholder={`M${num}`} className="text-sm" {...field} /></FormControl>
                            </FormItem>
                          )}
                        />
                      ))}
                    </div>
                  </div>

                  <Button type="submit" className="w-full mt-6" disabled={predictMutation.isPending}>
                    {predictMutation.isPending ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing Trends...</>
                    ) : (
                      "Forecast Prices"
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-8">
          {result ? (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="md:col-span-2">
                  <CardContent className="p-6 flex items-center justify-between h-full">
                    <div>
                      <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Target Price</p>
                      <h3 className="text-4xl font-bold text-foreground">
                        ${result.predictedPrice.toFixed(2)}
                      </h3>
                    </div>
                    <div className="flex flex-col items-end">
                      <div className="flex items-center gap-2 mb-1">
                        <TrendIcon />
                        <span className={`text-xl font-bold ${result.trend === 'Rising' ? 'text-emerald-500' : result.trend === 'Falling' ? 'text-destructive' : 'text-muted-foreground'}`}>
                          {result.priceChange > 0 ? '+' : ''}{result.priceChange.toFixed(1)}%
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{result.trend} Trend</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-primary text-primary-foreground border-none">
                  <CardContent className="p-6 flex flex-col justify-center h-full">
                    <p className="text-primary-foreground/80 font-medium mb-2 text-sm">Model Confidence</p>
                    <div className="text-3xl font-bold">{Math.round(result.confidence * 100)}%</div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Monthly Forecast</CardTitle>
                  <CardDescription>Projected price trajectory over the next 6 months</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px] w-full mt-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsLineChart data={result.monthlyForecast} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                        <XAxis 
                          dataKey="month" 
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                          dy={10}
                        />
                        <YAxis 
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                          domain={['dataMin - 100', 'dataMax + 100']}
                          tickFormatter={(val) => `$${val}`}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                          itemStyle={{ color: 'hsl(var(--foreground))', fontWeight: 600 }}
                          formatter={(value: number) => [`$${value.toFixed(2)}`, 'Price']}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="price" 
                          stroke="hsl(var(--primary))" 
                          strokeWidth={3}
                          dot={{ r: 4, fill: 'hsl(var(--background))', stroke: 'hsl(var(--primary))', strokeWidth: 2 }}
                          activeDot={{ r: 6, fill: 'hsl(var(--primary))' }}
                        />
                      </RechartsLineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-secondary/10 border-secondary/20">
                <CardContent className="p-6">
                  <h4 className="font-semibold text-secondary-foreground mb-2 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" />
                    Strategic Advice
                  </h4>
                  <p className="text-secondary-foreground/90">{result.sellAdvice}</p>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-xl bg-muted/20">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <LineChart className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Awaiting Market Data</h3>
              <p className="text-muted-foreground max-w-sm">
                Input recent price history to generate an AI-driven forecast and timing strategy for your harvest.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
