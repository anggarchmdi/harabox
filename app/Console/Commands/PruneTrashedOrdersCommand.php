<?php

namespace App\Console\Commands;

use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Console\Command;

class PruneTrashedOrdersCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'orders:prune-trash {--days=7 : Jumlah hari retensi pesanan di sampah sebelum dihapus permanen}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Menghapus permanen pesanan di sampah yang lebih lama dari masa retensi (default 7 hari).';

    /**
     * Execute the console command.
     */
    public function handle(OrderService $orderService): int
    {
        $days = (int) $this->option('days');
        if ($days <= 0) {
            $days = Order::TRASH_RETENTION_DAYS;
        }

        $cutoffDate = now()->subDays($days);
        $deletedCount = 0;

        Order::onlyTrashed()
            ->where('deleted_at', '<=', $cutoffDate)
            ->orderBy('id')
            ->chunkById(50, function ($orders) use ($orderService, &$deletedCount) {
                foreach ($orders as $order) {
                    $orderService->forceDeleteOrder($order);
                    $deletedCount++;
                }
            });

        $this->info("Berhasil menghapus permanen {$deletedCount} pesanan di sampah yang lebih lama dari {$days} hari (sebelum {$cutoffDate->format('Y-m-d H:i:s')}).");

        return self::SUCCESS;
    }
}

