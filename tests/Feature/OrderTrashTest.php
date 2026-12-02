<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use App\Services\KitchenCapacityService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderTrashTest extends TestCase
{
    use DatabaseTransactions;

    protected User $admin;

    protected User $superAdmin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'role' => 'admin',
            'is_active' => true,
        ]);

        $this->superAdmin = User::factory()->create([
            'role' => 'super_admin',
            'is_active' => true,
        ]);
    }

    private function createOrderWithItems(array $overrides = []): Order
    {
        $category = Category::firstOrCreate(['slug' => 'cat-trash-test'], ['name' => 'Cat Trash Test']);
        $product = Product::create([
            'category_id' => $category->id,
            'name' => 'Paket Ayam Test',
            'slug' => 'paket-ayam-test-'.uniqid(),
            'price' => 25000,
            'minimum_order' => 1,
            'lead_time_days' => 0,
            'addons_enabled' => false,
            'is_active' => true,
        ]);

        $order = Order::create(array_merge([
            'order_code' => 'HB-TRASH-'.strtoupper(uniqid()),
            'customers_name' => 'Budi Santoso',
            'customers_phone' => '081234567890',
            'event_date' => now()->addDays(3)->format('Y-m-d'),
            'event_time' => '12:00',
            'delivery_address' => 'Jl. Malioboro No. 1',
            'subtotal' => 250000,
            'delivery_fee' => 0,
            'total' => 250000,
            'status' => 'processing',
            'payment_status' => 'paid',
            'paid_amount' => 250000,
        ], $overrides));

        OrderItem::create([
            'order_id' => $order->id,
            'product_id' => $product->id,
            'item_name' => $product->name,
            'price' => 25000,
            'quantity' => 10,
            'subtotal' => 250000,
        ]);

        return $order;
    }

    public function test_deleting_order_soft_deletes_and_excludes_from_counts_then_restoring_recounts(): void
    {
        Sanctum::actingAs($this->admin);
        $eventDate = now()->addDays(4)->format('Y-m-d');
        $order = $this->createOrderWithItems(['event_date' => $eventDate]);

        $capacityService = app(KitchenCapacityService::class);
        $bookedBefore = $capacityService->getBookedPortions($eventDate);
        $this->assertGreaterThanOrEqual(10, $bookedBefore);

        // Soft delete via admin API
        $deleteRes = $this->deleteJson("/api/v1/admin/orders/{$order->id}");
        $deleteRes->assertStatus(200)->assertJson(['success' => true]);

        $this->assertSoftDeleted('orders', ['id' => $order->id]);

        // Trashed order is excluded from active list and kitchen capacity
        $listRes = $this->getJson('/api/v1/admin/orders?search='.urlencode($order->order_code));
        $listRes->assertStatus(200);
        $this->assertCount(0, $listRes->json('data.data'));
        $this->assertEquals($bookedBefore - 10, $capacityService->getBookedPortions($eventDate));

        // Trashed order appears in trash endpoint
        $trashRes = $this->getJson('/api/v1/admin/orders/trash?search='.urlencode($order->order_code));
        $trashRes->assertStatus(200);
        $this->assertCount(1, $trashRes->json('data.data'));

        // Admin restores the order
        $restoreRes = $this->postJson("/api/v1/admin/orders/{$order->id}/restore");
        $restoreRes->assertStatus(200)->assertJson(['success' => true]);

        $this->assertNotSoftDeleted('orders', ['id' => $order->id]);
        $this->assertEquals($bookedBefore, $capacityService->getBookedPortions($eventDate));

        $listAfterRestore = $this->getJson('/api/v1/admin/orders?search='.urlencode($order->order_code));
        $this->assertCount(1, $listAfterRestore->json('data.data'));
    }

    public function test_expired_trashed_order_beyond_7_days_cannot_be_listed_or_restored(): void
    {
        Sanctum::actingAs($this->admin);
        $order = $this->createOrderWithItems();
        $order->forceFill(['deleted_at' => now()->subDays(8)])->save();

        $trashRes = $this->getJson('/api/v1/admin/orders/trash?search='.urlencode($order->order_code));
        $trashRes->assertStatus(200);
        $this->assertCount(0, $trashRes->json('data.data'));

        $restoreRes = $this->postJson("/api/v1/admin/orders/{$order->id}/restore");
        $restoreRes->assertStatus(422);
    }

    public function test_only_super_admin_can_force_delete_order_from_trash(): void
    {
        $order = $this->createOrderWithItems();
        $order->delete();

        // Regular admin is forbidden
        Sanctum::actingAs($this->admin);
        $this->deleteJson("/api/v1/admin/orders/{$order->id}/force")
            ->assertStatus(403);
        $this->assertSoftDeleted('orders', ['id' => $order->id]);

        // Super admin succeeds
        Sanctum::actingAs($this->superAdmin);
        $this->deleteJson("/api/v1/admin/orders/{$order->id}/force")
            ->assertStatus(200)
            ->assertJson(['success' => true]);
        $this->assertDatabaseMissing('orders', ['id' => $order->id]);
    }

    public function test_prune_command_removes_only_orders_older_than_7_days(): void
    {
        $recentTrash = $this->createOrderWithItems();
        $recentTrash->forceFill(['deleted_at' => now()->subDays(3)])->save();

        $expiredTrash = $this->createOrderWithItems();
        $expiredTrash->forceFill(['deleted_at' => now()->subDays(8)])->save();

        $this->artisan('orders:prune-trash', ['--days' => 7])
            ->assertSuccessful();

        $this->assertSoftDeleted('orders', ['id' => $recentTrash->id]);
        $this->assertDatabaseMissing('orders', ['id' => $expiredTrash->id]);
    }
}

