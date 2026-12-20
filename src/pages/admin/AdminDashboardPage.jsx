import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarDays, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState, LoadingState, SeoHead } from '@/components/common';
import { Badge, Button, Card, Input, Select } from '@/components/ui';
import { getAdminDashboardAnalytics, getAnalyticsDateRange } from '@/services/analyticsService';
import { formatCurrency } from '@/utils/formatCurrency';
import { getNeedsConfirmationOrders } from '@/services/adminService';
import { getNeedsAttentionQuotations } from '@/services/adminQuotationService';
import { getAdminOrderPath, getAdminQuotationPath } from '@/routes/routePaths';

const emptyAnalytics = {
  kpis: {
    gross_order_value: 0,
    paid_revenue: 0,
    pending_payments: 0,
    cancelled_value: 0,
    refunded_amount: 0,
    product_sales_total: 0,
    total_product_cost: 0,
    total_profit: 0,
    paid_product_sales: 0,
    paid_product_cost: 0,
    paid_profit: 0,
    total_orders: 0,
    cancelled_orders: 0,
    average_order_value: 0,
    pending_orders: 0,
    completed_orders: 0,
    total_products: 0,
  },
  daily: [], order_status: [], payment_status: [], best_selling_products: [], category_sales: [], recent_orders: [],
};

const CHART_COLORS = ['#B85C38', '#44718A', '#5F8055', '#C59A45', '#8B6D79'];

export default function AdminDashboardPage() {
  const [mode, setMode] = useState('monthly');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [range, setRange] = useState(() => getAnalyticsDateRange('monthly'));
  const [analytics, setAnalytics] = useState(emptyAnalytics);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [needsConfirmation, setNeedsConfirmation] = useState([]);
  const [newQuotations, setNewQuotations] = useState([]);

  const load = useCallback(async (selectedRange) => {
    setLoading(true); setError('');
    try { setAnalytics(await getAdminDashboardAnalytics(selectedRange)); }
    catch (err) { setError(err.message || 'Unable to load analytics.'); toast.error('Dashboard analytics could not be loaded.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(range); }, [load, range]);

  useEffect(() => {
    let active = true;
    getNeedsConfirmationOrders(5)
      .then((orders) => active && setNeedsConfirmation(orders))
      .catch(() => active && setNeedsConfirmation([]));
    getNeedsAttentionQuotations(5)
      .then((quotes) => active && setNewQuotations(quotes))
      .catch(() => active && setNewQuotations([]));
    return () => { active = false; };
  }, []);

  const applyRange = () => {
    try { const next = getAnalyticsDateRange(mode, customStart, customEnd); setRange(next); }
    catch (err) { toast.error(err.message); }
  };

  const kpis = { ...emptyAnalytics.kpis, ...(analytics?.kpis || {}) };
  const productSalesTotal = Number(kpis.product_sales_total) || 0;
  const totalProductCost = Number(kpis.total_product_cost) || 0;
  const totalProfit = Number(kpis.total_profit ?? productSalesTotal - totalProductCost) || 0;
  const profitMarginPct = productSalesTotal > 0 ? Math.round((totalProfit / productSalesTotal) * 100) : 0;
  const paidProfit = Number(kpis.paid_profit) || 0;

  const kpiCards = [
    ['Paid revenue', formatCurrency(kpis.paid_revenue)],
    ['Gross order value', formatCurrency(kpis.gross_order_value)],
    ['Total orders', Number(kpis.total_orders).toLocaleString('en-PK')],
    ['Average order value', formatCurrency(kpis.average_order_value)],
    ['Pending orders', Number(kpis.pending_orders).toLocaleString('en-PK')],
    ['Completed orders', Number(kpis.completed_orders).toLocaleString('en-PK')],
    ['Total products', Number(kpis.total_products).toLocaleString('en-PK')],
  ];

  const dailyData = (analytics.daily || []).map((item) => ({
    date: item.date,
    revenue: Number(item.revenue) || 0,
    gross_sales: Number(item.gross_sales ?? item.revenue) || 0,
    cost: Number(item.cost) || 0,
    profit: Number(item.profit) || 0,
    orders: Number(item.orders) || 0,
  }));

  const monthlyTotals = new Map();
  dailyData.forEach((item) => {
    const month = String(item.date).slice(0, 7);
    monthlyTotals.set(month, (monthlyTotals.get(month) || 0) + item.revenue);
  });
  const monthlyData = [...monthlyTotals.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, revenue]) => ({ month, revenue }));

  const bestProductsData = (analytics.best_selling_products || []).map((item) => ({
    name: item.name,
    quantity: Number(item.quantity),
    revenue: Number(item.revenue),
  }));
  const categorySalesData = (analytics.category_sales || []).map((item) => ({
    name: item.name,
    revenue: Number(item.revenue),
    quantity: Number(item.quantity),
  }));
  const orderStatusData = (analytics.order_status || []).map((item) => ({ name: item.name.replaceAll('_', ' '), value: Number(item.value) }));
  const paymentStatusData = (analytics.payment_status || []).map((item) => ({ name: item.name.replaceAll('_', ' '), value: Number(item.value) }));

  return (
    <>
      <SeoHead title="Admin Analytics" noindex />
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Analytics</p>
          <h1 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">Dashboard</h1>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
            <CalendarDays className="h-3.5 w-3.5 shrink-0" />
            <span>{range.label} · Pakistan Standard Time</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-[150px]">
            <Select aria-label="Date range" value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
              <option value="custom">Custom range</option>
            </Select>
          </div>
          {mode === 'custom' && (
            <>
              <div className="w-[150px]">
                <Input type="date" aria-label="Start date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
              </div>
              <div className="w-[150px]">
                <Input type="date" aria-label="End date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} />
              </div>
            </>
          )}
          <Button size="icon" aria-label="Apply date range" onClick={applyRange}>
            <RefreshCw className="h-4 w-4 text-white" aria-hidden="true" />
          </Button>
        </div>
      </header>

      {loading ? <LoadingState fullScreen label="Loading analytics…" /> : error ? <Card className="mt-6"><EmptyState title="Analytics unavailable" description={error} /></Card> : (
        <>
          {(needsConfirmation.length > 0 || newQuotations.length > 0) && (
            <section className="mt-6 rounded-card glass-solid border border-amber-400/60 p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-warning">Needs attention</p>
                <h2 className="mt-1 font-heading text-lg font-bold text-ink">
                  {needsConfirmation.length + newQuotations.length} item{needsConfirmation.length + newQuotations.length === 1 ? '' : 's'} waiting for review
                </h2>
              </div>

              <div className="mt-4 grid gap-6 lg:grid-cols-2">
                {needsConfirmation.length > 0 && (
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2 pb-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-ink opacity-75">
                        Orders awaiting confirmation ({needsConfirmation.length})
                      </p>
                      <Link to="/admin/orders?status=awaiting_confirmation">
                        <Button variant="outline" size="sm">View all</Button>
                      </Link>
                    </div>
                    <div className="divide-y divide-amber-700/20">
                      {needsConfirmation.map((order) => (
                        <Link
                          key={order.id}
                          to={getAdminOrderPath(order.id)}
                          className="flex items-center justify-between gap-3 py-2.5 transition-opacity hover:opacity-80"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{order.order_number}</p>
                            <p className="truncate text-xs text-muted">{order.customer_name}</p>
                          </div>
                          <p className="shrink-0 font-semibold text-ink">{formatCurrency(order.total_amount)}</p>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {newQuotations.length > 0 && (
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2 pb-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-ink opacity-75">
                        New quotation requests ({newQuotations.length})
                      </p>
                      <Link to="/admin/quotations?status=new">
                        <Button variant="outline" size="sm">View all</Button>
                      </Link>
                    </div>
                    <div className="divide-y divide-amber-700/20">
                      {newQuotations.map((quote) => (
                        <Link
                          key={quote.id}
                          to={getAdminQuotationPath(quote.id)}
                          className="flex items-center justify-between gap-3 py-2.5 transition-opacity hover:opacity-80"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{quote.quote_number}</p>
                            <p className="truncate text-xs text-muted">{quote.customer_name}</p>
                          </div>
                          <p className="shrink-0 text-xs font-medium text-muted">
                            {new Date(quote.created_at).toLocaleDateString('en-PK', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </p>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          <section aria-label="Cost, profit, and total" className="mt-6">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">Financial Summary</p>
                <h2 className="font-heading text-lg font-bold text-ink">Cost, Profit &amp; Total</h2>
              </div>
              <p className="text-xs text-ink opacity-75">
                Confirmed-payment profit: <strong>{formatCurrency(paidProfit)}</strong>
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Card>
                <p className="text-xs font-medium text-muted">Product Cost</p>
                <p className="mt-2 font-heading text-2xl font-extrabold text-ink">{formatCurrency(totalProductCost)}</p>
                <p className="mt-1 text-[11px] text-muted">Actual cost of sold items</p>
              </Card>
              <Card>
                <p className="text-xs font-medium text-muted">Profit (Margin: {profitMarginPct}%)</p>
                <p className={`mt-2 font-heading text-2xl font-extrabold ${totalProfit >= 0 ? 'text-success' : 'text-danger'}`}>
                  {formatCurrency(totalProfit)}
                </p>
                <p className="mt-1 text-[11px] text-muted">Product sales minus actual cost</p>
              </Card>
              <Card>
                <p className="text-xs font-medium text-muted">Product Sales (Excl. Delivery)</p>
                <p className="mt-2 font-heading text-2xl font-extrabold text-ink">{formatCurrency(productSalesTotal)}</p>
                <p className="mt-1 text-[11px] text-muted">Non-cancelled, non-refunded items</p>
              </Card>
              <Card>
                <p className="text-xs font-medium text-muted">Grand Total (Gross)</p>
                <p className="mt-2 font-heading text-2xl font-extrabold text-ink">{formatCurrency(kpis.gross_order_value)}</p>
                <p className="mt-1 text-[11px] text-muted">Includes delivery charges</p>
              </Card>
            </div>
          </section>

          <section aria-label="Key metrics" className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{kpiCards.map(([label, value]) => <Card key={label}><p className="text-xs font-medium text-muted">{label}</p><p className="mt-2 font-heading text-xl font-extrabold text-ink">{value}</p></Card>)}</section>

          <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5"><Card><p className="text-xs text-muted">Pending payments</p><p className="mt-2 font-heading text-lg font-bold text-ink">{formatCurrency(kpis.pending_payments)}</p></Card><Card><p className="text-xs text-muted">Cancelled value</p><p className="mt-2 font-heading text-lg font-bold text-ink">{formatCurrency(kpis.cancelled_value)}</p></Card><Card><p className="text-xs text-muted">Refunded amount</p><p className="mt-2 font-heading text-lg font-bold text-ink">{formatCurrency(kpis.refunded_amount)}</p></Card><Card><p className="text-xs text-muted">Cancelled orders</p><p className="mt-2 font-heading text-lg font-bold text-ink">{kpis.cancelled_orders}</p></Card><Card><p className="text-xs text-muted">Paid + pending</p><p className="mt-2 font-heading text-lg font-bold text-ink">{formatCurrency(Number(kpis.paid_revenue) + Number(kpis.pending_payments))}</p></Card></section>

          {(analytics.daily || []).length === 0 ? <Card className="mt-6"><EmptyState title="No analytics data" description="There are no orders in this date range." /></Card> : (
            <section className="mt-6 grid gap-6 xl:grid-cols-12">
              <Card className="xl:col-span-8">
                <h2 className="font-heading text-lg font-bold text-ink">Total, Cost &amp; Profit Trend</h2>
                <div className="mt-4 h-80"><ResponsiveContainer width="100%" height="100%"><AreaChart data={dailyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><CartesianGrid stroke="#E5E0D8" strokeDasharray="3 3" /><XAxis dataKey="date" tick={{ fill: '#77716C', fontSize: 12 }} /><YAxis tick={{ fill: '#77716C', fontSize: 12 }} tickFormatter={(value) => formatCurrency(value)} /><Tooltip formatter={(value) => formatCurrency(value)} /><Legend /><Area type="monotone" dataKey="gross_sales" name="Total sales" stroke="#B85C38" fill="#B85C38" fillOpacity={0.14} strokeWidth={2} /><Area type="monotone" dataKey="cost" name="Product cost" stroke="#8B6D79" fill="#8B6D79" fillOpacity={0.12} strokeWidth={2} /><Area type="monotone" dataKey="profit" name="Profit" stroke="#5F8055" fill="#5F8055" fillOpacity={0.18} strokeWidth={2} /></AreaChart></ResponsiveContainer></div>
              </Card>

              <Card className="xl:col-span-4">
                <h2 className="font-heading text-lg font-bold text-ink">Order Status Distribution</h2>
                <div className="mt-4 h-80"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={orderStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={58} outerRadius={105} paddingAngle={2} label>{orderStatusData.map((entry, index) => <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div>
              </Card>

              <Card className="xl:col-span-6">
                <h2 className="font-heading text-lg font-bold text-ink">Orders Over Time</h2>
                <div className="mt-4 h-80"><ResponsiveContainer width="100%" height="100%"><BarChart data={dailyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><CartesianGrid stroke="#E5E0D8" strokeDasharray="3 3" /><XAxis dataKey="date" tick={{ fill: '#77716C', fontSize: 12 }} /><YAxis allowDecimals={false} tick={{ fill: '#77716C', fontSize: 12 }} /><Tooltip /><Bar dataKey="orders" name="Orders" fill="#44718A" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
              </Card>

              <Card className="xl:col-span-6">
                <h2 className="font-heading text-lg font-bold text-ink">Monthly Revenue Comparison</h2>
                <div className="mt-4 h-80"><ResponsiveContainer width="100%" height="100%"><BarChart data={monthlyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><CartesianGrid stroke="#E5E0D8" strokeDasharray="3 3" /><XAxis dataKey="month" tick={{ fill: '#77716C', fontSize: 12 }} /><YAxis tick={{ fill: '#77716C', fontSize: 12 }} tickFormatter={(value) => formatCurrency(value)} /><Tooltip formatter={(value) => formatCurrency(value)} /><Bar dataKey="revenue" name="Paid revenue" fill="#B85C38" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
              </Card>

              <Card className="xl:col-span-6">
                <h2 className="font-heading text-lg font-bold text-ink">Payment Status Distribution</h2>
                <div className="mt-4 h-80"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={paymentStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={105} paddingAngle={2} label>{paymentStatusData.map((entry, index) => <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div>
              </Card>

              <Card className="xl:col-span-6">
                <h2 className="font-heading text-lg font-bold text-ink">Best-Selling Products</h2>
                <div className="mt-4 h-80"><ResponsiveContainer width="100%" height="100%"><BarChart data={bestProductsData} layout="vertical" margin={{ top: 8, right: 16, left: 18, bottom: 0 }}><CartesianGrid stroke="#E5E0D8" strokeDasharray="3 3" /><XAxis type="number" allowDecimals={false} tick={{ fill: '#77716C', fontSize: 12 }} /><YAxis type="category" dataKey="name" width={100} tick={{ fill: '#77716C', fontSize: 11 }} /><Tooltip /><Bar dataKey="quantity" name="Units" fill="#5F8055" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></div>
              </Card>

              <Card className="xl:col-span-12">
                <h2 className="font-heading text-lg font-bold text-ink">Category-Wise Sales</h2>
                <div className="mt-4 h-80"><ResponsiveContainer width="100%" height="100%"><BarChart data={categorySalesData} margin={{ top: 8, right: 8, left: 0, bottom: 24 }}><CartesianGrid stroke="#E5E0D8" strokeDasharray="3 3" /><XAxis dataKey="name" tick={{ fill: '#77716C', fontSize: 11 }} angle={-25} textAnchor="end" height={60} /><YAxis tick={{ fill: '#77716C', fontSize: 12 }} tickFormatter={(value) => formatCurrency(value)} /><Tooltip formatter={(value) => formatCurrency(value)} /><Legend /><Bar dataKey="revenue" name="Sales" fill="#C59A45" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
              </Card>

              <Card className="xl:col-span-12">
                <h2 className="font-heading text-lg font-bold text-ink">Revenue and Order Volume</h2>
                <div className="mt-4 h-80"><ResponsiveContainer width="100%" height="100%"><LineChart data={dailyData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}><CartesianGrid stroke="#E5E0D8" strokeDasharray="3 3" /><XAxis dataKey="date" tick={{ fill: '#77716C', fontSize: 12 }} /><YAxis yAxisId="revenue" tick={{ fill: '#77716C', fontSize: 12 }} tickFormatter={(value) => formatCurrency(value)} /><YAxis yAxisId="orders" orientation="right" allowDecimals={false} tick={{ fill: '#77716C', fontSize: 12 }} /><Tooltip /><Legend /><Line yAxisId="revenue" type="monotone" dataKey="revenue" name="Paid revenue" stroke="#B85C38" strokeWidth={2} dot={false} /><Line yAxisId="orders" type="monotone" dataKey="orders" name="Orders" stroke="#44718A" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div>
              </Card>
            </section>
          )}

          <section className="mt-6 grid gap-6 xl:grid-cols-12"><Card className="xl:col-span-8"><h2 className="font-heading text-lg font-bold text-ink">Recent Orders</h2><div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs uppercase text-muted"><tr><th className="py-2">Reference</th><th className="py-2">Order</th><th className="py-2">Payment</th><th className="py-2 text-right">Total</th></tr></thead><tbody className="divide-y divide-border">{(analytics.recent_orders || []).map((order) => <tr key={order.id}><td className="py-3 font-semibold text-ink">{order.order_number}</td><td className="py-3"><Badge>{order.order_status.replaceAll('_',' ')}</Badge></td><td className="py-3"><Badge variant={order.payment_status === 'confirmed' ? 'success' : 'accent'}>{order.payment_status.replaceAll('_',' ')}</Badge></td><td className="py-3 text-right font-semibold text-ink">{formatCurrency(order.total_amount)}</td></tr>)}</tbody></table>{(!analytics.recent_orders || analytics.recent_orders.length === 0) && <p className="py-6 text-center text-sm text-muted">No recent orders.</p>}</div></Card><Card className="xl:col-span-4"><h2 className="font-heading text-lg font-bold text-ink">Top-Performing Products</h2><div className="mt-4 space-y-3">{(analytics.best_selling_products || []).slice(0, 5).map((product) => { const pCost = Number(product.cost) || 0; const pProfit = Number(product.profit ?? (Number(product.revenue) || 0) - pCost) || 0; return <div key={product.name} className="flex justify-between gap-3 border-b border-border pb-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-ink">{product.name}</p><p className="text-xs text-muted">{product.quantity} units · Cost {formatCurrency(pCost)}</p></div><div className="shrink-0 text-right"><p className="text-sm font-semibold text-ink">{formatCurrency(product.revenue)}</p><p className={`text-[11px] font-semibold ${pProfit >= 0 ? 'text-success' : 'text-danger'}`}>Profit {formatCurrency(pProfit)}</p></div></div>; })}{(!analytics.best_selling_products || analytics.best_selling_products.length === 0) && <p className="py-6 text-center text-sm text-muted">No product sales.</p>}</div></Card></section>
        </>
      )}
    </>
  );
}
