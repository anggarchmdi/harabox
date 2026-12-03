<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $now = Carbon::now();
        $today = Carbon::today();

        $year = (int) $request->query('year', $now->year);
        if ($year < 2020 || $year > 2100) {
            $year = $now->year;
        }

        $monthParam = $request->query('month', (string) $now->month);
        $isFullYear = $monthParam === 'all';
        $month = $isFullYear ? null : max(1, min(12, (int) $monthParam));

        if ($isFullYear) {
            $periodStart = Carbon::create($year, 1, 1)->startOfYear();
            $periodEnd = Carbon::create($year, 12, 31)->endOfYear();
            $prevStart = $periodStart->copy()->subYear()->startOfYear();
            $prevEnd = $periodStart->copy()->subYear()->endOfYear();
        } else {
            $periodStart = Carbon::create($year, $month, 1)->startOfMonth();
            $periodEnd = $periodStart->copy()->endOfMonth();
            $prevStart = $periodStart->copy()->subMonthNoOverflow()->startOfMonth();
            $prevEnd = $periodStart->copy()->subMonthNoOverflow()->endOfMonth();
        }

        /*
        |--------------------------------------------------------------------------
        | Current period (filtered by month/year) & today (real-time)
        |--------------------------------------------------------------------------
        */

        $ordersToday = Order::query()
            ->whereDate('created_at', $today)
            ->count();

        $ordersThisMonth = Order::query()
            ->whereBetween('created_at', [
                $periodStart,
                $periodEnd,
            ])
            ->count();

        $revenueToday = Order::query()
            ->whereDate('created_at', $today)
            ->whereNotIn('status', ['cancelled'])
            ->sum('total');

        $revenueThisMonth = Order::query()
            ->whereBetween('created_at', [
                $periodStart,
                $periodEnd,
            ])
            ->whereNotIn('status', ['cancelled'])
            ->sum('total');

        /*
        |--------------------------------------------------------------------------
        | Previous period comparison
        |--------------------------------------------------------------------------
        */

        $ordersPreviousMonth = Order::query()
            ->whereBetween('created_at', [
                $prevStart,
                $prevEnd,
            ])
            ->count();

        $revenuePreviousMonth = Order::query()
            ->whereBetween('created_at', [
                $prevStart,
                $prevEnd,
            ])
            ->whereNotIn('status', ['cancelled'])
            ->sum('total');

        /*
        |--------------------------------------------------------------------------
        | Growth
        |--------------------------------------------------------------------------
        */

        $orderGrowth = $this->calculateGrowth(
            $ordersPreviousMonth,
            $ordersThisMonth
        );

        $revenueGrowth = $this->calculateGrowth(
            $revenuePreviousMonth,
            $revenueThisMonth
        );

        /*
        |--------------------------------------------------------------------------
        | Products
        |--------------------------------------------------------------------------
        */

        $totalProducts = Product::query()->count();

        $activeProducts = Product::query()
            ->where('is_active', true)
            ->count();

        /*
        |--------------------------------------------------------------------------
        | Categories
        |--------------------------------------------------------------------------
        */

        $totalCategories = Category::query()->count();

        $activeCategories = $totalCategories;

        /*
        |--------------------------------------------------------------------------
        | Revenue trend (7 days for current month, monthly for full year, weekly for other months)
        |--------------------------------------------------------------------------
        */

        $lastSevenDays = collect();
        $isCurrentMonth = ! $isFullYear && $year === $now->year && $month === $now->month;

        if ($isFullYear) {
            $monthlyOrders = Order::query()
                ->selectRaw('MONTH(created_at) as month_num')
                ->selectRaw('COUNT(*) as total_orders')
                ->selectRaw('SUM(CASE WHEN status != "cancelled" THEN total ELSE 0 END) as revenue')
                ->whereBetween('created_at', [$periodStart, $periodEnd])
                ->groupByRaw('MONTH(created_at)')
                ->get()
                ->keyBy('month_num');

            for ($m = 1; $m <= 12; $m++) {
                $monthDate = Carbon::create($year, $m, 1);
                $row = $monthlyOrders->get($m);
                $lastSevenDays->push([
                    'date' => $monthDate->format('Y-m'),
                    'label' => $monthDate->translatedFormat('M'),
                    'orders' => (int) ($row->total_orders ?? 0),
                    'revenue' => (float) ($row->revenue ?? 0),
                ]);
            }
        } elseif ($isCurrentMonth) {
            $sevenDaysAgo = Carbon::today()->subDays(6);

            $dailyOrders = Order::query()
                ->selectRaw('DATE(created_at) as date')
                ->selectRaw('COUNT(*) as total_orders')
                ->selectRaw(
                    'SUM(
                        CASE
                            WHEN status != "cancelled"
                            THEN total
                            ELSE 0
                        END
                    ) as revenue'
                )
                ->whereBetween('created_at', [
                    $sevenDaysAgo->startOfDay(),
                    Carbon::now(),
                ])
                ->groupByRaw('DATE(created_at)')
                ->orderBy('date')
                ->get()
                ->keyBy('date');

            for ($i = 0; $i < 7; $i++) {
                $date = $sevenDaysAgo->copy()->addDays($i);
                $dateKey = $date->format('Y-m-d');

                $day = $dailyOrders->get($dateKey);

                $lastSevenDays->push([
                    'date' => $dateKey,
                    'label' => $date->translatedFormat('D'),
                    'orders' => (int) ($day->total_orders ?? 0),
                    'revenue' => (float) ($day->revenue ?? 0),
                ]);
            }
        } else {
            $monthOrders = Order::query()
                ->whereBetween('created_at', [$periodStart, $periodEnd])
                ->get(['created_at', 'total', 'status']);

            $daysInMonth = $periodStart->daysInMonth;
            $weekRanges = [
                [1, 7],
                [8, 14],
                [15, 21],
                [22, $daysInMonth],
            ];

            foreach ($weekRanges as $idx => [$startDay, $endDay]) {
                $weekItems = $monthOrders->filter(function ($item) use ($startDay, $endDay) {
                    $day = (int) $item->created_at->day;

                    return $day >= $startDay && $day <= $endDay;
                });

                $lastSevenDays->push([
                    'date' => $periodStart->format('Y-m').'-w'.($idx + 1),
                    'label' => 'Mg '.($idx + 1),
                    'orders' => $weekItems->count(),
                    'revenue' => (float) $weekItems->where('status', '!=', 'cancelled')->sum('total'),
                ]);
            }
        }

        /*
        |--------------------------------------------------------------------------
        | Order statuses (filtered by selected period)
        |--------------------------------------------------------------------------
        */

        $statusCounts = Order::query()
            ->whereBetween('created_at', [$periodStart, $periodEnd])
            ->select('status')
            ->selectRaw('COUNT(*) as total')
            ->groupBy('status')
            ->orderByDesc('total')
            ->get()
            ->map(function ($item) {
                return [
                    'status' => $item->status,
                    'total' => (int) $item->total,
                ];
            })
            ->values();

        /*
        |--------------------------------------------------------------------------
        | Recent orders
        |--------------------------------------------------------------------------
        */

        $recentOrders = Order::query()
            ->with(['items.product', 'items.addons'])
            ->latest()
            ->limit(15)
            ->get([
                'id',
                'order_code',
                'customers_name',
                'customers_phone',
                'event_date',
                'event_time',
                'delivery_address',
                'notes',
                'subtotal',
                'delivery_fee',
                'total',
                'status',
                'payment_status',
                'paid_amount',
                'payment_method',
                'created_at',
            ]);

        /*
        |--------------------------------------------------------------------------
        | Status specific counts
        |--------------------------------------------------------------------------
        */

        $pendingOrders = Order::query()
            ->where('status', 'pending')
            ->count();

        $processingOrders = Order::query()
            ->whereIn('status', ['processing', 'confirmed'])
            ->count();

        $completedOrders = Order::query()
            ->where('status', 'completed')
            ->count();

        /*
        |--------------------------------------------------------------------------
        | Response
        |--------------------------------------------------------------------------
        */

        return response()->json([
            'success' => true,
            'message' => 'Dashboard retrieved successfully',

            'data' => [
                'summary' => [
                    'orders_today' => $ordersToday,
                    'orders_this_month' => $ordersThisMonth,

                    'revenue_today' => (float) $revenueToday,
                    'revenue_this_month' => (float) $revenueThisMonth,

                    'orders_growth' => $orderGrowth,
                    'revenue_growth' => $revenueGrowth,

                    'total_products' => $totalProducts,
                    'active_products' => $activeProducts,

                    'total_categories' => $totalCategories,
                    'active_categories' => $activeCategories,

                    'pending_orders' => $pendingOrders,
                    'processing_orders' => $processingOrders,
                    'completed_orders' => $completedOrders,
                ],

                'last_seven_days' => $lastSevenDays,

                'order_statuses' => $statusCounts,

                'recent_orders' => $recentOrders,
            ],
        ]);
    }

    private function calculateGrowth(
        float|int $previous,
        float|int $current
    ): float {
        if ($previous == 0) {
            return $current > 0 ? 100 : 0;
        }

        return round(
            (($current - $previous) / $previous) * 100,
            1
        );
    }
}
