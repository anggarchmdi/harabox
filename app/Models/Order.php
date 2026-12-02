<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Order extends Model
{
    use HasFactory, SoftDeletes;

    public const TRASH_RETENTION_DAYS = 7;

    protected $fillable = [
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
        'payment_note',
        'paid_at',
    ];

    protected $casts = [
        'event_date' => 'date:Y-m-d',
        'subtotal' => 'decimal:2',
        'delivery_fee' => 'decimal:2',
        'total' => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'paid_at' => 'datetime',
        'deleted_at' => 'datetime',
    ];

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function addons(): HasMany
    {
        return $this->hasMany(OrderAddon::class);
    }

    public function paymentProofs(): HasMany
    {
        return $this->hasMany(OrderPaymentProof::class);
    }
}
